import React, { useEffect, useMemo, useState } from 'react';
import {
  BREEDS,
  getBreedById,
  getBreedDisplayName,
  getBreedsBySpecies,
  searchBreeds,
  type BreedInfo,
  type PetSpecies,
  type SizeClass,
} from '@pawpulse/core';
import { Check, ChevronDown, Search, Sparkles } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

interface BreedSelectorProps {
  selectedBreedId: string;
  onSelect: (breed: BreedInfo) => void;
  species?: PetSpecies;
  compact?: boolean;
  showTip?: boolean;
}

const ALL_SIZE_OPTIONS: Array<{
  id: SizeClass | 'all';
  labelKey: 'common.allSizes' | `size.${SizeClass}`;
}> = [
  { id: 'all', labelKey: 'common.allSizes' },
  { id: 'toy', labelKey: 'size.toy' },
  { id: 'small', labelKey: 'size.small' },
  { id: 'medium', labelKey: 'size.medium' },
  { id: 'large', labelKey: 'size.large' },
  { id: 'giant', labelKey: 'size.giant' },
];

export const BreedSelector: React.FC<BreedSelectorProps> = ({
  selectedBreedId,
  onSelect,
  species,
  compact = false,
  showTip = false,
}) => {
  const { locale, tc, pick } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sizeFilter, setSizeFilter] = useState<SizeClass | 'all'>('all');

  useEffect(() => {
    setSizeFilter('all');
    setQuery('');
  }, [species]);

  const selectedBreed = useMemo(() => getBreedById(selectedBreedId), [selectedBreedId]);

  const speciesBreeds = useMemo(
    () => (species ? getBreedsBySpecies(species) : BREEDS),
    [species],
  );

  const availableSizeOptions = useMemo(() => {
    const present = new Set(speciesBreeds.map((b) => b.sizeClass));
    return ALL_SIZE_OPTIONS.filter((opt) => opt.id === 'all' || present.has(opt.id));
  }, [speciesBreeds]);

  const filteredBreeds = useMemo(() => {
    const base = query.trim() ? searchBreeds(query, locale, species) : speciesBreeds;
    if (sizeFilter === 'all') return base;
    return base.filter((b) => b.sizeClass === sizeFilter);
  }, [query, sizeFilter, locale, species, speciesBreeds]);

  const coatLabel = (coat: BreedInfo['coatType']) => {
    if (coat === 'short') return pick('Short coat', 'Kısa tüy');
    if (coat === 'medium') return pick('Medium coat', 'Orta tüy');
    if (coat === 'long') return pick('Long coat', 'Uzun tüy');
    return pick('Hairless', 'Tüysüz');
  };

  const searchPlaceholder =
    species === 'cat'
      ? pick(
          'Search Turkish Van, Tekir, British Shorthair, Maine Coon...',
          'Van Kedisi, Tekir, British Shorthair, Ankara Kedisi ara...',
        )
      : tc('onboarding.step4.searchPlaceholder');

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 rounded-2xl border border-pine/15 bg-paper px-4 py-3 text-left transition hover:border-pine/35 focus:outline-none focus:ring-2 focus:ring-pine/20"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm">{selectedBreed.species === 'cat' ? '🐱' : '🐶'}</span>
            <span className="font-semibold text-ink truncate">
              {getBreedDisplayName(selectedBreed, locale)}
            </span>
            <span className="shrink-0 rounded-full bg-sage px-2 py-0.5 text-[11px] font-semibold text-pine">
              {tc(`size.${selectedBreed.sizeClass}`)}
            </span>
          </div>
          {!compact && (
            <p className="mt-0.5 text-xs text-ink-muted">
              {pick('Adult', 'Yetişkin')}: {selectedBreed.adultWeightRangeKg.min}–
              {selectedBreed.adultWeightRangeKg.max} kg •{' '}
              {selectedBreed.species === 'cat'
                ? `${pick('Play goal', 'Oyun hedefi')} ~${selectedBreed.dailyExerciseMinutes}m • ${coatLabel(selectedBreed.coatType)}`
                : `${pick('Walk goal', 'Yürüyüş')} ~${selectedBreed.dailyExerciseMinutes}m • ${pick('Bladder', 'Mesane')} ×${selectedBreed.bladderMultiplier.toFixed(2)}`}
            </p>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-2 rounded-2xl border border-pine/15 bg-paper p-3 shadow-editorial">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-pine/15 bg-oatmeal/70 py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-pine focus:outline-none"
              autoFocus
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {availableSizeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSizeFilter(opt.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  sizeFilter === opt.id
                    ? 'bg-pine text-oatmeal'
                    : 'bg-parchment text-ink-muted hover:bg-sage/80 hover:text-pine'
                }`}
              >
                {tc(opt.labelKey)}
              </button>
            ))}
          </div>

          <div className="mt-2.5 max-h-60 overflow-y-auto divide-y divide-pine/5 pr-1">
            {filteredBreeds.length === 0 ? (
              <div className="py-6 text-center text-xs text-ink-muted">
                {pick(
                  'No breed matched your search. Try "Mixed" or another keyword.',
                  'Eşleşen ırk bulunamadı. "Melez" veya başka bir kelime deneyin.',
                )}
              </div>
            ) : (
              filteredBreeds.map((breed) => {
                const isSelected = breed.id === selectedBreed.id;
                return (
                  <button
                    key={breed.id}
                    type="button"
                    onClick={() => {
                      onSelect(breed);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 text-left rounded-xl transition ${
                      isSelected ? 'bg-sage/60' : 'hover:bg-oatmeal'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs">{breed.species === 'cat' ? '🐱' : '🐶'}</span>
                        <span className="text-sm font-semibold text-ink truncate">
                          {getBreedDisplayName(breed, locale)}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                          {tc(`size.${breed.sizeClass}`)}
                        </span>
                      </div>
                      <p className="text-[11px] text-ink-muted">
                        {breed.adultWeightRangeKg.min}–{breed.adultWeightRangeKg.max} kg •{' '}
                        {breed.species === 'cat'
                          ? `${breed.dailyExerciseMinutes}m ${pick('play/day', 'oyun/gün')} • ${coatLabel(breed.coatType)}`
                          : `${breed.dailyExerciseMinutes}m ${pick('walk/day', 'yürüyüş/gün')}`}
                      </p>
                    </div>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-pine" />}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-pine/10 pt-2 text-[11px] text-ink-subtle">
            <span>
              {speciesBreeds.length}{' '}
              {species === 'cat'
                ? pick('calibrated cat breeds', 'kalibreli kedi ırkı')
                : species === 'dog'
                  ? pick('calibrated dog breeds', 'kalibreli köpek ırkı')
                  : pick('calibrated dog & cat breeds', 'kalibreli köpek & kedi ırkı')}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-semibold text-pine hover:underline"
            >
              {pick('Close', 'Kapat')}
            </button>
          </div>
        </div>
      )}

      {showTip && (
        <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-sage-tint/80 border border-pine/10 px-3.5 py-2.5 text-xs text-pine">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
          <p className="leading-relaxed">
            <span className="font-semibold">{pick('Breed Insight:', 'Irk İpucu:')}</span>{' '}
            {locale === 'tr' ? selectedBreed.breedTipTR : selectedBreed.breedTipEN}
          </p>
        </div>
      )}
    </div>
  );
};
