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
import AsyncStorage from '@react-native-async-storage/async-storage';

type PaymentMethod = 'UPI' | 'Card' | 'COD';

const STORAGE_KEY = 'ergospace_preferred_payment';

const METHODS: { value: PaymentMethod; title: string; description: string }[] = [
  {
    value: 'UPI',
    title: 'UPI',
    description: 'Choose UPI during checkout.',
  },
  {
    value: 'Card',
    title: 'Credit / Debit Card',
    description: 'Choose card payment during checkout.',
  },
  {
    value: 'COD',
    title: 'Cash on Delivery',
    description: 'Pay when your order is delivered.',
  },
];

export default function SavedPaymentsScreen() {
  const [selected, setSelected] = useState<PaymentMethod>('UPI');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPreference() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'UPI' || saved === 'Card' || saved === 'COD') {
          setSelected(saved);
        }
      } catch {
        Alert.alert('Error', 'Could not load payment preference.');
      } finally {
        setLoading(false);
      }
    }

    loadPreference();
  }, []);

  async function chooseMethod(method: PaymentMethod) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, method);
      setSelected(method);
      Alert.alert('Preference saved', `${method} is your preferred payment option.`);
    } catch {
      Alert.alert('Error', 'Could not save your payment preference.');
    }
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
      <Text style={styles.title}>Saved Payments</Text>
      <Text style={styles.subtitle}>
        Select your preferred payment method for future reference.
      </Text>

      {METHODS.map(method => {
        const active = selected === method.value;

        return (
          <TouchableOpacity
            key={method.value}
            style={[styles.methodCard, active && styles.selectedCard]}
            onPress={() => chooseMethod(method.value)}
            activeOpacity={0.8}
          >
            <View style={styles.methodContent}>
              <Text style={styles.methodTitle}>{method.title}</Text>
              <Text style={styles.methodDescription}>{method.description}</Text>
            </View>

            <View style={[styles.radio, active && styles.radioSelected]}>
              {active ? <View style={styles.radioDot} /> : null}
            </View>
          </TouchableOpacity>
        );
      })}

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>Payment Security</Text>
        <Text style={styles.noticeText}>
          This page stores only your preferred payment option on this device.
          It does not save card numbers, CVV, UPI PINs or banking credentials.
          Payment processing is not connected here.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5FAF9' },
  loading: {
    flex: 1,
    backgroundColor: '#F5FAF9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: { padding: 22, paddingBottom: 40 },
  brand: {
    color: '#2E7770',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },
  title: { color: '#123C3A', fontSize: 28, fontWeight: '800' },
  subtitle: {
    color: '#788782',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },
  methodCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EDE9',
    borderRadius: 12,
    padding: 17,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedCard: {
    borderColor: '#2E7770',
    backgroundColor: '#F0F8F6',
  },
  methodContent: { flex: 1, paddingRight: 12 },
  methodTitle: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 5,
  },
  methodDescription: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 18,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#AAB8B2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: '#2E7770' },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#2E7770',
  },
  noticeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EDE9',
    borderRadius: 12,
    padding: 16,
    marginTop: 9,
  },
  noticeTitle: {
    color: '#123C3A',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 7,
  },
  noticeText: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 19,
  },
});
