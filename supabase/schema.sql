-- Supabase Database Schema for GriefBridge

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    gender TEXT,
    profile_photo_url TEXT,
    personality_traits TEXT[] DEFAULT '{}',
    always_said TEXT,
    love_language TEXT,
    topics_loved TEXT[] DEFAULT '{}',
    voice_id TEXT,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS) for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view their own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
    ON public.profiles FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own profile" 
    ON public.profiles FOR DELETE 
    USING (auth.uid() = user_id);


-- 2. Memories Table
CREATE TABLE IF NOT EXISTS public.memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'Photo', 'Voice Note', 'Video', 'Written Story'
    title TEXT NOT NULL,
    content TEXT, -- Story text or asset URL
    emotion TEXT NOT NULL, -- 'Happy', 'Funny', 'Proud', 'Bittersweet', 'Peaceful'
    memory_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for memories
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- Memories Policies
CREATE POLICY "Users can view their own memories" 
    ON public.memories FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own memories" 
    ON public.memories FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own memories" 
    ON public.memories FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own memories" 
    ON public.memories FOR DELETE 
    USING (auth.uid() = user_id);


-- 3. Journal Entries Table
CREATE TABLE IF NOT EXISTS public.journal_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    mood INTEGER NOT NULL, -- 0 to 4
    preview TEXT, -- Prompt question
    text TEXT NOT NULL, -- Journal body
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for journal entries
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

-- Journal Policies
CREATE POLICY "Users can view their own journal entries" 
    ON public.journal_entries FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own journal entries" 
    ON public.journal_entries FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own journal entries" 
    ON public.journal_entries FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own journal entries" 
    ON public.journal_entries FOR DELETE 
    USING (auth.uid() = user_id);


-- 4. Collaborators Table
CREATE TABLE IF NOT EXISTS public.collaborators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    memories_added INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for collaborators
ALTER TABLE public.collaborators ENABLE ROW LEVEL SECURITY;

-- Collaborators Policies
CREATE POLICY "Users can view their own collaborators" 
    ON public.collaborators FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own collaborators" 
    ON public.collaborators FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own collaborators" 
    ON public.collaborators FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own collaborators" 
    ON public.collaborators FOR DELETE 
    USING (auth.uid() = user_id);
