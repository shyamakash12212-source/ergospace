import { version } from 'expo/package.json';
import { Image } from 'expo-image';
import type { ImageSource } from 'expo-image';
import ExpoBadge from '@/assets/images/expo-badge.png';
import ExpoBadgeWhite from '@/assets/images/expo-badge-white.png';
import { useColorScheme, StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';

export function WebBadge() {
  const scheme = useColorScheme();

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="code" themeColor="textSecondary" style={styles.versionText}>
        v{version}
      </ThemedText>
      <Image
        source={
          scheme === 'dark'
            ? (ExpoBadgeWhite as ImageSource)
            : (ExpoBadge as ImageSource)
        }
        style={styles.badgeImage}
        alt="Expo badge"
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.two,
  },
  versionText: {
    textAlign: 'center',
  },
  badgeImage: {
    width: 123,
    aspectRatio: 123 / 24,
  },
});
