import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase/client';
import { ParagraphReveal } from '../../components/story/ParagraphReveal';
import { Timer } from '../../components/ui/Timer';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStoryStore } from '../../lib/store/storyStore';
import { useStoryRealtime } from '../../lib/hooks/useRealtime';
import { useAuthStore } from '../../lib/store/authStore';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';
import type { Contribution, Turn } from '../../lib/supabase/types';

export default function StoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile } = useAuthStore();
  const { setCurrentStory, setCurrentTurn, setContributions, setMyContribution,
          currentStory, currentTurn, contributions, myContribution } = useStoryStore();

  // Activer le temps réel
  useStoryRealtime(id);

  const { data, isLoading } = useQuery({
    queryKey: ['story', id],
    queryFn: async () => {
      const [storyRes, turnsRes, contribRes, memberRes] = await Promise.all([
        supabase.from('stories').select('*, creator:profiles!creator_id(*)').eq('id', id).single(),
        supabase.from('turns').select('*').eq('story_id', id).order('turn_number', { ascending: true }),
        supabase.from('contributions').select('*, author:profiles!author_id(*)').eq('story_id', id).order('created_at', { ascending: true }),
        supabase.from('story_members').select('user_id').eq('story_id', id).eq('user_id', profile?.id ?? '').maybeSingle(),
      ]);

      console.log('=== DEBUG STORY ID:', id);
      console.log('=== DEBUG contribRes.error:', contribRes.error);
      console.log('=== DEBUG contribRes.data.length:', contribRes.data?.length);
      console.log(
        '=== DEBUG contribRes.data (is_canon values):',
        contribRes.data?.map((contribution) => ({
          id: contribution.id,
          is_canon: contribution.is_canon,
          turn_id: contribution.turn_id,
        })),
      );
      console.log('=== DEBUG turnsRes.error:', turnsRes.error);
      console.log(
        '=== DEBUG turnsRes.data:',
        turnsRes.data?.map((turn) => ({
          id: turn.id,
          phase: turn.phase,
          canon_contribution_id: turn.canon_contribution_id,
        })),
      );

      const turns = turnsRes.data ?? [];
      const currentTurn = turns[turns.length - 1] ?? null;
      const canonIds = new Set(
        turns
          .map((turn) => turn.canon_contribution_id)
          .filter((contributionId): contributionId is string => !!contributionId),
      );
      const canonContribs = (contribRes.data ?? []).filter(
        (contribution) => contribution.is_canon || canonIds.has(contribution.id),
      );

      console.log('=== DEBUG canonIds:', Array.from(canonIds));
      console.log('=== DEBUG canonContribs.length:', canonContribs.length);

      let myContribution = null;
      if (currentTurn && profile?.id) {
        const { data } = await supabase
          .from('contributions')
          .select('*, author:profiles!author_id(*)')
          .eq('turn_id', currentTurn.id)
          .eq('author_id', profile.id)
          .maybeSingle();
        myContribution = data;
      }

      return {
        story: storyRes.data,
        currentTurn,
        canonContribs,
        myContribution,
        isMember: !!memberRes.data,
      };
    },
    enabled: !!id && !!profile?.id,
    refetchInterval: 5000,
    staleTime: 0,
  });

  useEffect(() => {
    if (data?.story) setCurrentStory(data.story as any);
    if (data?.currentTurn) setCurrentTurn(data.currentTurn as Turn);
    setContributions((data?.canonContribs ?? []) as Contribution[]);
    setMyContribution((data?.myContribution ?? null) as Contribution | null);
  }, [data]);

  const handleJoin = async () => {
    try {
      await supabase.from('story_members').insert({ story_id: id, user_id: profile!.id });
      // Force la réactualisation après rejoindre
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['story', id] });
      }, 500);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors de la participation');
    }
  };

  if (isLoading || !data?.story) return (
    <View style={[styles.container, styles.center]}>
      <Text style={{ color: COLORS.textSecondary }}>Chargement…</Text>
    </View>
  );

  const { story, currentTurn: turn, canonContribs, isMember } = data;
  const canContribute = isMember && turn?.phase === 'proposing' && !myContribution;
  const canVote = isMember && turn?.phase === 'voting';

  return (
    <>
      <Stack.Screen options={{
        title: story.title,
        headerStyle: { backgroundColor: COLORS.bg },
        headerTintColor: COLORS.text,
        headerShown: true,
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: SPACING.md, marginRight: SPACING.md }}>
            {/* Test buttons - remove in production */}
            <TouchableOpacity
              onPress={() => router.push(`/story/${id}/test-voting` as any)}
            >
              <Feather name="play-circle" size={24} color={COLORS.warning} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(`/story/${id}/test-close-voting` as any)}
            >
              <Feather name="check-circle" size={24} color={COLORS.success} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => Alert.alert('Notifications', 'Aucune nouvelle notification')}
            >
              <Feather name="bell" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        ),
      }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Cover image */}
        {story.cover_url && (
          <Image source={{ uri: story.cover_url }} style={styles.heroImage} />
        )}

        {/* Header avec titre et créateur */}
        <View style={styles.header}>
          <Text style={styles.title}>{story.title}</Text>
          <View style={styles.creatorInfo}>
            {story.creator?.avatar_url && (
              <Image
                source={{ uri: story.creator.avatar_url }}
                style={styles.avatar}
              />
            )}
            <View>
              <Text style={styles.creatorName}>Par {story.creator?.pseudo}</Text>
              <Text style={styles.creatorBio}>{story.creator?.bio || 'Créateur'}</Text>
            </View>
          </View>
        </View>

        {/* Status et badges */}
        <View style={styles.statusContainer}>
          <View style={styles.statusBadges}>
            <Badge variant={story.status === 'active' ? 'open' : story.status === 'voting' ? 'voting' : 'completed'} />
            {story.mode !== 'open' && <Badge variant="blind" />}
          </View>
          {turn?.ends_at && <Timer closesAt={turn.ends_at} />}
        </View>

        {/* Contenu de l'histoire */}
        <View style={styles.narrative}>
          <Text style={styles.sectionTitle}>L'histoire</Text>
          {canonContribs.length === 0 ? (
            <Text style={styles.empty}>Aucun paragraphe encore. Soyez le premier à écrire !</Text>
          ) : (
            canonContribs.map((c, i) => (
              <View key={c.id} style={styles.paragraphBlock}>
                <View style={styles.paragraphHeader}>
                  <Text style={styles.paragraphNumber}>Paragraphe {i + 1}</Text>
                  {c.author && (
                    <Text style={styles.paragraphAuthor}>par {c.author.pseudo}</Text>
                  )}
                </View>
                <Text style={styles.paragraphText}>{c.content}</Text>
              </View>
            ))
          )}
        </View>

        {/* Actions principales */}
        <View style={styles.actions}>
          {!isMember && story.status !== 'completed' && (
            <Button label="Rejoindre cette histoire" onPress={handleJoin} size="lg" />
          )}
          {canContribute && (
            <Button
              label="Proposer la suite"
              onPress={() => router.push(`/story/${id}/contribute` as any)}
              size="lg"
            />
          )}
          {canVote && (
            <Button
              label="Voter pour la meilleure suite"
              onPress={() => router.push(`/story/${id}/vote` as any)}
              size="lg"
              variant="secondary"
            />
          )}
          {myContribution && turn?.phase === 'proposing' && (
            <View style={styles.myContribBox}>
              <View style={styles.myContribHeader}>
                <Feather name="check-circle" size={16} color={COLORS.success} />
                <Text style={styles.myContribLabel}>Votre proposition est soumise</Text>
              </View>
              <Text style={styles.myContribText} numberOfLines={3}>{myContribution.content}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingTop: 20, paddingBottom: 60 },
  heroImage: { width: '100%', height: 200, backgroundColor: COLORS.surface },
  header: { marginBottom: SPACING.lg, paddingHorizontal: SPACING.md, paddingTop: SPACING.lg },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: SPACING.md,
  },
  creatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
  },
  creatorName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  creatorBio: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: COLORS.border,
  },
  statusBadges: { flexDirection: 'row', gap: 8 },
  narrative: { marginBottom: SPACING.lg, paddingHorizontal: SPACING.md },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  empty: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: SPACING.lg,
  },
  paragraphBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  paragraphHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  paragraphNumber: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  paragraphAuthor: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  paragraphText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 22,
  },
  actions: { gap: SPACING.md, marginTop: SPACING.lg, paddingHorizontal: SPACING.md },
  myContribBox: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.primary,
  },
  myContribHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  myContribLabel: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  myContribText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
  },
  testBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.warning + '20',
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.warning,
  },
  testBtnText: {
    color: COLORS.warning,
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 13,
  },
});
