import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase/client';
import { useAuthStore } from '../../lib/store/authStore';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

export default function CompleteProfileScreen() {
  const router = useRouter();
  const { session, fetchProfile } = useAuthStore();
  const [pseudo, setPseudo] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) return;

      const image = result.assets[0];
      const response = await fetch(image.uri);
      const blob = await response.blob();

      const reader = new FileReader();
      const base64String = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      setAvatarUrl(`data:image/jpeg;base64,${base64String}`);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors du téléchargement');
    }
  };

  const handleComplete = async () => {
    if (!pseudo.trim()) {
      setError('Le pseudo est obligatoire');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: err } = await supabase
        .from('profiles')
        .update({
          pseudo: pseudo.trim(),
          bio: bio.trim() || null,
          avatar_url: avatarUrl,
        })
        .eq('id', session?.user.id);

      if (err) throw err;

      // Rafraîchir le profil
      if (session?.user.id) {
        await fetchProfile(session.user.id);
      }

      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Complétez votre profil</Text>
        <Text style={styles.subtitle}>Choisissez un pseudo et une photo</Text>

        <View style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarBtn} onPress={handlePickAvatar}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <>
                <Feather name="camera" size={48} color={COLORS.primary} />
                <Text style={styles.avatarText}>Ajouter une photo</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Pseudo</Text>
          <TextInput
            style={styles.input}
            placeholder="Votre pseudo..."
            placeholderTextColor={COLORS.textMuted}
            value={pseudo}
            onChangeText={setPseudo}
            maxLength={30}
          />

          <Text style={styles.label}>Bio (optionnel)</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            placeholder="Parlez un peu de vous..."
            placeholderTextColor={COLORS.textMuted}
            value={bio}
            onChangeText={setBio}
            maxLength={150}
            multiline
            minHeight={60}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            label="Terminer"
            onPress={handleComplete}
            loading={loading}
            size="lg"
            style={styles.btn}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatarBtn: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  form: {
    gap: SPACING.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: COLORS.text,
    fontSize: 15,
  },
  textarea: {
    textAlignVertical: 'top',
    paddingTop: SPACING.md,
  },
  error: {
    color: COLORS.error,
    fontSize: 13,
    textAlign: 'center',
  },
  btn: {
    marginTop: SPACING.md,
  },
});
