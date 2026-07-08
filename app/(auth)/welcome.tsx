import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, TextInput } from 'react-native';
import { Link } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

const CONCEPT_FEATURES = [
  {
    icon: 'book-open',
    title: 'Relais Aveugle',
    description: 'Écrivez la suite de l\'histoire en ne voyant que le dernier paragraphe est un mystère à découvrir',
  },
  {
    icon: 'users',
    title: 'Votes Collectifs',
    description: 'La communauté choisit la meilleure suite. Le meilleur devient canon.',
  },
  {
    icon: 'award',
    title: 'Vos Créations',
    description: 'Gagnez des badges, montez en réputation et inspirez les autres écrivains.',
  },
];

const SAMPLE_AVATARS = [
  { id: 1, initials: 'AR', color: '#6366F1' },
  { id: 2, initials: 'MB', color: '#EC4899' },
  { id: 3, initials: 'LJ', color: '#3B82F6' },
  { id: 4, initials: 'SC', color: '#F59E0B' },
];

export default function WelcomeScreen() {
  const [pseudonym, setPseudonym] = useState('');

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Section */}
      <View style={styles.hero}>
        <View style={styles.logoContainer}>
          <View style={styles.logoBg}>
            <Feather name="feather" size={48} color={COLORS.primary} />
          </View>
        </View>
        <Text style={styles.heroTitle}>L'histoire s'écrit ensemble</Text>
        <Text style={styles.heroSubtitle}>
          Participez à des histoires collaboratives où chaque paragraphe est un mystère à découvrir
        </Text>
      </View>

      {/* Concept Section */}
      <View style={styles.conceptSection}>
        <Text style={styles.sectionTitle}>LE CONCEPT</Text>
        <View style={styles.conceptGrid}>
          {CONCEPT_FEATURES.map((feature) => (
            <View key={feature.title} style={styles.conceptCard}>
              <View style={styles.iconContainer}>
                <Feather name={feature.icon as any} size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.conceptCardTitle}>{feature.title}</Text>
              <Text style={styles.conceptCardDesc}>{feature.description}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Plume Selection Section */}
      <View style={styles.plumeSection}>
        <Text style={styles.sectionTitle}>Choisissez votre Plume</Text>
        <Text style={styles.plumeSubtitle}>Rejoignez nos écrivains</Text>
        <View style={styles.avatarGrid}>
          {SAMPLE_AVATARS.map((avatar) => (
            <View
              key={avatar.id}
              style={[
                styles.avatarCard,
                { backgroundColor: avatar.color + '20', borderColor: avatar.color },
              ]}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: avatar.color },
                ]}
              >
                <Text style={styles.avatarText}>{avatar.initials}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Pseudonym Section */}
      <View style={styles.pseudonymSection}>
        <Text style={styles.sectionTitle}>Choisissez un pseudonyme</Text>
        <View style={styles.pseudonymInputContainer}>
          <Feather name="edit-2" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
          <TextInput
            style={styles.pseudonymInput}
            placeholder="Ex: PlumeEnchantée"
            placeholderTextColor={COLORS.textMuted}
            value={pseudonym}
            onChangeText={setPseudonym}
          />
        </View>
      </View>

      {/* CTA Section */}
      <View style={styles.ctaSection}>
        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.ctaButton} activeOpacity={0.8}>
            <Text style={styles.ctaButtonText}>Commencer l'aventure</Text>
            <Feather name="arrow-right" size={18} color="#FFF" />
          </TouchableOpacity>
        </Link>
        <Link href="/(auth)/register" asChild>
          <TouchableOpacity style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Créer un compte</Text>
          </TouchableOpacity>
        </Link>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Déjà 500+ histoires créées</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  hero: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: SPACING.lg,
  },
  logoBg: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  heroSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  conceptSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
    letterSpacing: 1,
  },
  conceptGrid: {
    gap: SPACING.md,
  },
  conceptCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  conceptCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  conceptCardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  plumeSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  plumeSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    justifyContent: 'space-between',
  },
  avatarCard: {
    width: '48%',
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
  },
  pseudonymSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  pseudonymInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  pseudonymInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
  },
  ctaSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    gap: SPACING.md,
  },
  ctaButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  ctaButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
