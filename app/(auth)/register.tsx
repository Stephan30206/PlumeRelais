import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { z } from 'zod';
import { supabase } from '../../lib/supabase/client';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

const schema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Minimum 6 caractères'),
  confirmPassword: z.string().min(6, 'Minimum 6 caractères'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmPassword'],
});

export default function RegisterScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      const result = schema.safeParse({ email, password, confirmPassword });
      if (!result.success) {
        setError(result.error.errors[0]?.message || 'Formulaire invalide');
        return;
      }

      setLoading(true);
      setError('');

      const { error: err, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: email.split('@')[0],
          },
        },
      });

      if (err) {
        setError(err.message || 'Erreur lors de l\'inscription');
        return;
      }

      if (!data?.user) {
        setError('Erreur: utilisateur non créé');
        return;
      }

      // Créer un profil pour le nouvel utilisateur
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          pseudo: email.split('@')[0],
          avatar_url: null,
          bio: null,
          score: 0,
          canon_count: 0,
        });

      if (profileError) {
        setError(profileError.message || 'Erreur lors de la création du profil');
        return;
      }

      router.replace('/(auth)/login');
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <Feather name="feather" size={56} color={COLORS.primary} style={styles.logo} />
        <Text style={styles.title}>Créer un compte</Text>
        <Text style={styles.subtitle}>Rejoignez Plume Relais</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={COLORS.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Mot de passe"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TextInput
            style={styles.input}
            placeholder="Confirmer le mot de passe"
            placeholderTextColor={COLORS.textMuted}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button
            label="Créer un compte"
            onPress={handleRegister}
            loading={loading}
            size="lg"
            style={styles.btn}
          />
        </View>

        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.link}>
            <Text style={styles.linkText}>
              Vous avez déjà un compte ? <Text style={{ color: COLORS.primary }}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </Link>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  inner: { flex: 1, padding: SPACING.xl, justifyContent: 'center' },
  logo: { marginBottom: SPACING.sm, alignSelf: 'center' },
  title: { color: COLORS.text, fontSize: 32, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: COLORS.textSecondary, fontSize: 15, textAlign: 'center', marginBottom: SPACING.xl },
  form: { gap: SPACING.md },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 15,
  },
  error: { color: COLORS.error, fontSize: 13, textAlign: 'center' },
  btn: { marginTop: SPACING.sm },
  link: { marginTop: SPACING.xl, alignItems: 'center' },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
});
