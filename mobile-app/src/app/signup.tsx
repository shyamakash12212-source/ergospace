import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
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
import { customerSignup } from '../services/api';

export default function SignupScreen() {
  const router = useRouter();
  const { returnTo, productId } = useLocalSearchParams<{ returnTo?: string; productId?: string }>();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async () => {
    setError('');

    if (name.trim().length < 2 || name.trim().length > 80) {
      setError('Name must be between 2 and 80 characters.');
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      const result = await customerSignup(
        name.trim(),
        phone,
        password
      );

      Alert.alert(
        'Account Created',
        `Welcome to ErgoSpace, ${result.customer.name}!`,
        [
          {
            text: 'Continue',
            onPress: () =>
              router.replace(
                returnTo === 'checkout'
                  ? '/checkout'
                  : returnTo === 'product' && productId
                    ? { pathname: '/product/[id]', params: { id: productId } }
                    : '/(tabs)'
              ),
          },
        ]
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create your account. Please try again.'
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

      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>
        Join ErgoSpace for a better workspace
      </Text>

      <Text style={styles.label}>Full Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your name"
        placeholderTextColor="#888888"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={80}
      />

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
          placeholder="Create password (minimum 8 characters)"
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

      <Text style={styles.label}>Confirm Password</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Re-enter your password"
          placeholderTextColor="#888888"
          secureTextEntry={!showConfirmPassword}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() =>
            setShowConfirmPassword((previous) => !previous)
          }
          activeOpacity={0.7}
        >
          {showConfirmPassword ? (
            <Eye size={21} color="#56716E" />
          ) : (
            <EyeOff size={21} color="#56716E" />
          )}
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.button, loading && styles.disabledButton]}
        onPress={handleSignup}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Create Account</Text>
        )}
      </TouchableOpacity>

      <View style={styles.loginRow}>
        <Text style={styles.normalText}>
          Already have an account?{' '}
        </Text>
        <Text
          style={styles.link}
          onPress={() => router.push({ pathname: '/login', params: { ...(returnTo ? { returnTo } : {}), ...(productId ? { productId } : {}) } })}
        >
          Login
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
    marginBottom: 22,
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
    marginBottom: 28,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#234541',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#D5E1DD',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 18,
    fontSize: 15,
    color: '#222222',
    backgroundColor: '#FFFFFF',
  },
  phoneContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D5E1DD',
    borderRadius: 10,
    marginBottom: 18,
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
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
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
