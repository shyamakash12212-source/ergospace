import { Tabs } from 'expo-router';
import { Image, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import homeIcon from '../../../assets/images/tabIcons/home.png';
import exploreIcon from '../../../assets/images/tabIcons/explore.png';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2E7770',
        tabBarInactiveTintColor: '#788782',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E7EDE9',
          height: 64,
          paddingTop: 6,
          paddingBottom: 7,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <Image
              alt="Home"
              source={homeIcon}
              style={[styles.icon, { tintColor: color }]}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => (
            <Image
              alt="Explore"
              source={exploreIcon}
              style={[styles.icon, { tintColor: color }]}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="compare"
        options={{
          title: 'Compare',
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 22 }}>⇄</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: ({ color }) => (
            <Ionicons name="cart-outline" size={23} color={typeof color === "string" ? color : "#788782"} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color }) => (
            <Ionicons name="person-circle-outline" size={24} color={typeof color === "string" ? color : "#788782"} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 23,
    height: 23,
    resizeMode: 'contain',
  },
});
