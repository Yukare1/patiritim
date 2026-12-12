import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { t, type CarePassportData, type Locale, type PuppyProfile } from '@pawpulse/core';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

interface CarePassportModalProps {
  visible: boolean;
  onClose: () => void;
  passport: CarePassportData;
  puppy: PuppyProfile;
  locale: Locale;
  onSaveDetails: (patch: Partial<PuppyProfile>) => void;
  onToast: (msg: string) => void;
}

export const CarePassportModal: React.FC<CarePassportModalProps> = ({
  visible,
  onClose,
  passport,
  puppy,
  locale,
  onSaveDetails,
  onToast,
}) => {
  const isTR = locale === 'tr';
  const [vetName, setVetName] = useState(puppy.vetName ?? '');
  const [vetPhone, setVetPhone] = useState(puppy.vetPhone ?? '');
  const [microchipId, setMicrochipId] = useState(puppy.microchipId ?? '');
  const [allergies, setAllergies] = useState(puppy.allergies ?? '');
  const [foodBrand, setFoodBrand] = useState(puppy.foodBrand ?? '');

  const shareText = isTR ? passport.shareTextTR : passport.shareTextEN;

  const handleSave = () => {
    onSaveDetails({
      vetName: vetName.trim() || undefined,
      vetPhone: vetPhone.trim() || undefined,
      microchipId: microchipId.trim() || undefined,
      allergies: allergies.trim() || undefined,
      foodBrand: foodBrand.trim() || undefined,
    });
    onToast(isTR ? '✅ Pasaport bilgileri kaydedildi' : '✅ Care Passport updated');
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(shareText);
    onToast(t(locale, 'common.copied'));
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: shareText });
    } catch {
      await handleCopy();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, SHADOWS.floating]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>🪪 {t(locale, 'health.passportTitle')}</Text>
              <Text style={styles.subtitle}>{t(locale, 'health.passportSubtitle')}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeChip}>
              <Text style={styles.closeChipText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
            {/* Formatted Ready-to-Share Passport Preview */}
            <View style={styles.previewCard}>
              <Text style={styles.previewText}>{shareText}</Text>
            </View>

            {/* Quick Editable Clinic & Sitter Fields */}
            <Text style={styles.sectionLabel}>
              {isTR ? 'Klinik & Bakıcı Detaylarını Düzenle' : 'Edit Vet & Sitter Details'}
            </Text>
            <TextInput
              value={foodBrand}
              onChangeText={setFoodBrand}
              placeholder={isTR ? 'Mama markası' : 'Food brand (e.g. Purina Pro Plan)'}
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.input}
            />
            <TextInput
              value={allergies}
              onChangeText={setAllergies}
              placeholder={isTR ? 'Alerji / özel notlar' : 'Allergies or special notes'}
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.input}
            />
            <TextInput
              value={microchipId}
              onChangeText={setMicrochipId}
              placeholder={isTR ? 'Mikroçip numarası' : 'Microchip ID'}
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.input}
            />
            <View style={styles.twoCol}>
              <TextInput
                value={vetName}
                onChangeText={setVetName}
                placeholder={isTR ? 'Veteriner kliniği' : 'Vet clinic name'}
                placeholderTextColor={COLORS.inkSubtle}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={vetPhone}
                onChangeText={setVetPhone}
                placeholder={isTR ? 'Telefon' : 'Vet phone'}
                placeholderTextColor={COLORS.inkSubtle}
                style={[styles.input, { flex: 1 }]}
              />
            </View>

            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>💾 {t(locale, 'common.save')}</Text>
            </Pressable>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable style={styles.copyBtn} onPress={handleCopy}>
              <Text style={styles.copyBtnText}>📋 {t(locale, 'health.copyPassport')}</Text>
            </Pressable>
            <Pressable style={styles.shareBtn} onPress={handleShare}>
              <Text style={styles.shareBtnText}>📤 {t(locale, 'common.share')}</Text>
            </Pressable>
          </View>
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
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  closeChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.oatmealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeChipText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  previewText: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.ink,
    fontFamily: FONTS.mono,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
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
    marginBottom: 8,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  saveBtn: {
    backgroundColor: COLORS.sage,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnText: {
    color: COLORS.pine,
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  copyBtn: {
    flex: 2,
    backgroundColor: COLORS.pine,
    paddingVertical: 13,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  copyBtnText: {
    color: COLORS.oatmeal,
    fontWeight: '800',
    fontSize: 14,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: COLORS.terracotta,
    paddingVertical: 13,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  shareBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 14,
  },
});
