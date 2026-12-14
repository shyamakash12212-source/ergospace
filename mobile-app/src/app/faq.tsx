import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const faqSections = [
  {
    title: 'Orders',
    questions: [
      {
        question: 'How can I place an order?',
        answer:
          'Browse our products, add your selected items to the cart and proceed to checkout. Sign in to your customer account to complete your order.',
      },
      {
        question: 'How can I track my order?',
        answer:
          'Sign in to your account and open My Orders. You can view your order status and available tracking information there.',
      },
      {
        question: 'Can I cancel my order?',
        answer:
          'Cancellation is available for orders with Pending or Confirmed status through My Orders. Cancellation is not available once an order is Packed or Shipped.',
      },
    ],
  },
  {
    title: 'Returns & Refunds',
    questions: [
      {
        question: 'Can I request a return?',
        answer:
          'You can submit a return request for an order marked Delivered through My Orders. Our team will review your request.',
      },
      {
        question: 'How can I check my refund status?',
        answer:
          'Open My Orders to view your refund status and any available transaction details.',
      },
      {
        question: 'When will my refund be completed?',
        answer:
          'The timeline depends on the review and payment process. Your refund status will be updated by our team.',
      },
    ],
  },
  {
    title: 'Products & Payments',
    questions: [
      {
        question: 'Are your products designed for ergonomic comfort?',
        answer:
          'Our products are intended to support a more comfortable and organised work environment. Individual comfort and results may vary.',
      },
      {
        question: 'How do I compare products?',
        answer:
          'Open the Compare section in the app to review selected products and their available details.',
      },
      {
        question: 'How can I contact ErgoSpace?',
        answer:
          'Visit our Contact Us page and submit an enquiry. Our team can assist with orders, products, returns and refunds.',
      },
    ],
  },
];

export default function FAQScreen() {
  const router = useRouter();
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.eyebrow}>ERGOSPACE SUPPORT</Text>
        <Text style={styles.title}>Help Centre</Text>
        <Text style={styles.subtitle}>
          Find answers to common questions about orders, products, returns and
          payments.
        </Text>

        {faqSections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>

            {section.questions.map((item) => {
              const key = `${section.title}-${item.question}`;
              const isExpanded = expandedQuestion === key;

              return (
                <View key={key} style={styles.faqCard}>
                  <TouchableOpacity
                    style={styles.questionRow}
                    onPress={() =>
                      setExpandedQuestion(isExpanded ? null : key)
                    }
                    activeOpacity={0.75}
                  >
                    <Text style={styles.question}>{item.question}</Text>
                    <Text style={styles.expandIcon}>
                      {isExpanded ? '−' : '+'}
                    </Text>
                  </TouchableOpacity>

                  {isExpanded && (
                    <Text style={styles.answer}>{item.answer}</Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Still have questions?</Text>
          <Text style={styles.contactDescription}>
            We're here to help with your ErgoSpace experience.
          </Text>

          <TouchableOpacity
            style={styles.contactButton}
            onPress={() => router.push('/contact')}
            activeOpacity={0.8}
          >
            <Text style={styles.contactButtonText}>Contact Us</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          © 2026 ErgoSpace. All rights reserved.
        </Text>
      </ScrollView>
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
  back: {
    color: '#2E7770',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 24,
  },
  eyebrow: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    color: '#123C3A',
    fontSize: 30,
    fontWeight: '800',
  },
  subtitle: {
    color: '#65766F',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 22,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#123C3A',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 12,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1EAE5',
    marginBottom: 9,
    overflow: 'hidden',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
  },
  question: {
    flex: 1,
    color: '#183F39',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
    marginRight: 12,
  },
  expandIcon: {
    color: '#2E7770',
    fontSize: 23,
    fontWeight: '500',
  },
  answer: {
    color: '#65766F',
    fontSize: 13,
    lineHeight: 21,
    paddingHorizontal: 15,
    paddingBottom: 16,
  },
  contactCard: {
    backgroundColor: '#E7EDE9',
    borderRadius: 16,
    padding: 20,
    marginTop: 8,
  },
  contactTitle: {
    color: '#123C3A',
    fontSize: 20,
    fontWeight: '800',
  },
  contactDescription: {
    color: '#52645C',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  contactButton: {
    backgroundColor: '#123C3A',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    color: '#84918A',
    textAlign: 'center',
    fontSize: 11,
    marginTop: 25,
  },
});
