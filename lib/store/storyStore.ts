import { create } from 'zustand';
import type { Story, Turn, Contribution } from '../supabase/types';

interface StoryState {
  currentStory: Story | null;
  currentTurn: Turn | null;
  contributions: Contribution[];
  myContribution: Contribution | null;
  myVote: string | null; // contribution_id voté
  setCurrentStory: (story: Story | null) => void;
  setCurrentTurn: (turn: Turn | null) => void;
  setContributions: (contribs: Contribution[]) => void;
  updateVoteCount: (contribId: string, delta: number) => void;
  setMyContribution: (contrib: Contribution | null) => void;
  setMyVote: (contribId: string | null) => void;
}

export const useStoryStore = create<StoryState>((set) => ({
  currentStory: null,
  currentTurn: null,
  contributions: [],
  myContribution: null,
  myVote: null,

  setCurrentStory: (story) => set({ currentStory: story }),
  setCurrentTurn: (turn) => set({ currentTurn: turn }),
  setContributions: (contributions) => set({ contributions }),
  setMyContribution: (myContribution) => set({ myContribution }),
  setMyVote: (myVote) => set({ myVote }),

  updateVoteCount: (contribId, delta) =>
    set((state) => ({
      contributions: state.contributions.map((c) =>
        c.id === contribId ? { ...c, vote_count: c.vote_count + delta } : c
      ),
    })),
}));