import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Heart, Lock, User, AlertCircle } from 'lucide-react-native';
import { useTheme } from '../theme/theme';

export default function Auth({ onAuthSuccess }) {
  const { colors, typography, spacing } = useTheme();
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const performAuthAction = async () => {
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || trimmedPass.length < 6) {
      setErrorMessage("Please enter a username and password (min 6 characters).");
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    // Map username to a white-labeled email domain
    const email = `${trimmedUser.toLowerCase()}@griefbridge.app`;

    try {
      if (isRegistering) {
        // Sign Up
        const { data, error } = await supabase.auth.signUp({
          email,
          password: trimmedPass
        });
        if (error) throw error;
        if (data?.user) {
          onAuthSuccess(data.user, data.session?.access_token || null);
        }
      } else {
        // Sign In
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: trimmedPass
        });
        if (error) throw error;
        if (data?.user) {
          onAuthSuccess(data.user, data.session?.access_token || null);
        }
      }
    } catch (error) {
      console.warn("Auth warning:", error.message);
      setErrorMessage(error.message || "An authentication error occurred.");
      setIsLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.paper,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.s6,
    },
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s6,
      width: '100%',
      maxWidth: 420,
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    logoContainer: {
      alignItems: 'center',
      marginBottom: spacing.s6,
    },
    logoIcon: {
      padding: spacing.s3,
      borderRadius: 100,
      backgroundColor: colors.accentTint,
      marginBottom: spacing.s3,
    },
    title: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.xxl,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s1,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: typography.sm,
      color: colors.inkMuted,
      textAlign: 'center',
    },
    form: {
      gap: spacing.s4,
    },
    label: {
      fontSize: typography.xs,
      fontWeight: '600',
      color: colors.inkMuted,
      marginBottom: spacing.s2,
    },
    inputWrapper: {
      position: 'relative',
      flexDirection: 'row',
      alignItems: 'center',
    },
    inputIcon: {
      position: 'absolute',
      left: 12,
      zIndex: 10,
    },
    input: {
      width: '100%',
      backgroundColor: colors.paper,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: Platform.OS === 'ios' ? spacing.s3 : spacing.s2,
      paddingLeft: 42,
      paddingRight: spacing.s4,
      fontSize: typography.base,
      color: colors.ink,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
      padding: spacing.s2,
      borderRadius: 8,
      backgroundColor: colors.accentTint,
      marginTop: spacing.s1,
    },
    errorText: {
      color: colors.error,
      fontSize: typography.xs,
      flex: 1,
    },
    button: {
      backgroundColor: colors.accent,
      padding: spacing.s3,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.s2,
    },
    buttonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    },
    toggleButton: {
      marginTop: spacing.s5,
      alignItems: 'center',
    },
    toggleButtonText: {
      color: colors.accent,
      fontWeight: '600',
      fontSize: typography.sm,
    },
    disclaimer: {
      textAlign: 'center',
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: spacing.s6,
      lineHeight: 18,
    }
  });

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView contentContainerStyle={{flexGrow: 1, justifyContent: 'center', width: '100%', alignItems: 'center'}} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <Heart size={32} color={colors.accent} fill={colors.accent} />
            </View>
            <Text style={styles.title}>GriefBridge</Text>
            <Text style={styles.subtitle}>
              {isRegistering ? "Create your private space" : "Welcome back to your memories"}
            </Text>
          </View>

          <View style={styles.form}>
            <View>
              <Text style={styles.label}>Username</Text>
              <View style={styles.inputWrapper}>
                <View style={styles.inputIcon}>
                  <User size={18} color={colors.accent} />
                </View>
                <TextInput 
                  style={styles.input}
                  placeholder="Enter your username"
                  placeholderTextColor={colors.inkMuted}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
            </View>

            <View>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrapper}>
                <View style={styles.inputIcon}>
                  <Lock size={18} color={colors.accent} />
                </View>
                <TextInput 
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.inkMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
            </View>

            {errorMessage ? (
              <View style={styles.errorContainer}>
                <AlertCircle size={16} color={colors.error} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <TouchableOpacity 
              style={[styles.button, { opacity: (!username || password.length < 6 || isLoading) ? 0.6 : 1 }]}
              onPress={performAuthAction}
              disabled={!username || password.length < 6 || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{isRegistering ? "Create Account" : "Sign In"}</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={styles.toggleButton} 
            onPress={() => {
              setIsRegistering(!isRegistering);
              setErrorMessage('');
            }}
            disabled={isLoading}
          >
            <Text style={styles.toggleButtonText}>
              {isRegistering ? "Already have an account? Sign In" : "New to GriefBridge? Register"}
            </Text>
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            By continuing, you agree to keep memories shared here respectful and private.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
