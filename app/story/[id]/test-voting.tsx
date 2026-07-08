import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../lib/supabase/client';
import { Button } from '../../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

export default function TestVotingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleStartVoting = async () => {
    if (!id) return;

    setLoading(true);
    try {
      // Récupérer le tour courant en phase "proposing"
      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', id)
        .eq('phase', 'proposing')
        .maybeSingle();

      if (turnError) throw turnError;
      if (!turn) {
        Alert.alert('Erreur', 'Aucun tour en phase proposing trouvé');
        return;
      }

      // Passer le tour en phase voting
      const { error: updateError } = await supabase
        .from('turns')
        .update({ phase: 'voting' })
        .eq('id', turn.id);

      if (updateError) throw updateError;

      Alert.alert('✅ Succès', 'Le tour est maintenant en phase voting');
      router.push(`/story/${id}/vote` as any);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Erreur lors de la transition');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🧪 Test Vote Phase</Text>
        <Text style={styles.description}>
          Ce bouton change le tour de "proposing" à "voting" pour tester le flux de vote complet.
        </Text>

        <View style={styles.box}>
          <Text style={styles.label}>Actions:</Text>
          <Button
            label="Passer en phase VOTING (test)"
            onPress={handleStartVoting}
            loading={loading}
            size="lg"
          />
        </View>

        <Text style={styles.note}>
          Note: Ceci est un écran de test. En production, les transitions se font automatiquement via une Edge Function déclenchée par cron.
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
