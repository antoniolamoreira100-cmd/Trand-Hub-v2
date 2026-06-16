-- ============================================================
-- TREND HUB — Schema do Banco de Dados Supabase
-- ============================================================
-- Execute este script no SQL Editor do Supabase:
-- https://app.supabase.com → SQL Editor → New Query
-- ============================================================

-- Habilitar extensão UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABELA: profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nome TEXT NOT NULL,
  username TEXT UNIQUE,
  avatar_url TEXT,
  bio TEXT,
  website TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Perfis públicos são visíveis para todos" ON public.profiles;
CREATE POLICY "Perfis públicos são visíveis para todos" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem inserir seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem inserir seu próprio perfil" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Usuários podem atualizar seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem atualizar seu próprio perfil" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Usuários podem deletar seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem deletar seu próprio perfil" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- ============================================================
-- TABELA: connections (seguidores/seguindo)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(follower_id, following_id)
);

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Conexões são visíveis para todos" ON public.connections;
CREATE POLICY "Conexões são visíveis para todos" ON public.connections
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem criar suas próprias conexões" ON public.connections;
CREATE POLICY "Usuários podem criar suas próprias conexões" ON public.connections
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "Usuários podem deletar suas próprias conexões" ON public.connections;
CREATE POLICY "Usuários podem deletar suas próprias conexões" ON public.connections
  FOR DELETE USING (auth.uid() = follower_id);

-- ============================================================
-- TABELA: communities
-- ============================================================
CREATE TABLE IF NOT EXISTS public.communities (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  creator_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  categoria TEXT NOT NULL,
  imagem_url TEXT,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  regras TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Comunidades ativas são visíveis para todos" ON public.communities;
CREATE POLICY "Comunidades ativas são visíveis para todos" ON public.communities
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários autenticados podem criar comunidades" ON public.communities;
CREATE POLICY "Usuários autenticados podem criar comunidades" ON public.communities
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Criadores podem atualizar suas comunidades" ON public.communities;
CREATE POLICY "Criadores podem atualizar suas comunidades" ON public.communities
  FOR UPDATE USING (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Criadores podem deletar suas comunidades" ON public.communities;
CREATE POLICY "Criadores podem deletar suas comunidades" ON public.communities
  FOR DELETE USING (auth.uid() = creator_id);

-- ============================================================
-- TABELA: community_members
-- ============================================================
CREATE TABLE IF NOT EXISTS public.community_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  community_id UUID REFERENCES public.communities(id) ON DELETE CASCADE NOT NULL,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  data_entrada TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Membros são visíveis para todos" ON public.community_members;
CREATE POLICY "Membros são visíveis para todos" ON public.community_members
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem aderir a comunidade" ON public.community_members;
CREATE POLICY "Usuários podem aderir a comunidade" ON public.community_members
  FOR INSERT WITH CHECK (auth.uid() = profile_id);

DROP POLICY IF EXISTS "Usuários podem sair da comunidade" ON public.community_members;
CREATE POLICY "Usuários podem sair da comunidade" ON public.community_members
  FOR DELETE USING (auth.uid() = profile_id);

-- ============================================================
-- TABELA: posts
-- ============================================================
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  community_id UUID REFERENCES public.communities(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('texto', 'foto', 'video')),
  conteudo TEXT,
  midia_url TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Posts são visíveis para todos" ON public.posts;
CREATE POLICY "Posts são visíveis para todos" ON public.posts
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários autenticados podem criar posts" ON public.posts;
CREATE POLICY "Usuários autenticados podem criar posts" ON public.posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios posts" ON public.posts;
CREATE POLICY "Usuários podem atualizar seus próprios posts" ON public.posts
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem deletar seus próprios posts" ON public.posts;
CREATE POLICY "Usuários podem deletar seus próprios posts" ON public.posts
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: likes
-- ============================================================
CREATE TABLE IF NOT EXISTS public.likes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Likes são visíveis para todos" ON public.likes;
CREATE POLICY "Likes são visíveis para todos" ON public.likes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários autenticados podem curtir" ON public.likes;
CREATE POLICY "Usuários autenticados podem curtir" ON public.likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem remover seus próprios likes" ON public.likes;
CREATE POLICY "Usuários podem remover seus próprios likes" ON public.likes
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: comments
-- ============================================================
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  texto TEXT NOT NULL,
  data_criacao TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Comentários são visíveis para todos" ON public.comments;
CREATE POLICY "Comentários são visíveis para todos" ON public.comments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários autenticados podem comentar" ON public.comments;
CREATE POLICY "Usuários autenticados podem comentar" ON public.comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem atualizar seus comentários" ON public.comments;
CREATE POLICY "Usuários podem atualizar seus comentários" ON public.comments
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem deletar seus comentários" ON public.comments;
CREATE POLICY "Usuários podem deletar seus comentários" ON public.comments
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: messages
-- ============================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  texto TEXT NOT NULL,
  lida BOOLEAN DEFAULT FALSE,
  data_envio TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuários veem suas próprias mensagens" ON public.messages;
CREATE POLICY "Usuários veem suas próprias mensagens" ON public.messages
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Usuários autenticados podem enviar mensagens" ON public.messages;
CREATE POLICY "Usuários autenticados podem enviar mensagens" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Usuários podem atualizar suas mensagens recebidas" ON public.messages;
CREATE POLICY "Usuários podem atualizar suas mensagens recebidas" ON public.messages
  FOR UPDATE USING (auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Usuários podem deletar suas mensagens enviadas" ON public.messages;
CREATE POLICY "Usuários podem deletar suas mensagens enviadas" ON public.messages
  FOR DELETE USING (auth.uid() = sender_id);

-- ============================================================
-- FUNÇÃO: Criar perfil automaticamente após cadastro
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- TRIGGER: Executar função após criar usuário
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STORAGE: Bucket para mídia
-- ============================================================
-- Este trecho cria o bucket "media" como privado e define políticas
-- para upload e acesso seguro via signed URLs.

INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', false)
ON CONFLICT (id) DO UPDATE SET public = false, name = EXCLUDED.name;

DROP POLICY IF EXISTS "Media bucket: Usuários autenticados podem inserir objetos" ON storage.objects;
CREATE POLICY "Media bucket: Usuários autenticados podem inserir objetos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Media bucket: Usuários podem ler objetos do bucket media" ON storage.objects;
CREATE POLICY "Media bucket: Usuários podem ler objetos do bucket media" ON storage.objects
  FOR SELECT USING (bucket_id = 'media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Media bucket: Usuários podem deletar seus próprios arquivos" ON storage.objects;
CREATE POLICY "Media bucket: Usuários podem deletar seus próprios arquivos" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Media bucket: Usuários podem atualizar metadados próprios" ON storage.objects;
CREATE POLICY "Media bucket: Usuários podem atualizar metadados próprios" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Observação:
-- Arquivos do bucket "media" são privados. O acesso direto por URL não deve funcionar.
-- Utilize `createSignedUrl()` no backend ou no cliente autenticado para gerar links temporários.

-- ============================================================
-- ÍNDICES para performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON public.posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_community_id ON public.posts(community_id);
CREATE INDEX IF NOT EXISTS idx_posts_data_criacao ON public.posts(data_criacao DESC);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON public.likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON public.likes(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON public.comments(post_id);
CREATE INDEX IF NOT EXISTS idx_connections_follower ON public.connections(follower_id);
CREATE INDEX IF NOT EXISTS idx_connections_following ON public.connections(following_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON public.messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_data_envio ON public.messages(data_envio DESC);
