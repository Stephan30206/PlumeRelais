export type StoryMode = 'blind_1' | 'blind_2' | 'open';
export type StoryStatus = 'active' | 'voting' | 'completed' | 'draft';
export type TurnPhase = 'proposing' | 'voting' | 'closed';

export interface Profile {
  id: string;
  pseudo: string;
  avatar_url: string | null;
  bio: string | null;
  score: number;
  canon_count: number;
  created_at: string;
}

export interface Story {
  id: string;
  creator_id: string;
  title: string;
  cover_url: string | null;
  mode: StoryMode;
  visibility: 'public' | 'private';
  max_contributions: number;
  turn_duration_minutes: number;
  status: StoryStatus;
  current_turn: number;
  created_at: string;
  completed_at: string | null;
  // Joined
  creator?: Profile;
  member_count?: number;
}

export interface Turn {
  id: string;
  story_id: string;
  turn_number: number;
  phase: TurnPhase;
  ends_at: string;
  canon_contribution_id: string | null;
}

export interface Contribution {
  id: string;
  story_id: string;
  turn_id: string;
  author_id: string;
  content: string;
  vote_count: number;
  is_canon: boolean;
  created_at: string;
  author?: Profile;
}

export interface Vote {
  id: string;
  turn_id: string;
  user_id: string;
  contribution_id: string;
}

export interface Reaction {
  id: string;
  story_id: string;
  user_id: string;
  emoji: string;
}

export interface Comment {
  id: string;
  story_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author?: Profile;
}

export type Database = { public: { Tables: Record<string, unknown> } };
