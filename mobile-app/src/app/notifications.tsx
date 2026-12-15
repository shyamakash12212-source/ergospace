import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'ergospace_notification_preferences';

export default function NotificationsScreen() {
  const [orderUpdates, setOrderUpdates] = useState(true);
  const [offers, setOffers] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPreferences() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const preferences = JSON.parse(saved);
          setOrderUpdates(preferences.orderUpdates ?? true);
          setOffers(preferences.offers ?? false);
        }
      } catch {
        Alert.alert('Error', 'Could not load notification preferences.');
      } finally {
        setLoading(false);
      }
    }

    loadPreferences();
  }, []);

  async function savePreferences(nextOrderUpdates: boolean, nextOffers: boolean) {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          orderUpdates: nextOrderUpdates,
          offers: nextOffers,
        }),
      );
    } catch {
      Alert.alert('Error', 'Could not save your preferences.');
    }
  }

  function updateOrderUpdates(value: boolean) {
    setOrderUpdates(value);
    void savePreferences(value, offers);
  }

  function updateOffers(value: boolean) {
    setOffers(value);
    void savePreferences(orderUpdates, value);
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2E7770" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.brand}>ErgoSpace</Text>
      <Text style={styles.title}>Notifications</Text>
      <Text style={styles.subtitle}>
        Choose which notification preferences you want to keep enabled.
      </Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.textArea}>
            <Text style={styles.heading}>Order Updates</Text>
            <Text style={styles.description}>
              Preference for order confirmation, shipping and delivery updates.
            </Text>
          </View>
          <Switch
            value={orderUpdates}
            onValueChange={updateOrderUpdates}
            trackColor={{ false: '#D5DEDA', true: '#2E7770' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.textArea}>
            <Text style={styles.heading}>Offers and Promotions</Text>
            <Text style={styles.description}>
              Preference for ErgoSpace offers and product announcements.
            </Text>
          </View>
          <Switch
            value={offers}
            onValueChange={updateOffers}
            trackColor={{ false: '#D5DEDA', true: '#2E7770' }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      <Text style={styles.note}>
        These settings are saved on this device. Push notifications are not
        currently connected.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  loading: {
    flex: 1,
    backgroundColor: '#F5FAF9',
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#123C3A',
    fontSize: 29,
    fontWeight: '800',
  },
  subtitle: {
    color: '#788782',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
    marginBottom: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    paddingHorizontal: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 19,
  },
  textArea: {
    flex: 1,
    paddingRight: 12,
  },
  heading: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  description: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#E7EDE9',
  },
  note: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 17,
  },
});
