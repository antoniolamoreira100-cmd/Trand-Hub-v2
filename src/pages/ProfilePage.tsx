import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Edit3, UserPlus, UserMinus, Link as LinkIcon, Calendar, Grid3X3, List } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { supabase, storageBucket, Profile, Post, getSignedMediaUrl } from '@/lib/supabase';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Input';
import { PostCard } from '@/components/posts/PostCard';
import { cn } from '@/utils/cn';

export function ProfilePage() {
  const { userId } = useParams<{ userId?: string }>();
  const { user, profile: myProfile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState({ followers: 0, following: 0, posts: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [loading, setLoading] = useState(true);

  // Edit form state
  const [editNome, setEditNome] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editBanner, setEditBanner] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const targetUserId = userId || user?.id;
  const isOwnProfile = !userId || userId === user?.id;

  const fetchProfile = useCallback(async () => {
    if (!targetUserId) return;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetUserId)
        .single();

      if (data) {
        setProfile(data);
      } else {
        setProfile(myProfile);
      }
    } catch {
      setProfile(myProfile);
    }
  }, [targetUserId, myProfile]);

  const fetchPosts = useCallback(async () => {
    if (!targetUserId) return;
    try {
      const { data } = await supabase
        .from('posts')
        .select('*, profiles(id, nome, avatar_url), likes(id, user_id), comments(id)')
        .eq('user_id', targetUserId)
        .order('data_criacao', { ascending: false });

      if (data && data.length > 0) {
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
        setStats(s => ({ ...s, posts: enriched.length }));
      } else {
        setPosts([]);
        setStats(s => ({ ...s, posts: 0 }));
      }
    } catch {
      setPosts([]);
      setStats(s => ({ ...s, posts: 0 }));
    }
  }, [targetUserId, user?.id, myProfile, isOwnProfile]);

  const fetchStats = useCallback(async () => {
    if (!targetUserId) return;
    try {
      const [followersRes, followingRes] = await Promise.all([
        supabase.from('connections').select('id', { count: 'exact' }).eq('following_id', targetUserId),
        supabase.from('connections').select('id', { count: 'exact' }).eq('follower_id', targetUserId),
      ]);
      setStats(s => ({
        ...s,
        followers: followersRes.count || 0,
        following: followingRes.count || 0,
      }));

      if (user && !isOwnProfile) {
        const { data } = await supabase
          .from('connections')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', targetUserId)
          .single();
        setIsFollowing(!!data);
      }
    } catch {
      setStats(s => ({ ...s, followers: 0, following: 0 }));
    }
  }, [targetUserId, user, isOwnProfile]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProfile(), fetchPosts(), fetchStats()]).finally(() => setLoading(false));
  }, [fetchProfile, fetchPosts, fetchStats]);

  const handleFollow = async () => {
    if (!user || !targetUserId) return;
    if (isFollowing) {
      setIsFollowing(false);
      setStats(s => ({ ...s, followers: s.followers - 1 }));
      await supabase.from('connections').delete().match({ follower_id: user.id, following_id: targetUserId });
    } else {
      setIsFollowing(true);
      setStats(s => ({ ...s, followers: s.followers + 1 }));
      await supabase.from('connections').insert({ follower_id: user.id, following_id: targetUserId });
    }
  };

  const openEditModal = () => {
    const p = profile || myProfile;
    setEditNome(p?.nome || '');
    setEditBio(p?.bio || '');
    setEditUsername(p?.username || '');
    setEditAvatar(p?.avatar_url || '');
    setEditBanner(p?.banner_url || '');
    setEditWebsite(p?.website || '');
    setEditModal(true);
  };

  const uploadProfileMedia = async (file: File, type: 'avatar' | 'banner') => {
    if (!user) return null;
    const bucket = storageBucket || 'media';
    const timestamp = Date.now();
    const safeName = file.name.replace(/\s+/g, '-');
    const storagePath = `profiles/${user.id}/${type}-${timestamp}-${safeName}`;

    const { error } = await supabase.storage.from(bucket).upload(storagePath, file);
    if (error) {
      toast('error', 'Erro ao enviar imagem', error.message);
      return null;
    }

    return storagePath;
  };

  const handleAvatarFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const path = await uploadProfileMedia(file, 'avatar');
    if (path) {
      setEditAvatar(path);
      toast('success', 'Avatar enviado!');
    }
    event.target.value = '';
  };

  const handleBannerFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const path = await uploadProfileMedia(file, 'banner');
    if (path) {
      setEditBanner(path);
      const signed = await getSignedMediaUrl(path);
      setBannerUrl(signed || null);
      toast('success', 'Banner enviado!');
    }
    event.target.value = '';
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const { error } = await updateProfile({
      nome: editNome,
      bio: editBio,
      username: editUsername,
      avatar_url: editAvatar,
      banner_url: editBanner,
      website: editWebsite,
    });
    setSaving(false);
    if (error) {
      toast('error', 'Erro ao salvar', error.message);
    } else {
      toast('success', 'Perfil atualizado! ✅');
      setEditModal(false);
      await fetchProfile();
    }
  };

  const handleDeletePost = async (postId: string) => {
    await supabase.from('posts').delete().eq('id', postId);
    setPosts(prev => prev.filter(p => p.id !== postId));
    toast('success', 'Post excluído');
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

  const handleComment = (postId: string) => {
    toast('info', 'Comentários', 'Abra os comentários e converse com outros usuários.');
  };

  const displayProfile = profile || myProfile;

  useEffect(() => {
    let active = true;

    const currentBanner = editBanner || displayProfile?.banner_url;
    if (!currentBanner) {
      setBannerUrl(null);
      return;
    }

    if (currentBanner.startsWith('http://') || currentBanner.startsWith('https://')) {
      setBannerUrl(currentBanner);
      return;
    }

    getSignedMediaUrl(currentBanner)
      .then(url => {
        if (active) setBannerUrl(url);
      })
      .catch(() => {
        if (active) setBannerUrl(null);
      });

    return () => {
      active = false;
    };
  }, [displayProfile?.banner_url, editBanner]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 p-6">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="flex-1 space-y-3">
              <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-32 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Profile Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 overflow-hidden shadow-sm">
        {/* Cover */}
        <div className="relative h-28 overflow-hidden bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt="Banner do perfil"
              className="h-full w-full object-cover"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          {isOwnProfile && (
            <button
              type="button"
              className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-white"
              onClick={() => bannerInputRef.current?.click()}
            >
              Alterar banner
            </button>
          )}
        </div>

        <div className="px-6 pb-6">
          {/* Avatar + Actions */}
          <div className="flex items-end justify-between -mt-12 mb-4">
            <div className="ring-4 ring-white dark:ring-slate-800 rounded-full">
              <Avatar
                src={displayProfile?.avatar_url}
                name={displayProfile?.nome}
                size="2xl"
                onClick={isOwnProfile ? () => avatarInputRef.current?.click() : undefined}
              />
            </div>
            <div className="flex gap-2 mt-auto">
              {isOwnProfile ? (
                <Button variant="outline" size="sm" onClick={openEditModal}>
                  <Edit3 className="h-4 w-4" /> Editar perfil
                </Button>
              ) : (
                <Button
                  variant={isFollowing ? 'secondary' : 'default'}
                  size="sm"
                  onClick={handleFollow}
                >
                  {isFollowing ? <><UserMinus className="h-4 w-4" /> Seguindo</> : <><UserPlus className="h-4 w-4" /> Seguir</>}
                </Button>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="space-y-2">
            <div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white">{displayProfile?.nome || 'Usuário'}</h1>
              {displayProfile?.username && (
                <p className="text-sm text-slate-500 dark:text-slate-400">@{displayProfile.username}</p>
              )}
            </div>

            {displayProfile?.bio && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{displayProfile.bio}</p>
            )}

            <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
              {displayProfile?.website && (
                <a href={displayProfile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-cyan-500 hover:text-cyan-400">
                  <LinkIcon className="h-3.5 w-3.5" /> {displayProfile.website}
                </a>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Entrou {formatDistanceToNow(new Date(displayProfile?.data_criacao || new Date()), { addSuffix: true, locale: ptBR })}
              </span>
            </div>

            {/* Stats */}
            <div className="flex gap-6 pt-2">
              {[
                { label: 'Posts', value: stats.posts },
                { label: 'Seguidores', value: stats.followers },
                { label: 'Seguindo', value: stats.following },
              ].map(stat => (
                <div key={stat.label} className="text-center">
                  <p className="text-lg font-black text-slate-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Posts section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Posts</h2>
          <div className="flex gap-1 rounded-lg border border-slate-200 dark:border-slate-700 p-1">
            <button
              onClick={() => setViewMode('list')}
              className={cn('p-1.5 rounded transition-colors', viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-400')}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn('p-1.5 rounded transition-colors', viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-400')}
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <p className="text-slate-400 dark:text-slate-500 text-sm">Nenhum post ainda</p>
          </div>
        ) : (
          <div className={cn(viewMode === 'grid' ? 'grid grid-cols-2 gap-3' : 'space-y-4')}>
            {posts.map(post => (
              viewMode === 'grid' && post.midia_url ? (
                <div key={post.id} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img src={post.midia_url} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                    <Badge variant="gradient">Ver post</Badge>
                  </div>
                </div>
              ) : (
                <PostCard
                  key={post.id}
                  post={post}
                  onLike={handleLike}
                  onDelete={isOwnProfile ? handleDeletePost : undefined}
                  onComment={handleComment}
                />
              )
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editModal}
        onClose={() => setEditModal(false)}
        title="Editar perfil"
        size="md"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Avatar src={editAvatar || displayProfile?.avatar_url} name={editNome || displayProfile?.nome} size="xl" />
              <div className="flex-1 space-y-3">
                <Input
                  label="URL do avatar"
                  type="text"
                  placeholder="https://exemplo.com/foto.jpg ou caminho de storage"
                  value={editAvatar}
                  onChange={e => setEditAvatar(e.target.value)}
                />
                <Button variant="secondary" size="sm" onClick={() => avatarInputRef.current?.click()}>
                  Selecionar arquivo do computador
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Banner do perfil</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Opcional se você fizer upload de uma imagem.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => bannerInputRef.current?.click()}>
                  Selecionar arquivo
                </Button>
              </div>
              {bannerUrl ? (
                <img
                  src={bannerUrl}
                  alt="Prévia do banner"
                  className="h-32 w-full rounded-2xl object-cover"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              ) : (
                <div className="h-32 w-full rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-sm text-slate-500">
                  Sem banner selecionado
                </div>
              )}
              <Input
                label="URL do banner"
                type="text"
                placeholder="https://exemplo.com/banner.jpg ou caminho de storage"
                value={editBanner}
                onChange={e => setEditBanner(e.target.value)}
              />
            </div>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarFileChange}
          />
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleBannerFileChange}
          />

          <Input
            label="Nome"
            value={editNome}
            onChange={e => setEditNome(e.target.value)}
            placeholder="Seu nome completo"
          />

          <Input
            label="Username"
            value={editUsername}
            onChange={e => setEditUsername(e.target.value)}
            placeholder="@seuusername"
          />

          <Textarea
            label="Bio"
            value={editBio}
            onChange={e => setEditBio(e.target.value)}
            placeholder="Fale um pouco sobre você..."
            rows={3}
            maxChars={160}
            charCount={editBio.length}
          />

          <Input
            label="Website"
            type="url"
            value={editWebsite}
            onChange={e => setEditWebsite(e.target.value)}
            placeholder="https://seusite.com"
          />

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setEditModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={handleSaveProfile} loading={saving} className="flex-1">
              Salvar alterações
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
