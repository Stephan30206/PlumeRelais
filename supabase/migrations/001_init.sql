-- Extensions
create extension if not exists "uuid-ossp";

-- Profiles (extension de auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  pseudo text unique not null,
  avatar_url text,
  bio text,
  score integer default 0,
  canon_count integer default 0,
  created_at timestamptz default now()
);

-- Stories
create type story_status as enum ('active', 'voting', 'completed', 'draft');
create type story_mode as enum ('blind_1', 'blind_2', 'open');
create type story_visibility as enum ('public', 'private');

create table public.stories (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  cover_url text,
  mode story_mode default 'blind_1',
  visibility story_visibility default 'public',
  max_contributions integer default 10,
  turn_duration_minutes integer default 60,
  status story_status default 'active',
  current_turn integer default 1,
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- Members (participants)
create table public.story_members (
  story_id uuid references public.stories(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  primary key (story_id, user_id)
);

-- Turns (tours)
create table public.turns (
  id uuid default uuid_generate_v4() primary key,
  story_id uuid references public.stories(id) on delete cascade,
  turn_number integer not null,
  phase text check (phase in ('writing', 'voting', 'closed')) default 'writing',
  closes_at timestamptz not null,
  canon_contribution_id uuid,
  created_at timestamptz default now()
);

-- Contributions (paragraphes proposés)
create table public.contributions (
  id uuid default uuid_generate_v4() primary key,
  story_id uuid references public.stories(id) on delete cascade,
  turn_id uuid references public.turns(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 50 and 1000),
  vote_count integer default 0,
  is_canon boolean default false,
  created_at timestamptz default now(),
  unique (turn_id, author_id)  -- une seule contribution par tour par user
);

-- Votes
create table public.votes (
  id uuid default uuid_generate_v4() primary key,
  turn_id uuid references public.turns(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  contribution_id uuid references public.contributions(id) on delete cascade,
  created_at timestamptz default now(),
  unique (turn_id, user_id)
  -- pas de check ici, géré par trigger ci-dessous
);

-- Reactions (bonus : réactions emoji sur histoires terminées)
create table public.reactions (
  id uuid default uuid_generate_v4() primary key,
  story_id uuid references public.stories(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz default now(),
  unique (story_id, user_id, emoji)
);

-- Comments (bonus)
create table public.comments (
  id uuid default uuid_generate_v4() primary key,
  story_id uuid references public.stories(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);