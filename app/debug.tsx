import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useAuthStore } from '../lib/store/authStore';
import { supabase } from '../lib/supabase/client';
import { COLORS, SPACING, RADIUS } from '../constants/colors';

export default function DebugScreen() {
  const { profile } = useAuthStore();
  const [storyId, setStoryId] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testContributions = async () => {
    if (!storyId) {
      Alert.alert('Erreur', 'Entrez un story ID');
      return;
    }
    setLoading(true);
    try {
      // Récupérer toutes les turns
      const { data: turns } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', storyId);

      // Récupérer toutes les contributions
      const { data: contribs } = await supabase
        .from('contributions')
        .select('*, author:profiles!author_id(id, pseudo)')
        .eq('story_id', storyId);

      setResult({
        turns: turns ?? [],
        contributions: contribs ?? [],
      });
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>🐛 Debug</Text>
      
      <View style={styles.section}>
        <Text style={styles.label}>User ID: {profile?.id}</Text>
        <Text style={styles.label}>Pseudo: {profile?.pseudo}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Story ID:</Text>
        <TextInput
          style={styles.input}
          placeholder="Entrez un story ID"
          value={storyId}
          onChangeText={setStoryId}
        />
        <TouchableOpacity
          style={styles.btn}
          onPress={testContributions}
          disabled={loading}
        >
          <Text style={styles.btnText}>
            {loading ? 'Chargement...' : 'Tester les contributions'}
          </Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={styles.section}>
          <Text style={styles.label}>Tours ({result.turns.length}):</Text>
          {result.turns.map((t: any) => (
            <View key={t.id} style={styles.item}>
              <Text style={styles.itemText}>Tour {t.turn_number} - {t.phase}</Text>
              <Text style={styles.itemText}>ID: {t.id}</Text>
            </View>
          ))}

          <Text style={[styles.label, { marginTop: SPACING.lg }]}>
            Contributions ({result.contributions.length}):
          </Text>
          {result.contributions.map((c: any) => (
            <View key={c.id} style={styles.item}>
              <Text style={styles.itemText}>
                {c.author?.pseudo || 'Unknown'} - Votes: {c.vote_count}
              </Text>
              <Text style={styles.itemText}>Canon: {c.is_canon ? 'OUI' : 'NON'}</Text>
              <Text style={styles.itemText}>{c.content.substring(0, 50)}...</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.lg },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginBottom: SPACING.sm },
  input: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '600' },
  item: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  itemText: { fontSize: 11, color: COLORS.text, lineHeight: 16 },
});
