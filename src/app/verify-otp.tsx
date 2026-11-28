import { router } from 'expo-router';
import { AlertTriangle, ArrowLeft, Check, RefreshCw, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import {
  requestEmailVerificationCode,
  verifyEmailCodeAndCreateAccount,
} from '@/lib/authService';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyOtpScreen() {
  const { pendingSignup, setPendingSignup } = useAuth();
  const { showToast } = usePets();

  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!pendingSignup) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.replace('/login')}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Back to Sign Up">
            <ArrowLeft size={18} color={Palette.ink} strokeWidth={2.2} />
          </Pressable>
          <Text style={styles.headerTitle}>Verify Email</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.missingWrap}>
          <View style={styles.card}>
            <Text style={styles.heroTitle}>Signup Session Expired</Text>
            <Text style={styles.heroCopy}>
              Please re-enter your account details to receive a fresh 6-digit verification code.
            </Text>
            <Pressable
              onPress={() => router.replace('/login')}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <Text style={styles.primaryBtnText}>Return to Sign Up</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const handleVerify = async () => {
    const cleanCode = code.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setErrorMsg('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const profile = await verifyEmailCodeAndCreateAccount({
        ...pendingSignup,
        code: cleanCode,
      });
      setPendingSignup(null);
      showToast('Email Verified', `Welcome to Kinmark, ${profile.firstName}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setErrorMsg(null);
    setResending(true);
    try {
      await requestEmailVerificationCode({
        firstName: pendingSignup.firstName,
        lastName: pendingSignup.lastName,
        email: pendingSignup.email,
      });
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setCode('');
      showToast('New Code Sent', `Sent a fresh 6-digit code to ${pendingSignup.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Go back">
          <ArrowLeft size={18} color={Palette.ink} strokeWidth={2.2} />
        </Pressable>
        <Text style={styles.headerTitle}>Verify Email</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ToastBanner />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.heroCard}>
            <View style={styles.iconRow}>
              <View style={styles.iconBox}>
                <ShieldCheck size={20} color={Palette.goldOnDark} strokeWidth={2.2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.eyebrowText}>STEP 2 OF 2 · EMAIL VERIFICATION</Text>
                <Text style={styles.heroTitle}>Enter 6-Digit Code</Text>
              </View>
            </View>
            <Text style={styles.heroCopy}>
              We sent a 6-digit code to <Text style={styles.emailHighlight}>{pendingSignup.email}</Text>.
              Enter it below within 10 minutes to finish creating your account.
            </Text>
          </View>

          <View style={styles.card}>
            {errorMsg && (
              <View style={styles.errorBanner}>
                <AlertTriangle size={16} color={Palette.surface} strokeWidth={2.2} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>6-Digit Verification Code</Text>
              <TextInput
                value={code}
                onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                placeholderTextColor={Palette.inkMuted}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
                style={styles.otpInput}
                onSubmitEditing={handleVerify}
              />
            </View>

            <Pressable
              onPress={handleVerify}
              disabled={submitting || code.length !== 6}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || submitting || code.length !== 6) && styles.pressed,
              ]}>
              {submitting ? (
                <ActivityIndicator size="small" color={Palette.goldOnDark} />
              ) : (
                <Check size={17} color={Palette.goldOnDark} strokeWidth={2.5} />
              )}
              <Text style={styles.primaryBtnText}>
                {submitting ? 'Verifying Code...' : 'Verify & Create Account'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleResend}
              disabled={cooldown > 0 || resending || submitting}
              style={({ pressed }) => [
                styles.resendBtn,
                (cooldown > 0 || resending || pressed) && styles.pressed,
              ]}>
              {resending ? (
                <ActivityIndicator size="small" color={Palette.ink} />
              ) : (
                <RefreshCw size={15} color={Palette.ink} strokeWidth={2.2} />
              )}
              <Text style={styles.resendBtnText}>
                {resending
                  ? 'Sending New Code...'
                  : cooldown > 0
                    ? `Resend Code in ${cooldown}s`
                    : 'Resend Code'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  missingWrap: {
    padding: 14,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 14,
  },
  heroCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 10,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrowText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: Palette.brass,
  },
  heroTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 22,
    color: Palette.ink,
    marginTop: 2,
  },
  heroCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.inkMuted,
  },
  emailHighlight: {
    fontFamily: FontFamilies.sansBold,
    color: Palette.ink,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 14,
  },
  errorBanner: {
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.surface,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.ink,
  },
  otpInput: {
    minHeight: 58,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    fontFamily: FontFamilies.monoBold,
    fontSize: 28,
    letterSpacing: 10,
    color: Palette.lost,
  },
  primaryBtn: {
    minHeight: 48,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.goldOnDark,
  },
  resendBtn: {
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
  resendBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.ink,
  },
  pressed: {
    opacity: 0.78,
  },
});
