import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';

// Type volontairement restreint : pendant la phase de vote, l'auteur
// n'est jamais chargé ni transmis à ce composant (vote anonyme).
export interface VoteContribution {
  id: string;
  content: string;
  vote_count: number;
}

interface Props {
  contribution: VoteContribution;
  isSelected: boolean;
  canVote: boolean;
  totalVotes: number;
  isVoting?: boolean;
  onVote: (contribId: string) => void;
}

export function VoteCard({ contribution, isSelected, canVote, totalVotes, isVoting, onVote }: Props) {
  const percentage = totalVotes > 0 ? (contribution.vote_count / totalVotes) * 100 : 0;

  return (
    <TouchableOpacity
      style={[styles.card, isSelected && styles.selected, !canVote && styles.voted, isVoting && styles.voting]}
      onPress={() => canVote && !isVoting && onVote(contribution.id)}
      activeOpacity={canVote && !isVoting ? 0.8 : 1}
      disabled={!canVote || isVoting}
    >
      {/* Barre de progression en fond */}
      <View style={[styles.progressBar, { width: `${percentage}%` }]} />

      <View style={styles.content}>
        <Text style={styles.text} numberOfLines={4}>{contribution.content}</Text>

        <View style={styles.footer}>
          <View style={styles.anonymousTag}>
            <Text style={styles.anonymousText}>🕶️ Proposition anonyme</Text>
          </View>
          <View style={styles.voteCount}>
            <Text style={styles.votes}>{contribution.vote_count}</Text>
            <Text style={styles.votesLabel}> votes ({Math.round(percentage)}%)</Text>
          </View>
        </View>

        {isSelected && (
          <View style={styles.selectedBadge}>
            <Text style={styles.selectedText}>✓ Votre vote</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    position: 'relative',
  },
  selected: { borderColor: COLORS.primary, borderWidth: 1.5 },
  voted: { opacity: 0.9 },
  voting: { opacity: 0.6 },
  progressBar: {
    position: 'absolute', top: 0, left: 0, bottom: 0,
    backgroundColor: COLORS.primaryDark,
    opacity: 0.12,
  },
  content: { padding: SPACING.md },
  text: { color: COLORS.text, fontSize: 14, lineHeight: 22, marginBottom: SPACING.md, fontStyle: 'italic' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  anonymousTag: { flexDirection: 'row', alignItems: 'center' },
  anonymousText: { color: COLORS.textMuted, fontSize: 12, fontStyle: 'italic' },
  voteCount: { flexDirection: 'row', alignItems: 'baseline' },
  votes: { color: COLORS.primary, fontWeight: '700', fontSize: 18 },
  votesLabel: { color: COLORS.textMuted, fontSize: 12 },
  selectedBadge: {
    marginTop: 8,
    backgroundColor: '#2E1065',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  selectedText: { color: COLORS.primaryLight, fontSize: 12, fontWeight: '600' },
});