import 'server-only';
import { z } from 'zod';
import type { Capabilities } from '@/types/api';
import type { DispatchMode } from '@/types/common';

const optStr = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined);

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: optStr,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optStr,
  SUPABASE_SERVICE_ROLE_KEY: optStr,

  GEMINI_API_KEY: optStr,
  GEMINI_MODEL: optStr,
  OPENROUTER_API_KEY: optStr,
  OPENROUTER_MODEL: optStr,

  SMTP_HOST: optStr,
  SMTP_PORT: optStr,
  SMTP_USER: optStr,
  SMTP_APP_PASSWORD: optStr,
  SMTP_FROM_NAME: optStr,

  WHATSAPP_PHONE_NUMBER_ID: optStr,
  WHATSAPP_ACCESS_TOKEN: optStr,
  WHATSAPP_API_VERSION: optStr,
  WHATSAPP_TEMPLATE_NAME: optStr,
  WHATSAPP_TEMPLATE_LANG: optStr,

  DISPATCH_DEFAULT_MODE: optStr,
  APP_BASE_URL: optStr,
  FACTORY_NAME: optStr,
});

export interface ServerEnv {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;

  GEMINI_API_KEY?: string;
  GEMINI_MODEL: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL: string;

  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER?: string;
  SMTP_APP_PASSWORD?: string;
  SMTP_FROM_NAME: string;

  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_API_VERSION: string;
  WHATSAPP_TEMPLATE_NAME?: string;
  WHATSAPP_TEMPLATE_LANG: string;

  DISPATCH_DEFAULT_MODE: DispatchMode;
  APP_BASE_URL: string;
  FACTORY_NAME: string;
}

function normalizeSupabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  return raw.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

/** Parses process.env safely. NEVER throws on missing or empty env variables. */
export function getServerEnv(): ServerEnv {
  const parsed = EnvSchema.safeParse(process.env);
  const d = parsed.success ? parsed.data : ({} as z.infer<typeof EnvSchema>);

  const smtpPortRaw = d.SMTP_PORT ? Number(d.SMTP_PORT) : 465;
  const smtpPort =
    Number.isFinite(smtpPortRaw) && smtpPortRaw > 0 ? smtpPortRaw : 465;

  const dispatchMode: DispatchMode =
    d.DISPATCH_DEFAULT_MODE === 'live' ? 'live' : 'simulation';

  return {
    NEXT_PUBLIC_SUPABASE_URL: normalizeSupabaseUrl(d.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: d.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: d.SUPABASE_SERVICE_ROLE_KEY,

    GEMINI_API_KEY: d.GEMINI_API_KEY,
    GEMINI_MODEL: d.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
    OPENROUTER_API_KEY: d.OPENROUTER_API_KEY,
    OPENROUTER_MODEL:
      d.OPENROUTER_MODEL ?? 'nvidia/nemotron-3.5-super-vl:free',

    SMTP_HOST: d.SMTP_HOST ?? 'smtp.gmail.com',
    SMTP_PORT: smtpPort,
    SMTP_USER: d.SMTP_USER,
    SMTP_APP_PASSWORD: d.SMTP_APP_PASSWORD,
    SMTP_FROM_NAME: d.SMTP_FROM_NAME ?? 'MerchFlow AI',

    WHATSAPP_PHONE_NUMBER_ID: d.WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_ACCESS_TOKEN: d.WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_API_VERSION: d.WHATSAPP_API_VERSION ?? 'v21.0',
    WHATSAPP_TEMPLATE_NAME: d.WHATSAPP_TEMPLATE_NAME,
    WHATSAPP_TEMPLATE_LANG: d.WHATSAPP_TEMPLATE_LANG ?? 'en',

    DISPATCH_DEFAULT_MODE: dispatchMode,
    APP_BASE_URL: d.APP_BASE_URL ?? 'http://localhost:3000',
    FACTORY_NAME: d.FACTORY_NAME ?? 'BUTEX Demo Apparels Ltd.',
  };
}

export function getCapabilities(): Capabilities {
  const env = getServerEnv();
  const supabase = Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY,
  );
  const gemini = Boolean(env.GEMINI_API_KEY || env.OPENROUTER_API_KEY);
  const smtp = Boolean(env.SMTP_USER && env.SMTP_APP_PASSWORD);
  const whatsapp = Boolean(
    env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN,
  );
  const liveDispatchAvailable = smtp || whatsapp;

  return {
    supabase,
    gemini,
    smtp,
    whatsapp,
    liveDispatchAvailable,
    demoMode: !supabase,
  };
}
