import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase/client';
import { useAuthStore } from '../../lib/store/authStore';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';
import { Avatar } from '../../components/ui/Avatar';
import type { Profile, Story } from '../../lib/supabase/types';

type ExploreFilter = 'recent' | 'active' | 'in-voting';

interface ExploreStory extends Omit<Story, 'creator'> {
  creator?: Pick<Profile, 'id' | 'pseudo' | 'avatar_url'>;
  story_members?: { user_id: string }[];
  member_count?: number;
  is_member?: boolean;
  last_paragraph?: string;
  active_turn_count?: number;
}

export default function ExploreScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ExploreFilter>('recent');

  const { data: stories = [], isLoading, refetch } = useQuery({
    queryKey: ['explore-stories', filter, profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];

      // Récupérer les histoires que l'user a déjà rejointes
      const { data: userStories } = await supabase
        .from('story_members')
        .select('story_id')
        .eq('user_id', profile.id);

      const userStoryIds = userStories?.map(s => s.story_id) || [];

      // Construire la query
      let query = supabase
        .from('stories')
        .select(`
          *,
          creator:profiles!creator_id(id, pseudo, avatar_url),
          story_members(user_id)
        `)
        .eq('visibility', 'public')
        .eq('status', 'active');

      // Exclure les histoires où l'user est déjà membre
      if (userStoryIds.length > 0) {
        query = query.not('id', 'in', `(${userStoryIds.join(',')})`);
      }

      if (filter === 'recent') {
        query = query.order('created_at', { ascending: false });
      } else if (filter === 'active') {
        // Histoires avec beaucoup de tours
        query = query.order('current_turn', { ascending: false });
      } else if (filter === 'in-voting') {
        // Histoires avec un tour en phase voting
        query = query.eq('status', 'active');
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;

      // Pour chaque histoire, récupérer le dernier paragraphe canon
      const storiesWithDetails = await Promise.all(
        (data || []).map(async (story) => {
          const { data: lastPara } = await supabase
            .from('contributions')
            .select('content')
            .eq('story_id', story.id)
            .eq('is_canon', true)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          const { count: turnVoting } = await supabase
            .from('turns')
            .select('*', { count: 'exact', head: true })
            .eq('story_id', story.id)
            .eq('phase', 'voting');

          return {
            ...story,
            last_paragraph: lastPara?.content || '',
            active_turn_count: turnVoting || 0,
            is_member: userStoryIds.includes(story.id),
          };
        })
      );

      // Filtrer par vote phase si nécessaire
      if (filter === 'in-voting') {
        return storiesWithDetails.filter(s => s.active_turn_count > 0);
      }

      return storiesWithDetails;
    },
    enabled: !!profile?.id,
  });

  const joinMutation = useMutation({
    mutationFn: async (storyId: string) => {
      const { error } = await supabase
        .from('story_members')
        .insert({
          story_id: storyId,
          user_id: profile!.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['explore-stories', filter, profile?.id] });
      Alert.alert('✅ Succès', 'Vous avez rejoint cette histoire!');
    },
    onError: (err: any) => {
      Alert.alert('Erreur', err?.message || 'Impossible de rejoindre');
    },
  });

  const FILTERS: { key: ExploreFilter; label: string; icon: string }[] = [
    { key: 'recent', label: 'Récentes', icon: 'clock' },
    { key: 'active', label: 'Actives', icon: 'zap' },
    { key: 'in-voting', label: 'En vote', icon: 'thumbs-up' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Découvrir</Text>
        <Text style={styles.subtitle}>Des histoires publiques à rejoindre</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Feather
              name={f.icon as any}
              size={16}
              color={filter === f.key ? '#FFF' : COLORS.textMuted}
            />
            <Text
              style={[
                styles.filterTabText,
                filter === f.key && styles.filterTabTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.divider} />

      {/* Stories List */}
      <FlatList
        data={stories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExploreStoryCard
            story={item as ExploreStory}
            onPress={() => router.push(`/story/${item.id}`)}
            onJoin={() => joinMutation.mutate(item.id)}
            isJoining={joinMutation.isPending}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Aucune histoire</Text>
              <Text style={styles.emptySubtitle}>
                Pas d'histoire publique disponible pour le moment. Revenez bientôt!
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

// Composant custom pour afficher une histoire explorable
function ExploreStoryCard({
  story,
  onPress,
  onJoin,
  isJoining,
}: {
  story: ExploreStory;
  onPress: () => void;
  onJoin: () => void;
  isJoining: boolean;
}) {
  return (
    <View style={styles.storyCard}>
      {/* Cover Image */}
      {story.cover_url && (
        <Image source={{ uri: story.cover_url }} style={styles.cover} />
      )}

      {/* Content */}
      <View style={styles.storyContent}>
        {/* Title & Creator */}
        <View style={styles.titleSection}>
          <Text style={styles.title} numberOfLines={2}>
            {story.title}
          </Text>
          {story.creator && (
            <View style={styles.creatorRow}>
              <Avatar
                url={story.creator.avatar_url}
                pseudo={story.creator.pseudo}
                size={20}
              />
              <Text style={styles.creatorName}>par {story.creator.pseudo}</Text>
            </View>
          )}
        </View>

        {/* Last Paragraph */}
        {story.last_paragraph && (
          <Text style={styles.paragraph} numberOfLines={2}>
            {story.last_paragraph}
          </Text>
        )}

        {/* Stats & Action */}
        <View style={styles.footer}>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Feather name="users" size={14} color={COLORS.textMuted} />
              <Text style={styles.statText}>{story.story_members?.length || 0}</Text>
            </View>
            <View style={styles.stat}>
              <Feather name="layers" size={14} color={COLORS.textMuted} />
              <Text style={styles.statText}>{story.current_turn}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.joinBtn, isJoining && styles.joinBtnDisabled]}
            onPress={onJoin}
            disabled={isJoining}
          >
            <Feather name="plus-circle" size={16} color="#FFF" />
            <Text style={styles.joinBtnText}>
              {isJoining ? 'Rejoins...' : 'Rejoindre'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    paddingTop: SPACING.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: SPACING.xs,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  filterTabTextActive: {
    color: '#FFF',
  },
  divider: {
    height: 0.5,
    backgroundColor: COLORS.border,
  },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  storyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cover: {
    width: '100%',
    height: 150,
    backgroundColor: COLORS.surface,
  },
  storyContent: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  titleSection: {
    gap: SPACING.sm,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  creatorName: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  stats: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
  },
  joinBtnDisabled: {
    opacity: 0.6,
  },
  joinBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
