import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../lib/supabase/client';
import { Button } from '../../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

export default function TestCloseVotingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleCloseVoting = async () => {
    if (!id) return;

    setLoading(true);
    try {
      // Récupérer le tour en phase "voting"
      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', id)
        .eq('phase', 'voting')
        .maybeSingle();

      if (turnError) throw turnError;
      if (!turn) {
        Alert.alert('Erreur', 'Aucun tour en phase voting trouvé');
        return;
      }

      // Récupérer les contributions non-canoniques
      const { data: contributions, error: contribError } = await supabase
        .from('contributions')
        .select('id, vote_count, author_id, created_at')
        .eq('turn_id', turn.id)
        .eq('is_canon', false)
        .order('vote_count', { ascending: false });

      if (contribError) throw contribError;

      if (!contributions || contributions.length === 0) {
        Alert.alert('Erreur', 'Aucune proposition à voter');
        return;
      }

      // Trouver le gagnant
      let winner = contributions[0];
      
      // Si égalité au premier vote, prendre la première soumise
      if (contributions.length > 1 && contributions[0].vote_count === contributions[1].vote_count) {
        winner = contributions.sort((a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )[0];
      }

      // Marquer le gagnant comme canon
      const { error: updateError } = await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', winner.id);

      if (updateError) throw updateError;

      // Marquer le tour comme "closed"
      const { error: closeError } = await supabase
        .from('turns')
        .update({ phase: 'closed' })
        .eq('id', turn.id);

      if (closeError) throw closeError;

      // Créer le prochain tour
      const nextTurnNumber = turn.turn_number + 1;
      const now = new Date();
      const { data: story } = await supabase
        .from('stories')
        .select('turn_duration_minutes')
        .eq('id', id)
        .single();

      const duration = story?.turn_duration_minutes ?? 60;
      const endsAt = new Date(now.getTime() + duration * 60000).toISOString();

      const { error: insertError } = await supabase
        .from('turns')
        .insert({
          story_id: id,
          turn_number: nextTurnNumber,
          phase: 'proposing',
          ends_at: endsAt,
        });

      if (insertError) throw insertError;

      Alert.alert(
        '✅ Tour clôturé!',
        `La proposition avec ${winner.vote_count} votes devient canon.\nTour ${nextTurnNumber} créé!`
      );
      
      router.push(`/story/${id}` as any);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors de la clôture');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🏆 Clôturer le vote</Text>
        <Text style={styles.description}>
          Ce bouton détermine le gagnant, crée la proposition canonique, et lance le prochain tour.
        </Text>

        <View style={styles.box}>
          <Text style={styles.label}>Actions:</Text>
          <Button
            label="Clôturer le tour et créer le suivant"
            onPress={handleCloseVoting}
            loading={loading}
            size="lg"
          />
        </View>

        <Text style={styles.note}>
          Note: Ceci est un écran de test. En production, cela se fait automatiquement via une Edge Function.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: SPACING.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  box: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  note: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    lineHeight: 18,
  },
});
