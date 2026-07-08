import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Avatar } from '../ui/Avatar';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';
import type { Contribution } from '../../lib/supabase/types';

interface Props {
  contribution: Contribution;
  isCanon?: boolean;
  isNew?: boolean; // déclenche l'animation d'entrée
  turnNumber: number;
}

export function ParagraphReveal({ contribution, isCanon, isNew, turnNumber }: Props) {
  const opacity = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  const translateY = useRef(new Animated.Value(isNew ? 20 : 0)).current;

  useEffect(() => {
    if (isNew) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, friction: 6, useNativeDriver: true }),
      ]).start();
    }
  }, [isNew]);

  return (
    <Animated.View style={[styles.container, isCanon && styles.canonContainer,
      { opacity, transform: [{ translateY }] }]}>
      <View style={styles.turnLabel}>
        <Text style={styles.turnNumber}>#{turnNumber}</Text>
        {isCanon && <Text style={styles.canonStar}>⭐ Canon</Text>}
      </View>
      <Text style={[styles.text, isCanon && styles.canonText]}>
        {contribution.content}
      </Text>
      {contribution.author && (
        <View style={styles.authorRow}>
          <Avatar url={contribution.author.avatar_url} pseudo={contribution.author.pseudo} size={20} />
          <Text style={styles.authorName}>par {contribution.author.pseudo}</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surfaceHigh,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.border,
  },
  canonContainer: {
    borderLeftColor: COLORS.accent,
    backgroundColor: '#1A1208',
  },
  turnLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  turnNumber: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  canonStar: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  text: { color: COLORS.text, fontSize: 16, lineHeight: 26, fontStyle: 'italic' },
  canonText: { color: '#FEF3C7' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  authorName: { color: COLORS.textMuted, fontSize: 12 },
});