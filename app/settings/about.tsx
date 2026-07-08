import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

export default function AboutScreen() {
  const router = useRouter();

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>À propos</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Logo & App Info */}
        <View style={styles.appSection}>
          <View style={styles.logoBox}>
            <Feather name="feather" size={56} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>Plume Relais</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
          <Text style={styles.tagline}>La narration collaborative</Text>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>À propos de Plume Relais</Text>
          <Text style={styles.description}>
            Plume Relais est une plateforme collaborative où les utilisateurs créent des histoires ensemble. Chaque tour, de nouveaux contributeurs proposent la suite de l'histoire, et la communauté vote pour choisir la meilleure continuation.
          </Text>
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fonctionnalités principales</Text>
          <View style={styles.featuresList}>
            {[
              { icon: 'users', title: 'Écriture collaborative', desc: 'Créez avec d\'autres' },
              { icon: 'thumbs-up', title: 'Votes communautaires', desc: 'Décidez ensemble' },
              { icon: 'award', title: 'Récompenses', desc: 'Gagnez des badges' },
              { icon: 'globe', title: 'Communauté publique', desc: 'Partagez vos histoires' },
            ].map((feature, idx) => (
              <View key={idx} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Feather name={feature.icon as any} size={20} color={COLORS.primary} />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDesc}>{feature.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Team */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>L'équipe</Text>
          <Text style={styles.description}>
            Plume Relais a été créé avec passion par une équipe de développeurs et de créatifs qui adorent les histoires et la collaboration.
          </Text>
        </View>

        {/* Links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ressources</Text>
          <View style={styles.linksList}>
            <TouchableOpacity style={styles.linkItem} onPress={() => openLink('https://plumerelais.com')}>
              <View style={styles.linkContent}>
                <Feather name="globe" size={18} color={COLORS.primary} />
                <Text style={styles.linkLabel}>Site web</Text>
              </View>
              <Feather name="external-link" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkItem} onPress={() => openLink('https://twitter.com/plumerelais')}>
              <View style={styles.linkContent}>
                <Feather name="twitter" size={18} color={COLORS.primary} />
                <Text style={styles.linkLabel}>Twitter</Text>
              </View>
              <Feather name="external-link" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkItem} onPress={() => openLink('https://github.com/plumerelais')}>
              <View style={styles.linkContent}>
                <Feather name="github" size={18} color={COLORS.primary} />
                <Text style={styles.linkLabel}>GitHub</Text>
              </View>
              <Feather name="external-link" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.copyright}>© 2026 Plume Relais</Text>
          <Text style={styles.footerText}>Fait avec ❤️ par notre communauté</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 50,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  appSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  version: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  tagline: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  featuresList: {
    gap: SPACING.sm,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureInfo: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  featureDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  linksList: {
    gap: SPACING.sm,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  linkContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  linkLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  copyright: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  footerText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
