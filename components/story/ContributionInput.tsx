import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, ScrollView } from 'react-native';
import { z } from 'zod';
import { Button } from '../ui/Button';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';

const schema = z.object({
  content: z.string()
    .min(50, 'Votre paragraphe doit faire au moins 50 caractères.')
    .max(1000, 'Maximum 1000 caractères.'),
});

interface Props {
  visibleParagraphs: string[];  // ce que l'auteur peut voir selon le mode
  onSubmit: (content: string) => Promise<void>;
  loading?: boolean;
  mode: 'blind_1' | 'blind_2' | 'open';
}

export function ContributionInput({ visibleParagraphs, onSubmit, loading, mode }: Props) {
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const result = schema.safeParse({ content });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setError(null);
    await onSubmit(content);
    setContent('');
  };

  const modeLabel = mode === 'blind_1' ? 'Mode aveugle (1 paragraphe)' :
    mode === 'blind_2' ? 'Mode aveugle (2 paragraphes)' : 'Mode ouvert';

  return (
    <View style={styles.container}>
      {/* Contexte visible */}
      <View style={styles.contextBox}>
        <Text style={styles.contextLabel}>🕵️ {modeLabel} — vous voyez :</Text>
        <ScrollView style={styles.contextScroll} nestedScrollEnabled>
          {visibleParagraphs.map((p, i) => (
            <Text key={i} style={styles.contextText}>"{p}"</Text>
          ))}
        </ScrollView>
      </View>

      {/* Zone de saisie */}
      <Text style={styles.inputLabel}>Votre suite ({content.length}/1000)</Text>
      <TextInput
        style={styles.input}
        multiline
        numberOfLines={6}
        placeholder="Continuez l'histoire..."
        placeholderTextColor={COLORS.textMuted}
        value={content}
        onChangeText={setContent}
        maxLength={1000}
        textAlignVertical="top"
      />
      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.actions}>
        <Text style={styles.hint}>{content.length < 50 ? `Encore ${50 - content.length} car. minimum` : '✓ Longueur valide'}</Text>
        <Button
          label="Proposer ma suite"
          onPress={handleSubmit}
          loading={loading}
          disabled={content.length < 50}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: SPACING.md },
  contextBox: {
    backgroundColor: COLORS.surfaceHigh,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  contextLabel: { color: COLORS.primary, fontSize: 12, fontWeight: '600', marginBottom: 8 },
  contextScroll: { maxHeight: 120 },
  contextText: { color: COLORS.text, fontSize: 14, fontStyle: 'italic', lineHeight: 22, marginBottom: 6 },
  inputLabel: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surfaceHigh,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 24,
    minHeight: 140,
    marginBottom: 8,
  },
  error: { color: COLORS.error, fontSize: 13, marginBottom: 8 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hint: { color: COLORS.textMuted, fontSize: 12 },
});
