import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useCountdown } from '../../lib/hooks/useCountdown';
import { COLORS, RADIUS } from '../../constants/colors';

interface Props {
  closesAt: string;
  label?: string;
}

export function Timer({ closesAt, label = 'Fermeture dans' }: Props) {
  const { formatted, isExpired, total } = useCountdown(closesAt);
  const isUrgent = total < 5 * 60_000; // moins de 5 minutes

  return (
    <View style={[styles.container, isUrgent && styles.urgent]}>
      <Text style={styles.label}>{isExpired ? 'Tour terminé' : label}</Text>
      {!isExpired && (
        <Text style={[styles.time, isUrgent && styles.urgentTime]}>{formatted}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.surfaceHigh,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  urgent: { backgroundColor: '#4A1010' },
  label: { color: COLORS.textSecondary, fontSize: 12 },
  time: { color: COLORS.text, fontWeight: '700', fontSize: 14, fontVariant: ['tabular-nums'] },
  urgentTime: { color: COLORS.error },
});