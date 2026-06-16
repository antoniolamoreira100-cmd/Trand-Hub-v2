import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ Variáveis de ambiente do Supabase não configuradas.\n' +
    'Copie o arquivo .env.example para .env e preencha com seus dados do Supabase.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);

export const storageBucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET as string;

export async function getSignedMediaUrl(mediaPath: string | null | undefined, expiresInSeconds = 60 * 60) {
  if (!mediaPath) return null;
  if (mediaPath.startsWith('http://') || mediaPath.startsWith('https://')) {
    return mediaPath;
  }
  if (!storageBucket) return null;

  try {
    const { data, error } = await supabase.storage.from(storageBucket).createSignedUrl(mediaPath, expiresInSeconds);
    if (error) {
      console.error('Erro ao gerar signed URL:', error);
      return null;
    }
    if (!data?.signedUrl) {
      console.warn('Signed URL vazia para:', mediaPath);
      return null;
    }

    return data.signedUrl;
  } catch (err) {
    console.error('Exceção ao gerar signed URL:', err);
    return null;
  }
}

// Tipos das tabelas
export type Profile = {
  id: string;
  nome: string;
  username?: string;
  avatar_url?: string;
  banner_url?: string;
  bio?: string;
  website?: string;
  data_criacao: string;
  updated_at?: string;
};

export type Connection = {
  id: string;
  follower_id: string;
  following_id: string;
  data_criacao: string;
};

export type Community = {
  id: string;
  creator_id: string;
  titulo: string;
  descricao?: string;
  categoria: string;
  imagem_url?: string;
  status: 'ativo' | 'inativo';
  regras?: string;
  data_criacao: string;
  updated_at?: string;
  profiles?: Profile;
};

export type CommunityMember = {
  id: string;
  community_id: string;
  profile_id: string;
  data_entrada: string;
};

export type Post = {
  id: string;
  user_id: string;
  community_id?: string;
  tipo: 'texto' | 'foto' | 'video';
  conteudo?: string;
  midia_url?: string;
  data_criacao: string;
  updated_at?: string;
  profiles?: Profile;
  communities?: Community;
  likes?: Like[];
  comments?: Comment[];
  _likesCount?: number;
  _commentsCount?: number;
  _userLiked?: boolean;
};

export type Like = {
  id: string;
  user_id: string;
  post_id: string;
  data_criacao: string;
};

export type Comment = {
  id: string;
  user_id: string;
  post_id: string;
  texto: string;
  data_criacao: string;
  updated_at?: string;
  profiles?: Profile;
};

export type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  texto: string;
  lida: boolean;
  data_envio: string;
  sender?: Profile;
  receiver?: Profile;
};
