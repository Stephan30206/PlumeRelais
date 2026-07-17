import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase/client';
import { useAuthStore } from '../../lib/store/authStore';
import { uploadAvatar } from '../../lib/supabase/storage';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { COLORS, SPACING, RADIUS } from '../../constants/colors';

const ACHIEVEMENT_DEFINITIONS = [
  { id: 'first-contribution', icon: 'feather', label: 'Première contribution', color: '#7C3AED', description: 'Vous avez proposé votre première suite' },
  { id: 'canon-paragraph', icon: 'award', label: 'Paragraphe canon', color: '#DC2626', description: 'Votre suite a été choisie par la communauté' },
  { id: 'regular-contributor', icon: 'users', label: 'Contributeur régulier', color: '#0D9488', description: '5 contributions acceptées' },
  { id: 'story-completed', icon: 'star', label: 'Histoire complétée', color: '#D97706', description: 'Vous avez terminé une histoire' },
  { id: 'creator', icon: 'book', label: 'Créateur', color: '#8B5CF6', description: 'Vous avez créé une histoire' },
  { id: 'active-voter', icon: 'target', label: 'Votant actif', color: '#10B981', description: '10 votes enregistrés' },
];

export default function ProfileScreen() {
  const { profile, session } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: contributions } = useQuery({
    queryKey: ['user-contributions', profile?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('contributions')
        .select('id, content, created_at, turn_id, story_id, is_canon, turn:turns(id, story_id, story:stories(title)), vote_count')
        .eq('author_id', profile!.id)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
    enabled: !!profile?.id,
  });

  // Calculer les achievements réels
  const { data: achievements } = useQuery({
    queryKey: ['user-achievements', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];

      const achievedList = [];

      // 1. Première contribution
      const { data: firstContrib } = await supabase
        .from('contributions')
        .select('id')
        .eq('author_id', profile.id)
        .limit(1);
      if (firstContrib && firstContrib.length > 0) {
        achievedList.push('first-contribution');
      }

      // 2. Paragraphe canon (contribution avec is_canon = true)
      const { data: canonContrib } = await supabase
        .from('contributions')
        .select('id')
        .eq('author_id', profile.id)
        .eq('is_canon', true)
        .limit(1);
      if (canonContrib && canonContrib.length > 0) {
        achievedList.push('canon-paragraph');
      }

      // 3. Contributeur régulier (5+ contributions)
      const { count: contribCount } = await supabase
        .from('contributions')
        .select('*', { count: 'exact', head: true })
        .eq('author_id', profile.id);
      if (contribCount && contribCount >= 5) {
        achievedList.push('regular-contributor');
      }

      // 4. Histoire complétée (créé une story avec status completed)
      const { data: completedStory } = await supabase
        .from('stories')
        .select('id')
        .eq('creator_id', profile.id)
        .eq('status', 'completed')
        .limit(1);
      if (completedStory && completedStory.length > 0) {
        achievedList.push('story-completed');
      }

      // 5. Créateur (créé au moins une story)
      const { data: createdStory } = await supabase
        .from('stories')
        .select('id')
        .eq('creator_id', profile.id)
        .limit(1);
      if (createdStory && createdStory.length > 0) {
        achievedList.push('creator');
      }

      // 6. Votant actif (10+ votes)
      const { count: voteCount } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id);
      if (voteCount && voteCount >= 10) {
        achievedList.push('active-voter');
      }

      return achievedList;
    },
    enabled: !!profile?.id,
  });

  const handleUploadAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) return;

      setUploading(true);
      const image = result.assets[0];

      try {
        // Lire l'image en base64
        const response = await fetch(image.uri);
        const blob = await response.blob();

        // Convertir en base64
        const reader = new FileReader();

        const base64String = await new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]); // Obtenir juste la partie base64
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        // Créer une URL de données
        const dataUrl = `data:image/jpeg;base64,${base64String}`;

        // Mettre à jour le profil avec la data URL
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ avatar_url: dataUrl })
          .eq('id', profile?.id);

        if (updateError) throw updateError;

        // Rafraîchir le profil local
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', profile?.id)
          .single();

        if (data) {
          useAuthStore.setState({ profile: data });
        }

        Alert.alert('Succès', 'Votre photo de profil a été mise à jour');
      } catch (error: any) {
        Alert.alert('Erreur', error?.message || 'Erreur lors du traitement de l\'image');
        console.error('Avatar processing error:', error);
      }
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Erreur lors du téléchargement');
      console.error('Avatar upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  };

  if (!profile || !session) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: COLORS.textSecondary }}>Chargement…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header avec avatar et infos */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Avatar
            url={profile.avatar_url}
            pseudo={profile.pseudo}
            size={100}
          />
          <TouchableOpacity
            style={styles.editAvatarBtn}
            onPress={handleUploadAvatar}
            disabled={uploading}
          >
            <Feather name={uploading ? 'loader' : 'camera'} size={16} color="#FFF" />
          </TouchableOpacity>
        </View>

        <Text style={styles.pseudo}>{profile.pseudo}</Text>
        <Text style={styles.bio}>{profile.bio || 'Écrivain passionné'}</Text>

        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile.score || 0}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile.canon_count || 0}</Text>
            <Text style={styles.statLabel}>Canons</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>5</Text>
            <Text style={styles.statLabel}>Badges</Text>
          </View>
        </View>
      </View>

      {/* Achievements */}
      {achievements && achievements.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Accomplissements</Text>
            <Text style={styles.achievementCount}>{achievements.length}/{ACHIEVEMENT_DEFINITIONS.length}</Text>
          </View>
          <View style={styles.achievementsCompact}>
            {ACHIEVEMENT_DEFINITIONS.map((achievement) => {
              const isUnlocked = achievements.includes(achievement.id);
              if (!isUnlocked) return null;
              return (
                <TouchableOpacity
                  key={achievement.id}
                  style={[styles.achievementBadge, { backgroundColor: achievement.color + '20', borderColor: achievement.color + '50' }]}
                  activeOpacity={0.7}
                >
                  <Feather
                    name={achievement.icon as any}
                    size={20}
                    color={achievement.color}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Histoires participées */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mes contributions</Text>
          <Text style={styles.seeMore}>{contributions?.length || 0}</Text>
        </View>
        {contributions && contributions.length > 0 ? (
          <View style={styles.contributionsList}>
            {contributions.slice(0, 3).map((contrib: any, i: number) => (
              <TouchableOpacity
                key={contrib.id}
                style={styles.contributionItem}
                onPress={() => contrib.turn?.story_id && router.push(`/story/${contrib.turn.story_id}`)}
              >
                <View style={styles.contributionIndex}>
                  <Text style={styles.contributionIndexText}>{i + 1}</Text>
                </View>
                <View style={styles.contributionInfo}>
                  <Text style={styles.contributionTitle} numberOfLines={1}>
                    {contrib.turn?.story?.title || 'Histoire'}
                  </Text>
                  <Text style={styles.contributionMeta} numberOfLines={1}>
                    {contrib.vote_count > 0 && <Feather name="check-circle" size={12} color={COLORS.success} />} {contrib.vote_count} vote{contrib.vote_count !== 1 ? 's' : ''}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
            {contributions.length > 3 && (
              <Text style={styles.moreContributions}>
                +{contributions.length - 3} autre{contributions.length - 3 > 1 ? 's' : ''} contribution{contributions.length - 3 > 1 ? 's' : ''}
              </Text>
            )}
          </View>
        ) : (
          <Text style={styles.emptyText}>Aucune contribution pour le moment</Text>
        )}
      </View>

      {/* Account Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Paramètres</Text>

        {/* Settings Group */}
        <View style={styles.settingsGroup}>
          <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/settings/edit-profile')}>
            <View style={[styles.settingIcon, { backgroundColor: '#7C3AED' + '20' }]}>
              <Feather name="user" size={18} color="#7C3AED" />
            </View>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Profil</Text>
              <Text style={styles.settingDesc}>Pseudo, bio et photo</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.settingDivider} />

          <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/settings/notifications')}>
            <View style={[styles.settingIcon, { backgroundColor: '#F59E0B' + '20' }]}>
              <Feather name="bell" size={18} color="#F59E0B" />
            </View>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Notifications</Text>
              <Text style={styles.settingDesc}>Push et préférences</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.settingDivider} />

          <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/settings/security')}>
            <View style={[styles.settingIcon, { backgroundColor: '#10B981' + '20' }]}>
              <Feather name="shield" size={18} color="#10B981" />
            </View>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Sécurité</Text>
              <Text style={styles.settingDesc}>Mot de passe et sécurité</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.settingDivider} />

          <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/settings/about')}>
            <View style={[styles.settingIcon, { backgroundColor: '#06B6D4' + '20' }]}>
              <Feather name="info" size={18} color="#06B6D4" />
            </View>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>À propos</Text>
              <Text style={styles.settingDesc}>Version et informations</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Logout Button */}
      <View style={styles.section}>
        <Button
          label="Se déconnecter"
          onPress={handleLogout}
          loading={loading}
          variant="danger"
          size="lg"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.lg,
  },
  editAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pseudo: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  bio: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: SPACING.xl,
    width: '100%',
    justifyContent: 'space-around',
    paddingTop: SPACING.lg,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  section: {
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  seeMore: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
  },
  achievementCount: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
  },
  achievementsCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  achievementBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contributionsList: {
    gap: SPACING.sm,
  },
  moreContributions: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: SPACING.sm,
  },
  contributionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    gap: SPACING.md,
  },
  contributionIndex: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contributionIndexText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  contributionInfo: {
    flex: 1,
  },
  contributionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  contributionMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  settingsGroup: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    gap: SPACING.md,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  settingDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  settingDivider: {
    height: 0.5,
    backgroundColor: COLORS.border,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: SPACING.lg,
  },
});
