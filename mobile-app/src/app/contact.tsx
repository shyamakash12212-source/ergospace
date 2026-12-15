import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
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

import { submitContactEnquiry } from '../services/api';

export default function ContactScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (loading) return;

    setLoading(true);

    try {
      const result = await submitContactEnquiry({
        name,
        email,
        phone,
        subject,
        message,
      });

      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');

      Alert.alert('Enquiry Submitted', result.message);
    } catch (error) {
      Alert.alert(
        'Unable to Submit',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹  Back</Text>
        </TouchableOpacity>

        <Text style={styles.brand}>ErgoSpace</Text>
        <Text style={styles.title}>Contact Us</Text>
        <Text style={styles.subtitle}>
          We&apos;re here to help with your orders, products and returns.
          Send us your enquiry and our team will review it.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your name"
            value={name}
            onChangeText={setName}
            maxLength={80}
          />

          <Text style={styles.label}>Email Address *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            maxLength={254}
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="10-digit phone number (optional)"
            value={phone}
            onChangeText={(value) => setPhone(value.replace(/\D/g, '').slice(0, 10))}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <Text style={styles.label}>Subject *</Text>
          <TextInput
            style={styles.input}
            placeholder="What do you need help with?"
            value={subject}
            onChangeText={setSubject}
            maxLength={120}
          />

          <Text style={styles.label}>Message *</Text>
          <TextInput
            style={[styles.input, styles.messageInput]}
            placeholder="Write your message here (10–2000 characters)"
            value={message}
            onChangeText={setMessage}
            multiline
            textAlignVertical="top"
            maxLength={2000}
          />

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Submit Enquiry</Text>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.faqButton}
          onPress={() => router.push('/faq')}
        >
          <Text style={styles.faqText}>Have a question? Visit our FAQ</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          © 2026 ErgoSpace. All rights reserved.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  container: {
    padding: 22,
    paddingBottom: 36,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 18,
  },
  backText: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '600',
  },
  brand: {
    color: '#2E7770',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  title: {
    color: '#123C3A',
    fontSize: 29,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: '#586966',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E7EDE9',
  },
  label: {
    color: '#123C3A',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    backgroundColor: '#F8FBFA',
    borderWidth: 1,
    borderColor: '#DCE7E3',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: '#123C3A',
    fontSize: 15,
  },
  messageInput: {
    minHeight: 125,
  },
  submitButton: {
    backgroundColor: '#123C3A',
    padding: 16,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.65,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  faqButton: {
    alignItems: 'center',
    padding: 17,
    marginTop: 12,
  },
  faqText: {
    color: '#2E7770',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    color: '#788782',
    fontSize: 12,
    marginTop: 20,
  },
});
