# SQL Policies à exécuter dans Supabase

## 1. Story Members RLS
```sql
-- Permettre SELECT sur story_members
CREATE POLICY "Anyone can view story members"
ON public.story_members
FOR SELECT
USING (true);

-- Permettre INSERT pour rejoindre une histoire
CREATE POLICY "Users can join stories"
ON public.story_members
FOR INSERT
WITH CHECK (auth.uid() = user_id);
```

## 2. Turns RLS
```sql
-- Permettre SELECT sur turns
CREATE POLICY "Anyone can view turns"
ON public.turns
FOR SELECT
USING (true);

-- Permettre INSERT (création de tours)
CREATE POLICY "Story creators can create turns"
ON public.turns
FOR INSERT
WITH CHECK (
  story_id IN (SELECT id FROM stories WHERE creator_id = auth.uid())
);
```

## 3. Contributions RLS
```sql
-- Permettre SELECT (sauf mode aveugle)
CREATE POLICY "Anyone can view contributions"
ON public.contributions
FOR SELECT
USING (true);

-- Permettre INSERT (créer des contributions)
CREATE POLICY "Users can create their own contributions"
ON public.contributions
FOR INSERT
WITH CHECK (auth.uid() = author_id);

-- Permettre UPDATE du vote_count
CREATE POLICY "Anyone can update vote counts"
ON public.contributions
FOR UPDATE
USING (true)
WITH CHECK (true);
```

## 4. Votes RLS
```sql
-- Créer la table votes si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  turn_id UUID NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contribution_id UUID NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE(turn_id, user_id) -- Un seul vote par user par turn
);

-- RLS sur votes
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- Permettre SELECT sur votes
CREATE POLICY "Anyone can view votes"
ON public.votes
FOR SELECT
USING (true);

-- Permettre INSERT (voter)
CREATE POLICY "Users can vote"
ON public.votes
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Trigger pour incrémenter vote_count automatiquement
CREATE OR REPLACE FUNCTION increment_vote_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE contributions
  SET vote_count = vote_count + 1
  WHERE id = NEW.contribution_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS vote_increment_trigger ON votes;
CREATE TRIGGER vote_increment_trigger
AFTER INSERT ON votes
FOR EACH ROW
EXECUTE FUNCTION increment_vote_count();
```

## 5. Mode aveugle RLS (optionnel - sécurité côté BD)
```sql
-- Mode aveugle : empêcher de voir les contributions précédentes 
-- si on n'a pas contribué au tour courant
CREATE POLICY "Blind mode: hide previous contributions"
ON public.contributions
FOR SELECT
USING (
  -- Afficher si mode "open"
  (SELECT mode FROM stories WHERE id = story_id) = 'open'
  OR
  -- Afficher si déjà contribué ce tour
  author_id = auth.uid()
  OR
  -- Afficher le paragraphe canonique précédent
  is_canon = true
);
```

## 6. RLS sur Profiles
```sql
-- Permettre SELECT sur les profils
CREATE POLICY "Anyone can view profiles"
ON public.profiles
FOR SELECT
USING (true);

-- Permettre UPDATE sur son propre profil
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);
```

## Exécution
Copie-colle ces blocs SQL dans **Supabase → SQL Editor** et exécute-les un par un.
