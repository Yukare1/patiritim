import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getBreedById,
  getBreedDisplayName,
  getTriggerLabel,
  resolvePetSpecies,
  type CompanionStats,
  type GamificationStats,
  type Locale,
  type NapPrediction,
  type PetProfile,
  type PetSpecies,
  type PottyPrediction,
  type UpcomingHealthEvent,
  type WalkGoalProgress,
} from '@pawpulse/core';

/**
 * Mirrors native iOS WidgetKit & Apple Watch (WatchConnectivity) snapshot payload.
 * Persisted to AsyncStorage (and shared with iOS App Group `group.com.pawpulse.app` when native bridge is attached).
 */
export interface WidgetBridgeSnapshot {
  puppyId: string;
  species: PetSpecies;
  puppyName: string;
  puppyAvatar: string;
  breedName: string;
  overallVitality: number;
  walkMinutesToday: number;
  walkGoalMinutes: number;
  nextVaccineTitle: string | null;
  nextVaccineDueDays: number | null;
  nextPeeAt: string;
  nextPoopAt: string;
  riskPercent: number;
  state: PottyPrediction['state'];
  triggerLabel: string;
  landsharkStage: NapPrediction['landsharkLevel'];
  awakeMinutes: number;
  maxWakeWindowMinutes: number;
  isSleeping: boolean;
  cleanStreakDays: number;
  carpetSavedUsd: number;
  claimedBy: string | null;
  locale: Locale;
  updatedAt: string;
}

const WIDGET_SNAPSHOT_STORAGE_KEY = 'pawpulse_widget_snapshot_v2';

export function buildWidgetSnapshot(params: {
  puppy: PetProfile;
  potty: PottyPrediction;
  nap: NapPrediction;
  stats: GamificationStats;
  companionStats?: CompanionStats;
  walkProgress?: WalkGoalProgress;
  nextUpcomingHealth?: UpcomingHealthEvent | null;
  claimedBy: string | null;
  locale: Locale;
  now: number;
}): WidgetBridgeSnapshot {
  const breed = getBreedById(params.puppy.breedId);
  const species = resolvePetSpecies(params.puppy);
  return {
    puppyId: params.puppy.id,
    species,
    puppyName: params.puppy.name,
    puppyAvatar: params.puppy.avatarEmoji ?? (species === 'cat' ? '🐱' : '🐶'),
    breedName: getBreedDisplayName(breed, params.locale),
    overallVitality: params.companionStats?.overallVitality ?? 80,
    walkMinutesToday: params.walkProgress?.dailyCompletedMinutes ?? 0,
    walkGoalMinutes: params.walkProgress?.dailyGoalMinutes ?? 30,
    nextVaccineTitle: params.nextUpcomingHealth
      ? params.locale === 'tr'
        ? params.nextUpcomingHealth.titleTR
        : params.nextUpcomingHealth.titleEN
      : null,
    nextVaccineDueDays: params.nextUpcomingHealth ? params.nextUpcomingHealth.daysUntilDue : null,
    nextPeeAt: new Date(params.potty.nextPeeAt).toISOString(),
    nextPoopAt: new Date(params.potty.nextPoopAt).toISOString(),
    riskPercent: params.potty.riskPercent,
    state: params.potty.state,
    triggerLabel: getTriggerLabel(
      params.potty.activeTriggerReason,
      params.locale,
      params.potty.triggerAgeMinutes,
    ),
    landsharkStage: params.nap.landsharkLevel,
    awakeMinutes: params.nap.awakeMinutes,
    maxWakeWindowMinutes: params.nap.maxWakeWindowMinutes,
    isSleeping: params.nap.isSleeping,
    cleanStreakDays: params.stats.cleanCarpetStreakDays,
    carpetSavedUsd: params.stats.carpetInsuranceSavedUsd,
    claimedBy: params.claimedBy,
    locale: params.locale,
    updatedAt: new Date(params.now).toISOString(),
  };
}

export async function publishWidgetSnapshot(snapshot: WidgetBridgeSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Graceful no-op
  }
}
