import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase/client';
import { useAuthStore } from '../../lib/store/authStore';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

export default function CreateStoryScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [title, setTitle] = useState('');
  const [firstContent, setFirstContent] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [mode, setMode] = useState<'open' | 'blind_1' | 'blind_2'>('open');
  const [maxContributions, setMaxContributions] = useState('10');
  const [turnDuration, setTurnDuration] = useState('60');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePickCover = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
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

      setCoverUrl(`data:image/jpeg;base64,${base64String}`);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors du téléchargement');
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || !firstContent.trim()) {
      setError('Le titre et le début de l\'histoire sont obligatoires');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Créer l'histoire
      const { data: story, error: storyError } = await supabase
        .from('stories')
        .insert({
          title,
          cover_url: coverUrl,
          visibility,
          creator_id: profile?.id,
          status: 'active',
          mode,
          max_contributions: parseInt(maxContributions),
          turn_duration_minutes: parseInt(turnDuration),
          current_turn: 1,
        })
        .select()
        .single();

      if (storyError) throw storyError;
      if (!story) throw new Error('Erreur: histoire non créée');

      // Créer le premier tour
      const now = new Date();
      const closesAt = new Date(now.getTime() + parseInt(turnDuration) * 60000);

      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .insert({
          story_id: story.id,
          turn_number: 1,
          phase: 'proposing',
          ends_at: closesAt.toISOString(),
        })
        .select()
        .single();

      if (turnError) throw turnError;
      if (!turn) throw new Error('Erreur: tour non créé');

      // Créer la première contribution (le premier paragraphe)
      const { error: contribError } = await supabase
        .from('contributions')
        .insert({
          story_id: story.id,
          turn_id: turn.id,
          author_id: profile?.id,
          content: firstContent.trim(),
          is_canon: true,
          vote_count: 0,
        });

      if (contribError) throw contribError;

      // Ajouter le créateur à story_members
      const { error: memberError } = await supabase
        .from('story_members')
        .insert({
          story_id: story.id,
          user_id: profile?.id,
        });

      if (memberError) throw memberError;

      router.replace(`/story/${story.id}`);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="x" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Créer une histoire</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} scrollEnabled={true} contentContainerStyle={styles.contentInner}>
        <View style={styles.form}>
          <Text style={styles.label}>Image de couverture</Text>
          <TouchableOpacity style={styles.coverBtn} onPress={handlePickCover}>
            {coverUrl ? (
              <Image source={{ uri: coverUrl }} style={styles.cover} />
            ) : (
              <>
                <Feather name="image" size={40} color={COLORS.primary} />
                <Text style={styles.coverText}>Ajouter une couverture</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.label}>Titre</Text>
          <TextInput
            style={styles.input}
            placeholder="Titre de l'histoire..."
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />

          <Text style={styles.label}>Début de l'histoire</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            placeholder="Premier paragraphe..."
            placeholderTextColor={COLORS.textMuted}
            value={firstContent}
            onChangeText={setFirstContent}
            multiline
            minHeight={70}
          />

          <Text style={styles.label}>Mode</Text>
          <View style={styles.modeGroup}>
            {(['open', 'blind_1', 'blind_2'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                onPress={() => setMode(m)}
              >
                <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>
                  {m === 'open' ? 'Ouvert' : m === 'blind_1' ? 'Blind 1' : 'Blind 2'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Visibilité</Text>
          <View style={styles.visibilityGroup}>
            <TouchableOpacity
              style={[styles.btn, visibility === 'public' && styles.btnActive]}
              onPress={() => setVisibility('public')}
            >
              <Feather
                name="globe"
                size={14}
                color={visibility === 'public' ? COLORS.primary : COLORS.textSecondary}
              />
              <Text
                style={[styles.btnText, visibility === 'public' && styles.btnTextActive]}
              >
                Public
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, visibility === 'private' && styles.btnActive]}
              onPress={() => setVisibility('private')}
            >
              <Feather
                name="lock"
                size={14}
                color={visibility === 'private' ? COLORS.primary : COLORS.textSecondary}
              />
              <Text
                style={[styles.btnText, visibility === 'private' && styles.btnTextActive]}
              >
                Privé
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Max contributeurs/tour</Text>
          <TextInput
            style={styles.input}
            placeholder="10"
            placeholderTextColor={COLORS.textMuted}
            value={maxContributions}
            onChangeText={setMaxContributions}
            keyboardType="number-pad"
          />

          <Text style={styles.label}>Durée du tour (min)</Text>
          <TextInput
            style={styles.input}
            placeholder="60"
            placeholderTextColor={COLORS.textMuted}
            value={turnDuration}
            onChangeText={setTurnDuration}
            keyboardType="number-pad"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Créer l'histoire"
          onPress={handleCreate}
          loading={loading}
          size="lg"
        />
      </View>
    </KeyboardAvoidingView>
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
    paddingHorizontal: SPACING.sm,
    paddingTop: 50,
    paddingBottom: SPACING.md,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
    minHeight: 50,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: SPACING.sm,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  contentInner: {
    paddingBottom: SPACING.lg,
  },
  form: {
    gap: SPACING.md,
    paddingBottom: 0,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  coverBtn: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    overflow: 'hidden',
    gap: SPACING.sm,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverText: {
    fontSize: 13,
    color: COLORS.primary,
    marginTop: SPACING.sm,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: COLORS.text,
    fontSize: 14,
  },
  textarea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: SPACING.md,
  },
  modeGroup: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.primary,
  },
  visibilityGroup: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: SPACING.sm,
  },
  btnActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  btnTextActive: {
    color: COLORS.primary,
  },
  error: {
    color: COLORS.error,
    fontSize: 13,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  footer: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
});
