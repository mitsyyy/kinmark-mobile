import { Wrench } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';

interface FirebaseSetupCardProps {
  missingKeys: string[];
}

export function FirebaseSetupCard({ missingKeys }: FirebaseSetupCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconBox}>
          <Wrench size={18} color={Palette.goldOnDark} strokeWidth={2} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>FIREBASE SETUP REQUIRED</Text>
          <Text style={styles.title}>Connect Firestore to Begin</Text>
        </View>
      </View>

      <Text style={styles.copy}>
        Kinmark runs on a pure Firebase Firestore backend with zero local mock files. Copy{' '}
        <Text style={styles.code}>kinmark-mobile/.env.example</Text> to{' '}
        <Text style={styles.code}>kinmark-mobile/.env</Text>, fill in your Firebase Web App keys,
        and restart Expo with <Text style={styles.code}>npx expo start -c</Text>.
      </Text>

      <View style={styles.missingBox}>
        <Text style={styles.missingLabel}>MISSING ENVIRONMENT VARIABLES</Text>
        {missingKeys.map((key) => (
          <Text key={key} style={styles.missingItem}>
            • {key}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.lost,
  },
  title: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
    marginTop: 2,
  },
  copy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: Palette.inkMuted,
  },
  code: {
    fontFamily: FontFamilies.monoMedium,
    color: Palette.ink,
  },
  missingBox: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    gap: 4,
  },
  missingLabel: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Palette.inkMuted,
    marginBottom: 4,
  },
  missingItem: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.ink,
  },
});
