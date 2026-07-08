import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS, RADIUS } from '../../constants/colors';

interface Props {
  url?: string | null;
  pseudo: string;
  size?: number;
}

export function Avatar({ url, pseudo, size = 40 }: Props) {
  const initials = pseudo.slice(0, 2).toUpperCase();
  const color = stringToColor(pseudo);

  return url ? (
    <Image source={{ uri: url }} style={[styles.img, { width: size, height: size, borderRadius: size / 2 }]} />
  ) : (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Text style={[styles.initials, { fontSize: size * 0.35 }]}>{initials}</Text>
    </View>
  );
}

function stringToColor(str: string): string {
  const colors = ['#7C3AED', '#0D9488', '#D97706', '#DC2626', '#2563EB', '#059669'];
  let hash = 0;
  for (const ch of str) hash = ch.charCodeAt(0) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

const styles = StyleSheet.create({
  img: { resizeMode: 'cover' },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#FFF', fontWeight: '700' },
});