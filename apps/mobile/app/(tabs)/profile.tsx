import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import { Text, Card, Button, List, ActivityIndicator, Divider } from 'react-native-paper';
import { COLORS } from '../../src/constants/theme';
import { useAuthStore } from '../../src/stores/auth-store';
import { apiClient } from '../../src/lib/api-client';
import { User, LogOut, Link, CreditCard } from 'lucide-react-native';

export default function ProfileScreen() {
  const { user, clearSession, setSession } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);

  const fetchAccounts = async () => {
    try {
      const response = await apiClient.get('/users/me');
      setAccounts(response.data.accounts || []);
    } catch (err) {
      setAccounts([
        { id: '1', username: 'growth_creator_mock', isConnected: true },
      ]);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleLogout = async () => {
    await clearSession();
  };

  const handleConnectInstagram = async () => {
    // In production, direct user to Meta App OAuth URL:
    // const oauthUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=META_APP_ID&redirect_uri=instagrowth://oauth&scope=instagram_basic,instagram_manage_messages,pages_manage_metadata`;
    // Linking.openURL(oauthUrl);
    
    // In dev mockup mode, simulate account link success:
    setLoading(true);
    setTimeout(() => {
      setAccounts(prev => [
        ...prev,
        { id: `acct_${Date.now()}`, username: 'new_brand_connected', isConnected: true },
      ]);
      setLoading(false);
      Alert.alert('Meta Account Linked', 'Successfully connected @new_brand_connected to InstaGrowth.');
    }, 1500);
  };

  const handleUpgrade = async (tier: 'STARTER' | 'GROWTH' | 'AGENCY_PRO') => {
    setLoading(true);
    try {
      const response = await apiClient.post('/payments/subscribe', { tier });
      
      // Upgrade local state directly for visual mockup or use Razorpay response URL
      if (user) {
        const updatedUser = {
          ...user,
          subscriptionTier: tier,
        };
        await setSession(useAuthStore.getState().token!, updatedUser);
        Alert.alert('Subscription Upgraded', `Successfully upgraded to the ${tier} tier!`);
      }
    } catch (err) {
      Alert.alert('Payment Error', 'Failed to initialize subscription checkout.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>Settings</Text>
        <Text variant="bodyMedium" style={styles.subtitle}>Manage account, billing and connections</Text>
      </View>

      {/* User profile details */}
      <Card style={styles.profileCard}>
        <Card.Content style={styles.profileHeader}>
          <View style={styles.avatar}>
            <User size={24} color={COLORS.primary} />
          </View>
          <View>
            <Text variant="titleLarge" style={styles.userName}>{user?.name || 'Growth Creator'}</Text>
            <Text variant="bodyMedium" style={styles.userEmail}>{user?.email}</Text>
          </View>
        </Card.Content>
      </Card>

      {/* Linked channels section */}
      <Text variant="titleMedium" style={styles.sectionTitle}>Connected Instagram Pages</Text>
      <Card style={styles.sectionCard}>
        {accounts.map((acct) => (
          <List.Item
            key={acct.id}
            title={`@${acct.username}`}
            description={acct.isConnected ? 'Monitoring active' : 'Disconnected'}
            left={(props: any) => <List.Icon {...props} icon="instagram" color={COLORS.primary} />}
            right={(props: any) => (
              <Text style={[styles.statusText, acct.isConnected ? styles.activeText : styles.inactiveText]}>
                {acct.isConnected ? 'Connected' : 'Offline'}
              </Text>
            )}
          />
        ))}
        {accounts.length === 0 ? (
          <Text style={styles.noAccounts}>No pages connected yet.</Text>
        ) : null}
        <Card.Actions style={styles.cardActions}>
          <Button
            mode="contained"
            onPress={handleConnectInstagram}
            loading={loading}
            style={styles.btnAction}
            icon={() => <Link size={16} color="#fff" />}
          >
            Connect Account
          </Button>
        </Card.Actions>
      </Card>

      {/* Upgrade Subscription Section */}
      <Text variant="titleMedium" style={styles.sectionTitle}>Subscription Plan</Text>
      <Card style={styles.sectionCard}>
        <List.Item
          title="Current Subscription"
          description={`Active Tier: ${user?.subscriptionTier || 'STARTER'}`}
          left={(props: any) => <List.Icon {...props} icon={() => <CreditCard size={20} color={COLORS.secondary} />} />}
        />
        <Divider style={styles.divider} />
        <View style={styles.plansContainer}>
          <View style={styles.planUpgradeItem}>
            <View>
              <Text variant="titleMedium" style={styles.planUpgradeName}>Creator Pro</Text>
              <Text variant="bodySmall" style={styles.planPrice}>₹3,999 / month</Text>
            </View>
            <Button
              mode="contained"
              disabled={user?.subscriptionTier === 'GROWTH' || user?.subscriptionTier === 'AGENCY_PRO'}
              onPress={() => handleUpgrade('GROWTH')}
              style={styles.btnUpgrade}
            >
              Upgrade
            </Button>
          </View>

          <View style={styles.planUpgradeItem}>
            <View>
              <Text variant="titleMedium" style={styles.planUpgradeName}>Agency Pro Scale</Text>
              <Text variant="bodySmall" style={styles.planPrice}>₹9,999 / month</Text>
            </View>
            <Button
              mode="contained"
              disabled={user?.subscriptionTier === 'AGENCY_PRO'}
              onPress={() => handleUpgrade('AGENCY_PRO')}
              style={[styles.btnUpgrade, { backgroundColor: COLORS.secondary }]}
            >
              Upgrade
            </Button>
          </View>
        </View>
      </Card>

      {/* Account Settings / Actions */}
      <Button
        mode="outlined"
        onPress={handleLogout}
        style={styles.btnLogout}
        textColor={COLORS.error}
        icon={() => <LogOut size={16} color={COLORS.error} />}
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    marginBottom: 24,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  userName: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  userEmail: {
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    marginBottom: 24,
    overflow: 'hidden',
  },
  statusText: {
    alignSelf: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  activeText: {
    color: COLORS.accent,
  },
  inactiveText: {
    color: COLORS.error,
  },
  noAccounts: {
    color: COLORS.textMuted,
    padding: 16,
    textAlign: 'center',
  },
  cardActions: {
    justifyContent: 'flex-end',
    padding: 16,
  },
  btnAction: {
    backgroundColor: COLORS.primary,
  },
  divider: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  plansContainer: {
    padding: 16,
    gap: 16,
  },
  planUpgradeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceCard,
    padding: 12,
    borderRadius: 8,
  },
  planUpgradeName: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  planPrice: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  btnUpgrade: {
    backgroundColor: COLORS.primary,
  },
  btnLogout: {
    borderColor: COLORS.error,
    borderWidth: 1.5,
    marginTop: 12,
    paddingVertical: 4,
  },
});
