import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  Customer,
  getCustomerProfile,
  removeCustomerToken,
} from '../services/api';

export default function AccountScreen() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const profile = await getCustomerProfile();
        setCustomer(profile);
      } catch {
        Alert.alert('Error', 'Could not load account details');
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleLogout() {
    await removeCustomerToken();
    setCustomer(null);
    Alert.alert('Logged out', 'You have logged out successfully.');
    router.replace('/login');
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7770" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.brand}>ErgoSpace</Text>
      <Text style={styles.title}>My Profile</Text>

      {customer ? (
        <>
          <View style={styles.profileCard}>
            <Text style={styles.sectionHeading}>Your registered account details</Text>

            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{customer.name}</Text>

            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.value}>+91 {customer.phone}</Text>

            <Text style={styles.profileNotice}>
              These are the details currently registered with your account.
              Profile editing is not available yet.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/orders')}
          >
            <Text style={styles.primaryButtonText}>View My Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.buttonText}>Logout</Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={styles.guestCard}>
          <Text style={styles.sectionHeading}>Welcome to ErgoSpace</Text>
          <Text style={styles.guestDescription}>
            Login to manage your account and view your orders.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.primaryButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.sectionTitle}>Account Settings</Text>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/notifications')}
      >
        <Text style={styles.linkTitle}>Notifications</Text>
        <Text style={styles.linkDescription}>
          Manage your notification preferences.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/saved-addresses')}
      >
        <Text style={styles.linkTitle}>Saved Addresses</Text>
        <Text style={styles.linkDescription}>
          Manage your delivery addresses.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/saved-payments')}
      >
        <Text style={styles.linkTitle}>Saved Payments</Text>
        <Text style={styles.linkDescription}>
          Manage your preferred payment method.
        </Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Help & Information</Text>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/faq')}
      >
        <Text style={styles.linkTitle}>Frequently Asked Questions</Text>
        <Text style={styles.linkDescription}>
          Find answers about orders, returns and products.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/contact')}
      >
        <Text style={styles.linkTitle}>Contact Support</Text>
        <Text style={styles.linkDescription}>
          Send an enquiry to the ErgoSpace team.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.linkCard}
        onPress={() => router.push('/about')}
      >
        <Text style={styles.linkTitle}>About ErgoSpace</Text>
        <Text style={styles.linkDescription}>
          Learn about our story, mission and values.
        </Text>
      </TouchableOpacity>

      <Text style={styles.footer}>
        © 2026 ErgoSpace. All rights reserved.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F5FAF9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    padding: 22,
    paddingBottom: 35,
  },
  brand: {
    color: '#2E7770',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },
  title: {
    fontSize: 29,
    fontWeight: '800',
    color: '#123C3A',
    marginBottom: 22,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E7EDE9',
  },
  profileNotice: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 16,
  },
  guestCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E7EDE9',
  },
  sectionHeading: {
    color: '#123C3A',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 9,
  },
  guestDescription: {
    color: '#586966',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 5,
  },
  label: {
    color: '#788782',
    fontSize: 13,
    marginTop: 12,
  },
  value: {
    color: '#123C3A',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 5,
  },
  primaryButton: {
    backgroundColor: '#123C3A',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 13,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: '#A94338',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 17,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    color: '#123C3A',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 13,
    marginBottom: 12,
  },
  linkCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EDE9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 11,
  },
  linkTitle: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 5,
  },
  linkDescription: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    color: '#788782',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 22,
  },
});
