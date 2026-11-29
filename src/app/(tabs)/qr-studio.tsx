import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  Plus,
  QrCode,
  Share2,
  ShieldCheck,
  Tag,
} from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FirebaseSetupCard } from '@/components/kinmark/FirebaseSetupCard';
import { ProfileAvatarButton } from '@/components/kinmark/ProfileAvatarButton';
import { QrStudioSkeleton } from '@/components/kinmark/Skeletons';
import { StatusStamp } from '@/components/kinmark/StatusStamp';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { buildPetTagUrl, getWebBaseUrlInfo } from '@/lib/firebase';
import { updatePetStatus } from '@/lib/petsService';
import { shareQrTagPng, type QrSvgRef } from '@/lib/qrExport';

export default function QrStudioScreen() {
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const { pets, loading, isConfigured, missingKeys, showToast } = usePets();

  const [selectedOverride, setSelectedOverride] = useState<{
    forParam: string | undefined;
    id: string;
  } | null>(null);
  const [tagFinish, setTagFinish] = useState<'brass' | 'ivory'>('brass');
  const [exporting, setExporting] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const qrRef = useRef<QrSvgRef | null>(null);
  const domainInfo = useMemo(() => getWebBaseUrlInfo(), []);

  const selectedPetId =
    selectedOverride && selectedOverride.forParam === petId ? selectedOverride.id : (petId ?? '');

  const activePet = useMemo(() => {
    if (pets.length === 0) return null;
    return pets.find((p) => p.id === selectedPetId) ?? pets[0];
  }, [pets, selectedPetId]);

  const encodedUrl = useMemo(() => {
    if (!activePet) return '';
    return buildPetTagUrl(activePet.id);
  }, [activePet]);

  const handleShareQr = async () => {
    if (!activePet) return;
    setExporting(true);
    const result = await shareQrTagPng(qrRef.current, activePet.name, activePet.id);
    setExporting(false);

    if (result.ok) {
      showToast('QR Tag Exported', result.message);
    } else {
      showToast('Export Issue', result.message, 'error');
    }
  };

  const handleCopyUrl = async () => {
    if (!encodedUrl) return;
    await Clipboard.setStringAsync(encodedUrl);
    showToast('Link Copied', encodedUrl);
  };

  const handleOpenWebPreview = async () => {
    if (!encodedUrl) return;
    try {
      await WebBrowser.openBrowserAsync(encodedUrl);
    } catch {
      showToast('Could Not Open Browser', encodedUrl, 'error');
    }
  };

  const handleToggleStatus = async () => {
    if (!activePet) return;
    const nextStatus = activePet.status === 'lost' ? 'safe' : 'lost';
    setTogglingStatus(true);
    try {
      await updatePetStatus(activePet.id, nextStatus);
      showToast(
        nextStatus === 'lost' ? 'Marked LOST' : 'Marked SAFE',
        `Anyone scanning ${activePet.name}’s QR tag will see this update live.`
      );
    } catch (err) {
      showToast(
        'Status Update Failed',
        err instanceof Error ? err.message : 'Unable to update Firestore.',
        'error'
      );
    } finally {
      setTogglingStatus(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandMark}>
            <Tag size={15} color={Palette.surface} strokeWidth={2.2} />
          </View>
          <View>
            <Text style={styles.brandTitle}>Collar Tag Studio</Text>
          </View>
        </View>

        <ProfileAvatarButton />
      </View>

      <ToastBanner />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {!isConfigured ? (
          <FirebaseSetupCard missingKeys={missingKeys} />
        ) : (
          <>
            {/* NON-BLOCKING DOMAIN WARNING BANNER */}
            {domainInfo.needsDomainWarning && (
              <View style={styles.domainWarning}>
                <AlertTriangle size={16} color={Palette.ink} strokeWidth={2.2} />
                <View style={styles.flex}>
                  <Text style={styles.domainWarningTitle}>DEPLOYED DOMAIN REMINDER</Text>
                  <Text style={styles.domainWarningCopy}>{domainInfo.warningMessage}</Text>
                </View>
              </View>
            )}

            {loading ? (
              <QrStudioSkeleton />
            ) : !activePet ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconBox}>
                  <QrCode size={22} color={Palette.goldOnDark} strokeWidth={2} />
                </View>
                <Text style={styles.emptyTitle}>No Dogs Ready for Tagging</Text>
                <Text style={styles.emptyCopy}>
                  Register a dog first or populate sample dogs from the Ledger tab to generate a
                  printable HTTPS collar QR tag.
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/add')}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Plus size={16} color={Palette.surface} strokeWidth={2.2} />
                  <Text style={styles.primaryBtnText}>Register a Dog</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* DOG SELECTOR & FINISH ROW */}
                <View style={styles.studioControlsRow}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.selectorRow}
                    style={styles.flex}>
                    {pets.map((p) => {
                      const selected = p.id === activePet.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => setSelectedOverride({ forParam: petId, id: p.id })}
                          style={[
                            styles.selectorChip,
                            selected ? styles.selectorChipActive : styles.selectorChipIdle,
                          ]}>
                          <Text
                            style={[
                              styles.selectorChipText,
                              selected ? styles.selectorTextActive : styles.selectorTextIdle,
                            ]}>
                            {p.name} · {p.id.slice(0, 6).toUpperCase()}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.finishToggle}>
                    <Pressable
                      onPress={() => setTagFinish('brass')}
                      style={[
                        styles.finishOption,
                        tagFinish === 'brass' ? styles.finishBrassActive : styles.finishIdle,
                      ]}>
                      <Text
                        style={[
                          styles.finishText,
                          tagFinish === 'brass' ? styles.finishTextActive : styles.finishTextIdle,
                        ]}>
                        BRASS
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setTagFinish('ivory')}
                      style={[
                        styles.finishOption,
                        tagFinish === 'ivory' ? styles.finishIvoryActive : styles.finishIdle,
                      ]}>
                      <Text
                        style={[
                          styles.finishText,
                          tagFinish === 'ivory' ? styles.finishTextActive : styles.finishTextIdle,
                        ]}>
                        IVORY
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* PHYSICAL COLLAR TAG PREVIEW ARTIFACT */}
                <View style={styles.studioBackdrop}>
                  <View
                    style={[
                      styles.tagOuter,
                      tagFinish === 'brass' ? styles.tagOuterBrass : styles.tagOuterIvory,
                    ]}>
                    <View
                      style={[
                        styles.tagInner,
                        tagFinish === 'brass' ? styles.tagInnerBrass : styles.tagInnerIvory,
                      ]}>
                      {/* Collar Ring Cutout */}
                      <View style={styles.collarHole} />

                      <Text style={styles.tagHeaderCaption}>KINMARK COLLAR TAG</Text>

                      {/* DEDICATED DARK-MODE SAFE SOLID WHITE QR CARD */}
                      <View style={styles.qrWhiteCard}>
                        <QRCode
                          value={encodedUrl}
                          size={184}
                          color={Palette.qrFg}
                          backgroundColor={Palette.qrBg}
                          quietZone={16}
                          ecl="M"
                          getRef={(ref) => {
                            qrRef.current = ref as QrSvgRef | null;
                          }}
                        />
                      </View>

                      <View style={styles.tagIdentity}>
                        <Text style={styles.tagPetName}>{activePet.name.toUpperCase()}</Text>
                        <Text style={styles.tagPetCode}>
                          ID · {activePet.id.slice(0, 8).toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.tagFooterRule}>
                        <Text style={styles.tagScanCallout}>SCAN WITH PHONE CAMERA</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* PRIMARY SHARE / SAVE PNG CTA */}
                <Pressable
                  onPress={handleShareQr}
                  disabled={exporting}
                  style={({ pressed }) => [
                    styles.exportBtn,
                    (pressed || exporting) && styles.pressed,
                  ]}>
                  {exporting ? (
                    <ActivityIndicator size="small" color={Palette.goldOnDark} />
                  ) : (
                    <Share2 size={17} color={Palette.goldOnDark} strokeWidth={2.2} />
                  )}
                  <Text style={styles.exportBtnText}>
                    {exporting ? 'Preparing Dark-Mode Safe PNG...' : 'Share / Save Tag QR'}
                  </Text>
                </Pressable>

                {/* ENCODED HTTPS URL DETAILS */}
                <View style={styles.infoCard}>
                  <Text style={styles.microLabel}>ENCODED CAMERA / GOOGLE LENS URL</Text>
                  <View style={styles.urlBox}>
                    <Text style={styles.urlText} selectable>
                      {encodedUrl}
                    </Text>
                  </View>

                  <View style={styles.urlActionsRow}>
                    <Pressable
                      onPress={handleCopyUrl}
                      style={({ pressed }) => [styles.smallActionBtn, pressed && styles.pressed]}>
                      <Copy size={14} color={Palette.ink} strokeWidth={2} />
                      <Text style={styles.smallActionText}>Copy Link</Text>
                    </Pressable>

                    <Pressable
                      onPress={handleOpenWebPreview}
                      style={({ pressed }) => [styles.smallActionBtn, pressed && styles.pressed]}>
                      <ExternalLink size={14} color={Palette.ink} strokeWidth={2} />
                      <Text style={styles.smallActionText}>Open Web Card</Text>
                    </Pressable>
                  </View>
                </View>

                {/* LIVE WEB FINDER BEHAVIOR SUMMARY */}
                <View style={styles.infoCard}>
                  <View style={styles.liveHeaderRow}>
                    <View style={styles.flex}>
                      <Text style={styles.microLabel}>WHAT A FINDER SEES RIGHT NOW</Text>
                      <Text style={styles.liveSubTitle}>
                        {activePet.status === 'lost'
                          ? 'High-contrast LOST banner + Call & SMS buttons'
                          : activePet.hidePhoneWhenSafe
                            ? 'SAFE AT HOME banner + Privacy Shield (phone hidden)'
                            : 'SAFE AT HOME banner + Owner Call & SMS buttons'}
                      </Text>
                    </View>
                    <StatusStamp status={activePet.status} />
                  </View>

                  <Pressable
                    onPress={handleToggleStatus}
                    disabled={togglingStatus}
                    style={({ pressed }) => [
                      styles.liveToggleBtn,
                      activePet.status === 'lost'
                        ? styles.liveToggleToSafe
                        : styles.liveToggleToLost,
                      (pressed || togglingStatus) && styles.pressed,
                    ]}>
                    {togglingStatus ? (
                      <ActivityIndicator
                        size="small"
                        color={activePet.status === 'lost' ? Palette.ink : Palette.surface}
                      />
                    ) : activePet.status === 'lost' ? (
                      <ShieldCheck size={15} color={Palette.ink} strokeWidth={2.2} />
                    ) : (
                      <AlertTriangle size={15} color={Palette.surface} strokeWidth={2.2} />
                    )}
                    <Text
                      style={[
                        styles.liveToggleText,
                        activePet.status === 'lost'
                          ? styles.liveToggleTextSafe
                          : styles.liveToggleTextLost,
                      ]}>
                      {activePet.status === 'lost'
                        ? 'Switch to Safe at Home'
                        : 'Switch to Lost Alert'}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  flex: {
    flex: 1,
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
  finishToggle: {
    flexDirection: 'row',
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 3,
    gap: 3,
  },
  finishOption: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.stamp,
  },
  finishBrassActive: {
    backgroundColor: Palette.brass,
  },
  finishIvoryActive: {
    backgroundColor: Palette.ink,
  },
  finishIdle: {
    backgroundColor: 'transparent',
  },
  finishText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
  },
  finishTextActive: {
    color: Palette.surface,
  },
  finishTextIdle: {
    color: Palette.inkMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 14,
  },
  domainWarning: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderLeftWidth: 4,
    borderLeftColor: Palette.brass,
    borderRadius: Radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  domainWarningTitle: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Palette.ink,
    marginBottom: 2,
  },
  domainWarningCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.ink,
  },
  studioControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectorRow: {
    gap: 8,
    paddingRight: 8,
  },
  selectorChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    justifyContent: 'center',
  },
  selectorChipActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  selectorChipIdle: {
    backgroundColor: Palette.surface,
    borderColor: Palette.border,
  },
  selectorChipText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 11,
  },
  selectorTextActive: {
    color: Palette.goldOnDark,
  },
  selectorTextIdle: {
    color: Palette.ink,
  },
  studioBackdrop: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  tagOuter: {
    width: '100%',
    maxWidth: 288,
    borderRadius: Radii.tagOuter,
    borderWidth: 2,
    borderColor: Palette.ink,
    padding: 10,
  },
  tagOuterBrass: {
    backgroundColor: Palette.recessed,
  },
  tagOuterIvory: {
    backgroundColor: Palette.surface,
  },
  tagInner: {
    borderRadius: Radii.tagInner,
    borderWidth: 2,
    padding: 14,
    alignItems: 'center',
    gap: 10,
  },
  tagInnerBrass: {
    borderColor: Palette.brass,
  },
  tagInnerIvory: {
    borderColor: Palette.ink,
  },
  collarHole: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: Palette.canvas,
    borderWidth: 2,
    borderColor: Palette.ink,
  },
  tagHeaderCaption: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Palette.inkMuted,
  },
  qrWhiteCard: {
    backgroundColor: Palette.qrBg,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagIdentity: {
    alignItems: 'center',
    gap: 2,
  },
  tagPetName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 22,
    color: Palette.ink,
    textAlign: 'center',
  },
  tagPetCode: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 12,
    color: Palette.lost,
  },
  tagFooterRule: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 8,
    alignItems: 'center',
  },
  tagScanCallout: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.ink,
  },
  exportBtn: {
    minHeight: 50,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 16,
  },
  exportBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 15,
    color: Palette.goldOnDark,
  },
  infoCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  microLabel: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Palette.inkMuted,
  },
  urlBox: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
  },
  urlText: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 12,
    color: Palette.ink,
  },
  urlActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  smallActionBtn: {
    flex: 1,
    minHeight: TouchTargetMin,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  smallActionText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.ink,
  },
  liveHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  liveSubTitle: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.ink,
    marginTop: 4,
  },
  liveToggleBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  liveToggleToLost: {
    backgroundColor: Palette.lost,
  },
  liveToggleToSafe: {
    backgroundColor: Palette.recessed,
  },
  liveToggleText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
  },
  liveToggleTextLost: {
    color: Palette.surface,
  },
  liveToggleTextSafe: {
    color: Palette.ink,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
    textAlign: 'center',
  },
  emptyCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: TouchTargetMin,
    paddingHorizontal: 18,
    backgroundColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  primaryBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
