import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';
import { Avatar } from '../../components/ui/Avatar';
import { supabase } from '../../lib/supabase/client';

interface CommunityProfile {
  id: string;
  pseudo: string;
  avatar_url: string | null;
}

const STEPS = [
  {
    icon: 'edit-3',
    number: '01',
    title: 'Écrivez la suite',
    description: 'Ajoutez votre paragraphe sans savoir où l’histoire vous emmènera.',
  },
  {
    icon: 'users',
    number: '02',
    title: 'Faites voter',
    description: 'La communauté choisit la suite qui deviendra la nouvelle version canon.',
  },
  {
    icon: 'book-open',
    number: '03',
    title: 'Construisez l’histoire',
    description: 'Chaque contribution enrichit un récit imaginé à plusieurs voix.',
  },
];

export default function WelcomeScreen() {
  const [communityProfiles, setCommunityProfiles] = useState<CommunityProfile[]>([]);

  useEffect(() => {
    let isMounted = true;

    supabase
      .from('profiles')
      .select('id, pseudo, avatar_url')
      .order('created_at', { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (isMounted) setCommunityProfiles((data ?? []) as CommunityProfile[]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <View style={styles.brandMark}>
          <Feather name="feather" size={20} color={COLORS.bg} />
        </View>
        <Text style={styles.brandName}>PLUME RELAIS</Text>
        <View style={styles.headerLine} />
        <Text style={styles.headerLabel}>ÉCRITURE COLLABORATIVE</Text>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroGlow} />
        <View style={styles.heroBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.heroBadgeText}>UNE HISTOIRE À PLUSIEURS VOIX</Text>
        </View>
        <Text style={styles.heroTitle}>L’histoire{`\n`}s’écrit ensemble.</Text>
        <Text style={styles.heroDescription}>
          Entrez dans un récit vivant où chaque idée peut changer la suite.
        </Text>
        <View style={styles.heroFooter}>
          <View style={styles.heroFooterContent}>
            {communityProfiles.length > 0 && (
              <View style={styles.avatarStack}>
                {communityProfiles.map((profile, index) => (
                  <View key={profile.id} style={[styles.avatar, { marginLeft: index === 0 ? 0 : -8 }]}>
                    <Avatar url={profile.avatar_url} pseudo={profile.pseudo} size={26} />
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.heroFooterText}>Imaginez. Partagez. Continuez.</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.eyebrow}>COMMENT ÇA MARCHE</Text>
        <Text style={styles.sectionTitle}>Une aventure simple à rejoindre</Text>
      </View>

      <View style={styles.stepsList}>
        {STEPS.map((step, index) => (
          <View key={step.number} style={styles.stepRow}>
            <View style={styles.stepRail}>
              <View style={styles.stepIcon}>
                <Feather name={step.icon as any} size={18} color={COLORS.primary} />
              </View>
              {index < STEPS.length - 1 && <View style={styles.connector} />}
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepNumber}>{step.number}</Text>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.85}>
            <Text style={styles.primaryButtonText}>Commencer l’aventure</Text>
            <View style={styles.arrowCircle}>
              <Feather name="arrow-up-right" size={17} color={COLORS.bg} />
            </View>
          </TouchableOpacity>
        </Link>
        <Link href="/(auth)/register" asChild>
          <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.7}>
            <Text style={styles.secondaryButtonText}>Créer un compte</Text>
            <Feather name="chevron-right" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </Link>
      </View>

      <Text style={styles.footerText}>Votre prochaine histoire commence ici.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  headerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.xs,
  },
  headerLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  hero: {
    minHeight: 292,
    overflow: 'hidden',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    backgroundColor: COLORS.surfaceHigh,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'space-between',
  },
  heroGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    right: -80,
    top: -90,
    borderRadius: 110,
    backgroundColor: COLORS.primaryDark,
    opacity: 0.28,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg + '99',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
    marginRight: SPACING.xs,
  },
  heroBadgeText: {
    color: COLORS.accentLight,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: SPACING.xl,
  },
  heroDescription: {
    maxWidth: 290,
    color: COLORS.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginTop: SPACING.md,
  },
  heroFooter: {
    marginTop: SPACING.xl,
  },
  heroFooterContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    marginRight: SPACING.sm,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: COLORS.surfaceHigh,
    overflow: 'hidden',
  },
  heroFooterText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeader: {
    marginTop: SPACING.xxl,
    marginBottom: SPACING.lg,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '800',
  },
  stepsList: {
    paddingBottom: SPACING.sm,
  },
  stepRow: {
    flexDirection: 'row',
    minHeight: 94,
  },
  stepRail: {
    width: 42,
    alignItems: 'center',
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary + '18',
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    flex: 1,
    width: 1,
    marginVertical: SPACING.xs,
    backgroundColor: COLORS.border,
  },
  stepContent: {
    flex: 1,
    paddingLeft: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  stepNumber: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  stepTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  stepDescription: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  primaryButton: {
    minHeight: 58,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonText: {
    color: COLORS.bg,
    fontSize: 16,
    fontWeight: '800',
    paddingLeft: SPACING.sm,
  },
  arrowCircle: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
});
