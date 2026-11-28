import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PetForm } from '@/components/kinmark/PetForm';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';

export default function PetFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { pets } = usePets();

  const existingPet = useMemo(
    () => (id ? pets.find((p) => p.id === id) ?? null : null),
    [id, pets]
  );

  const isEdit = Boolean(existingPet);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Go back">
          <ArrowLeft size={18} color={Palette.ink} strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {isEdit ? `Edit ${existingPet?.name}` : 'Register Dog'}
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ToastBanner />

      <PetForm
        key={existingPet?.id ?? 'new'}
        mode={isEdit ? 'edit' : 'create'}
        initialPet={existingPet}
        onCancel={() => router.back()}
        onSuccess={(savedId) => {
          if (isEdit) {
            router.back();
          } else {
            router.replace({ pathname: '/(tabs)/qr-studio', params: { petId: savedId } });
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  header: {
    height: 54,
    backgroundColor: Palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
  },
  headerSpacer: {
    width: 38,
  },
  pressed: {
    opacity: 0.8,
  },
});
