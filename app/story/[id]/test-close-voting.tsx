import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase/client';
import { Button } from '../../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../../constants/colors';

export default function TestCloseVotingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const handleCloseVoting = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('advance-turn-phases');
      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: ['story', id] });
      Alert.alert(
        'Tour traité',
        data?.processed
          ? 'Le gagnant a été canonisé et le prochain tour a été créé.'
          : 'Aucun tour arrivé à échéance à traiter.'
      );
      router.replace(`/story/${id}` as any);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || 'Impossible de clôturer le vote');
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
