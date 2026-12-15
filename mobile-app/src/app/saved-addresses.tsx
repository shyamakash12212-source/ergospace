import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SavedAddress = {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

const STORAGE_KEY = 'ergospace_saved_addresses';

export default function SavedAddressesScreen() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  useEffect(() => {
    async function loadAddresses() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setAddresses(JSON.parse(saved));
      } catch {
        Alert.alert('Error', 'Could not load saved addresses.');
      } finally {
        setLoading(false);
      }
    }
    loadAddresses();
  }, []);

  async function persistAddresses(next: SavedAddress[]) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setAddresses(next);
    } catch {
      Alert.alert('Error', 'Could not save address.');
    }
  }

  async function addAddress() {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanCity = city.trim();
    const cleanState = state.trim();
    const cleanPincode = pincode.trim();

    if (
      !cleanName || !cleanPhone || !cleanAddress ||
      !cleanCity || !cleanState || !cleanPincode
    ) {
      Alert.alert('Missing details', 'Please complete all address fields.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      Alert.alert('Invalid phone number', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!/^\d{6}$/.test(cleanPincode)) {
      Alert.alert('Invalid pincode', 'Enter a valid 6-digit pincode.');
      return;
    }

    const next = [
      ...addresses,
      {
        id: `${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPincode,
      },
    ];

    await persistAddresses(next);
    setName('');
    setPhone('');
    setAddress('');
    setCity('');
    setState('');
    setPincode('');
    Alert.alert('Saved', 'Your address has been saved on this device.');
  }

  function deleteAddress(id: string) {
    Alert.alert('Delete address', 'Are you sure you want to delete this address?', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void persistAddresses(addresses.filter(item => item.id !== id));
        },
      },
    ]);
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
      <Text style={styles.title}>Saved Addresses</Text>
      <Text style={styles.subtitle}>
        Add and manage your delivery addresses.
      </Text>

      {addresses.map(item => (
        <View key={item.id} style={styles.savedCard}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.detail}>{item.phone}</Text>
          <Text style={styles.detail}>{item.address}</Text>
          <Text style={styles.detail}>
            {item.city}, {item.state} - {item.pincode}
          </Text>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteAddress(item.id)}
          >
            <Text style={styles.deleteText}>Delete Address</Text>
          </TouchableOpacity>
        </View>
      ))}

      {addresses.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No saved addresses yet.</Text>
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Add New Address</Text>

        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor="#899590"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="10-digit Phone Number"
          placeholderTextColor="#899590"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="House / Street / Area"
          placeholderTextColor="#899590"
          multiline
          value={address}
          onChangeText={setAddress}
        />
        <TextInput
          style={styles.input}
          placeholder="City"
          placeholderTextColor="#899590"
          value={city}
          onChangeText={setCity}
        />
        <TextInput
          style={styles.input}
          placeholder="State"
          placeholderTextColor="#899590"
          value={state}
          onChangeText={setState}
        />
        <TextInput
          style={styles.input}
          placeholder="6-digit Pincode"
          placeholderTextColor="#899590"
          keyboardType="number-pad"
          maxLength={6}
          value={pincode}
          onChangeText={setPincode}
        />

        <TouchableOpacity style={styles.saveButton} onPress={addAddress}>
          <Text style={styles.saveButtonText}>Save Address</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.note}>
        Saved addresses are stored locally on this device. They are not yet
        synced with your online account or checkout.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5FAF9' },
  loading: {
    flex: 1,
    backgroundColor: '#F5FAF9',
    justifyContent: 'center',
    alignItems: 'center',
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
    marginBottom: 19,
  },
  savedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    padding: 17,
    marginBottom: 12,
  },
  name: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },
  detail: {
    color: '#586966',
    fontSize: 13,
    lineHeight: 20,
  },
  deleteButton: { alignSelf: 'flex-start', marginTop: 12 },
  deleteText: { color: '#A94338', fontSize: 13, fontWeight: '700' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    marginBottom: 16,
  },
  emptyText: { color: '#788782', fontSize: 13 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    padding: 17,
    marginTop: 5,
  },
  formTitle: {
    color: '#123C3A',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },
  input: {
    backgroundColor: '#F8FBFA',
    borderWidth: 1,
    borderColor: '#E7EDE9',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: '#123C3A',
    fontSize: 14,
    marginBottom: 11,
  },
  multiline: { minHeight: 75, textAlignVertical: 'top' },
  saveButton: {
    backgroundColor: '#123C3A',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  note: {
    color: '#788782',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 15,
  },
});
