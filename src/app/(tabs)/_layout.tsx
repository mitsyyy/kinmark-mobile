import { Tabs } from 'expo-router';
import { BookOpen, PlusCircle, QrCode } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TactileTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { pets } = usePets();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const lostCount = pets.filter((p) => p.status === 'lost').length;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];
        const baseLabel =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;
        const label = route.name === 'index' && isAdmin ? 'Admin' : baseLabel;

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

        const color = isFocused ? Palette.surface : Palette.inkMuted;
        const iconSize = 18;

        const renderIcon = () => {
          if (route.name === 'qr-studio') {
            return <QrCode size={iconSize} color={color} strokeWidth={2} />;
          }
          if (route.name === 'add') {
            return <PlusCircle size={iconSize} color={color} strokeWidth={2} />;
          }
          return <BookOpen size={iconSize} color={color} strokeWidth={2} />;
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
            {route.name === 'index' && lostCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{lostCount > 9 ? '9+' : lostCount}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TactileTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Palette.canvas },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Ledger' }} />
      <Tabs.Screen name="qr-studio" options={{ title: 'QR Studio' }} />
      <Tabs.Screen name="add" options={{ title: 'Add Dog' }} />
    </Tabs>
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
    color: Palette.surface,
  },
  tabLabelIdle: {
    color: Palette.inkMuted,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 18,
    minWidth: 17,
    height: 17,
    borderRadius: 999,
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
