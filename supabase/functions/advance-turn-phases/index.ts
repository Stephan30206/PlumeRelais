import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.1";

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const DEFAULT_TURN_DURATION_MINUTES = 60;

type Turn = {
  id: string;
  story_id: string;
  turn_number: number;
  phase: 'proposing' | 'voting' | 'closed';
  ends_at: string;
  story?: { turn_duration_minutes: number | null };
};

type Contribution = {
  id: string;
  vote_count: number;
  author_id: string;
  created_at: string;
};

export async function handlePhaseTransitions() {
  const now = new Date().toISOString();
  let proposingCount = 0;
  let votingCount = 0;

  const { data: proposingTurns, error: proposingError } = await supabase
    .from('turns')
    .select('*, story:stories!inner(turn_duration_minutes)')
    .eq('phase', 'proposing')
    .lte('ends_at', now);

  if (proposingError) throw proposingError;

  for (const turn of (proposingTurns ?? []) as Turn[]) {
    const duration = turn.story?.turn_duration_minutes ?? DEFAULT_TURN_DURATION_MINUTES;
    const votingEndsAt = new Date(Date.now() + duration * 60000).toISOString();

    const { error } = await supabase
      .from('turns')
      .update({ phase: 'voting', ends_at: votingEndsAt })
      .eq('id', turn.id)
      .eq('phase', 'proposing');

    if (error) throw error;
    proposingCount += 1;
  }

  const { data: votingTurns, error: votingError } = await supabase
    .from('turns')
    .select('*')
    .eq('phase', 'voting')
    .lte('ends_at', now);

  if (votingError) throw votingError;

  for (const turn of (votingTurns ?? []) as Turn[]) {
    const closed = await closeVoting(turn);
    if (closed) votingCount += 1;
  }

  return {
    status: 'ok',
    proposing: proposingCount,
    voting: votingCount,
    processed: proposingCount + votingCount,
  };
}

async function closeVoting(turn: Turn) {
  const { data: contributions, error: contributionError } = await supabase
    .from('contributions')
    .select('id, vote_count, author_id, created_at')
    .eq('turn_id', turn.id)
    .eq('is_canon', false)
    .order('created_at', { ascending: true });

  if (contributionError) throw contributionError;

  if (!contributions || contributions.length === 0) {
    console.log(`Turn ${turn.id}: no contributions, keeping voting phase`);
    return false;
  }

  const orderedContributions = contributions as Contribution[];
  const winner = [...orderedContributions].sort((a, b) =>
    b.vote_count - a.vote_count ||
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )[0];

  const { error: winnerError } = await supabase
    .from('contributions')
    .update({ is_canon: true })
    .eq('id', winner.id)
    .eq('is_canon', false);

  if (winnerError) throw winnerError;

  await moveToNextTurn(turn, winner.id);
  console.log(`Turn ${turn.id}: contribution ${winner.id} became canon`);
  return true;
}

async function moveToNextTurn(currentTurn: Turn, canonContributionId: string) {
  const { data: story, error: storyError } = await supabase
    .from('stories')
    .select('turn_duration_minutes, max_contributions')
    .eq('id', currentTurn.story_id)
    .single();

  if (storyError) throw storyError;

  const { error: closeError } = await supabase
    .from('turns')
    .update({ phase: 'closed', canon_contribution_id: canonContributionId })
    .eq('id', currentTurn.id)
    .eq('phase', 'voting');

  if (closeError) throw closeError;

  if (currentTurn.turn_number >= (story.max_contributions ?? Number.MAX_SAFE_INTEGER)) {
    const { error } = await supabase
      .from('stories')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', currentTurn.story_id);

    if (error) throw error;
    return;
  }

  const nextTurnNumber = currentTurn.turn_number + 1;
  const duration = story.turn_duration_minutes ?? DEFAULT_TURN_DURATION_MINUTES;
  const endsAt = new Date(Date.now() + duration * 60000).toISOString();

  const { error: turnError } = await supabase
    .from('turns')
    .insert({
      story_id: currentTurn.story_id,
      turn_number: nextTurnNumber,
      phase: 'proposing',
      ends_at: endsAt,
    });

  if (turnError) throw turnError;

  const { error: storyUpdateError } = await supabase
    .from('stories')
    .update({ current_turn: nextTurnNumber, status: 'active' })
    .eq('id', currentTurn.story_id);

  if (storyUpdateError) throw storyUpdateError;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const result = await handlePhaseTransitions();
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in phase transitions:', error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
