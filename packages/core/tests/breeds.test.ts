import { describe, expect, it } from 'vitest';
import {
  BREEDS,
  getBreedById,
  getBreedDisplayName,
  getBreedsBySize,
  searchBreeds,
} from '../src/index.js';
import type { SizeClass } from '../src/index.js';

describe('Breeds Database (50+ breeds)', () => {
  it('contains at least 45 unique breeds across all 5 size classes', () => {
    expect(BREEDS.length).toBeGreaterThanOrEqual(45);
    const ids = new Set(BREEDS.map((b) => b.id));
    expect(ids.size).toBe(BREEDS.length);

    const sizes: SizeClass[] = ['toy', 'small', 'medium', 'large', 'giant'];
    for (const size of sizes) {
      expect(getBreedsBySize(size).length).toBeGreaterThanOrEqual(5);
    }
  });

  it('has valid multipliers, weight ranges, monotonic growth curves, and EN+TR tips for every breed', () => {
    for (const breed of BREEDS) {
      expect(breed.nameEN.trim().length).toBeGreaterThan(2);
      expect(breed.nameTR.trim().length).toBeGreaterThan(2);
      expect(breed.breedTipEN.trim().length).toBeGreaterThan(20);
      expect(breed.breedTipTR.trim().length).toBeGreaterThan(20);

      expect(breed.bladderMultiplier).toBeGreaterThanOrEqual(0.7);
      expect(breed.bladderMultiplier).toBeLessThanOrEqual(1.3);
      expect(breed.wakeWindowMultiplier).toBeGreaterThanOrEqual(0.8);
      expect(breed.wakeWindowMultiplier).toBeLessThanOrEqual(1.2);

      expect(breed.adultWeightRangeKg.min).toBeGreaterThan(0);
      expect(breed.adultWeightRangeKg.max).toBeGreaterThan(breed.adultWeightRangeKg.min);

      expect(breed.growthCurveByWeek.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i < breed.growthCurveByWeek.length; i++) {
        const pt = breed.growthCurveByWeek[i];
        expect(pt.maxKg).toBeGreaterThan(pt.minKg);
        if (i > 0) {
          const prev = breed.growthCurveByWeek[i - 1];
          expect(pt.week).toBeGreaterThan(prev.week);
          expect(pt.minKg).toBeGreaterThanOrEqual(prev.minKg);
          expect(pt.maxKg).toBeGreaterThanOrEqual(prev.maxKg);
        }
      }
    }
  });

  it('includes key international, Turkish, and mixed breeds', () => {
    const requiredIds = [
      'golden_retriever',
      'french_bulldog',
      'labrador_retriever',
      'german_shepherd',
      'toy_poodle',
      'pomeranian',
      'chihuahua',
      'dachshund',
      'pembroke_corgi',
      'siberian_husky',
      'kangal',
      'cane_corso',
      'mixed_small',
      'mixed_medium',
      'mixed_large',
    ];
    for (const id of requiredIds) {
      expect(getBreedById(id).id).toBe(id);
    }
  });

  it('supports bilingual & alias search including Turkish characters', () => {
    expect(searchBreeds('frenchie').some((b) => b.id === 'french_bulldog')).toBe(true);
    expect(searchBreeds('şİvava', 'tr').some((b) => b.id === 'chihuahua')).toBe(true);
    expect(searchBreeds('sivas kangali', 'tr').some((b) => b.id === 'kangal')).toBe(true);
    expect(searchBreeds('melez', 'tr').length).toBeGreaterThanOrEqual(3);

    const kangal = getBreedById('kangal');
    expect(getBreedDisplayName(kangal, 'en')).toContain('Kangal');
    expect(getBreedDisplayName(kangal, 'tr')).toContain('Kangal');

    // Unknown ID gracefully falls back to default breed
    expect(getBreedById('non_existent_breed').id).toBe('golden_retriever');
  });
});
