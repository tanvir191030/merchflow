import 'server-only';
import { getCapabilities } from '../env';
import { getSupabaseAdmin } from '../supabase';
import { MemoryRepo } from './memory-repo';
import { SupabaseRepo } from './supabase-repo';
import type { Repo } from './types';

let cachedRepo: Repo | null = null;

export function getRepo(): Repo {
  if (cachedRepo) return cachedRepo;
  const caps = getCapabilities();
  if (caps.supabase) {
    const admin = getSupabaseAdmin();
    if (admin) {
      cachedRepo = new SupabaseRepo(admin);
      return cachedRepo;
    }
  }
  cachedRepo = MemoryRepo.instance();
  return cachedRepo;
}

export type { Repo } from './types';
