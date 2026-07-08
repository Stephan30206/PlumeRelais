import React, { useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, Text, RefreshControl, TextInput } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase/client';
import { StoryCard } from '../../components/story/StoryCard';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';
import { useAuthStore } from '../../lib/store/authStore';

type FilterTab = 'all' | 'active' | 'trending';

async function fetchStories(filter: FilterTab, userId: string) {
  let query = supabase
    .from('stories')
    .select(`
      *, 
      creator:profiles!creator_id(id, pseudo, avatar_url),
      story_members(user_id)
    `);

  if (filter === 'active') {
    query = query.in('status', ['active', 'voting']);
  } else if (filter === 'trending') {
    query = query.order('member_count', { ascending: false });
  }

  const { data, error } = await query
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data || [];
}

export default function FeedScreen() {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { profile } = useAuthStore();
  const router = useRouter();

  const { data: stories = [], isLoading, refetch } = useQuery({
    queryKey: ['stories', filter, profile?.id],
    queryFn: () => fetchStories(filter, profile?.id || ''),
    enabled: !!profile?.id,
  });

  const filteredStories = stories.filter(story =>
    story.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const FILTERS: { key: FilterTab; label: string; icon: string }[] = [
    { key: 'all', label: 'Tous', icon: 'grid' },
    { key: 'active', label: 'Actifs', icon: 'zap' },
    { key: 'trending', label: 'Tendances', icon: 'trending-up' },
  ];

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Feather name="search" size={18} color={COLORS.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher une histoire..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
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
              color={filter === f.key ? COLORS.primary : COLORS.textMuted}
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

      {/* Stories List */}
      <FlatList
        data={filteredStories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => router.push(`/story/${item.id}`)}>
            <StoryCard story={item as any} />
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={COLORS.primary} />}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyState}>
              <Feather name="book" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Aucune histoire</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Aucun résultat trouvé' : 'Revenez bientôt!'}
              </Text>
            </View>
          ) : null
        }
      />

      {/* FAB : Créer une histoire */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/story/create')}
        activeOpacity={0.8}
      >
        <Feather name="edit-3" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchIcon: {
    marginRight: SPACING.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    fontSize: 13,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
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
  list: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    paddingBottom: 80,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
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
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
