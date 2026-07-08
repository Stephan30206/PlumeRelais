-- Fonction : clore un tour et élire la contribution canon
create or replace function close_turn(p_turn_id uuid)
returns void language plpgsql security definer as $$
declare
  v_story_id uuid;
  v_canon_id uuid;
  v_turn_number integer;
  v_max_contributions integer;
begin
  select story_id, turn_number into v_story_id, v_turn_number
  from turns where id = p_turn_id;

  -- Élire le canon (plus de votes, ou le premier en cas d'égalité)
  select id into v_canon_id from contributions
  where turn_id = p_turn_id
  order by vote_count desc, created_at asc
  limit 1;

  -- Marquer le canon
  update contributions set is_canon = true where id = v_canon_id;
  update turns set canon_contribution_id = v_canon_id, phase = 'closed' where id = p_turn_id;

  -- Mettre à jour le score de l'auteur
  update profiles set score = score + 10, canon_count = canon_count + 1
  where id = (select author_id from contributions where id = v_canon_id);

  -- Vérifier si l'histoire est terminée
  select max_contributions into v_max_contributions from stories where id = v_story_id;
  if v_turn_number >= v_max_contributions then
    update stories set status = 'completed', completed_at = now() where id = v_story_id;
  else
    -- Créer le tour suivant
    insert into turns (story_id, turn_number, phase, closes_at)
    values (v_story_id, v_turn_number + 1, 'writing',
      now() + (select turn_duration_minutes || ' minutes' from stories where id = v_story_id)::interval);
    update stories set current_turn = v_turn_number + 1, status = 'active' where id = v_story_id;
  end if;
end;
$$;

-- Vue : histoire avec son texte canon reconstitué
create or replace view public.story_canon as
select
  s.id as story_id,
  s.title,
  s.status,
  array_agg(json_build_object(
    'turn', t.turn_number,
    'content', c.content,
    'author_id', c.author_id,
    'author_pseudo', p.pseudo
  ) order by t.turn_number) as paragraphs
from stories s
join turns t on t.story_id = s.id and t.phase = 'closed'
join contributions c on c.id = t.canon_contribution_id
join profiles p on p.id = c.author_id
group by s.id, s.title, s.status;