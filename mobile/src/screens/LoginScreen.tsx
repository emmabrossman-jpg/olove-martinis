import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { signup, login } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { colors, fonts } from '../theme';

export function LoginScreen() {
  const { setUser } = useAuth();
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (isSignup) {
        const result = await signup({ name, email, password, inviteCode });
        setUser(result.user);
      } else {
        const result = await login({ email, password });
        setUser(result.user);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <StripedBackground>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <MaterialCommunityIcons key={i} name="fruit-citrus" size={28} color={colors.olive} />
              ))}
            </View>
            <Text style={styles.title}>olove</Text>
            <Text style={styles.titleAccent}>~ martinis ~</Text>
            <View style={styles.wavyLine}>
              <Text style={styles.wavyText}>~~~~~~~~~</Text>
            </View>
            <Text style={styles.tagline}>rate every martini in NYC</Text>
            <Text style={styles.taglineBold}>one olive at a time</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {isSignup ? 'Join the club' : 'Welcome back'}
            </Text>

            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder="Invite code"
                placeholderTextColor={colors.textMuted}
                value={inviteCode}
                onChangeText={setInviteCode}
                autoCapitalize="characters"
              />
            )}

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? '...' : isSignup ? 'Sign Up' : 'Log In'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsSignup(!isSignup)}>
              <Text style={styles.switchText}>
                {isSignup
                  ? 'Already have an account? Log in'
                  : 'Have an invite code? Sign up'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  oliveRow: {
    fontSize: 28,
    letterSpacing: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 52,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
    letterSpacing: 3,
  },
  titleAccent: {
    fontSize: 20,
    fontFamily: fonts.headingItalic,
    color: colors.fern,
    letterSpacing: 3,
    marginTop: -4,
  },
  wavyLine: {
    marginVertical: 8,
  },
  wavyText: {
    fontSize: 18,
    color: colors.sage,
    letterSpacing: 4,
  },
  tagline: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.textLight,
  },
  taglineBold: {
    fontSize: 14,
    fontFamily: fonts.bodySemiBold,
    color: colors.olive,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderColor: colors.sage,
  },
  formTitle: {
    fontSize: 22,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.textDark,
    marginBottom: 12,
  },
  button: {
    backgroundColor: colors.olive,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.white,
    fontSize: 17,
    fontFamily: fonts.bodySemiBold,
    letterSpacing: 0.5,
  },
  switchText: {
    textAlign: 'center',
    color: colors.fern,
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
  },
});
