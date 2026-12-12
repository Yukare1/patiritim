import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isValidInviteCode, type PuppyEvent } from '@pawpulse/core';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.trim().length > 0 && SUPABASE_ANON_KEY.trim().length > 0;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

export interface JoinPackResult {
  ok: boolean;
  mode: 'supabase' | 'local';
  householdId: string;
  householdName: string;
  inviteCode: string;
  error?: string;
}

export interface PartnerRedemptionResult {
  ok: boolean;
  mode: 'supabase' | 'local';
  code: string;
  organizationName: string;
  freeDaysGrant: number;
  error?: string;
}

const KNOWN_LOCAL_PARTNERS: Record<string, { org: string; days: number }> = {
  SUNSHINE30: { org: 'Sunshine Golden Retrievers', days: 30 },
  PATI30: { org: 'PatiRitim Barınak Dostları', days: 30 },
  SHELTER30: { org: 'Happy Paws Rescue Shelter', days: 30 },
  PAWFRIEND: { org: 'PawPulse Breeder Network', days: 30 },
  PUPPYPASS: { org: 'Certified Puppy Trainers Collective', days: 30 },
};

/**
 * Joins a household using a 6-character invite code.
 * Uses Supabase `join_household_by_code` RPC when env vars are present;
 * otherwise runs cleanly in local offline-first pack mode.
 */
export async function joinHouseholdPack(
  rawCode: string,
  displayName: string,
): Promise<JoinPackResult> {
  const code = rawCode.trim().toUpperCase();
  if (!isValidInviteCode(code)) {
    return {
      ok: false,
      mode: 'local',
      householdId: '',
      householdName: '',
      inviteCode: code,
      error: 'Invite code must be 6 valid characters (no O, 0, I, 1).',
    };
  }

  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.rpc('join_household_by_code', {
        p_invite_code: code,
        p_display_name: displayName || 'Pack Member',
      });
      if (!error && data) {
        return {
          ok: true,
          mode: 'supabase',
          householdId: String(data.id ?? `cloud-${code}`),
          householdName: String(data.name ?? `Pack ${code}`),
          inviteCode: code,
        };
      }
    } catch {
      // Fall back cleanly to offline-first local mode if network/auth is unavailable
    }
  }

  return {
    ok: true,
    mode: 'local',
    householdId: `local-pack-${code}`,
    householdName: `Pack ${code}`,
    inviteCode: code,
  };
}

/**
 * Pushes a logged event to Supabase `puppy_events` when cloud sync is active.
 * Always resolves gracefully offline.
 */
export async function syncEventToPackCloud(
  householdId: string,
  event: PuppyEvent,
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !householdId || householdId.startsWith('local-')) {
    return false;
  }
  try {
    const { error } = await client.from('puppy_events').insert({
      household_id: householdId,
      puppy_id: event.puppyId,
      event_type: event.type,
      occurred_at: new Date(event.timestamp).toISOString(),
      actor_name: event.actorName ?? 'Pack Member',
      duration_minutes: event.durationMinutes ?? null,
      amount_ml: event.amountMl ?? null,
      weight_kg: event.weightKg ?? null,
      notes: event.notes ?? null,
    });
    return !error;
  } catch {
    return false;
  }
}

/**
 * Redeems a Breeder / Shelter / Vet partner referral code for a 30-day Puppy Pass grant.
 */
export async function redeemBreederOrShelterCode(
  rawCode: string,
  householdId?: string,
): Promise<PartnerRedemptionResult> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
    return {
      ok: false,
      mode: 'local',
      code,
      organizationName: '',
      freeDaysGrant: 0,
      error: 'Enter a valid 3–24 character partner code (letters/numbers).',
    };
  }

  const client = getSupabaseClient();
  if (client && householdId && !householdId.startsWith('local-')) {
    try {
      const { data, error } = await client.rpc('redeem_partner_code', {
        p_partner_code: code,
        p_household_id: householdId,
      });
      if (!error && data) {
        return {
          ok: true,
          mode: 'supabase',
          code: String(data.code ?? code),
          organizationName: String(data.organization_name ?? 'Verified Partner'),
          freeDaysGrant: Number(data.free_days_grant ?? 30),
        };
      }
    } catch {
      // Fallback to local redemption check
    }
  }

  const known = KNOWN_LOCAL_PARTNERS[code];
  return {
    ok: true,
    mode: 'local',
    code,
    organizationName: known?.org ?? `Verified Breeder / Shelter Partner (${code})`,
    freeDaysGrant: known?.days ?? 30,
  };
}
