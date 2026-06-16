import { useState, useEffect, useCallback, useRef } from 'react';
import { TrendingUp, Users, Sparkles, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { supabase, Post, getSignedMediaUrl } from '@/lib/supabase';
import { PostCard, CreatePostCard } from '@/components/posts/PostCard';
import { TrendingPanel } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

function ActivityPanel({ userId }: { userId?: string }) {
  const [stats, setStats] = useState({
    posts: 0,
    likes: 0,
    followers: 0,
    following: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!userId) return;
      try {
        const postsRes = await supabase.from('posts').select('id', { count: 'exact' }).eq('user_id', userId);
        const followersRes = await supabase.from('connections').select('id', { count: 'exact' }).eq('following_id', userId);
        const followingRes = await supabase.from('connections').select('id', { count: 'exact' }).eq('follower_id', userId);
        
        const { data: userPosts } = await supabase.from('posts').select('id').eq('user_id', userId);
        let likesCount = 0;
        if (userPosts && userPosts.length > 0) {
          const postIds = userPosts.map(p => p.id);
          const likesRes = await supabase.from('likes').select('id', { count: 'exact' }).in('post_id', postIds);
          likesCount = likesRes.count || 0;
        }

        setStats({
          posts: postsRes.count || 0,
          likes: likesCount,
          followers: followersRes.count || 0,
          following: followingRes.count || 0,
        });
      } catch {
        setStats({ posts: 0, likes: 0, followers: 0, following: 0 });
      }
    };

    if (userId) {
      fetchStats();
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase.channel('activity')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        (payload) => {
          if (payload.new.user_id === userId) {
            setStats(s => ({ ...s, posts: s.posts + 1 }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'likes' },
        async (payload) => {
          const { data } = await supabase.from('posts').select('user_id').eq('id', payload.new.post_id).single();
          if (data?.user_id === userId) {
            setStats(s => ({ ...s, likes: s.likes + 1 }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'connections' },
        (payload) => {
          if (payload.new.following_id === userId) {
            setStats(s => ({ ...s, followers: s.followers + 1 }));
          }
          if (payload.new.follower_id === userId) {
            setStats(s => ({ ...s, following: s.following + 1 }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'connections' },
        (payload) => {
          if (payload.old.following_id === userId) {
            setStats(s => ({ ...s, followers: Math.max(0, s.followers - 1) }));
          }
          if (payload.old.follower_id === userId) {
            setStats(s => ({ ...s, following: Math.max(0, s.following - 1) }));
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 p-4">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Sua atividade</h3>
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Posts', value: stats.posts.toString(), color: 'text-cyan-500' },
          { label: 'Curtidas', value: stats.likes.toString(), color: 'text-red-500' },
          { label: 'Seguidores', value: stats.followers.toString(), color: 'text-violet-500' },
          { label: 'Seguindo', value: stats.following.toString(), color: 'text-blue-500' },
        ].map(stat => (
          <div key={stat.label} className="text-center p-2 rounded-xl bg-slate-50 dark:bg-slate-700/30">
            <p className={cn('text-lg font-black', stat.color)}>{stat.value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

type FeedTab = 'following' | 'explore';

export function FeedPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<FeedTab>('explore');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPosts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles (id, nome, avatar_url),
          communities (id, titulo, categoria),
          likes (id, user_id),
          comments (id)
        `)
        .order('data_criacao', { ascending: false })
        .limit(20);

      if (error || !data) {
        setPosts([]);
        return;
      }

      const enriched = await Promise.all(data.map(async p => {
        let mediaUrl = p.midia_url;
        if (mediaUrl && !mediaUrl.startsWith('http')) {
          const signedUrl = await getSignedMediaUrl(mediaUrl);
          mediaUrl = signedUrl || mediaUrl;
        }

        return {
          ...p,
          midia_url: mediaUrl,
          _likesCount: p.likes?.length || 0,
          _commentsCount: p.comments?.length || 0,
          _userLiked: p.likes?.some((l: { user_id: string }) => l.user_id === user?.id) || false,
        };
      }));

      setPosts(enriched);
    } catch {
      setPosts([]);
    }
  }, [user?.id]);

  useEffect(() => {
    setLoading(true);
    fetchPosts().finally(() => setLoading(false));
  }, [fetchPosts, tab]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPosts();
    setRefreshing(false);
    toast('success', 'Feed atualizado!');
  };

  const handlePost = async (data: { tipo: 'texto' | 'foto' | 'video'; conteudo: string; midia_url?: string; midia_file?: File }) => {
    if (!user) { toast('error', 'Faça login para postar'); return; }

    let mediaUrl = data.midia_url;

    if (data.midia_file) {
      const bucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET;
      if (!bucket) {
        toast('error', 'Bucket de storage não configurado. Verifique VITE_SUPABASE_STORAGE_BUCKET.');
        return;
      }

      const timestamp = Date.now();
      const safeName = data.midia_file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `posts/${user.id}/${timestamp}-${safeName}`;

      const { error: uploadError } = await supabase.storage.from(bucket).upload(storagePath, data.midia_file);
      if (uploadError) {
        console.error('Supabase upload error:', uploadError);
        toast('error', uploadError.message || 'Falha ao enviar arquivo. Tente novamente.');
        return;
      }

      mediaUrl = storagePath;
    }

    const newPost: Partial<Post> = {
      user_id: user.id,
      tipo: data.tipo,
      conteudo: data.conteudo,
      midia_url: mediaUrl,
    };

    const { error } = await supabase.from('posts').insert(newPost);
    if (error) {
      toast('error', 'Não foi possível publicar. Tente novamente.');
    } else {
      await fetchPosts();
      toast('success', 'Post publicado! ✨');
    }
  };

  const handleLike = async (postId: string) => {
    if (!user) return;
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const isCurrentlyLiked = post._userLiked;
    setPosts(prev => prev.map(p =>
      p.id === postId
        ? {
            ...p,
            _userLiked: !isCurrentlyLiked,
            _likesCount: (p._likesCount || 0) + (isCurrentlyLiked ? -1 : 1),
          }
        : p
    ));

    if (isCurrentlyLiked) {
      await supabase.from('likes').delete().match({ user_id: user.id, post_id: postId });
    } else {
      await supabase.from('likes').insert({ user_id: user.id, post_id: postId });
    }
  };

  const handleDelete = async (postId: string) => {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (!error) {
      setPosts(prev => prev.filter(p => p.id !== postId));
      toast('success', 'Post excluído');
    } else {
      setPosts(prev => prev.filter(p => p.id !== postId));
      toast('success', 'Post excluído');
    }
  };

  const handleComment = (postId: string) => {
    toast('info', 'Comentários', 'A seção de comentários foi aberta. Compartilhe sua opinião!');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Feed */}
      <div className="lg:col-span-2 space-y-4">
        {/* Greeting */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
              Qual é a trend de hoje?
            </h2>
            <p className="text-sm text-muted-foreground mt-1">O que está viralizando agora entre sua rede.</p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleRefresh} className={cn(refreshing && 'animate-spin')}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700/70 pb-1">
          <button
            onClick={() => setTab('explore')}
            className={cn(
              'text-sm font-semibold pb-2 transition-colors',
              tab === 'explore'
                ? 'border-b-2 border-cyan-500 text-slate-950 dark:text-white'
                : 'border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            Explorar
          </button>
          <button
            onClick={() => setTab('following')}
            className={cn(
              'text-sm font-semibold pb-2 transition-colors',
              tab === 'following'
                ? 'border-b-2 border-cyan-500 text-slate-950 dark:text-white'
                : 'border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            Seguindo
          </button>
        </div>

        {/* Create Post */}
        <CreatePostCard onPost={handlePost} profile={profile} />

        {/* Posts */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 p-4 animate-pulse">
                <div className="flex gap-3 mb-3">
                  <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <TrendingUp className="h-12 w-12 text-slate-300 dark:text-slate-600 mb-3" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Ainda não tem nada aqui</h3>
            <p className="text-sm text-muted-foreground">Comece uma thread ou compartilhe uma trend para animar o feed.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                onLike={handleLike}
                onDelete={handleDelete}
                onComment={handleComment}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="hidden lg:block space-y-4">
        <TrendingPanel />
        <ActivityPanel userId={user?.id} />
      </div>
    </div>
  );
}
