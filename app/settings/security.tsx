import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase/client';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

export default function SecurityScreen() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const validatePasswords = () => {
    if (!currentPassword.trim()) {
      setError('Veuillez entrer votre mot de passe actuel');
      return false;
    }
    if (!newPassword.trim()) {
      setError('Veuillez entrer un nouveau mot de passe');
      return false;
    }
    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }
    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return false;
    }
    if (newPassword === currentPassword) {
      setError('Le nouveau mot de passe doit être différent du mot de passe actuel');
      return false;
    }
    return true;
  };

  const handleChangePassword = async () => {
    setError('');

    if (!validatePasswords()) return;

    setLoading(true);
    try {
      // D'abord vérifier le mot de passe actuel en se reconnectant
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session?.user.email) {
        throw new Error('Session non trouvée');
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: currentPassword,
      });

      if (signInError) {
        setError('Mot de passe actuel incorrect');
        setLoading(false);
        return;
      }

      // Changer le mot de passe
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        throw updateError;
      }

      Alert.alert('✅ Succès', 'Votre mot de passe a été changé avec succès');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      router.back();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du changement de mot de passe');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Sécurité</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Change Password Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Changer le mot de passe</Text>
          <Text style={styles.sectionDesc}>
            Créez un nouveau mot de passe fort pour sécuriser votre compte
          </Text>

          {/* Current Password */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Mot de passe actuel</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textMuted}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrentPassword}
              />
              <TouchableOpacity
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                style={styles.toggleIcon}
              >
                <Feather
                  name={showCurrentPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* New Password */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Nouveau mot de passe</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textMuted}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
                style={styles.toggleIcon}
              >
                <Feather
                  name={showNewPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.toggleIcon}
              >
                <Feather
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Error Message */}
          {error && (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Password Requirements */}
          <View style={styles.requirementsBox}>
            <Text style={styles.requirementsTitle}>Exigences du mot de passe:</Text>
            <View style={styles.requirementItem}>
              <Feather name={newPassword.length >= 6 ? 'check-circle' : 'circle'} size={14} color={newPassword.length >= 6 ? COLORS.success : COLORS.textMuted} />
              <Text style={[styles.requirementText, newPassword.length >= 6 && styles.requirementMet]}>
                Au moins 6 caractères
              </Text>
            </View>
            <View style={styles.requirementItem}>
              <Feather name={newPassword !== '' && newPassword !== currentPassword ? 'check-circle' : 'circle'} size={14} color={newPassword !== '' && newPassword !== currentPassword ? COLORS.success : COLORS.textMuted} />
              <Text style={[styles.requirementText, newPassword !== '' && newPassword !== currentPassword && styles.requirementMet]}>
                Différent du mot de passe actuel
              </Text>
            </View>
            <View style={styles.requirementItem}>
              <Feather name={newPassword === confirmPassword && confirmPassword !== '' ? 'check-circle' : 'circle'} size={14} color={newPassword === confirmPassword && confirmPassword !== '' ? COLORS.success : COLORS.textMuted} />
              <Text style={[styles.requirementText, newPassword === confirmPassword && confirmPassword !== '' && styles.requirementMet]}>
                Confirmation identique
              </Text>
            </View>
          </View>
        </View>

        {/* Security Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Conseils de sécurité</Text>
          <View style={styles.tipsList}>
            {[
              '🔒 Utilisez un mot de passe unique, pas réutilisé ailleurs',
              '🔤 Mélangez lettres majuscules, minuscules et chiffres',
              '🚫 N\'incluez pas votre nom ou pseudo',
              '📝 Évitez les séquences évidentes (123, abc, qwerty)',
            ].map((tip, idx) => (
              <View key={idx} style={styles.tip}>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Button */}
      <View style={styles.actions}>
        <Button
          label="Changer le mot de passe"
          onPress={handleChangePassword}
          loading={loading}
          size="lg"
          disabled={!currentPassword || !newPassword || !confirmPassword}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 50,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  sectionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  formGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md,
    color: COLORS.text,
    fontSize: 14,
  },
  toggleIcon: {
    padding: SPACING.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.error + '15',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.error + '50',
    marginBottom: SPACING.lg,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  requirementsBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  requirementsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  requirementText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  requirementMet: {
    color: COLORS.success,
    fontWeight: '500',
  },
  tipsList: {
    gap: SPACING.sm,
  },
  tip: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  tipText: {
    fontSize: 12,
    color: COLORS.text,
    lineHeight: 18,
  },
  actions: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
});
