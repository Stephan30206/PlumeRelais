import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const DEFAULT_TURN_DURATION_MINUTES = 60;

type Turn = {
  id: string;
  story_id: string;
  turn_number: number;
  phase: "voting";
  ends_at: string;
};

type Contribution = {
  id: string;
  vote_count: number;
  created_at: string;
};

async function closeTurn(turn: Turn) {
  const { data: contributions, error: contributionsError } = await supabase
    .from("contributions")
    .select("id, vote_count, created_at")
    .eq("turn_id", turn.id)
    .eq("is_canon", false)
    .order("created_at", { ascending: true });

  if (contributionsError) throw contributionsError;
  if (!contributions?.length) return false;

  const winner = [...(contributions as Contribution[])].sort(
    (a, b) =>
      b.vote_count - a.vote_count ||
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )[0];

  const { error: winnerError } = await supabase
    .from("contributions")
    .update({ is_canon: true })
    .eq("id", winner.id)
    .eq("is_canon", false);

  if (winnerError) throw winnerError;

  const { data: story, error: storyError } = await supabase
    .from("stories")
    .select("turn_duration_minutes, max_contributions")
    .eq("id", turn.story_id)
    .single();

  if (storyError) throw storyError;

  const { error: turnError } = await supabase
    .from("turns")
    .update({ phase: "closed", canon_contribution_id: winner.id })
    .eq("id", turn.id)
    .eq("phase", "voting");

  if (turnError) throw turnError;

  if (turn.turn_number >= (story.max_contributions ?? Number.MAX_SAFE_INTEGER)) {
    const { error } = await supabase
      .from("stories")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", turn.story_id);
    if (error) throw error;
    return true;
  }

  const duration = story.turn_duration_minutes ?? DEFAULT_TURN_DURATION_MINUTES;
  const { error: nextTurnError } = await supabase.from("turns").insert({
    story_id: turn.story_id,
    turn_number: turn.turn_number + 1,
    phase: "proposing",
    ends_at: new Date(Date.now() + duration * 60000).toISOString(),
  });

  if (nextTurnError) throw nextTurnError;

  const { error: storyUpdateError } = await supabase
    .from("stories")
    .update({ current_turn: turn.turn_number + 1, status: "active" })
    .eq("id", turn.story_id);

  if (storyUpdateError) throw storyUpdateError;
  return true;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const now = new Date().toISOString();
    const { data: turns, error } = await supabase
      .from("turns")
      .select("id, story_id, turn_number, phase, ends_at")
      .eq("phase", "voting")
      .lte("ends_at", now);

    if (error) throw error;

    let processed = 0;
    for (const turn of (turns ?? []) as Turn[]) {
      if (await closeTurn(turn)) processed += 1;
    }

    return new Response(JSON.stringify({ status: "ok", processed }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error closing turns:", error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
