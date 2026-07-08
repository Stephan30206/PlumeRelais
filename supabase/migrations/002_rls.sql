-- Row Level Security sur toutes les tables
alter table public.profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_members enable row level security;
alter table public.turns enable row level security;
alter table public.contributions enable row level security;
alter table public.votes enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

-- Profiles : lecture publique, modif perso uniquement
create policy "Profiles are public" on public.profiles for select using (true);
create policy "Update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Stories : publiques lisibles par tous, privées par membres seulement
create policy "Public stories are visible" on public.stories for select
  using (visibility = 'public' or creator_id = auth.uid() or
    exists (select 1 from story_members where story_id = id and user_id = auth.uid()));
create policy "Create story" on public.stories for insert with check (auth.uid() = creator_id);
create policy "Update own story" on public.stories for update using (auth.uid() = creator_id);

-- Members
create policy "Members visible to members" on public.story_members for select
  using (exists (select 1 from story_members sm where sm.story_id = story_id and sm.user_id = auth.uid())
    or exists (select 1 from stories s where s.id = story_id and s.visibility = 'public'));
create policy "Join story" on public.story_members for insert with check (auth.uid() = user_id);

-- Contributions : visibilité conditionnelle (mode aveugle)
create policy "See contributions after submitting or turn closed" on public.contributions for select
  using (
    is_canon = true
    or author_id = auth.uid()
    or exists (select 1 from turns t where t.id = turn_id and t.phase in ('voting', 'closed'))
    or (select mode from stories where id = story_id) = 'open'
  );
create policy "Submit contribution" on public.contributions for insert
  with check (auth.uid() = author_id and
    exists (select 1 from story_members where story_id = story_id and user_id = auth.uid()) and
    exists (select 1 from turns where id = turn_id and phase = 'writing'));

-- Votes
create policy "See votes" on public.votes for select using (true);
create policy "Vote once per turn" on public.votes for insert
  with check (auth.uid() = user_id and
    exists (select 1 from turns where id = public.votes.turn_id and phase = 'voting') and
    not exists (select 1 from votes v where v.turn_id = public.votes.turn_id and v.user_id = auth.uid()));

-- Reactions & Comments
create policy "See reactions" on public.reactions for select using (true);
create policy "React" on public.reactions for insert with check (auth.uid() = user_id);
create policy "Delete own reaction" on public.reactions for delete using (auth.uid() = user_id);
create policy "See comments" on public.comments for select using (true);
create policy "Add comment" on public.comments for insert with check (auth.uid() = user_id);

-- Trigger : auto-create profile après inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, pseudo, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'pseudo', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger : incrémente vote_count sur contributions
create or replace function increment_vote_count()
returns trigger language plpgsql as $$
begin
  update contributions set vote_count = vote_count + 1 where id = new.contribution_id;
  return new;
end;
$$;
create trigger on_vote_inserted
  after insert on votes
  for each row execute procedure increment_vote_count();
