import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, RADIUS } from '../../constants/colors';

type Variant = 'canon' | 'blind' | 'voting' | 'completed' | 'draft' | 'open';

const CONFIG: Record<Variant, { label: string; bg: string; color: string }> = {
  canon: { label: '⭐ Canon', bg: '#431407', color: COLORS.accent },
  blind: { label: '🕵️ Aveugle', bg: '#2E1065', color: COLORS.primaryLight },
  voting: { label: '🗳️ Vote', bg: '#065F46', color: COLORS.success },
  completed: { label: '✅ Terminée', bg: '#1F2937', color: '#9CA3AF' },
  draft: { label: '📝 Brouillon', bg: '#1F2937', color: '#9CA3AF' },
  open: { label: '🟢 Ouverte', bg: '#14532D', color: COLORS.success },
};

export function Badge({ variant }: { variant: Variant }) {
  const cfg = CONFIG[variant];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  text: { fontSize: 11, fontWeight: '600' },
});