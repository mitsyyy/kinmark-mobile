import { Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthBootstrapSkeleton } from '@/components/kinmark/Skeletons';
import { Palette } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PetsProvider } from '@/context/PetsContext';

SplashScreen.preventAutoHideAsync().catch(() => { });

const AUTH_SEGMENTS = new Set(['login', 'verify-otp']);

function RootNavigator() {
  const { firebaseUser, profile, authLoading, profileLoading, isConfigured } = useAuth();
  const segments = useSegments();

  // Route only once the session AND the user's role are fully resolved, so an admin is never
  // sent to (or briefly shown) the regular user's screens.
  const resolving = authLoading || profileLoading;

  useEffect(() => {
    if (!isConfigured || resolving) return;

    const currentSegment = segments[0] ?? '';
    const inAuthScreen = AUTH_SEGMENTS.has(currentSegment);
    const isAdmin = profile?.role === 'admin';

    if (!firebaseUser && !inAuthScreen) {
      router.replace('/login');
    } else if (firebaseUser && isAdmin && (inAuthScreen || currentSegment === '(tabs)')) {
      router.replace('/(admin)');
    } else if (firebaseUser && !isAdmin && (inAuthScreen || currentSegment === '(admin)')) {
      router.replace('/(tabs)');
    }
  }, [firebaseUser, profile?.role, resolving, isConfigured, segments]);

  if (resolving) {
    return <AuthBootstrapSkeleton />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.canvas },
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="verify-otp" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="pet/[id]" />
      <Stack.Screen name="pet-form" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PetsProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </PetsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
