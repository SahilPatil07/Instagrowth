import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { COLORS } from '../../src/constants/theme';
import { useAuthStore } from '../../src/stores/auth-store';

export default function LoginScreen() {
  const router = useRouter();
  const setSession = useAuthStore((state: any) => state.setSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      // In development mode, mock the login authentication instantly
      // In production, connect this to Supabase login or backend proxy
      setTimeout(async () => {
        const mockToken = 'mock_jwt_token_for_user_growth';
        const mockUser = {
          id: 'user_dev_growth_123',
          email,
          name: 'Growth Creator',
          subscriptionTier: 'STARTER' as const,
          accounts: [],
        };
        
        await setSession(mockToken, mockUser);
        setLoading(false);
      }, 1000);
    } catch (err) {
      setLoading(false);
      setError('Invalid email or password');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Welcome Back
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Sign in to manage your Instagram automations
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Email Address"
            value={email}
            onChangeText={(t: string) => { setEmail(t); setError(''); }}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            textColor="#fff"
          />

          <TextInput
            label="Password"
            value={password}
            onChangeText={(t: string) => { setPassword(t); setError(''); }}
            mode="outlined"
            secureTextEntry
            autoCapitalize="none"
            style={styles.input}
            textColor="#fff"
          />

          {error ? <HelperText type="error" visible={!!error}>{error}</HelperText> : null}

          <Button
            mode="contained"
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={styles.btnSubmit}
            labelStyle={styles.btnLabel}
          >
            Sign In
          </Button>

          <Button
            mode="text"
            onPress={() => router.replace('/(auth)/register')}
            textColor={COLORS.textSecondary}
            style={styles.btnLink}
          >
            Don't have an account? Sign Up
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  input: {
    backgroundColor: COLORS.surface,
  },
  btnSubmit: {
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    marginTop: 8,
  },
  btnLabel: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  btnLink: {
    marginTop: 8,
  },
});
