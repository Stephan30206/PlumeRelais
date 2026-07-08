import { supabase } from './client';

export async function initializeStorage() {
  try {
    // Vérifier si le bucket existe, sinon le créer
    const { data: buckets } = await supabase.storage.listBuckets();
    
    if (!buckets?.some(b => b.name === 'avatars')) {
      await supabase.storage.createBucket('avatars', {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        fileSizeLimit: 5242880, // 5MB
      });
    }
  } catch (error) {
    console.error('Erreur lors de l\'initialisation du storage:', error);
  }
}

export async function uploadAvatar(userId: string, fileUri: string) {
  try {
    const fileName = `${userId}_${Date.now()}.jpg`;

    // Fetch le fichier et obtenir le blob
    const response = await fetch(fileUri);
    if (!response.ok) {
      throw new Error('Erreur lors de la lecture du fichier');
    }

    const blob = await response.blob();

    // Uploader directement le blob
    const { error: uploadError, data } = await supabase.storage
      .from('avatars')
      .upload(fileName, blob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
      });

    if (uploadError) {
      console.error('Upload error details:', uploadError);
      throw uploadError;
    }

    // Générer l'URL publique
    const { data: publicUrl } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName);

    if (!publicUrl || !publicUrl.publicUrl) {
      throw new Error('Erreur lors de la génération de l\'URL publique');
    }

    return publicUrl.publicUrl;
  } catch (error) {
    console.error('Erreur lors du téléchargement de l\'avatar:', error);
    throw error;
  }
}

export async function deleteAvatar(fileName: string) {
  try {
    const { error } = await supabase.storage
      .from('avatars')
      .remove([fileName]);

    if (error) throw error;
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'avatar:', error);
    throw error;
  }
}
