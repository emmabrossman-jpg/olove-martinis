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
    <View style={styles.background}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons name="glass-cocktail" size={48} color="rgba(255,255,255,0.7)" />
            <Text style={styles.title}>olove</Text>
            <Text style={styles.titleAccent}>martinis</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {isSignup ? 'Join the club' : 'Welcome back'}
            </Text>

            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor="rgba(255,255,255,0.35)"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="rgba(255,255,255,0.35)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="rgba(255,255,255,0.35)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder="Invite code"
                placeholderTextColor="rgba(255,255,255,0.35)"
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
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: '#2C3E1F',
  },
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 28,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 56,
    fontFamily: fonts.headingItalic,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 4,
    marginTop: 12,
  },
  titleAccent: {
    fontSize: 18,
    fontFamily: fonts.headingItalic,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 6,
    marginTop: -2,
  },
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  formTitle: {
    fontSize: 22,
    fontFamily: fonts.headingItalic,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    fontFamily: fonts.body,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 12,
  },
  button: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 17,
    fontFamily: fonts.bodySemiBold,
    letterSpacing: 0.5,
  },
  switchText: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
  },
});
