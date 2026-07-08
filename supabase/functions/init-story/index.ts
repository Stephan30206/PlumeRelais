import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface RequestBody {
  story_id: string;
  author_id: string;
  content: string;
  turn_duration_minutes: number;
}

export default async function handler(req: Request) {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { story_id, author_id, content, turn_duration_minutes } = await req.json() as RequestBody;

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase configuration missing");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const closesAt = new Date(Date.now() + turn_duration_minutes * 60000).toISOString();

    const { data: turn, error: turnError } = await supabase
      .from("turns")
      .insert({
        story_id,
        turn_number: 1,
        phase: "proposing",
        ends_at: closesAt,
      })
      .select("id")
      .single();

    if (turnError) throw turnError;

    const { error: contribError } = await supabase
      .from("contributions")
      .insert({
        story_id,
        turn_id: turn.id,
        author_id,
        content,
        is_canon: true,
      });

    if (contribError) throw contribError;

    return new Response(
      JSON.stringify({ success: true, turn_id: turn.id }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
