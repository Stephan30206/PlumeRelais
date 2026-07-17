import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Link } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { z } from 'zod';
import { supabase } from '../../lib/supabase/client';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

const schema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Minimum 6 caractères'),
});

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      const result = schema.safeParse({ email, password });
      if (!result.success) {
        setError(result.error.issues[0]?.message || 'Formulaire invalide');
        return;
      }

      setLoading(true);
      setError('');

      const { error: err, data } = await supabase.auth.signInWithPassword({ email, password });

      if (err) {
        setError(err.message || 'Erreur de connexion');
        return;
      }

      if (!data?.user) {
        setError('Erreur: utilisateur non trouvé');
        return;
      }
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <Feather name="feather" size={56} color={COLORS.primary} style={styles.logo} />
        <Text style={styles.title}>Plume Relais</Text>
        <Text style={styles.subtitle}>L'histoire s'écrit à plusieurs mains</Text>

        <View style={styles.form}>
          <TextInput style={styles.input} placeholder="Email" placeholderTextColor={COLORS.textMuted}
            value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextInput style={styles.input} placeholder="Mot de passe" placeholderTextColor={COLORS.textMuted}
            value={password} onChangeText={setPassword} secureTextEntry />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label="Se connecter" onPress={handleLogin} loading={loading} size="lg" style={styles.btn} />
        </View>

        <Link href="/(auth)/register" asChild>
          <TouchableOpacity style={styles.link}>
            <Text style={styles.linkText}>Pas encore de compte ? <Text style={{ color: COLORS.primary }}>Créer un compte</Text></Text>
          </TouchableOpacity>
        </Link>
        <Link href="/(auth)/welcome" asChild>
          <TouchableOpacity style={styles.link}>
            <Text style={styles.linkText}><Text style={{ color: COLORS.primary }}>← Retour</Text></Text>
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
    backgroundColor: COLORS.surface, borderWidth: 0.5, borderColor: COLORS.border,
    borderRadius: RADIUS.md, padding: SPACING.md, color: COLORS.text, fontSize: 15,
  },
  error: { color: COLORS.error, fontSize: 13, textAlign: 'center' },
  btn: { marginTop: SPACING.sm },
  link: { marginTop: SPACING.xl, alignItems: 'center' },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
});
