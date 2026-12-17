import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '../../contexts/SettingsContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LightColors, DarkColors } from '../../constants/theme';

const tabConfig: Record<
  string,
  {
    label: string;
    focused: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    unfocused: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  }
> = {
  index: { label: 'Home', focused: 'home', unfocused: 'home-outline' },
  finance: { label: 'Finance', focused: 'wallet', unfocused: 'wallet-outline' },
  activities: { label: 'Aktifitas', focused: 'clipboard-list', unfocused: 'clipboard-list-outline' },
  wishlist: { label: 'Wishlist', focused: 'star', unfocused: 'star-outline' },
  profile: { label: 'Profil', focused: 'account', unfocused: 'account-outline' },
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { settings, resolvedTheme } = useSettings();
  const base = resolvedTheme === 'dark' ? DarkColors : LightColors;
  const activeColor = settings.tabColor || base.primary;
  const bg = base.surface;
  const border = base.surfaceBorder;
  const inactiveColor = base.textMuted;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        tabBarStyle: {
          backgroundColor: bg,
          borderTopWidth: 1,
          borderTopColor: border,
          elevation: 10,
          height: 60 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8) + 4,
          paddingTop: 6,
        },
        tabBarItemStyle: {
          borderRadius: 12,
          marginHorizontal: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}>
      {Object.entries(tabConfig).map(([name, cfg]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: cfg.label,
            tabBarIcon: ({ focused, color }) => (
              <MaterialCommunityIcons
                name={focused ? cfg.focused : cfg.unfocused}
                size={24}
                color={color || (focused ? activeColor : inactiveColor)}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
