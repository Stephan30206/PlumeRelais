import React, { useState } from 'react';
import { View, FlatList, Text, StyleSheet, Alert, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase/client';
import { VoteCard, type VoteContribution } from '../../../components/vote/VoteCard';
import { useAuthStore } from '../../../lib/store/authStore';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vote-screen', id, profile?.id],
    queryFn: async () => {
      if (!profile?.id) throw new Error('No user');

      // 1. Récupérer l'histoire et vérifier qu'on est membre
      const { data: story, error: storyError } = await supabase
        .from('stories')
        .select('*')
        .eq('id', id)
        .single();

      if (storyError) throw storyError;

      const { data: isMember } = await supabase
        .from('story_members')
        .select('user_id')
        .eq('story_id', id)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (!isMember && story.creator_id !== profile.id) {
        throw new Error('Vous n\'êtes pas membre de cette histoire');
      }

      // 2. Récupérer le tour en phase voting
      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', id)
        .eq('phase', 'voting')
        .maybeSingle();

      if (turnError) throw turnError;
      if (!turn) return null; // Pas de tour en voting

      // 3. Récupérer les propositions (non-canoniques) du tour
      // NOTE: on ne récupère volontairement PAS l'auteur ici. Le vote est
      // anonyme (voir le texte affiché dans la FAQ ci-dessous) : afficher
      // le pseudo/avatar de l'auteur pendant la phase de vote romprait
      // l'impartialité annoncée aux utilisateurs.
      const { data: contributions, error: contribError } = await supabase
        .from('contributions')
        .select('id, story_id, turn_id, content, vote_count, is_canon, created_at')
        .eq('turn_id', turn.id)
        .eq('is_canon', false)
        .order('vote_count', { ascending: false });

      if (contribError) throw contribError;

      // 4. Récupérer si on a déjà voté ce tour
      const { data: myVote, error: voteError } = await supabase
        .from('votes')
        .select('contribution_id')
        .eq('turn_id', turn.id)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (voteError) throw voteError;

      return {
        turn,
        story,
        contributions: (contributions ?? []) as VoteContribution[],
        myVote: myVote?.contribution_id ?? null,
      };
    },
    enabled: !!profile?.id && !!id,
    staleTime: 5000,
  });

  // Déclarer useMutation avant les early returns
  const voteMutation = useMutation({
    retry: 0,
    mutationFn: async (contribId: string) => {
      if (!data?.turn || !profile?.id) throw new Error('Données manquantes');

      // Double-vérification: Vérifier en DB qu'on n'a pas déjà voté (protection anti double-tap)
      const { data: existingVote, error: checkError } = await supabase
        .from('votes')
        .select('id')
        .eq('turn_id', data.turn.id)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingVote) {
        throw new Error('Vous avez déjà voté pour ce tour');
      }

      // Insérer le vote (le trigger SQL incrémente automatiquement vote_count)
      const { error: insertError } = await supabase
        .from('votes')
        .insert({
          turn_id: data.turn.id,
          user_id: profile.id,
          contribution_id: contribId,
        });

      if (insertError) throw insertError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vote-screen', id, profile?.id] });
      Alert.alert('✅ Vote enregistré !', 'Votre vote a bien été pris en compte.');
    },
    onError: (e: Error) => Alert.alert('Erreur', e.message),
  });

  // Tous les hooks AVANT les returns
  const totalVotes = data?.contributions?.reduce((sum, c) => sum + c.vote_count, 0) ?? 0;
  const canVote: boolean = Boolean(!data?.myVote && data?.contributions && data.contributions.length > 0);
  const isVoting = voteMutation.isPending;

  // Early returns APRÈS les hooks
  if (isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: COLORS.textSecondary }}>Chargement…</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={[styles.container, styles.center]}>
        <Feather name="alert-circle" size={48} color={COLORS.primary} />
        <Text style={styles.errorTitle}>Pas de vote en cours</Text>
        <Text style={styles.errorText}>Le tour n'est pas en phase de vote pour le moment</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{
        title: 'Voter pour la suite',
        presentation: 'modal',
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerRight: () => (
          <TouchableOpacity
            onPress={() => refetch()}
            style={{ marginRight: SPACING.md }}
          >
            <Feather name="refresh-cw" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        ),
      }} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Story Title */}
        <View style={styles.titleSection}>
          <Text style={styles.title}>{data?.story?.title || 'Histoire'}</Text>
        </View>

        {/* Status Badge */}
        <View style={styles.statusContainer}>
          <View style={styles.statusBadge}>
            <Feather name="clock" size={14} color={COLORS.warning} />
            <Text style={styles.statusText}>Phase de Vote</Text>
          </View>
          <Text style={styles.statusHint}>
            {data?.myVote
              ? '✓ Vous avez voté. Merci pour votre participation !'
              : 'Choisissez la suite qui deviendra officielle pour ce chapitre.'}
          </Text>
        </View>

        {/* Vote Counter */}
        <View style={styles.voteCounter}>
          <Text style={styles.voteCountLabel}>{totalVotes} votes totaux</Text>
          <Text style={styles.voteCountPercent}>{data?.contributions.length || 0} propositions</Text>
        </View>

        {/* Vote Cards List */}
        {data?.contributions && data.contributions.length > 0 ? (
          <View style={styles.cardsContainer}>
            {data.contributions.map((item: VoteContribution) => (
              <VoteCard
                key={item.id}
                contribution={item}
                isSelected={data.myVote === item.id}
                canVote={canVote}
                isVoting={isVoting}
                totalVotes={totalVotes}
                onVote={(cid) => voteMutation.mutate(cid)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>Aucune proposition</Text>
            <Text style={styles.emptyText}>Revenez quand des contributions seront soumises</Text>
          </View>
        )}

        {/* How It Works Section */}
        <View style={styles.faqSection}>
          <View style={styles.faqHeader}>
            <Feather name="help-circle" size={16} color={COLORS.primary} />
            <Text style={styles.faqTitle}>Comment ça marche ?</Text>
          </View>
          <Text style={styles.faqText}>
            Les propositions sont anonymes pendant la phase de vote pour garantir l'impartialité. À la fin du temps imparti, la proposition ayant reçu le plus de votes sera fusionnée à l'histoire officielle.
          </Text>
        </View>

        <View style={{ height: SPACING.lg }} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  errorTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg },
  errorText: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm, textAlign: 'center' },
  backBtn: { marginTop: SPACING.lg, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.primary, borderRadius: RADIUS.md },
  backBtnText: { color: '#FFF', fontWeight: '600', textAlign: 'center' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, marginTop: SPACING.sm },
  titleSection: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statusContainer: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.warning + '15',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
    marginBottom: SPACING.sm,
  },
  statusText: { fontSize: 13, fontWeight: '600', color: COLORS.warning },
  statusHint: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  voteCounter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  voteCountLabel: { fontSize: 13, color: COLORS.textMuted },
  voteCountPercent: { fontSize: 13, color: COLORS.textMuted },
  cardsContainer: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg, gap: SPACING.md },
  faqSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  faqHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  faqTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  faqText: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
});