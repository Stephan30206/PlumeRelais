import { useMemo } from 'react';
import type { Profile } from '../supabase/types';

export interface Badge {
  id: string;
  emoji: string;
  label: string;
  description: string;
  color: string;
}

const BADGES: Array<Badge & { condition: (p: Profile) => boolean }> = [
  { id: 'first_canon', emoji: '✨', label: 'Premier souffle', description: 'Première contribution canonique', color: '#C4B5FD', condition: (p) => p.canon_count >= 1 },
  { id: 'storyteller', emoji: '📖', label: 'Conteur', description: '5 contributions canoniques', color: '#93C5FD', condition: (p) => p.canon_count >= 5 },
  { id: 'creative', emoji: '🏅', label: 'Créatif', description: '10 canons', color: '#6EE7B7', condition: (p) => p.canon_count >= 10 },
  { id: 'master', emoji: '🏆', label: 'Maître du Canon', description: '25 canons', color: '#FCD34D', condition: (p) => p.canon_count >= 25 },
  { id: 'legend', emoji: '⭐', label: 'Auteur légendaire', description: '50 canons', color: '#F97316', condition: (p) => p.canon_count >= 50 },
  { id: 'scorer', emoji: '💎', label: 'Génie créatif', description: 'Score > 500', color: '#A78BFA', condition: (p) => p.score >= 500 },
];

export function useReputation(profile: Profile | null) {
  const earnedBadges = useMemo(
    () => (profile ? BADGES.filter((b) => b.condition(profile)) : []),
    [profile]
  );
  const nextBadge = useMemo(
    () => profile ? BADGES.find((b) => !b.condition(profile)) : null,
    [profile]
  );
  return { earnedBadges, nextBadge };
}