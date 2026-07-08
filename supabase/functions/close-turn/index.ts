import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

Deno.serve(async () => {
  // Trouver les tours expirés en phase d'écriture
  const { data: expiredWritingTurns } = await supabase
    .from('turns')
    .select('id')
    .eq('phase', 'writing')
    .lt('closes_at', new Date().toISOString());

  for (const turn of expiredWritingTurns ?? []) {
    // Passer en phase de vote
    await supabase.from('turns').update({ phase: 'voting' }).eq('id', turn.id);
    // Notifier les membres
    await supabase.functions.invoke('send-notifications', {
      body: { turn_id: turn.id, event: 'vote_open' },
    });
  }

  // Trouver les tours expirés en phase de vote
  const { data: expiredVotingTurns } = await supabase
    .from('turns')
    .select('id')
    .eq('phase', 'voting')
    .lt('closes_at', new Date(Date.now() - 24 * 3600_000).toISOString());

  for (const turn of expiredVotingTurns ?? []) {
    await supabase.rpc('close_turn', { p_turn_id: turn.id });
  }

  return new Response(JSON.stringify({
    closed_writing: expiredWritingTurns?.length ?? 0,
    closed_voting: expiredVotingTurns?.length ?? 0,
  }), { headers: { 'Content-Type': 'application/json' } });
});