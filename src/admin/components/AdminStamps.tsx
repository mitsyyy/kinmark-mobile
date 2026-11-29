import { AlertTriangle, CheckCircle2, Clock, ShieldBan, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import type { AccountStatus } from '@/types/auth';
import type { PetStatus } from '@/types/pet';

interface DossierStatusStampProps {
  status: PetStatus;
}

export function DossierStatusStamp({ status }: DossierStatusStampProps) {
  const isLost = status === 'lost';
  return (
    <View style={[styles.stamp, isLost ? styles.lostStamp : styles.safeStamp]}>
      {isLost ? (
        <AlertTriangle size={11} color={Palette.surface} strokeWidth={2.3} />
      ) : (
        <ShieldCheck size={11} color={Palette.ink} strokeWidth={2.3} />
      )}
      <Text style={[styles.stampText, isLost ? styles.lostText : styles.safeText]}>
        {isLost ? 'LOST' : 'SAFE'}
      </Text>
    </View>
  );
}

interface UserStatusStampProps {
  status: AccountStatus;
}

export function UserStatusStamp({ status }: UserStatusStampProps) {
  if (status === 'Suspended') {
    return (
      <View style={[styles.stamp, styles.suspendedStamp]}>
        <ShieldBan size={11} color={Palette.surface} strokeWidth={2.3} />
        <Text style={[styles.stampText, styles.lostText]}>SUSPENDED</Text>
      </View>
    );
  }

  if (status === 'Pending') {
    return (
      <View style={[styles.stamp, styles.pendingStamp]}>
        <Clock size={11} color={Palette.ink} strokeWidth={2.3} />
        <Text style={[styles.stampText, styles.safeText]}>PENDING</Text>
      </View>
    );
  }

  return (
    <View style={[styles.stamp, styles.verifiedStamp]}>
      <CheckCircle2 size={11} color={Palette.ink} strokeWidth={2.3} />
      <Text style={[styles.stampText, styles.safeText]}>VERIFIED</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.stamp,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  lostStamp: {
    backgroundColor: Palette.lost,
    borderColor: Palette.lost,
  },
  safeStamp: {
    backgroundColor: Palette.surface,
    borderColor: Palette.ink,
  },
  verifiedStamp: {
    backgroundColor: Palette.surface,
    borderColor: Palette.ink,
  },
  pendingStamp: {
    backgroundColor: Palette.warningBg,
    borderColor: Palette.brass,
  },
  suspendedStamp: {
    backgroundColor: Palette.lost,
    borderColor: Palette.lost,
  },
  stampText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  lostText: {
    color: Palette.surface,
  },
  safeText: {
    color: Palette.ink,
  },
});
