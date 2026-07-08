import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../lib/store/authStore';
import { Avatar } from '../../../components/ui/Avatar';
import { Timer } from '../../../components/ui/Timer';
import { Button } from '../../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

const MAX_CHARS = 500;

export default function ContributeScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { profile: currentProfile } = useAuthStore();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  // Récupérer les données nécessaires
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['contribute-data', id, currentProfile?.id],
    queryFn: async () => {
      if (!currentProfile?.id) throw new Error('No user');

      // Récupérer l'histoire et le tour courant (phase proposing)
      const { data: story, error: storyError } = await supabase
        .from('stories')
        .select('*, creator:profiles!creator_id(*)')
        .eq('id', id)
        .single();

      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', id)
        .eq('phase', 'proposing')
        .maybeSingle();

      if (storyError) throw storyError;
      if (turnError) throw turnError;

      // Récupérer les contributions canoniques
      const { data: canonContribs } = await supabase
        .from('contributions')
        .select('*, author:profiles!author_id(*)')
        .eq('story_id', id)
        .eq('is_canon', true)
        .order('created_at');

      // Vérifier si l'utilisateur a déjà contribué ce tour
      let myContribution = null;
      if (turn?.id) {
        const { data } = await supabase
          .from('contributions')
          .select('*')
          .eq('turn_id', turn.id)
          .eq('author_id', currentProfile.id)
          .maybeSingle();
        myContribution = data;
      }

      return {
        story,
        turn,
        canonContribs: canonContribs ?? [],
        myContribution,
      };
    },
    enabled: !!id && !!currentProfile?.id,
  });

  // Déterminer les paragraphes visibles selon le mode aveugle
  const visibleParagraphs = useMemo(() => {
    if (!data?.story || !data?.canonContribs) return [];

    const mode = data.story.mode;
    const allParas = data.canonContribs.map((c) => c.content);

    if (mode === 'open') return allParas;
    if (mode === 'blind_1') return allParas.slice(-1); // Dernier seul
    if (mode === 'blind_2') return allParas.slice(-2); // Derniers 2
    return allParas;
  }, [data]);

  const handleSubmit = async () => {
    if (!content.trim() || !data?.turn || !currentProfile) return;

    // Vérifier qu'on n'a pas déjà contribué ce tour
    if (data.myContribution) {
      Alert.alert('Erreur', 'Vous avez déjà proposé une suite pour ce tour');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('contributions').insert({
        story_id: id,
        turn_id: data.turn.id,
        author_id: currentProfile.id,
        content: content.trim(),
        is_canon: false,
        vote_count: 0,
      });

      if (error) throw error;
      Alert.alert('Succès', 'Votre proposition a été soumise !');
      router.back();
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors de la soumission');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || !data) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: COLORS.textSecondary }}>Chargement…</Text>
      </View>
    );
  }

  // Si pas de tour en cours ou tour en voting
  if (!data.turn) {
    return (
      <View style={[styles.container, styles.center]}>
        <Feather name="alert-circle" size={48} color={COLORS.primary} />
        <Text style={styles.errorTitle}>Phase de proposition fermée</Text>
        <Text style={styles.errorText}>Le tour est actuellement en phase de vote. Revenez au prochain tour!</Text>
        <Button
          label="Retour"
          onPress={() => router.back()}
          size="lg"
          style={{ marginTop: SPACING.lg }}
        />
      </View>
    );
  }

  // Si on a déjà contribué
  if (data.myContribution) {
    return (
      <View style={[styles.container, styles.center]}>
        <Feather name="check-circle" size={48} color={COLORS.success} />
        <Text style={styles.errorTitle}>Proposition déjà soumise</Text>
        <Text style={styles.errorText}>Vous avez déjà proposé une suite pour ce tour</Text>
        <Button
          label="Retour"
          onPress={() => router.back()}
          size="lg"
          style={{ marginTop: SPACING.lg }}
        />
      </View>
    );
  }

  const charCount = content.length;
  const isOverLimit = charCount > MAX_CHARS;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="x" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Ajouter un paragraphe</Text>
        {data.turn?.ends_at && <Timer closesAt={data.turn.ends_at} />}
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Contexte visible */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>CONTEXTE À CONTINUER</Text>
            {data.story?.mode !== 'open' && (
              <Text style={styles.modeBadge}>
                {data.story.mode === 'blind_1' ? '🕵️ Blind 1' : '🕵️ Blind 2'}
              </Text>
            )}
          </View>

          {visibleParagraphs.length > 0 ? (
            <View style={styles.contextCard}>
              {visibleParagraphs.map((para, idx) => (
                <View key={idx} style={styles.paragraphBlock}>
                  <Text style={styles.paragraphText}>{para}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>Aucun paragraphe encore</Text>
          )}
        </View>

        {/* Votre proposition */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>VOTRE PROPOSITION</Text>
            <Text style={styles.charCount}>{charCount} / {MAX_CHARS} CARACTÈRES</Text>
          </View>

          <TextInput
            style={[styles.input, isOverLimit && styles.inputError]}
            placeholder="L'histoire continue...&#10;Inspiration libre, restez cohérent."
            placeholderTextColor={COLORS.textMuted}
            value={content}
            onChangeText={setContent}
            multiline
            maxLength={MAX_CHARS}
          />
        </View>

        {/* C'est votre tour */}
        <View style={styles.section}>
          <View style={styles.turnCard}>
            <Text style={styles.turnTitle}>C'est votre tour !</Text>
            <View style={styles.turnContent}>
              <Avatar
                url={currentProfile?.avatar_url}
                pseudo={currentProfile?.pseudo || 'Vous'}
                size={40}
              />
              <View style={styles.turnInfo}>
                <Text style={styles.turnAuthor}>{currentProfile?.pseudo}</Text>
                <View style={styles.participantBadge}>
                  <Text style={styles.participantText}>PARTICIPANT</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Info footer */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Une fois soumise, votre proposition entrera en phase de vote communautaire. Bonne chance !
          </Text>
        </View>
      </ScrollView>

      {/* Footer avec bouton */}
      <View style={styles.footer}>
        <Button
          label="Soumettre ma proposition"
          onPress={handleSubmit}
          loading={loading}
          disabled={!content.trim() || isOverLimit}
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
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: SPACING.lg,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  scrollContent: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  section: {
    paddingVertical: SPACING.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  modeBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  charCount: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  contextCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  paragraphBlock: {
    marginBottom: SPACING.md,
  },
  paragraphBlock: {
    paddingBottom: SPACING.md,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  paragraphText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    padding: SPACING.md,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: COLORS.text,
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: COLORS.error,
  },
  turnCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  turnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  turnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  turnInfo: {
    flex: 1,
  },
  turnAuthor: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  participantBadge: {
    backgroundColor: COLORS.primary + '20',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    alignSelf: 'flex-start',
  },
  participantText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  infoBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginVertical: SPACING.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
});
