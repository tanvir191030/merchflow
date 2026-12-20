import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import type {
  ChannelResult,
  DispatchRequest,
  DispatchResult,
} from '@/types/department';
import { AppError } from './api';
import { DEPARTMENTS } from './constants';
import { getCapabilities, getServerEnv } from './env';
import { getRepo } from './repo';

let cachedTransporter: Transporter | null = null;

function getSmtpTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;
  const env = getServerEnv();
  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_APP_PASSWORD,
    },
    pool: true,
    maxConnections: 2,
  });
  return cachedTransporter;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sanitizeTemplateParam(str: string): string {
  return str.replace(/\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 1024);
}

function mapSmtpError(err: unknown): string {
  const code = (err as { code?: string })?.code;
  if (code === 'EAUTH') {
    return 'Gmail rejected credentials — use a 16-character App Password';
  }
  if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ESOCKET') {
    return 'SMTP connection failed';
  }
  const msg = err instanceof Error ? err.message : String(err);
  return msg.slice(0, 300);
}

function mapWhatsappError(errorCode: number | undefined, message: string): string {
  switch (errorCode) {
    case 131047:
      return 'Outside 24-hour window — configure WHATSAPP_TEMPLATE_NAME';
    case 131030:
      return 'Recipient not in allowed list (test number allows 5 verified numbers)';
    case 190:
      return 'Access token expired — generate a new token';
    case 132001:
      return 'Template not found or not approved';
    case 100:
      return `Invalid parameter: ${message}`;
    default:
      return message.slice(0, 300) || 'WhatsApp API error';
  }
}

async function sendLiveEmail(args: {
  recipient: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  batchId: string;
  department: string;
}): Promise<string> {
  const env = getServerEnv();
  const transporter = getSmtpTransporter();
  const info = await transporter.sendMail({
    from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_USER}>`,
    to: args.recipient,
    subject: args.subject,
    text: args.bodyText,
    html: args.bodyHtml,
    headers: {
      'X-MerchFlow-Batch': args.batchId,
      'X-MerchFlow-Dept': args.department,
    },
  });
  return info.messageId || `smtp_${crypto.randomUUID()}`;
}

async function sendLiveWhatsApp(args: {
  recipient: string;
  deptTitle: string;
  styleLabel: string;
  whatsappText: string;
}): Promise<string> {
  const env = getServerEnv();
  const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    let payload: Record<string, unknown>;
    if (env.WHATSAPP_TEMPLATE_NAME) {
      const summaryLine = args.whatsappText
        .split('\n')
        .filter((l) => l.trim().startsWith('•'))
        .slice(0, 3)
        .map((l) => l.replace(/^•\s*/, ''))
        .join('; ');

      payload = {
        messaging_product: 'whatsapp',
        to: args.recipient,
        type: 'template',
        template: {
          name: env.WHATSAPP_TEMPLATE_NAME,
          language: { code: env.WHATSAPP_TEMPLATE_LANG },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: sanitizeTemplateParam(args.deptTitle) },
                { type: 'text', text: sanitizeTemplateParam(args.styleLabel) },
                {
                  type: 'text',
                  text: sanitizeTemplateParam(summaryLine || args.whatsappText),
                },
              ],
            },
          ],
        },
      };
    } else {
      payload = {
        messaging_product: 'whatsapp',
        to: args.recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: args.whatsappText,
        },
      };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { code?: number; message?: string };
    };

    if (!res.ok) {
      throw new Error(
        mapWhatsappError(json.error?.code, json.error?.message ?? `HTTP ${res.status}`),
      );
    }

    return json.messages?.[0]?.id ?? `wamid_${crypto.randomUUID()}`;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('WhatsApp API unreachable (timeout)');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function dispatchDepartment(
  styleId: string,
  req: DispatchRequest,
): Promise<DispatchResult> {
  const repo = getRepo();
  const caps = getCapabilities();

  const style = await repo.getStyle(styleId);
  if (!style) {
    throw new AppError('NOT_FOUND', `Style ${styleId} not found`);
  }

  // Re-validate live mode capabilities on server
  if (req.mode === 'live') {
    if (req.channels.includes('email') && !caps.smtp) {
      throw new AppError(
        'DISPATCH_NOT_CONFIGURED',
        'Live Email dispatch is not configured — add SMTP_USER and SMTP_APP_PASSWORD in .env.local',
      );
    }
    if (req.channels.includes('whatsapp') && !caps.whatsapp) {
      throw new AppError(
        'DISPATCH_NOT_CONFIGURED',
        'Live WhatsApp dispatch is not configured — add WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in .env.local',
      );
    }
  }

  const deptMeta = DEPARTMENTS.find((d) => d.key === req.department);
  const deptTitle = deptMeta?.title ?? req.department;
  const styleLabel = `${style.styleNo}${style.buyer ? ` (${style.buyer})` : ''}`;

  // Always email first, then whatsapp
  const orderedChannels = (['email', 'whatsapp'] as const).filter((c) =>
    req.channels.includes(c),
  );

  const results: ChannelResult[] = [];

  for (const channel of orderedChannels) {
    const recipients =
      channel === 'email' ? req.recipients.email : req.recipients.whatsapp;

    if (recipients.length === 0) {
      results.push({
        channel,
        recipient: '—',
        status: 'failed',
        providerMessageId: null,
        error: 'No recipients configured',
        deduplicated: false,
      });
      continue;
    }

    for (const recipient of recipients) {
      const attemptKey = `${req.batchId}:${req.department}:${channel}:${recipient}`;
      const existing = await repo.findLogByIdempotencyKey(attemptKey);
      if (
        existing &&
        (existing.status === 'sent' || existing.status === 'simulated')
      ) {
        results.push({
          channel,
          recipient,
          status: existing.status,
          providerMessageId: existing.providerMessageId,
          error: null,
          deduplicated: true,
        });
        continue;
      }

      let status: 'sent' | 'simulated' | 'failed';
      let providerMessageId: string | null = null;
      let errorMessage: string | null = null;

      if (req.mode === 'simulation') {
        await sleep(randomInt(600, 1200));
        providerMessageId = `sim_${crypto.randomUUID()}`;
        status = 'simulated';
      } else {
        try {
          if (channel === 'email') {
            providerMessageId = await sendLiveEmail({
              recipient,
              subject: req.subject,
              bodyText: req.bodyText,
              bodyHtml: req.bodyHtml,
              batchId: req.batchId,
              department: req.department,
            });
          } else {
            providerMessageId = await sendLiveWhatsApp({
              recipient,
              deptTitle,
              styleLabel,
              whatsappText: req.whatsappText,
            });
          }
          status = 'sent';
        } catch (err) {
          status = 'failed';
          errorMessage =
            channel === 'email'
              ? mapSmtpError(err)
              : err instanceof Error
                ? err.message.slice(0, 300)
                : 'WhatsApp API unreachable';
        }
      }

      const previewSource = channel === 'email' ? req.bodyText : req.whatsappText;
      await repo.appendLog({
        styleId,
        batchId: req.batchId,
        eventType: 'dispatch_attempt',
        department: req.department,
        channel,
        mode: req.mode,
        recipient,
        subject: req.subject,
        messagePreview: previewSource.slice(0, 280),
        status,
        providerMessageId,
        errorMessage,
        // Retry rule (§15.2): only successful sends store idempotencyKey; failed attempts keep null + metadata.attemptKey
        idempotencyKey: status === 'failed' ? null : attemptKey,
        metadata: { deptTitle, attemptKey },
      });

      results.push({
        channel,
        recipient,
        status,
        providerMessageId,
        error: errorMessage,
        deduplicated: false,
      });
    }
  }

  const okCount = results.filter(
    (r) => r.status === 'sent' || r.status === 'simulated',
  ).length;
  let overall: DispatchResult['overall'];
  if (results.length > 0 && results.every((r) => r.status === 'simulated')) {
    overall = 'simulated';
  } else if (results.length > 0 && results.every((r) => r.status === 'sent')) {
    overall = 'sent';
  } else if (okCount === 0) {
    overall = 'failed';
  } else {
    overall = 'partial';
  }

  return {
    department: req.department,
    overall,
    results,
  };
}
