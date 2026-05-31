import { View, StyleSheet, Image, ImageBackground } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { COLORS } from '../../src/constants/theme';
import { Zap, TrendingUp, MessageSquare } from 'lucide-react-native';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Brand Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/icon.png')}
            style={styles.logo}
            resizeMode="cover"
          />
        </View>
        <Text variant="headlineMedium" style={styles.appName}>
          InstaGrowth
        </Text>
        <Text variant="bodyLarge" style={styles.tagline}>
          Automate your Instagram growth with compliant conversational AI
        </Text>
      </View>

      {/* Feature Value Props */}
      <View style={styles.features}>
        <View style={styles.featureItem}>
          <View style={styles.iconWrapper}>
            <Zap size={22} color={COLORS.secondary} />
          </View>
          <View style={styles.featureText}>
            <Text variant="titleMedium" style={styles.featureTitle}>Comment-to-DM Funnel</Text>
            <Text variant="bodyMedium" style={styles.featureDesc}>
              Turn Reels views into DMs automatically when viewers comment a keyword.
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.iconWrapper}>
            <MessageSquare size={22} color={COLORS.primary} />
          </View>
          <View style={styles.featureText}>
            <Text variant="titleMedium" style={styles.featureTitle}>True AI Assistant</Text>
            <Text variant="bodyMedium" style={styles.featureDesc}>
              No complex flowcharts. Just load your FAQs and let AI handle chats.
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.iconWrapper}>
            <TrendingUp size={22} color={COLORS.accent} />
          </View>
          <View style={styles.featureText}>
            <Text variant="titleMedium" style={styles.featureTitle}>Growth Analytics</Text>
            <Text variant="bodyMedium" style={styles.featureDesc}>
              Track leads captured, conversion rate, and follower growth trends.
            </Text>
          </View>
        </View>
      </View>

      {/* Buttons Footer */}
      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={() => router.push('/(auth)/register')}
          style={styles.btnRegister}
          labelStyle={styles.btnLabel}
        >
          Get Started
        </Button>
        
        <Button
          mode="outlined"
          onPress={() => router.push('/(auth)/login')}
          style={styles.btnLogin}
          textColor={COLORS.primary}
        >
          Sign In
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
  },
  logoContainer: {
    width: 90,
    height: 90,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.primary,
    marginBottom: 16,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  appName: {
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  tagline: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  features: {
    marginVertical: 40,
    gap: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  featureDesc: {
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  footer: {
    gap: 12,
    marginBottom: 20,
  },
  btnRegister: {
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
  },
  btnLogin: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    paddingVertical: 6,
  },
  btnLabel: {
    fontWeight: 'bold',
    fontSize: 16,
  },
});
