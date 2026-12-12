-- =============================================================================
-- PawPulse / PatiRitim — Production Supabase PostgreSQL Schema
-- 100% Zero-AI-API Architecture: Local deterministic math + Realtime Pack Sync
-- =============================================================================
-- Features:
--   1. Household Pack Sync via 6-character unambiguous invite codes
--   2. Puppy Care Profiles (breed, birth date, weight, vet & sitter passport)
--   3. Realtime Potty, Nap, Water, Meal & Play Event Log
--   4. Live Household Handoff Claims ("I've Got Her!" walk/potty claim)
--   5. Weight Growth History & Informational Vaccine Logs
--   6. Breeder / Shelter / Vet Partner Referral Attribution
--   7. Strict Row Level Security (RLS) on every table + Supabase Realtime
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. UTILITY FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_pack_invite_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  alphabet CONSTANT text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i integer;
  bytes bytea;
BEGIN
  LOOP
    bytes := gen_random_bytes(6);
    candidate := '';
    FOR i IN 0..5 LOOP
      candidate := candidate || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.households h WHERE h.invite_code = candidate
    );
  END LOOP;
  RETURN candidate;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. HOUSEHOLDS & PACK MEMBERS (6-CHAR INVITE SYNC)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'My Puppy Pack',
  invite_code text NOT NULL UNIQUE
    DEFAULT public.generate_pack_invite_code()
    CHECK (invite_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Pack Member',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member', 'sitter')),
  joined_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (household_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_household_members_user_id
  ON public.household_members(user_id);

CREATE INDEX IF NOT EXISTS idx_household_members_household_id
  ON public.household_members(household_id);

-- Helper function used across RLS policies (SECURITY DEFINER avoids policy recursion)
CREATE OR REPLACE FUNCTION public.is_household_member(p_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    WHERE hm.household_id = p_household_id
      AND hm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_household_owner(p_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    WHERE hm.household_id = p_household_id
      AND hm.user_id = auth.uid()
      AND hm.role = 'owner'
  );
$$;

-- Automatically add the household creator as owner on insert
CREATE OR REPLACE FUNCTION public.handle_new_household()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.household_members (household_id, user_id, display_name, role)
  VALUES (NEW.id, NEW.created_by, 'Owner', 'owner')
  ON CONFLICT (household_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_households_updated_at ON public.households;
CREATE TRIGGER trg_households_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_households_add_owner ON public.households;
CREATE TRIGGER trg_households_add_owner
  AFTER INSERT ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_household();

-- Secure RPC to join a household via its 6-character invite code without exposing all households
CREATE OR REPLACE FUNCTION public.join_household_by_code(
  p_invite_code text,
  p_display_name text DEFAULT 'Pack Member'
)
RETURNS public.households
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_code text := upper(trim(p_invite_code));
  v_household public.households;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_household
  FROM public.households
  WHERE invite_code = v_code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid household invite code';
  END IF;

  INSERT INTO public.household_members (household_id, user_id, display_name, role)
  VALUES (
    v_household.id,
    v_user_id,
    COALESCE(NULLIF(trim(p_display_name), ''), 'Pack Member'),
    'member'
  )
  ON CONFLICT (household_id, user_id)
  DO UPDATE SET display_name = EXCLUDED.display_name;

  RETURN v_household;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. PUPPY CARE PROFILES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.puppies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  breed_id text NOT NULL DEFAULT 'golden_retriever',
  birth_date date NOT NULL,
  current_weight_kg numeric(5,2) NOT NULL DEFAULT 5.0 CHECK (current_weight_kg > 0 AND current_weight_kg <= 120),
  sex text NOT NULL DEFAULT 'unknown' CHECK (sex IN ('male', 'female', 'unknown')),
  neutered boolean NOT NULL DEFAULT false,
  activity_level text NOT NULL DEFAULT 'moderate' CHECK (activity_level IN ('low', 'moderate', 'high')),
  wake_time_minutes integer NOT NULL DEFAULT 420 CHECK (wake_time_minutes BETWEEN 0 AND 1439),
  bed_time_minutes integer NOT NULL DEFAULT 1320 CHECK (bed_time_minutes BETWEEN 0 AND 1439),
  avatar_emoji text NOT NULL DEFAULT '🐶',
  avatar_color text NOT NULL DEFAULT '#E05A3F',
  microchip_id text,
  vet_name text,
  vet_phone text,
  allergies text,
  food_brand text,
  kcal_per_100g integer NOT NULL DEFAULT 370 CHECK (kcal_per_100g BETWEEN 240 AND 550),
  breeder_referral_code text,
  calibrated_multiplier numeric(4,2) NOT NULL DEFAULT 1.00
    CHECK (calibrated_multiplier BETWEEN 0.72 AND 1.35),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_puppies_household_id ON public.puppies(household_id);

DROP TRIGGER IF EXISTS trg_puppies_updated_at ON public.puppies;
CREATE TRIGGER trg_puppies_updated_at
  BEFORE UPDATE ON public.puppies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. REALTIME POTTY / NAP / CARE EVENT LOG
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.puppy_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  puppy_id uuid NOT NULL REFERENCES public.puppies(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (
    event_type IN (
      'pee_outdoor',
      'pee_indoor',
      'poop_outdoor',
      'poop_indoor',
      'poop_soft',
      'water',
      'meal',
      'nap_start',
      'nap_end',
      'play_start',
      'play_end',
      'walk',
      'accident'
    )
  ),
  occurred_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name text NOT NULL DEFAULT 'Pack Member',
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes >= 0),
  amount_ml integer CHECK (amount_ml IS NULL OR amount_ml >= 0),
  weight_kg numeric(5,2) CHECK (weight_kg IS NULL OR weight_kg > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_puppy_events_puppy_time
  ON public.puppy_events(puppy_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_puppy_events_household_time
  ON public.puppy_events(household_id, occurred_at DESC);

-- -----------------------------------------------------------------------------
-- 5. LIVE HOUSEHOLD HANDOFF CLAIMS ("I've Got Her!")
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.handoff_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  puppy_id uuid NOT NULL REFERENCES public.puppies(id) ON DELETE CASCADE,
  claimed_by_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_by_name text NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  expires_at timestamptz NOT NULL DEFAULT (timezone('utc', now()) + interval '15 minutes'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_handoff_claims_puppy_status
  ON public.handoff_claims(puppy_id, status, claimed_at DESC);

-- -----------------------------------------------------------------------------
-- 6. WEIGHT GROWTH LOGS & INFORMATIONAL VACCINE LOGS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.puppy_weights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  puppy_id uuid NOT NULL REFERENCES public.puppies(id) ON DELETE CASCADE,
  weight_kg numeric(5,2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 120),
  recorded_at date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_puppy_weights_puppy_date
  ON public.puppy_weights(puppy_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS public.vaccine_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  puppy_id uuid NOT NULL REFERENCES public.puppies(id) ON DELETE CASCADE,
  vaccine_id text NOT NULL,
  completed_at date NOT NULL,
  next_due_at date,
  clinic_name text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (puppy_id, vaccine_id)
);

CREATE INDEX IF NOT EXISTS idx_vaccine_logs_puppy
  ON public.vaccine_logs(puppy_id);

-- -----------------------------------------------------------------------------
-- 7. BREEDER / SHELTER / VET PARTNER REFERRAL ATTRIBUTION
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]{3,24}$'),
  partner_type text NOT NULL CHECK (partner_type IN ('breeder', 'shelter', 'vet', 'trainer')),
  organization_name text NOT NULL,
  city text,
  country text NOT NULL DEFAULT 'US',
  website_url text,
  instagram_handle text,
  free_days_grant integer NOT NULL DEFAULT 30 CHECK (free_days_grant BETWEEN 7 AND 90),
  donation_per_sub_cents integer NOT NULL DEFAULT 200 CHECK (donation_per_sub_cents >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.referral_attributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_code text NOT NULL REFERENCES public.partners(code) ON UPDATE CASCADE ON DELETE RESTRICT,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attributed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  converted_to_paid boolean NOT NULL DEFAULT false,
  converted_at timestamptz,
  plan_id text,
  UNIQUE (household_id)
);

CREATE INDEX IF NOT EXISTS idx_referral_attributions_partner_code
  ON public.referral_attributions(partner_code);

-- Secure RPC to validate and record a Breeder/Shelter partner referral code
CREATE OR REPLACE FUNCTION public.redeem_partner_code(
  p_partner_code text,
  p_household_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_code text := upper(trim(p_partner_code));
  v_partner public.partners;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_household_member(p_household_id) THEN
    RAISE EXCEPTION 'Not a member of this household';
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE code = v_code AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partner code not found or inactive';
  END IF;

  INSERT INTO public.referral_attributions (partner_code, household_id, user_id)
  VALUES (v_partner.code, p_household_id, v_user_id)
  ON CONFLICT (household_id) DO NOTHING;

  RETURN jsonb_build_object(
    'code', v_partner.code,
    'organization_name', v_partner.organization_name,
    'partner_type', v_partner.partner_type,
    'free_days_grant', v_partner.free_days_grant
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppy_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handoff_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppy_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccine_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;

-- Households
CREATE POLICY "households_select_member"
  ON public.households FOR SELECT
  USING (public.is_household_member(id));

CREATE POLICY "households_insert_authenticated"
  ON public.households FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

CREATE POLICY "households_update_owner"
  ON public.households FOR UPDATE
  USING (public.is_household_owner(id))
  WITH CHECK (public.is_household_owner(id));

CREATE POLICY "households_delete_owner"
  ON public.households FOR DELETE
  USING (public.is_household_owner(id));

-- Household Members
CREATE POLICY "household_members_select_same_pack"
  ON public.household_members FOR SELECT
  USING (public.is_household_member(household_id));

CREATE POLICY "household_members_update_self_or_owner"
  ON public.household_members FOR UPDATE
  USING (user_id = auth.uid() OR public.is_household_owner(household_id))
  WITH CHECK (
    public.is_household_owner(household_id)
    OR (user_id = auth.uid() AND role <> 'owner')
  );

CREATE POLICY "household_members_delete_self_or_owner"
  ON public.household_members FOR DELETE
  USING (user_id = auth.uid() OR public.is_household_owner(household_id));

-- Puppies
CREATE POLICY "puppies_select_member"
  ON public.puppies FOR SELECT
  USING (public.is_household_member(household_id));

CREATE POLICY "puppies_insert_member"
  ON public.puppies FOR INSERT
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "puppies_update_member"
  ON public.puppies FOR UPDATE
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "puppies_delete_owner"
  ON public.puppies FOR DELETE
  USING (public.is_household_owner(household_id));

-- Puppy Events
CREATE POLICY "puppy_events_select_member"
  ON public.puppy_events FOR SELECT
  USING (public.is_household_member(household_id));

CREATE POLICY "puppy_events_insert_member"
  ON public.puppy_events FOR INSERT
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "puppy_events_update_member"
  ON public.puppy_events FOR UPDATE
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "puppy_events_delete_member"
  ON public.puppy_events FOR DELETE
  USING (public.is_household_member(household_id));

-- Handoff Claims
CREATE POLICY "handoff_claims_select_member"
  ON public.handoff_claims FOR SELECT
  USING (public.is_household_member(household_id));

CREATE POLICY "handoff_claims_insert_member"
  ON public.handoff_claims FOR INSERT
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "handoff_claims_update_member"
  ON public.handoff_claims FOR UPDATE
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "handoff_claims_delete_member"
  ON public.handoff_claims FOR DELETE
  USING (public.is_household_member(household_id));

-- Puppy Weights
CREATE POLICY "puppy_weights_all_member"
  ON public.puppy_weights FOR ALL
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

-- Vaccine Logs
CREATE POLICY "vaccine_logs_all_member"
  ON public.vaccine_logs FOR ALL
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

-- Partners (publicly readable active partner cards so web/mobile can display partner perks)
CREATE POLICY "partners_select_active"
  ON public.partners FOR SELECT
  USING (is_active = true);

-- Referral Attributions (readable by household members; writes handled via redeem_partner_code RPC)
CREATE POLICY "referral_attributions_select_member"
  ON public.referral_attributions FOR SELECT
  USING (public.is_household_member(household_id));

-- -----------------------------------------------------------------------------
-- 9. SUPABASE REALTIME PUBLICATION
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.puppy_events;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.handoff_claims;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.puppies;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
