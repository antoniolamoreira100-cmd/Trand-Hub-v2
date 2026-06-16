import { useState, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Share2, MoreHorizontal, Trash2, Edit3, ExternalLink, Play } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Post } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type PostCardProps = {
  post: Post;
  onLike: (postId: string) => void;
  onDelete?: (postId: string) => void;
  onComment?: (postId: string) => void;
};

function isValidImageUrl(url: string) {
  return /\.(jpg|jpeg|png|gif|webp|avif|svg)(\?.*)?$/i.test(url);
}

function isValidVideoUrl(url: string) {
  return /youtube\.com|youtu\.be|vimeo\.com|\.mp4|\.webm/i.test(url);
}

function getYouTubeEmbed(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([^&\n?#]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export function PostCard({ post, onLike, onDelete, onComment }: PostCardProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<string[]>([]);
  const [liked, setLiked] = useState(post._userLiked || false);
  const [likesCount, setLikesCount] = useState(post._likesCount || 0);

  const isOwner = user?.id === post.user_id;

  useEffect(() => {
    setLiked(post._userLiked || false);
    setLikesCount(post._likesCount || 0);
  }, [post._userLiked, post._likesCount]);
  const timeAgo = formatDistanceToNow(new Date(post.data_criacao), { addSuffix: true, locale: ptBR });

  const handleLike = () => {
    // Optimistic update
    setLiked(prev => !prev);
    setLikesCount(prev => liked ? prev - 1 : prev + 1);
    onLike(post.id);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Post no Trend Hub', url: window.location.href });
        toast('success', 'Compartilhado!', 'Post compartilhado com sucesso.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        toast('success', 'Link copiado', 'URL do post copiada para a área de transferência.');
      } else {
        toast('info', 'Compartilhar', 'Seu navegador não suporta compartilhamento automático.');
      }
    } catch {
      toast('error', 'Erro ao compartilhar', 'Não foi possível compartilhar o post no momento.');
    }
  };

  const ytEmbed = post.midia_url && isValidVideoUrl(post.midia_url) ? getYouTubeEmbed(post.midia_url) : null;

  return (
    <article className="rounded-[28px] border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-950/95 transition-colors duration-200 overflow-hidden group">
      {/* Header */}
      <div className="flex items-start justify-between p-4 pb-3">
        <div className="flex items-center gap-3">
          <Avatar src={post.profiles?.avatar_url} name={post.profiles?.nome} size="md" />
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {post.profiles?.nome || 'Usuário'}
              </p>
              {post.communities && (
                <Badge variant="cyan" size="sm">
                  {post.communities.titulo}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500">{timeAgo}</p>
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300 transition-colors opacity-0 group-hover:opacity-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 z-20 w-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow overflow-hidden">
                {post.midia_url && (
                  <a href={post.midia_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                    <ExternalLink className="h-4 w-4" /> Ver mídia
                  </a>
                )}
                {isOwner && (
                  <>
                    <button
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Edit3 className="h-4 w-4" /> Editar
                    </button>
                    <button
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => { onDelete?.(post.id); setMenuOpen(false); }}
                    >
                      <Trash2 className="h-4 w-4" /> Excluir
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {post.conteudo && (
        <div className="px-4 pb-3">
          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            {post.conteudo}
          </p>
        </div>
      )}

      {/* Media */}
      {post.midia_url && (
        <div className="mx-4 mb-3 rounded-xl overflow-hidden">
          {post.tipo === 'foto' && isValidImageUrl(post.midia_url) && (
            <img
              src={post.midia_url}
              alt="Imagem do post"
              className="w-full max-h-80 object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          {post.tipo === 'video' && (
            ytEmbed ? (
              <div className="relative pt-[56.25%]">
                <iframe
                  src={ytEmbed}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <a
                href={post.midia_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-3 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                <Play className="h-5 w-5 text-cyan-500" />
                <span className="text-sm text-slate-700 dark:text-slate-300 truncate">{post.midia_url}</span>
              </a>
            )
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 border-t border-slate-100 dark:border-slate-700/50 px-4 py-3">
        <button
          onClick={handleLike}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
            liked
              ? 'text-red-500 bg-red-50 dark:bg-red-900/20'
              : 'text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
          )}
        >
          <Heart className={cn('h-4 w-4 transition-transform', liked && 'fill-current scale-110')} />
          <span>{likesCount > 0 ? likesCount : ''}</span>
        </button>

        <button
          onClick={() => { setShowComments(!showComments); onComment?.(post.id); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-200"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{post._commentsCount || ''}</span>
        </button>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 transition-all duration-200"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>
      {showComments && (
        <div className="border-t border-slate-100 dark:border-slate-700/50 px-4 py-3 bg-slate-50 dark:bg-slate-900/50">
          <div className="space-y-3">
            {comments.length > 0 ? (
              comments.map((comment, index) => (
                <div key={index} className="rounded-2xl bg-white dark:bg-slate-800 p-3 text-sm text-slate-700 dark:text-slate-200">
                  {comment}
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum comentário ainda. Seja o primeiro a comentar!</p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                placeholder="Escreva um comentário..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
              />
              <Button
                size="sm"
                onClick={() => {
                  if (!newComment.trim()) return;
                  setComments(prev => [...prev, newComment.trim()]);
                  setNewComment('');
                  toast('success', 'Comentário adicionado', 'Seu comentário foi inserido localmente.');
                }}
                disabled={!newComment.trim()}
              >
                Enviar
              </Button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

type CreatePostProps = {
  onPost: (data: { tipo: 'texto' | 'foto' | 'video'; conteudo: string; midia_url?: string; midia_file?: File }) => Promise<void>;
  profile?: { nome?: string; avatar_url?: string } | null;
};

const MAX_CHARS = 280;

export function CreatePostCard({ onPost, profile }: CreatePostProps) {
  const [tipo, setTipo] = useState<'texto' | 'foto' | 'video'>('texto');
  const [conteudo, setConteudo] = useState('');
  const [midiaUrl, setMidiaUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [urlError, setUrlError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validateUrl = (url: string, type: 'foto' | 'video') => {
    if (!url) return true;
    if (type === 'foto' && !isValidImageUrl(url)) {
      setUrlError('URL inválida. Use links que terminem em .jpg, .png, .gif, .webp, etc.');
      return false;
    }
    if (type === 'video' && !isValidVideoUrl(url)) {
      setUrlError('URL inválida. Use links do YouTube, Vimeo ou arquivos .mp4, .webm');
      return false;
    }
    setUrlError('');
    return true;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setMidiaUrl('');
    setUrlError('');
  };

  const handlePost = async () => {
    if (!conteudo.trim() && !midiaUrl && !selectedFile) return;
    if (conteudo.length > MAX_CHARS) return;
    if (midiaUrl && (tipo === 'foto' || tipo === 'video') && !validateUrl(midiaUrl, tipo)) return;

    setLoading(true);
    await onPost({
      tipo,
      conteudo: conteudo.trim(),
      midia_url: selectedFile ? undefined : midiaUrl || undefined,
      midia_file: selectedFile || undefined,
    });
    setConteudo('');
    setMidiaUrl('');
    setSelectedFile(null);
    setTipo('texto');
    setExpanded(false);
    setUrlError('');
    setLoading(false);
  };

  return (
    <div className="rounded-[28px] border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-950/95 p-4">
      <div className="flex items-start gap-3">
        <Avatar src={profile?.avatar_url} name={profile?.nome} size="md" />
        <div className="flex-1">
          <textarea
            placeholder="Qual é a trend de hoje?"
            className="w-full resize-none bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
            rows={expanded ? 3 : 2}
            value={conteudo}
            onChange={e => setConteudo(e.target.value)}
            onFocus={() => setExpanded(true)}
            maxLength={MAX_CHARS + 50}
          />

          {expanded && (
            <div className="mt-3 space-y-3">
              {/* Type selector */}
              <div className="flex gap-2">
                {(['texto', 'foto', 'video'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => { setTipo(t); setMidiaUrl(''); setUrlError(''); }}
                    className={cn(
                      'px-3 py-1.5 rounded-2xl text-xs font-semibold capitalize transition-all',
                      tipo === t
                        ? 'border-b-2 border-cyan-500 text-slate-950 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    {t === 'texto' ? 'Texto' : t === 'foto' ? 'Foto' : 'Vídeo'}
                  </button>
                ))}
              </div>

              {/* URL input */}
              {(tipo === 'foto' || tipo === 'video') && (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs"
                    >
                      Escolher arquivo
                    </Button>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedFile ? selectedFile.name : `Selecione uma ${tipo} do seu computador`}
                    </span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept={tipo === 'foto' ? 'image/*' : 'video/*'}
                    onChange={handleFileChange}
                  />
                  <div>
                    <input
                      type="url"
                      placeholder={tipo === 'foto' ? 'URL da imagem (.jpg, .png, .webp...)' : 'URL do vídeo (YouTube, Vimeo, .mp4...)'}
                      className={cn(
                        'w-full rounded-xl border px-3 py-2 text-xs bg-slate-50 dark:bg-slate-700/50',
                        'text-slate-700 dark:text-slate-300 placeholder-slate-400',
                        'focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all',
                        urlError ? 'border-red-400' : 'border-slate-200 dark:border-slate-600'
                      )}
                      value={midiaUrl}
                      onChange={e => { setMidiaUrl(e.target.value); setSelectedFile(null); setUrlError(''); }}
                      onBlur={() => midiaUrl && validateUrl(midiaUrl, tipo)}
                    />
                    {urlError && <p className="mt-1 text-xs text-red-500">{urlError}</p>}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {conteudo && (
                <div className="flex items-center gap-1">
                  <div className={cn(
                    'h-1.5 rounded-full transition-all',
                    conteudo.length > MAX_CHARS ? 'bg-red-500 w-16' :
                      conteudo.length > MAX_CHARS * 0.8 ? 'bg-amber-500 w-12' : 'bg-cyan-500 w-8'
                  )} />
                  <span className={cn(
                    'text-xs',
                    conteudo.length > MAX_CHARS ? 'text-red-500 font-bold' :
                      conteudo.length > MAX_CHARS * 0.8 ? 'text-amber-500' : 'text-slate-400'
                  )}>
                    {MAX_CHARS - conteudo.length}
                  </span>
                </div>
              )}
            </div>
            {expanded && (
              <Button
                onClick={handlePost}
                loading={loading}
                size="sm"
                disabled={(!conteudo.trim() && !midiaUrl) || conteudo.length > MAX_CHARS}
              >
                Publicar
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
