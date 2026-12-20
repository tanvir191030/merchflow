import 'server-only';
import { GoogleGenAI, createPartFromUri } from '@google/genai';
import { z } from 'zod';
import {
  GeminiTechPackSchema,
  type ExtractedTechPack,
} from '@/types/techpack';
import { AppError } from './api';
import { getServerEnv } from './env';
import {
  buildRepairPrompt,
  SYSTEM_PROMPT,
  TECHPACK_SHAPE_TEXT,
  USER_PROMPT,
} from './prompts/techpack-extraction';
import { coerceDeep, normalizeTechPack } from './techpack-normalizer';

const INLINE_LIMIT_BYTES = 15 * 1024 * 1024; // 15 MB
const GEMINI_TIMEOUT_MS = 55_000;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite',
];

const OPENROUTER_FALLBACK_MODELS = [
  'nvidia/nemotron-3.5-super-vl:free',
  'openrouter/free',
  'google/gemma-4-31b-it:free',
];

function stripUnsupported(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(stripUnsupported);
  }
  if (node !== null && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k === '$schema' || k === '$id' || k === 'additionalProperties') {
        continue;
      }
      out[k] = stripUnsupported(v);
    }
    return out;
  }
  return node;
}

const rawJsonSchema = z.toJSONSchema(GeminiTechPackSchema);
export const GEMINI_JSON_SCHEMA = stripUnsupported(rawJsonSchema) as Record<
  string,
  unknown
>;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getClient(): GoogleGenAI {
  const env = getServerEnv();
  if (!env.GEMINI_API_KEY) {
    throw new AppError('GEMINI_ERROR', 'Primary Vision API key is not configured');
  }
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function tryValidateTechPackJson(text: string) {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch (e) {
    return {
      ok: false as const,
      issues: [`root: Invalid JSON (${e instanceof Error ? e.message : 'parse error'})`],
      rawIssues: [{ path: '', message: 'Invalid JSON' }],
    };
  }
  const coerced = coerceDeep(parsedJson);
  const res = GeminiTechPackSchema.safeParse(coerced);
  if (res.success) {
    return { ok: true as const, data: res.data };
  }
  const rawIssues = res.error.issues.slice(0, 20).map((i) => ({
    path: i.path.join('.'),
    message: i.message,
  }));
  return {
    ok: false as const,
    issues: rawIssues.map((i) => `${i.path || 'root'}: ${i.message}`),
    rawIssues,
  };
}

function mapGeminiError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 429 || /429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return new AppError(
      'RATE_LIMITED',
      'AI Vision quota reached — wait ~60 seconds or use Try Demo Knit Tech Pack.',
      { retryAfterSec: 60 },
    );
  }
  if (/AbortError|aborted|timeout/i.test(msg)) {
    return new AppError(
      'GEMINI_ERROR',
      'Tech pack vision extraction timed out after 55 seconds',
    );
  }
  return new AppError('GEMINI_ERROR', `Tech pack extraction failed: ${msg.slice(0, 300)}`);
}

async function buildPdfPart(ai: GoogleGenAI, bytes: Uint8Array) {
  if (bytes.byteLength <= INLINE_LIMIT_BYTES) {
    return {
      inlineData: {
        mimeType: 'application/pdf',
        data: Buffer.from(bytes).toString('base64'),
      },
    };
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const file = await ai.files.upload({
    file: blob,
    config: { mimeType: 'application/pdf' },
  });

  let f = file;
  for (let i = 0; i < 20 && f.state === 'PROCESSING'; i += 1) {
    await sleep(1000);
    if (!file.name) break;
    f = await ai.files.get({ name: file.name });
  }

  if (f.state !== 'ACTIVE' || !f.uri || !f.mimeType) {
    throw new AppError(
      'GEMINI_ERROR',
      'Vision AI could not process the uploaded PDF file',
    );
  }
  return createPartFromUri(f.uri, f.mimeType);
}

export interface ParseTechPackResult {
  techPack: ExtractedTechPack;
  model: string;
  ms: number;
  attempts: number;
  usedSchemaFallback: boolean;
}

/**
 * Backup extraction provider via OpenRouter (uses free pdf-text file-parser plugin).
 * Triggered automatically if primary Gemini extraction fails or is unavailable.
 */
async function parseWithOpenRouter(
  bytes: Uint8Array,
  started: number,
): Promise<ParseTechPackResult> {
  const env = getServerEnv();
  if (!env.OPENROUTER_API_KEY) {
    throw new AppError('GEMINI_ERROR', 'OpenRouter backup API key is not configured');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const pdfBase64 = Buffer.from(bytes).toString('base64');

  const candidates = [
    env.OPENROUTER_MODEL,
    ...OPENROUTER_FALLBACK_MODELS.filter((m) => m !== env.OPENROUTER_MODEL),
  ];

  const promptText = `${USER_PROMPT}\n\nReturn ONLY a single valid JSON object (no markdown fences, no commentary) matching this TypeScript shape:\n${TECHPACK_SHAPE_TEXT}`;

  const callOpenRouter = async (
    targetModel: string,
    messages: Array<{ role: string; content: unknown }>,
    includePdfPlugin: boolean,
  ): Promise<string> => {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': env.APP_BASE_URL,
        'X-Title': 'MerchFlow AI',
      },
      body: JSON.stringify({
        model: targetModel,
        temperature: 0.1,
        max_tokens: 12000,
        ...(includePdfPlugin
          ? { plugins: [{ id: 'file-parser', pdf: { engine: 'pdf-text' } }] }
          : {}),
        messages,
      }),
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => ({}))) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string; code?: number };
    };

    if (!res.ok) {
      const errMsg = json.error?.message ?? `OpenRouter HTTP ${res.status}`;
      const err = new Error(errMsg) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }

    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new AppError('GEMINI_ERROR', 'Empty response from backup Vision AI');
    }
    return extractJsonText(content);
  };

  let attempts = 0;
  let activeModel = candidates[0];
  let jsonText = '';
  let lastErr: unknown = null;

  try {
    for (const candidate of candidates) {
      activeModel = candidate;
      attempts += 1;
      try {
        jsonText = await callOpenRouter(
          candidate,
          [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: [
                { type: 'text', text: promptText },
                {
                  type: 'file',
                  file: {
                    filename: 'techpack.pdf',
                    file_data: `data:application/pdf;base64,${pdfBase64}`,
                  },
                },
              ],
            },
          ],
          true,
        );
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        const status = (err as { status?: number })?.status;
        if (status === 404 || status === 429 || status === 502 || status === 503) {
          continue;
        }
        throw err;
      }
    }

    if (lastErr) {
      throw lastErr;
    }

    let check = tryValidateTechPackJson(jsonText);

    if (!check.ok) {
      attempts += 1;
      const repaired = await callOpenRouter(
        activeModel,
        [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildRepairPrompt(check.issues, jsonText) },
        ],
        false,
      );
      if (repaired) {
        check = tryValidateTechPackJson(repaired);
      }
    }

    if (!check.ok) {
      throw new AppError(
        'EXTRACTION_INVALID',
        'Backup extraction failed schema validation after repair attempt',
        check.rawIssues,
      );
    }

    const techPack = normalizeTechPack(check.data);
    return {
      techPack,
      model: `openrouter:${activeModel}`,
      ms: Date.now() - started,
      attempts,
      usedSchemaFallback: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function parseWithPrimaryGemini(
  bytes: Uint8Array,
  started: number,
): Promise<ParseTechPackResult> {
  const env = getServerEnv();
  const ai = getClient();
  let activeModel = env.GEMINI_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  let usedSchemaFallback = false;
  let attempts = 0;

  try {
    const pdfPart = await buildPdfPart(ai, bytes);

    const callModel = async (
      useSchema: boolean,
      targetModel: string,
    ): Promise<string> => {
      attempts += 1;
      const promptText = useSchema
        ? USER_PROMPT
        : `${USER_PROMPT}\n\nReturn JSON exactly matching this TypeScript shape:\n${TECHPACK_SHAPE_TEXT}`;

      const response = await ai.models.generateContent({
        model: targetModel,
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }, pdfPart],
          },
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.1,
          maxOutputTokens: 16384,
          responseMimeType: 'application/json',
          ...(useSchema ? { responseJsonSchema: GEMINI_JSON_SCHEMA } : {}),
          thinkingConfig: { thinkingBudget: 1024 },
          abortSignal: controller.signal,
        },
      });

      const text = response.text;
      if (!text) {
        throw new AppError('GEMINI_ERROR', 'Empty response from Vision AI');
      }
      return extractJsonText(text);
    };

    const candidateModels = [
      activeModel,
      ...FALLBACK_MODELS.filter((m) => m !== activeModel),
    ];

    let jsonText = '';
    let lastErr: unknown = null;

    for (const candidate of candidateModels) {
      activeModel = candidate;
      try {
        try {
          jsonText = await callModel(true, candidate);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const status = (err as { status?: number })?.status;
          if (status === 400 || /INVALID_ARGUMENT|schema/i.test(msg)) {
            usedSchemaFallback = true;
            jsonText = await callModel(false, candidate);
          } else {
            throw err;
          }
        }
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const status = (err as { status?: number })?.status;
        if (
          status === 404 ||
          status === 503 ||
          /NOT_FOUND|no longer available|UNAVAILABLE/i.test(msg)
        ) {
          continue;
        }
        throw err;
      }
    }

    if (lastErr) {
      throw lastErr;
    }

    let check = tryValidateTechPackJson(jsonText);

    if (!check.ok) {
      attempts += 1;
      const repairResponse = await ai.models.generateContent({
        model: activeModel,
        contents: [
          {
            role: 'user',
            parts: [{ text: buildRepairPrompt(check.issues, jsonText) }],
          },
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.1,
          maxOutputTokens: 16384,
          responseMimeType: 'application/json',
          abortSignal: controller.signal,
        },
      });
      const repairedText = repairResponse.text
        ? extractJsonText(repairResponse.text)
        : '';
      if (repairedText) {
        check = tryValidateTechPackJson(repairedText);
      }
    }

    if (!check.ok) {
      throw new AppError(
        'EXTRACTION_INVALID',
        'Tech pack extraction failed schema validation after repair attempt',
        check.rawIssues,
      );
    }

    let techPack: ExtractedTechPack;
    try {
      techPack = normalizeTechPack(check.data);
    } catch (e) {
      throw new AppError(
        'EXTRACTION_INVALID',
        `Normalization failed: ${e instanceof Error ? e.message : 'unknown'}`,
      );
    }

    return {
      techPack,
      model: activeModel,
      ms: Date.now() - started,
      attempts,
      usedSchemaFallback,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function parseTechPack(
  bytes: Uint8Array,
): Promise<ParseTechPackResult> {
  const started = Date.now();
  const env = getServerEnv();

  // If Primary key is present, try Primary first; automatically fall back to OpenRouter on failure
  if (env.GEMINI_API_KEY) {
    try {
      return await parseWithPrimaryGemini(bytes, started);
    } catch (primaryErr) {
      if (env.OPENROUTER_API_KEY) {
        try {
          return await parseWithOpenRouter(bytes, started);
        } catch {
          throw mapGeminiError(primaryErr);
        }
      }
      throw mapGeminiError(primaryErr);
    }
  }

  // If only OpenRouter backup key is configured, run OpenRouter directly
  if (env.OPENROUTER_API_KEY) {
    try {
      return await parseWithOpenRouter(bytes, started);
    } catch (err) {
      throw mapGeminiError(err);
    }
  }

  throw new AppError('GEMINI_ERROR', 'No Vision AI API key is configured');
}

/**
 * Optional AI tone polish for the deterministic buyer clarification email.
 * Tries Primary Gemini first, then OpenRouter backup if configured.
 * Verifies every required question label still appears & zero prices leak.
 */
export async function polishBuyerEmail(args: {
  subject: string;
  bodyText: string;
  requiredLabels: string[];
}): Promise<{ subject: string; bodyText: string; polished: boolean }> {
  const env = getServerEnv();
  if (!env.GEMINI_API_KEY && !env.OPENROUTER_API_KEY) {
    return { subject: args.subject, bodyText: args.bodyText, polished: false };
  }

  const prompt = `Improve tone and clarity only. Keep every numbered question, keep numbering, keep every question label verbatim, add no new facts, and NEVER mention any prices, rates, or FOB values. Return ONLY the polished email body text.\n\nOriginal Email:\n${args.bodyText}`;

  const acceptIfSafe = (text: string | undefined | null) => {
    const clean = text?.trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    const allLabelsPresent = args.requiredLabels.every((label) =>
      lower.includes(label.toLowerCase()),
    );
    const hasPriceLeak = /\$\s*\d|\bFOB\b|\bmargin\b/i.test(clean);
    if (!allLabelsPresent || hasPriceLeak) return null;
    return {
      subject: args.subject,
      bodyText: clean.slice(0, 4000),
      polished: true,
    };
  };

  // 1. Primary Gemini polish
  if (env.GEMINI_API_KEY) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const ai = getClient();
      const response = await ai.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          temperature: 0.2,
          maxOutputTokens: 2048,
          abortSignal: controller.signal,
        },
      });
      const safe = acceptIfSafe(response.text);
      if (safe) return safe;
    } catch {
      // fall through to OpenRouter backup
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. OpenRouter backup polish
  if (env.OPENROUTER_API_KEY) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const res = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': env.APP_BASE_URL,
          'X-Title': 'MerchFlow AI',
        },
        body: JSON.stringify({
          model: env.OPENROUTER_MODEL,
          temperature: 0.2,
          max_tokens: 2048,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const safe = acceptIfSafe(json.choices?.[0]?.message?.content);
        if (safe) return safe;
      }
    } catch {
      // ignore and return deterministic original
    } finally {
      clearTimeout(timer);
    }
  }

  return { subject: args.subject, bodyText: args.bodyText, polished: false };
}
