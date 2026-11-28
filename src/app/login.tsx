import { router } from 'expo-router';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  QrCode,
  Tag,
} from 'lucide-react-native';
import React, { useState } from 'react';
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
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FirebaseSetupCard } from '@/components/kinmark/FirebaseSetupCard';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { requestEmailVerificationCode, signInWithIdentifier } from '@/lib/authService';

type AuthMode = 'login' | 'register';

/** Prototype input: recessed sand field that lifts to ivory with an ink border on focus. */
function AuthInput(props: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={Palette.inkMuted}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[styles.input, focused && styles.inputFocused, props.style]}
    />
  );
}

function PasswordInput({
  value,
  onChangeText,
  placeholder,
  onSubmitEditing,
  autoComplete,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  onSubmitEditing?: () => void;
  autoComplete?: TextInputProps['autoComplete'];
}) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.passwordWrap, focused && styles.inputFocused]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Palette.inkMuted}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmitEditing}
        style={styles.passwordInput}
      />
      <Pressable
        onPress={() => setVisible((prev) => !prev)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        style={styles.eyeBtn}>
        {visible ? (
          <EyeOff size={16} color={Palette.inkMuted} strokeWidth={2} />
        ) : (
          <Eye size={16} color={Palette.inkMuted} strokeWidth={2} />
        )}
      </Pressable>
    </View>
  );
}

export default function LoginScreen() {
  const { isConfigured, missingKeys, setPendingSignup } = useAuth();
  const { showToast } = usePets();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthError(null);
  };

  // Navigation after a successful sign-in is owned by the root navigator (it waits for the
  // user's role to resolve), so these handlers never route manually.
  const handleLogin = async () => {
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setAuthError('Enter both your username or email address and password.');
      return;
    }

    setAuthError(null);
    setSubmitting(true);
    try {
      const profile = await signInWithIdentifier(cleanId, password);
      showToast(
        profile.role === 'admin' ? 'Signed In · Admin' : 'Signed In',
        `Welcome back, ${profile.firstName}.`
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanPhone = regPhone.trim();
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!cleanFirst || !cleanLast || !cleanPhone || !cleanEmail || !regPassword) {
      setAuthError('Complete your first name, last name, phone number, email address, and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthError(null);
    setSubmitting(true);
    try {
      await requestEmailVerificationCode({
        firstName: cleanFirst,
        lastName: cleanLast,
        email: cleanEmail,
      });
      setPendingSignup({
        firstName: cleanFirst,
        lastName: cleanLast,
        phone: cleanPhone,
        email: cleanEmail,
        password: regPassword,
      });
      showToast('Code Sent', `Sent a 6-digit verification code to ${cleanEmail}.`);
      router.push('/verify-otp');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLogin = authMode === 'login';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandMark}>
            <Tag size={15} color={Palette.surface} strokeWidth={2.2} />
          </View>
          <Text style={styles.brandTitle}>Kinmark</Text>
        </View>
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
          {!isConfigured ? (
            <FirebaseSetupCard missingKeys={missingKeys} />
          ) : (
            <>
              {/* EDITORIAL FIELD-GUIDE BRAND MASTHEAD */}
              <View style={styles.mastheadCard}>
                <View style={styles.mastheadTopRow}>
                  <View style={styles.eyebrowPill}>
                    <Text style={styles.eyebrowText}>PET TAG &amp; RECOVERY LEDGER</Text>
                  </View>
                  <Text style={styles.versionText}>QR-ID v2.6</Text>
                </View>

                <Text style={styles.mastheadTitle}>
                  {isLogin ? 'Sign in to your registry ledger.' : 'Issue your guardian account.'}
                </Text>
                <Text style={styles.mastheadCopy}>
                  {isLogin
                    ? 'One unified portal for Pet Owners managing QR collar tags and System Administrators overseeing recovery records.'
                    : 'Register as a Pet Owner to mint scannable QR collar tags. We will email a 6-digit code to verify your address.'}
                </Text>

                {/* MODE SEGMENTED TOGGLE: SIGN IN | CREATE ACCOUNT */}
                <View style={styles.segmented}>
                  <Pressable
                    onPress={() => switchMode('login')}
                    disabled={submitting}
                    style={[styles.segmentBtn, isLogin && styles.segmentBtnActive]}>
                    <Text style={[styles.segmentText, isLogin && styles.segmentTextActive]}>
                      Sign In
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => switchMode('register')}
                    disabled={submitting}
                    style={[styles.segmentBtn, !isLogin && styles.segmentBtnActive]}>
                    <Text style={[styles.segmentText, !isLogin && styles.segmentTextActive]}>
                      Create Account
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* UNIFIED LOGIN / REGISTRATION FORM CARD */}
              <View style={styles.formCard}>
                {authError && (
                  <View style={styles.errorBanner} accessibilityRole="alert">
                    <AlertTriangle size={16} color={Palette.surface} strokeWidth={2.2} />
                    <Text style={styles.errorText}>{authError}</Text>
                  </View>
                )}

                {isLogin ? (
                  <View style={styles.formStack}>
                    <View>
                      <Text style={styles.label}>Username or Email Address</Text>
                      <AuthInput
                        value={identifier}
                        onChangeText={setIdentifier}
                        placeholder="Enter username or email"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        keyboardType="email-address"
                      />
                    </View>

                    <View>
                      <Text style={styles.label}>Password</Text>
                      <PasswordInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Enter password"
                        autoComplete="current-password"
                        onSubmitEditing={handleLogin}
                      />
                    </View>

                    <Pressable
                      onPress={handleLogin}
                      disabled={submitting}
                      style={({ pressed }) => [
                        styles.signInBtn,
                        (pressed || submitting) && styles.pressed,
                      ]}>
                      {submitting ? (
                        <ActivityIndicator size="small" color={Palette.surface} />
                      ) : (
                        <Lock size={14} color={Palette.surface} strokeWidth={2.2} />
                      )}
                      <Text style={styles.signInBtnText}>
                        {submitting ? 'Signing In...' : 'Sign In to Registry'}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.formStack}>
                    <View style={styles.twoCol}>
                      <View style={styles.flex}>
                        <Text style={styles.label}>First Name *</Text>
                        <AuthInput
                          value={firstName}
                          onChangeText={setFirstName}
                          placeholder="e.g., Mateo"
                          autoCapitalize="words"
                        />
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.label}>Last Name *</Text>
                        <AuthInput
                          value={lastName}
                          onChangeText={setLastName}
                          placeholder="e.g., Alvarez"
                          autoCapitalize="words"
                        />
                      </View>
                    </View>

                    <View>
                      <Text style={styles.label}>Phone Number *</Text>
                      <AuthInput
                        value={regPhone}
                        onChangeText={setRegPhone}
                        placeholder="e.g., +1 (555) 234-8891"
                        keyboardType="phone-pad"
                        autoComplete="tel"
                      />
                    </View>

                    <View>
                      <Text style={styles.label}>Email Address *</Text>
                      <AuthInput
                        value={regEmail}
                        onChangeText={setRegEmail}
                        placeholder="you@example.org"
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                      />
                    </View>

                    <View>
                      <Text style={styles.label}>Create Password *</Text>
                      <PasswordInput
                        value={regPassword}
                        onChangeText={setRegPassword}
                        placeholder="Minimum 6 characters"
                        onSubmitEditing={handleRegister}
                      />
                    </View>

                    <Pressable
                      onPress={handleRegister}
                      disabled={submitting}
                      style={({ pressed }) => [
                        styles.registerBtn,
                        (pressed || submitting) && styles.pressed,
                      ]}>
                      {submitting ? (
                        <ActivityIndicator size="small" color={Palette.goldOnDark} />
                      ) : (
                        <Mail size={14} color={Palette.goldOnDark} strokeWidth={2.2} />
                      )}
                      <Text style={styles.registerBtnText}>
                        {submitting ? 'Sending 6-Digit Code...' : 'Send Verification Code'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>

              {/* FINDER INFO CARD (prototype's guest-finder entry; finders use the web portal) */}
              <View style={styles.finderCard}>
                <View style={styles.finderIconBox}>
                  <QrCode size={16} color={Palette.lost} strokeWidth={2.2} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.finderTitle}>
                    Found a pet outdoors or scanning a physical collar tag?
                  </Text>
                  <Text style={styles.finderCopy}>
                    No account needed — open your phone camera and scan the QR tag to view the
                    recovery card.
                  </Text>
                </View>
              </View>
            </>
          )}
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
    fontSize: 19,
    color: Palette.ink,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  mastheadCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 10,
  },
  mastheadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrowPill: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  eyebrowText: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  versionText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.brass,
  },
  mastheadTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 26,
    lineHeight: 29,
    color: Palette.ink,
  },
  mastheadCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 19,
    color: Palette.inkMuted,
  },
  segmented: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Palette.ink,
  },
  segmentText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  segmentTextActive: {
    color: Palette.surface,
  },
  formCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 14,
  },
  formStack: {
    gap: 12,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  errorBanner: {
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.surface,
  },
  label: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.ink,
    marginBottom: 4,
  },
  input: {
    minHeight: 44,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.ink,
  },
  inputFocused: {
    borderColor: Palette.ink,
    backgroundColor: Palette.surface,
  },
  passwordWrap: {
    minHeight: 44,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 8,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.ink,
  },
  eyeBtn: {
    padding: 6,
  },
  signInBtn: {
    minHeight: 46,
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signInBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 12,
    color: Palette.surface,
  },
  registerBtn: {
    minHeight: 46,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  registerBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 12,
    color: Palette.goldOnDark,
  },
  finderCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  finderIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finderTitle: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 16,
    color: Palette.ink,
  },
  finderCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.8,
  },
});
