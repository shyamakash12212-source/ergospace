import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { CartItem, useCart } from '../context/CartContext';
import {
  createCustomerOrder,
  getCustomerProfile,
  getCustomerToken,
} from '../services/api';

type PaymentMethod = 'UPI' | 'Card' | 'COD';

type SavedAddress = {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

export default function CheckoutScreen() {
  const router = useRouter();
  const { cartItems, cartTotal, clearCart } = useCart();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingLogin, setIsCheckingLogin] = useState(true);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [orderId, setOrderId] = useState('');
  const [orderedItems, setOrderedItems] = useState<CartItem[]>([]);
  const [orderedName, setOrderedName] = useState('');
  const [orderedEmail, setOrderedEmail] = useState('');
  const [orderedPhone, setOrderedPhone] = useState('');
  const [orderedAddress, setOrderedAddress] = useState('');
  const [orderedSubtotal, setOrderedSubtotal] = useState(0);
  const [orderedShipping, setOrderedShipping] = useState(0);
  const [orderedPayment, setOrderedPayment] = useState<PaymentMethod>('UPI');

  const shippingCharge = cartTotal >= 2000 || cartTotal === 0 ? 0 : 100;
  const grandTotal = cartTotal + shippingCharge;
  const amountForFreeShipping = Math.max(0, 2000 - cartTotal);

  useEffect(() => {
    async function loadCustomer() {
      try {
        const [profile, token] = await Promise.all([
          getCustomerProfile(),
          getCustomerToken(),
        ]);

        if (profile && token) {
          setName(profile.name);
          setPhone(profile.phone);
          setIsLoggedIn(true);
        } else {
          router.replace({
            pathname: '/login',
            params: { returnTo: 'checkout' },
          });
        }
      } catch (error) {
        console.error('Could not load customer profile:', error);
        router.replace({
          pathname: '/login',
          params: { returnTo: 'checkout' },
        });
      } finally {
        setIsCheckingLogin(false);
      }
    }

    loadCustomer();
  }, [router]);

  useEffect(() => {
    async function loadSavedPreferences() {
      try {
        const [addressesValue, paymentValue] = await Promise.all([
          AsyncStorage.getItem('ergospace_saved_addresses'),
          AsyncStorage.getItem('ergospace_preferred_payment'),
        ]);

        if (addressesValue) {
          const parsed = JSON.parse(addressesValue);
          if (Array.isArray(parsed)) {
            setSavedAddresses(parsed);
          }
        }

        if (
          paymentValue === 'UPI' ||
          paymentValue === 'Card' ||
          paymentValue === 'COD'
        ) {
          setPaymentMethod(paymentValue);
        }
      } catch (error) {
        console.error('Could not load saved checkout preferences:', error);
      }
    }

    loadSavedPreferences();
  }, []);

  function selectSavedAddress(item: SavedAddress) {
    setSelectedAddressId(item.id);
    setName(item.name);
    setPhone(item.phone);
    setAddress(item.address);
    setCity(item.city);
    setState(item.state);
    setPincode(item.pincode);
  }

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;

    if (!isLoggedIn) {
      router.replace({
        pathname: '/login',
        params: { returnTo: 'checkout' },
      });
      return;
    }

    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add products before checkout.');
      router.replace('/cart');
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanCity = city.trim();
    const cleanState = state.trim();
    const cleanPincode = pincode.trim();

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanPhone ||
      !cleanAddress ||
      !cleanCity ||
      !cleanState ||
      !cleanPincode
    ) {
      Alert.alert('Missing Details', 'Please complete all delivery fields.');
      return;
    }

    if (cleanName.length < 2 || cleanName.length > 80) {
      Alert.alert('Invalid Name', 'Please enter a name between 2 and 80 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit phone number.');
      return;
    }

    if (!/^\d{6}$/.test(cleanPincode)) {
      Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode.');
      return;
    }

    if (cleanAddress.length < 3 || cleanCity.length < 2 || cleanState.length < 2) {
      Alert.alert('Invalid Address', 'Please check your address, city and state.');
      return;
    }

    setIsSubmitting(true);

    try {
      const itemsSnapshot = cartItems.map((item) => ({
        ...item,
        product: { ...item.product },
      }));

      const items = cartItems.map((item) => ({
        productId: item.product._id,
        quantity: item.quantity,
      }));

      const fullAddress = [
        cleanAddress,
        cleanCity,
        cleanState,
        cleanPincode,
      ].join(', ');

      const result = await createCustomerOrder({
        address: fullAddress,
        items,
      });

      setOrderedItems(itemsSnapshot);
      setOrderedSubtotal(result.order.totalAmount);
      setOrderedShipping(shippingCharge);
      setOrderId(result.order._id);
      setOrderedName(cleanName);
      setOrderedEmail(cleanEmail);
      setOrderedPhone(cleanPhone);
      setOrderedAddress(fullAddress);
      setOrderedPayment(paymentMethod);

      clearCart();
      setOrderPlaced(true);
    } catch (error) {
      console.error('Place order error:', error);
      Alert.alert(
        'Order Failed',
        error instanceof Error
          ? error.message
          : 'Unable to place your order. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingLogin) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Checking customer login...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (orderPlaced) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.successContent}>
          <View style={styles.successIcon}>
            <Text style={styles.checkMark}>✓</Text>
          </View>

          <Text style={styles.successTitle}>Order Confirmed!</Text>
          <Text style={styles.successSubtitle}>
            Your order has been successfully saved.
          </Text>

          <View style={styles.orderCard}>
            <Text style={styles.orderLabel}>ORDER ID</Text>
            <Text style={styles.orderId}>{orderId}</Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Delivery Details</Text>
            <Text style={styles.detailText}>{orderedName}</Text>
            <Text style={styles.detailText}>{orderedEmail}</Text>
            <Text style={styles.detailText}>{orderedPhone}</Text>
            <Text style={styles.detailText}>{orderedAddress}</Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Order Summary</Text>

            {orderedItems.map((item) => (
              <View key={item.product._id} style={styles.summaryRow}>
                <Text style={styles.productName}>
                  {item.product.name} × {item.quantity}
                </Text>
                <Text style={styles.price}>
                  ₹{item.product.price * item.quantity}
                </Text>
              </View>
            ))}

            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Product Subtotal</Text>
              <Text style={styles.price}>₹{orderedSubtotal}</Text>
            </View>

            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Estimated Shipping</Text>
              <Text style={styles.price}>
                {orderedShipping === 0 ? 'FREE' : `₹${orderedShipping}`}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Estimated Total</Text>
              <Text style={styles.totalAmount}>
                ₹{orderedSubtotal + orderedShipping}
              </Text>
            </View>

            <Text style={styles.paymentInfo}>
              Selected payment option: {orderedPayment}
            </Text>
          </View>

          <Text style={styles.demoNotice}>
            Payment selection is for display only. No online payment has been
            processed. Shipping and payment selections are not separately
            stored in your order record.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.replace('/orders')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>View My Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.replace('/(tabs)')}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonText}>Continue Shopping</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back to Cart</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Checkout</Text>
          <Text style={styles.subtitle}>Delivery Information</Text>

          <Text style={styles.loginNotice}>
            Logged-in customer details loaded automatically. Email is entered
            separately because it is not currently part of the customer profile.
          </Text>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            value={name}
            onChangeText={setName}
            maxLength={80}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            maxLength={254}
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="10-digit phone number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={10}
          />

          {savedAddresses.length > 0 && (
            <View style={styles.savedAddressesSection}>
              <Text style={styles.sectionTitle}>Choose a Saved Address</Text>
              {savedAddresses.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.savedAddressOption,
                    selectedAddressId === item.id && styles.savedAddressSelected,
                  ]}
                  onPress={() => selectSavedAddress(item)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.savedAddressName}>{item.name}</Text>
                  <Text style={styles.savedAddressText}>{item.phone}</Text>
                  <Text style={styles.savedAddressText}>{item.address}</Text>
                  <Text style={styles.savedAddressText}>
                    {item.city}, {item.state} - {item.pincode}
                  </Text>
                  <Text style={styles.savedAddressAction}>
                    {selectedAddressId === item.id ? 'Selected' : 'Use this address'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Street Address</Text>
          <TextInput
            style={[styles.input, styles.addressInput]}
            placeholder="House number, street, area"
            value={address}
            onChangeText={setAddress}
            multiline
            maxLength={300}
          />

          <Text style={styles.label}>City</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your city"
            value={city}
            onChangeText={setCity}
            maxLength={80}
          />

          <Text style={styles.label}>State</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your state"
            value={state}
            onChangeText={setState}
            maxLength={80}
          />

          <Text style={styles.label}>Pincode</Text>
          <TextInput
            style={styles.input}
            placeholder="6-digit pincode"
            value={pincode}
            onChangeText={setPincode}
            keyboardType="number-pad"
            maxLength={6}
          />

          <Text style={styles.sectionTitle}>Payment Method</Text>
          <Text style={styles.smallNote}>
            Choose a display option. Payment processing is not connected yet.
          </Text>

          {(['UPI', 'Card', 'COD'] as PaymentMethod[]).map((method) => (
            <TouchableOpacity
              key={method}
              style={[
                styles.paymentOption,
                paymentMethod === method && styles.paymentOptionSelected,
              ]}
              onPress={() => setPaymentMethod(method)}
              activeOpacity={0.8}
            >
              <View style={styles.paymentRadio}>
                {paymentMethod === method && <View style={styles.paymentRadioInner} />}
              </View>
              <Text style={styles.paymentText}>
                {method === 'COD' ? 'Cash on Delivery (Demo)' : `${method} (Demo)`}
              </Text>
            </TouchableOpacity>
          ))}

          {paymentMethod === 'UPI' && (
            <View style={{ marginBottom: 12 }}>
              <Text style={styles.label}>UPI ID (Demo)</Text>
              <TextInput
                style={styles.input}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="name@bank (demo)"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />
              <Text style={styles.smallNote}>
                Demo field only. No real payment is processed or UPI ID stored.
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Order Summary</Text>

          {cartItems.map((item) => (
            <View key={item.product._id} style={styles.summaryRow}>
              <Text style={styles.productName}>
                {item.product.name} × {item.quantity}
              </Text>
              <Text style={styles.price}>
                ₹{item.product.price * item.quantity}
              </Text>
            </View>
          ))}

          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Product Subtotal</Text>
            <Text style={styles.price}>₹{cartTotal}</Text>
          </View>

          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Shipping</Text>
            <Text style={styles.price}>
              {shippingCharge === 0 ? 'FREE' : `₹${shippingCharge}`}
            </Text>
          </View>

          {shippingCharge > 0 && (
            <Text style={styles.shippingHint}>
              Add ₹{amountForFreeShipping} more to get free shipping.
            </Text>
          )}

          {shippingCharge === 0 && cartTotal >= 2000 && (
            <Text style={styles.freeShippingHint}>
              ✓ You have unlocked free shipping!
            </Text>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Estimated Total</Text>
            <Text style={styles.totalAmount}>₹{grandTotal}</Text>
          </View>

          <TouchableOpacity
            style={[styles.button, isSubmitting && styles.disabledButton]}
            onPress={handlePlaceOrder}
            activeOpacity={0.8}
            disabled={isSubmitting}
          >
            <Text style={styles.buttonText}>
              {isSubmitting ? 'Placing Order...' : 'Place Order'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.note}>
            Your order and product subtotal will be saved to the ErgoSpace
            database. Shipping is estimated in the app. Payment processing is
            not connected yet. Estimated delivery: 3–5 business days.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#123C3A',
  },
  back: {
    color: '#2E7770',
    fontSize: 16,
    marginBottom: 20,
    fontWeight: '600',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#123C3A',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 25,
    marginBottom: 15,
    color: '#123C3A',
  },
  loginNotice: {
    color: '#24665E',
    backgroundColor: '#E7EDE9',
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 19,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#263D37',
    marginBottom: 7,
    marginTop: 13,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE8E3',
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: '#123C3A',
  },
  addressInput: {
    height: 90,
    textAlignVertical: 'top',
  },
  savedAddressesSection: {
    marginTop: 8,
    marginBottom: 8,
  },
  savedAddressOption: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE8E3',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  savedAddressSelected: {
    borderColor: '#2E7770',
    backgroundColor: '#F0F7F4',
  },
  savedAddressName: {
    color: '#123C3A',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 5,
  },
  savedAddressText: {
    color: '#52645C',
    fontSize: 12,
    lineHeight: 18,
  },
  savedAddressAction: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#123C3A',
    marginTop: 26,
    marginBottom: 14,
  },
  smallNote: {
    color: '#718078',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE8E3',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  paymentOptionSelected: {
    borderColor: '#2E7770',
    backgroundColor: '#F0F7F4',
  },
  paymentRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2E7770',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  paymentRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2E7770',
  },
  paymentText: {
    color: '#263D37',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5ECE8',
  },
  productName: {
    flex: 1,
    fontSize: 14,
    color: '#44564F',
    marginRight: 10,
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
    color: '#263D37',
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 14,
  },
  amountLabel: {
    fontSize: 14,
    color: '#52645C',
  },
  shippingHint: {
    color: '#9A6B2F',
    fontSize: 12,
    marginTop: 10,
  },
  freeShippingHint: {
    color: '#24665E',
    fontSize: 12,
    marginTop: 10,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#DCE8E3',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#123C3A',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7770',
  },
  button: {
    backgroundColor: '#123C3A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  secondaryButton: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2E7770',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: '#2E7770',
    fontSize: 15,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  note: {
    textAlign: 'center',
    color: '#718078',
    fontSize: 12,
    marginTop: 15,
    lineHeight: 19,
  },
  successContent: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  successIcon: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: '#E7EDE9',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  checkMark: {
    fontSize: 42,
    color: '#2E7770',
    fontWeight: '800',
  },
  successTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: '#123C3A',
    marginTop: 20,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#65736B',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 25,
  },
  orderCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5ECE9',
  },
  orderLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#84918A',
    letterSpacing: 1,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2E7770',
    marginTop: 7,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5EAE7',
    marginVertical: 18,
  },
  detailText: {
    fontSize: 14,
    color: '#52645C',
    marginBottom: 7,
    lineHeight: 21,
  },
  paymentInfo: {
    color: '#52645C',
    fontSize: 13,
    marginTop: 16,
  },
  demoNotice: {
    fontSize: 12,
    color: '#80602C',
    backgroundColor: '#FFF7E6',
    padding: 12,
    borderRadius: 10,
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 19,
  },
});
