import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { customerLogin } from '../services/api';

export default function LoginScreen() {
  const router = useRouter();
  const { returnTo, productId } = useLocalSearchParams<{ returnTo?: string; productId?: string }>();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');

    if (!/^\d{10}$/.test(phone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    try {
      setLoading(true);

      const result = await customerLogin(phone, password);

      router.replace(
        returnTo === 'checkout'
          ? '/checkout'
          : returnTo === 'product' && productId
            ? { pathname: '/product/[id]', params: { id: productId } }
            : '/(tabs)'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to login. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.logo}>ErgoSpace</Text>

      <Text style={styles.title}>Welcome Back!</Text>
      <Text style={styles.subtitle}>
        Login to your customer account
      </Text>

      <Text style={styles.label}>Phone Number</Text>
      <View style={styles.phoneContainer}>
        <Text style={styles.countryCode}>+91</Text>
        <TextInput
          style={styles.phoneInput}
          placeholder="Enter 10-digit phone number"
          placeholderTextColor="#888888"
          keyboardType="number-pad"
          maxLength={10}
          value={phone}
          onChangeText={(value) =>
            setPhone(value.replace(/\D/g, '').slice(0, 10))
          }
        />
      </View>

      <Text style={styles.label}>Password</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Enter your password"
          placeholderTextColor="#888888"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setShowPassword((previous) => !previous)}
          activeOpacity={0.7}
        >
          {showPassword ? (
            <Eye size={21} color="#56716E" />
          ) : (
            <EyeOff size={21} color="#56716E" />
          )}
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.button, loading && styles.disabledButton]}
        onPress={handleLogin}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      <View style={styles.signupRow}>
        <Text style={styles.normalText}>
          Don't have an account?{' '}
        </Text>
        <Text
          style={styles.link}
          onPress={() => router.push({ pathname: '/signup', params: { ...(returnTo ? { returnTo } : {}), ...(productId ? { productId } : {}) } })}
        >
          Sign Up
        </Text>
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/(tabs)')}
      >
        <Text style={styles.backText}>Back to Home</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 35,
  },
  logo: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#123C3A',
    textAlign: 'center',
    marginBottom: 25,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#123C3A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#647875',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 30,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#234541',
    marginBottom: 8,
  },
  phoneContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D5E1DD',
    borderRadius: 10,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
  },
  countryCode: {
    paddingLeft: 15,
    paddingRight: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#123C3A',
  },
  phoneInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 8,
    fontSize: 15,
    color: '#222222',
  },
  passwordContainer: {
    height: 52,
    borderWidth: 1,
    borderColor: '#D5E1DD',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    backgroundColor: '#FFFFFF',
  },
  passwordInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#222222',
  },
  eyeButton: {
    paddingHorizontal: 15,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 19,
  },
  button: {
    height: 52,
    backgroundColor: '#123C3A',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 25,
  },
  normalText: {
    color: '#52635F',
  },
  link: {
    color: '#2E7770',
    fontWeight: 'bold',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 22,
  },
  backText: {
    color: '#2E7770',
    fontSize: 14,
    fontWeight: '600',
  },
});
