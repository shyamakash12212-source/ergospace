import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_ITEMS = {
  index: { label: 'Home', icon: 'home-outline' as const },
  explore: { label: 'Explore', icon: 'grid-outline' as const },
  compare: { label: 'Compare', icon: 'swap-horizontal-outline' as const },
  cart: { label: 'Cart', icon: 'cart-outline' as const },
  account: { label: 'Account', icon: 'person-outline' as const },
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#123C3A',
        tabBarInactiveTintColor: '#788782',
        tabBarStyle: {
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: Math.max(insets.bottom, 8),
          height: 68,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          borderRadius: 110,
          paddingTop: 5,
          paddingBottom: 5,
          elevation: 8,
          shadowColor: '#123C3A',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.10,
          shadowRadius: 10,
        },
        tabBarItemStyle: {
          height: 58,
          flex: 1,
          paddingHorizontal: 0,
        },
      }}
    >
      {Object.entries(TAB_ITEMS).map(([route, item]) => (
        <Tabs.Screen
          key={route}
          name={route}
          options={{
            title: item.label,
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.tabContent,
                  focused && styles.activeTabContent,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={21}
                  color={typeof color === 'string' ? color : '#788782'}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    { color },
                    focused && styles.activeTabLabel,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabContent: {
    width: 64,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 99,
    paddingHorizontal: 2,
    paddingVertical: 5,
  },
  activeTabContent: {
    backgroundColor: '#EEF2F0',
  },
  tabLabel: {
    width: 64,
    textAlign: 'center',
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 0,
  },
  activeTabLabel: {
    color: '#123C3A',
    fontWeight: '700',
  },
});
