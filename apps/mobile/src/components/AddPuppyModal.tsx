import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  calculateWeightPercentile,
  getBreedDisplayName,
  getBreedsBySpecies,
  getDefaultBreedId,
  searchBreeds,
  t,
  type Locale,
  type PetSpecies,
} from '@pawpulse/core';
import {
  CAT_AVATAR_OPTIONS,
  COLORS,
  DOG_AVATAR_OPTIONS,
  FONTS,
  RADII,
  SHADOWS,
} from '../theme/tokens';

interface AddPuppyModalProps {
  visible: boolean;
  onClose: () => void;
  locale: Locale;
  onAdd: (input: {
    species: PetSpecies;
    name: string;
    breedId: string;
    ageInWeeks: number;
    currentWeightKg: number;
    avatarEmoji: string;
    avatarColor: string;
  }) => void;
}

export const AddPuppyModal: React.FC<AddPuppyModalProps> = ({
  visible,
  onClose,
  locale,
  onAdd,
}) => {
  const isTR = locale === 'tr';
  const [species, setSpecies] = useState<PetSpecies>('cat');
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [breedId, setBreedId] = useState<string>('turkish_van');
  const [ageWeeks, setAgeWeeks] = useState(28);
  const [weightKg, setWeightKg] = useState(3.6);
  const [avatarIdx, setAvatarIdx] = useState(0);

  const avatarChoices = species === 'cat' ? CAT_AVATAR_OPTIONS : DOG_AVATAR_OPTIONS;

  const handleSpeciesChange = (next: PetSpecies) => {
    setSpecies(next);
    setQuery('');
    setAvatarIdx(0);
    const nextBreed = next === 'cat' ? 'turkish_van' : getDefaultBreedId('dog');
    const nextAge = next === 'cat' ? 28 : 16;
    setBreedId(nextBreed);
    setAgeWeeks(nextAge);
    const exp = calculateWeightPercentile(nextBreed, nextAge, 4);
    setWeightKg(Number(exp.expectedMidKg.toFixed(1)));
  };

  const filteredBreeds = useMemo(() => {
    const base = query.trim()
      ? searchBreeds(query, locale, species)
      : getBreedsBySpecies(species);
    return base.slice(0, 14);
  }, [query, locale, species]);

  const handleSubmit = () => {
    const chosen = avatarChoices[avatarIdx] ?? avatarChoices[0];
    onAdd({
      species,
      name:
        name.trim() ||
        (species === 'cat' ? (isTR ? 'Pamuk' : 'Luna') : isTR ? 'Tarçın' : 'Cooper'),
      breedId,
      ageInWeeks: ageWeeks,
      currentWeightKg: weightKg,
      avatarEmoji: chosen.emoji,
      avatarColor: chosen.color,
    });
    setName('');
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, SHADOWS.floating]}>
          <View style={styles.header}>
            <Text style={styles.title}>🐾 {t(locale, 'settings.addPet')}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
            {/* Species Switcher */}
            <View style={styles.speciesRow}>
              <Pressable
                onPress={() => handleSpeciesChange('dog')}
                style={[styles.speciesChip, species === 'dog' && styles.speciesChipDog]}
              >
                <Text
                  style={[styles.speciesChipText, species === 'dog' && { color: COLORS.oatmeal }]}
                >
                  🐶 {t(locale, 'species.dog')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleSpeciesChange('cat')}
                style={[styles.speciesChip, species === 'cat' && styles.speciesChipCat]}
              >
                <Text
                  style={[styles.speciesChipText, species === 'cat' && { color: COLORS.white }]}
                >
                  🐱 {t(locale, 'species.cat')}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.label}>
              {species === 'cat'
                ? isTR
                  ? 'Kedinin Adı'
                  : 'Cat Name'
                : isTR
                  ? 'Köpeğin Adı'
                  : 'Dog Name'}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={
                species === 'cat'
                  ? isTR
                    ? 'ör. Pamuk, Mırnav, Luna'
                    : 'e.g. Luna, Mochi'
                  : isTR
                    ? 'ör. Tarçın, Lokum'
                    : 'e.g. Cooper, Daisy'
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.input}
            />

            <Text style={styles.label}>{t(locale, 'onboarding.step3.avatarLabel')}</Text>
            <View style={styles.avatarRow}>
              {avatarChoices.map((opt, idx) => (
                <Pressable
                  key={opt.emoji}
                  onPress={() => setAvatarIdx(idx)}
                  style={[
                    styles.avatarChip,
                    avatarIdx === idx && {
                      borderColor: opt.color,
                      backgroundColor: COLORS.surface,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 22 }}>{opt.emoji}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>{t(locale, 'onboarding.step4.title')}</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={
                species === 'cat'
                  ? isTR
                    ? 'Van Kedisi, Tekir, British ara...'
                    : 'Search Turkish Van, Tekir, Ragdoll...'
                  : t(locale, 'onboarding.step4.searchPlaceholder')
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.input}
            />
            <View style={styles.breedChips}>
              {filteredBreeds.map((b) => {
                const selected = b.id === breedId;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => {
                      setBreedId(b.id);
                      const exp = calculateWeightPercentile(b.id, ageWeeks, weightKg);
                      setWeightKg(Number(exp.expectedMidKg.toFixed(1)));
                    }}
                    style={[styles.breedChip, selected && styles.breedChipActive]}
                  >
                    <Text style={[styles.breedChipText, selected && styles.breedChipTextActive]}>
                      {getBreedDisplayName(b, locale)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.stepperRow}>
              <View style={styles.stepperBox}>
                <Text style={styles.label}>{t(locale, 'onboarding.step5.ageLabel')}</Text>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setAgeWeeks((w) => Math.max(8, w - 2))}
                  >
                    <Text style={styles.stepBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.stepValue}>{ageWeeks}w</Text>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setAgeWeeks((w) => Math.min(260, w + 2))}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.stepperBox}>
                <Text style={styles.label}>{t(locale, 'onboarding.step5.weightLabel')}</Text>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setWeightKg((w) => Math.max(0.5, Number((w - 0.4).toFixed(1))))}
                  >
                    <Text style={styles.stepBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.stepValue}>{weightKg} kg</Text>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setWeightKg((w) => Math.min(75, Number((w + 0.4).toFixed(1))))}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </ScrollView>

          <Pressable style={styles.submitBtn} onPress={handleSubmit}>
            <Text style={styles.submitBtnText}>+ {t(locale, 'settings.addPet')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 26, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.oatmeal,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.oatmealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  speciesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  speciesChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  speciesChipDog: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  speciesChipCat: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracotta,
  },
  speciesChipText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  avatarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  avatarChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.oatmealDeep,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breedChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  breedChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  breedChipActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  breedChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  breedChipTextActive: {
    color: COLORS.oatmeal,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 14,
  },
  stepperBox: {
    flex: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.pine,
  },
  stepValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  submitBtn: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 14,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
