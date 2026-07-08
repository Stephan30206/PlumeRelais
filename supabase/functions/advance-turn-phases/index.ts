import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.1';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

export async function handlePhaseTransitions() {
  console.log('🔄 Checking turn phase transitions...');

  try {
    // 1. Trouver les tours en "proposing" dont le timer a expiré
    const { data: proposingTurns, error: proposingError } = await supabase
      .from('turns')
      .select('*')
      .eq('phase', 'proposing')
      .lte('ends_at', new Date().toISOString());

    if (proposingError) throw proposingError;

    // Basculer proposing → voting
    if (proposingTurns && proposingTurns.length > 0) {
      console.log(`⏳ Found ${proposingTurns.length} turns to move to voting phase`);

      const { error: updateError } = await supabase
        .from('turns')
        .update({ phase: 'voting' })
        .in('id', proposingTurns.map((t) => t.id));

      if (updateError) throw updateError;
      console.log('✅ Moved to voting phase');
    }

    // 2. Trouver les tours en "voting" dont le timer a expiré
    const { data: votingTurns, error: votingError } = await supabase
      .from('turns')
      .select('*')
      .eq('phase', 'voting')
      .lte('ends_at', new Date().toISOString());

    if (votingError) throw votingError;

    // Clôturer le vote pour chaque tour
    if (votingTurns && votingTurns.length > 0) {
      console.log(`📊 Found ${votingTurns.length} turns to close voting phase`);

      for (const turn of votingTurns) {
        await closeVoting(turn);
      }
    }

    return { status: 'ok', processed: (proposingTurns?.length ?? 0) + (votingTurns?.length ?? 0) };
  } catch (error) {
    console.error('❌ Error in phase transitions:', error);
    throw error;
  }
}

async function closeVoting(turn: any) {
  try {
    const storyId = turn.story_id;

    // Récupérer toutes les contributions non-canoniques du tour
    const { data: contributions, error: contribError } = await supabase
      .from('contributions')
      .select('id, vote_count, author_id, created_at')
      .eq('turn_id', turn.id)
      .eq('is_canon', false);

    if (contribError) throw contribError;

    if (!contributions || contributions.length === 0) {
      console.log(`⚠️  Turn ${turn.id}: No contributions, keeping phase as voting`);
      return;
    }

    // Si une seule contribution, la rendre canon automatiquement
    if (contributions.length === 1) {
      const winner = contributions[0];
      await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', winner.id);

      console.log(`🏆 Turn ${turn.id}: Single contribution auto-promoted to canon`);
      await moveToNextTurn(storyId, turn);
      return;
    }

    // Trouver la contribution avec le plus de votes
    let maxVotes = Math.max(...contributions.map((c) => c.vote_count));

    // Cas: Aucun vote
    if (maxVotes === 0) {
      const winner = contributions[0]; // Première soumise
      await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', winner.id);

      console.log(`🏆 Turn ${turn.id}: No votes, first submission wins`);
      await moveToNextTurn(storyId, turn);
      return;
    }

    // Cas: Égalité
    const winners = contributions.filter((c) => c.vote_count === maxVotes);
    if (winners.length > 1) {
      // Première soumise gagne en cas d'égalité
      const winner = winners.sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )[0];

      await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', winner.id);

      console.log(`🏆 Turn ${turn.id}: Tie detected, earliest wins`);
      await moveToNextTurn(storyId, turn);
      return;
    }

    // Cas normal: Un gagnant clair
    const winner = contributions.find((c) => c.vote_count === maxVotes);
    if (winner) {
      await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', winner.id);

      console.log(`🏆 Turn ${turn.id}: Winner with ${maxVotes} votes`);
      await moveToNextTurn(storyId, turn);
    }
  } catch (error) {
    console.error(`❌ Error closing voting for turn ${turn.id}:`, error);
  }
}

async function moveToNextTurn(storyId: string, currentTurn: any) {
  try {
    // Marquer le tour comme "closed"
    await supabase
      .from('turns')
      .update({ phase: 'closed' })
      .eq('id', currentTurn.id);

    // Créer le prochain tour
    const nextTurnNumber = currentTurn.turn_number + 1;
    const now = new Date();
    
    // Récupérer la durée du tour depuis l'histoire
    const { data: story } = await supabase
      .from('stories')
      .select('turn_duration_minutes')
      .eq('id', storyId)
      .single();

    const duration = story?.turn_duration_minutes ?? 60;
    const endsAt = new Date(now.getTime() + duration * 60000).toISOString();

    const { error: insertError } = await supabase
      .from('turns')
      .insert({
        story_id: storyId,
        turn_number: nextTurnNumber,
        phase: 'proposing',
        ends_at: endsAt,
      });

    if (insertError) throw insertError;
    console.log(`✅ Created turn ${nextTurnNumber} for story ${storyId}`);
  } catch (error) {
    console.error('❌ Error creating next turn:', error);
  }
}

// Deno deploy handler
Deno.serve(async (req) => {
  try {
    const result = await handlePhaseTransitions();
    return new Response(JSON.stringify(result), { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});
