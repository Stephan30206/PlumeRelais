import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Timer } from '../ui/Timer';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';
import type { Story } from '../../lib/supabase/types';

interface Props {
  story: Story;
  currentTurnClosesAt?: string | null;
}

export function StoryCard({ story, currentTurnClosesAt }: Props) {
  const router = useRouter();
  const statusVariant = story.status === 'active' ? 'open' :
    story.status === 'voting' ? 'voting' : 'completed';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/story/${story.id}`)}
      activeOpacity={0.85}
    >
      {story.cover_url && (
        <Image source={{ uri: story.cover_url }} style={styles.cover} />
      )}
      <View style={[styles.content, !story.cover_url && styles.noCover]}>
        <View style={styles.header}>
          <Badge variant={statusVariant} />
          {story.mode !== 'open' && <Badge variant="blind" />}
        </View>

        <Text style={styles.title} numberOfLines={2}>{story.title}</Text>

        <View style={styles.footer}>
          <View style={styles.authorRow}>
            {story.creator && (
              <>
                <Avatar url={story.creator.avatar_url} pseudo={story.creator.pseudo} size={24} />
                <Text style={styles.authorName}>{story.creator.pseudo}</Text>
              </>
            )}
          </View>
          <View style={styles.meta}>
            <Text style={styles.progress}>
              {story.current_turn}/{story.max_contributions} tours
            </Text>
            {currentTurnClosesAt && story.status === 'active' && (
              <Timer closesAt={currentTurnClosesAt} label="" />
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cover: { width: '100%', height: 140 },
  content: { padding: SPACING.md },
  noCover: { paddingTop: SPACING.md },
  header: { flexDirection: 'row', gap: 6, marginBottom: SPACING.sm },
  title: { color: COLORS.text, fontSize: 17, fontWeight: '700', lineHeight: 24, marginBottom: SPACING.md },
  footer: { gap: 8 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authorName: { color: COLORS.textSecondary, fontSize: 13 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progress: { color: COLORS.textMuted, fontSize: 12 },
});