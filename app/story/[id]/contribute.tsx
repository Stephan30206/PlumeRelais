import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../lib/store/authStore';
import { Timer } from '../../../components/ui/Timer';
import { Button } from '../../../components/ui/Button';
import { ContributionInput } from '../../../components/story/ContributionInput';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

export default function ContributeScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { profile: currentProfile } = useAuthStore();
  const [loading, setLoading] = useState(false);

  // Récupérer les données nécessaires
  const { data, isLoading } = useQuery({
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

  const handleSubmit = async (content: string) => {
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

      {/* Toute la logique de saisie (contexte visible, validation, soumission)
          vit désormais dans un seul endroit : ContributionInput. */}
      <ContributionInput
        visibleParagraphs={visibleParagraphs}
        onSubmit={handleSubmit}
        loading={loading}
        mode={data.story.mode}
      />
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
});