import { router } from 'expo-router';
import { Tag } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FirebaseSetupCard } from '@/components/kinmark/FirebaseSetupCard';
import { PetForm } from '@/components/kinmark/PetForm';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';

export default function AddDogScreen() {
  const { firebaseUser, profile } = useAuth();
  const { isConfigured, missingKeys } = usePets();
  const formResetKey = `${firebaseUser?.uid ?? 'anon'}-${profile?.firstName ?? ''}-${profile?.lastName ?? ''}-${profile?.phone ?? ''}`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandMark}>
            <Tag size={15} color={Palette.surface} strokeWidth={2.2} />
          </View>
          <Text style={styles.brandTitle}>Register Dog</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>NEW TAG</Text>
        </View>
      </View>

      <ToastBanner />

      {!isConfigured ? (
        <View style={styles.setupWrap}>
          <FirebaseSetupCard missingKeys={missingKeys} />
        </View>
      ) : (
        <PetForm
          key={formResetKey}
          mode="create"
          onSuccess={(newPetId) => {
            router.push({ pathname: '/(tabs)/qr-studio', params: { petId: newPetId } });
          }}
        />
      )}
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
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Palette.brass,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
  },
  badge: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.inkMuted,
  },
  setupWrap: {
    padding: 14,
  },
});
