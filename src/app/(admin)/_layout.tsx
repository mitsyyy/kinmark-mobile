import { Tabs } from 'expo-router';
import { FileText, LayoutGrid, User, Users } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminProvider, useAdmin } from '@/admin/AdminContext';
import { FlagDossierSheet } from '@/admin/components/FlagDossierSheet';
import { InspectDossierSheet } from '@/admin/components/InspectDossierSheet';
import { ManageOwnerSheet } from '@/admin/components/ManageOwnerSheet';
import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function AdminTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { pets } = usePets();
  const { owners } = useAdmin();

  const lostCount = pets.filter((p) => p.status === 'lost').length;
  const flaggedCount = pets.filter((p) => p.flagged).length;
  const pendingOwnersCount = owners.filter((u) => u.accountStatus === 'Pending').length;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const color = isFocused ? Palette.goldOnDark : Palette.inkMuted;
        const iconSize = 18;

        let badgeCount = 0;
        if (route.name === 'index') badgeCount = lostCount;
        else if (route.name === 'records') badgeCount = flaggedCount;
        else if (route.name === 'users') badgeCount = pendingOwnersCount;

        const renderIcon = () => {
          if (route.name === 'records') {
            return <FileText size={iconSize} color={color} strokeWidth={2} />;
          }
          if (route.name === 'users') {
            return <Users size={iconSize} color={color} strokeWidth={2} />;
          }
          if (route.name === 'profile') {
            return <User size={iconSize} color={color} strokeWidth={2} />;
          }
          return <LayoutGrid size={iconSize} color={color} strokeWidth={2} />;
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={label}
            onPress={onPress}
            style={[styles.tabItem, isFocused ? styles.tabItemActive : styles.tabItemInactive]}>
            {renderIcon()}
            <Text style={[styles.tabLabel, isFocused ? styles.tabLabelActive : styles.tabLabelIdle]}>
              {label}
            </Text>
            {badgeCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function AdminLayout() {
  return (
    <AdminProvider>
      <Tabs
        tabBar={(props) => <AdminTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: Palette.canvas },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Overview' }} />
        <Tabs.Screen name="records" options={{ title: 'Records' }} />
        <Tabs.Screen name="users" options={{ title: 'Users' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
      <InspectDossierSheet />
      <FlagDossierSheet />
      <ManageOwnerSheet />
    </AdminProvider>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    gap: 6,
  },
  tabItem: {
    flex: 1,
    minHeight: 50,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    position: 'relative',
  },
  tabItemActive: {
    backgroundColor: Palette.ink,
  },
  tabItemInactive: {
    backgroundColor: 'transparent',
  },
  tabLabel: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
  },
  tabLabelActive: {
    color: Palette.goldOnDark,
  },
  tabLabelIdle: {
    color: Palette.inkMuted,
  },
  badge: {
    position: 'absolute',
    top: 5,
    right: 10,
    minWidth: 17,
    height: 17,
    borderRadius: Radii.pill,
    backgroundColor: Palette.lost,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.surface,
  },
});
