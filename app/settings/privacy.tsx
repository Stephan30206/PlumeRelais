import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

export default function PrivacyScreen() {
  const router = useRouter();

  const sections = [
    {
      title: 'Données collectées',
      items: [
        '📝 Votre pseudo et bio',
        '🖼️ Votre avatar (photo de profil)',
        '📧 Votre adresse email',
        '📝 Vos contributions et votes',
        '📊 Vos statistiques publiques (reputation score)',
      ],
    },
    {
      title: 'Comment nous les utilisons',
      items: [
        '✅ Personnaliser votre expérience',
        '✅ Afficher votre profil publiquement',
        '✅ Vous envoyer des notifications importantes',
        '✅ Améliorer le service',
        '✅ Combattre les abus et la fraude',
      ],
    },
    {
      title: 'Vos droits',
      items: [
        '🔐 Accès - Vous pouvez voir vos données personnelles',
        '✏️ Modification - Vous pouvez éditer votre profil',
        '🗑️ Suppression - Vous pouvez demander la suppression de compte',
        '📤 Export - Vous pouvez exporter vos données',
      ],
    },
    {
      title: 'Sécurité',
      items: [
        '🔒 Chiffrement HTTPS pour toutes les connexions',
        '🛡️ Stockage sécurisé des mots de passe',
        '👁️ Données jamais vendues à des tiers',
        '⚖️ Conformité RGPD',
      ],
    },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Confidentialité</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <Text style={styles.intro}>
          Votre confidentialité est importante pour nous. Voici comment nous traitons vos données.
        </Text>

        {sections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.itemsList}>
              {section.items.map((item, itemIdx) => (
                <View key={itemIdx} style={styles.item}>
                  <Text style={styles.itemText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* Contact Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Questions?</Text>
          <View style={styles.contactBox}>
            <Feather name="mail" size={20} color={COLORS.primary} />
            <View style={styles.contactInfo}>
              <Text style={styles.contactTitle}>Nous contacter</Text>
              <Text style={styles.contactEmail}>privacy@plumerelais.com</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </View>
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
    paddingVertical: SPACING.md,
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
  intro: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: SPACING.xl,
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
  itemsList: {
    gap: SPACING.sm,
  },
  item: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  itemText: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 20,
  },
  contactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.primary + '50',
    gap: SPACING.md,
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  contactEmail: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: SPACING.xs,
  },
});
