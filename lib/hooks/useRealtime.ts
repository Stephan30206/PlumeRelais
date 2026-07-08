import { useEffect } from 'react';
import { supabase } from '../supabase/client';
import { useStoryStore } from '../store/storyStore';
import type { Contribution, Turn } from '../supabase/types';

export function useStoryRealtime(storyId: string) {
  // Realtime désactivé temporairement - on utilise la polling via React Query à la place
  // Les données se mettent à jour via refetchInterval dans les queries
  return;
}
