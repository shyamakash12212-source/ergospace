import { useRouter } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const categories = [
  {
    title: 'Laptop Stands',
    description: 'Support a more comfortable screen position.',
  },
  {
    title: 'Ergonomic Chairs',
    description: 'Seating designed with comfort and support in mind.',
  },
  {
    title: 'Desk Accessories',
    description: 'Keep your workspace organized and functional.',
  },
  {
    title: 'Mouse & Wrist Support',
    description: 'Everyday accessories for your desk setup.',
  },
  {
    title: 'Monitor Risers',
    description: 'Raise your screen to support a more comfortable viewing position.',
  },
];

const values = [
  {
    title: 'Comfort Focused',
    description: 'Products selected with workspace comfort in mind.',
  },
  {
    title: 'Thoughtfully Selected',
    description: 'Useful essentials for everyday desk setups.',
  },
  {
    title: 'Simple Shopping',
    description: 'Explore products, compare options and shop easily.',
  },
];

export default function AboutScreen() {
  const router = useRouter();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Text style={styles.backText}>‹  Back</Text>
      </TouchableOpacity>

      <View style={styles.hero}>
        <Text style={styles.brand}>About ErgoSpace</Text>
        <Text style={styles.heroTitle}>
          Better comfort. Better workspace. Better workdays.
        </Text>
        <Text style={styles.heroDescription}>
          We believe your workspace should support the way you work.
          ErgoSpace brings thoughtful ergonomic products together to help
          you create a comfortable and productive workspace.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/(tabs)')}
        >
          <Text style={styles.primaryButtonText}>Explore Products</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.benefitRow}>
        <View style={styles.benefitCard}>
          <Text style={styles.benefitTitle}>Comfort</Text>
          <Text style={styles.benefitDescription}>
            Workspace comfort in mind
          </Text>
        </View>
        <View style={styles.benefitCard}>
          <Text style={styles.benefitTitle}>Productivity</Text>
          <Text style={styles.benefitDescription}>
            Support everyday work
          </Text>
        </View>
        <View style={styles.benefitCard}>
          <Text style={styles.benefitTitle}>Better Workspace</Text>
          <Text style={styles.benefitDescription}>
            Thoughtful desk essentials
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.eyebrow}>OUR STORY</Text>
        <Text style={styles.sectionTitle}>
          Small changes make a big difference.
        </Text>
        <Text style={styles.body}>
          We spend many hours at our desks, and the way a workspace is set
          up can influence everyday comfort. ErgoSpace was created to make
          ergonomic essentials easier to discover, understand and choose.
        </Text>
      </View>

      <View style={styles.missionCard}>
        <Text style={styles.eyebrow}>OUR MISSION</Text>
        <Text style={styles.sectionTitle}>
          Comfort made easier to discover.
        </Text>
        <Text style={styles.body}>
          Our mission is to bring useful ergonomic products together and
          make it simpler for people to build a workspace that supports
          their everyday needs.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.eyebrow}>WHAT WE OFFER</Text>
        <Text style={styles.sectionTitle}>Explore our categories</Text>

        {categories.map((category) => (
          <View key={category.title} style={styles.listCard}>
            <Text style={styles.cardTitle}>{category.title}</Text>
            <Text style={styles.cardDescription}>
              {category.description}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.eyebrow}>OUR VALUES</Text>
        <Text style={styles.sectionTitle}>What matters to us</Text>

        {values.map((value) => (
          <View key={value.title} style={styles.listCard}>
            <Text style={styles.cardTitle}>{value.title}</Text>
            <Text style={styles.cardDescription}>
              {value.description}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.closingCard}>
        <Text style={styles.closingTitle}>
          Build your better workspace.
        </Text>
        <Text style={styles.closingDescription}>
          Discover ergonomic essentials designed to make your everyday
          workspace more comfortable.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/(tabs)')}
        >
          <Text style={styles.primaryButtonText}>Shop Now</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerBrand}>ErgoSpace.</Text>
        <Text style={styles.footerText}>
          Build a comfortable workspace. Make every workday better.
        </Text>
        <Text style={styles.footerLinks}>
          Home  ·  Products  ·  Compare  ·  My Orders  ·  About
        </Text>
        <Text style={styles.copyright}>
          © 2026 ErgoSpace. All rights reserved.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  container: {
    padding: 20,
    paddingBottom: 35,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 12,
  },
  backText: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '600',
  },
  hero: {
    backgroundColor: '#123C3A',
    borderRadius: 18,
    padding: 23,
    marginBottom: 16,
  },
  brand: {
    color: '#D99A55',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 13,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 35,
    marginBottom: 13,
  },
  heroDescription: {
    color: '#E7EDE9',
    fontSize: 14,
    lineHeight: 23,
  },
  primaryButton: {
    backgroundColor: '#D99A55',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 20,
  },
  primaryButtonText: {
    color: '#123C3A',
    fontSize: 14,
    fontWeight: '800',
  },
  benefitRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  benefitCard: {
    flex: 1,
    backgroundColor: '#E7EDE9',
    padding: 10,
    borderRadius: 11,
    minHeight: 91,
    justifyContent: 'center',
  },
  benefitTitle: {
    color: '#123C3A',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  benefitDescription: {
    color: '#586966',
    fontSize: 11,
    lineHeight: 16,
  },
  section: {
    marginBottom: 25,
  },
  eyebrow: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#123C3A',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 29,
    marginBottom: 11,
  },
  body: {
    color: '#586966',
    fontSize: 14,
    lineHeight: 23,
  },
  missionCard: {
    backgroundColor: '#E7EDE9',
    padding: 20,
    borderRadius: 15,
    marginBottom: 25,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    marginTop: 10,
  },
  cardTitle: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  cardDescription: {
    color: '#586966',
    fontSize: 13,
    lineHeight: 20,
  },
  closingCard: {
    backgroundColor: '#123C3A',
    borderRadius: 16,
    padding: 22,
    marginTop: 2,
  },
  closingTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 10,
  },
  closingDescription: {
    color: '#E7EDE9',
    fontSize: 14,
    lineHeight: 22,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 25,
  },
  footerBrand: {
    color: '#123C3A',
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 7,
  },
  footerText: {
    color: '#586966',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
  footerLinks: {
    color: '#2E7770',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 13,
  },
  copyright: {
    color: '#788782',
    fontSize: 11,
    marginTop: 12,
  },
});
