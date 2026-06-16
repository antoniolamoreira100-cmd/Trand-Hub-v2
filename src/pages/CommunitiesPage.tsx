import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Users, Search, Edit3, Trash2, Globe, Lock, Flame, Tag, X, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { supabase, Community, getSignedMediaUrl } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/cn';

const categories = [
  'Tecnologia', 'Games', 'Arte & Design', 'Música', 'Educação',
  'Moda', 'Culinária', 'Esportes', 'Ciência', 'Empreendedorismo',
  'Humor', 'Fotografia', 'Viagens', 'Saúde', 'Política', 'Outros'
];

const schema = z.object({
  titulo: z.string().min(3, 'Mínimo 3 caracteres').max(60, 'Máximo 60 caracteres'),
  descricao: z.string().max(300, 'Máximo 300 caracteres').optional(),
  categoria: z.string().min(1, 'Selecione uma categoria'),
  imagem_url: z.string().url('URL inválida').optional().or(z.literal('')),
  status: z.enum(['ativo', 'inativo']),
  regras: z.string().max(500, 'Máximo 500 caracteres').optional(),
});

type FormData = z.infer<typeof schema>;

const categoryColors: Record<string, 'cyan' | 'blue' | 'violet' | 'green' | 'amber'> = {
  'Tecnologia': 'cyan', 'Games': 'violet', 'Arte & Design': 'blue',
  'Música': 'amber', 'Educação': 'green', 'default': 'cyan',
};

export function CommunitiesPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Community | null>(null);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [descLen, setDescLen] = useState(0);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [joinedCommunityIds, setJoinedCommunityIds] = useState<Set<string>>(new Set());
  const [joining, setJoining] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: 'ativo', categoria: '' },
  });

  const fetchCommunities = useCallback(async () => {
    const { data, error } = await supabase
      .from('communities')
      .select('*, profiles(id, nome, avatar_url)')
      .order('data_criacao', { ascending: false });

    if (error || !data) {
      setCommunities([]);
    } else {
      setCommunities(data);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchCommunities().finally(() => setLoading(false));
  }, [fetchCommunities]);

  const fetchJoinedCommunities = useCallback(async () => {
    if (!user) {
      setJoinedCommunityIds(new Set());
      return;
    }

    const { data, error } = await supabase
      .from('community_members')
      .select('community_id')
      .eq('profile_id', user.id);

    if (error || !data) {
      setJoinedCommunityIds(new Set());
      return;
    }

    setJoinedCommunityIds(new Set(data.map(member => member.community_id)));
  }, [user?.id]);

  useEffect(() => {
    fetchJoinedCommunities();
  }, [fetchJoinedCommunities]);

  // Gerar URLs assinadas para imagens de comunidades
  useEffect(() => {
    const generateSignedUrls = async () => {
      const urls: Record<string, string> = {};
      for (const community of communities) {
        if (community.imagem_url) {
          let finalUrl = community.imagem_url;
          // Se não é URL externa, gera URL assinada do Supabase
          if (!community.imagem_url.startsWith('http://') && !community.imagem_url.startsWith('https://')) {
            const signed = await getSignedMediaUrl(community.imagem_url);
            if (signed) {
              finalUrl = signed;
            }
          }
          urls[community.id] = finalUrl;
        }
      }
      setImageUrls(urls);
    };

    if (communities.length > 0) {
      generateSignedUrls();
    }
  }, [communities]);

  const openCreate = () => {
    setEditing(null);
    reset({ status: 'ativo', categoria: '', titulo: '', descricao: '', imagem_url: '', regras: '' });
    setDescLen(0);
    setSelectedImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (community: Community) => {
    setEditing(community);
    reset({
      titulo: community.titulo,
      descricao: community.descricao || '',
      categoria: community.categoria,
      imagem_url: community.imagem_url || '',
      status: community.status,
      regras: community.regras || '',
    });
    setDescLen(community.descricao?.length || 0);
    setSelectedImageFile(null);
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    if (!user) return;

    let imageUrl = data.imagem_url;

    // Upload de arquivo de imagem se selecionado
    if (selectedImageFile) {
      setUploadingImage(true);
      const bucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET;
      if (!bucket) {
        toast('error', 'Bucket de storage não configurado');
        setUploadingImage(false);
        return;
      }

      const timestamp = Date.now();
      const safeName = selectedImageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `communities/${user.id}/${timestamp}-${safeName}`;

      const { error: uploadError } = await supabase.storage.from(bucket).upload(storagePath, selectedImageFile);
      if (uploadError) {
        console.error('Supabase upload error:', uploadError);
        toast('error', uploadError.message || 'Falha ao enviar imagem. Tente novamente.');
        setUploadingImage(false);
        return;
      }

      imageUrl = storagePath;
      setUploadingImage(false);
    }

    const payload = {
      titulo: data.titulo,
      descricao: data.descricao || undefined,
      categoria: data.categoria,
      imagem_url: imageUrl || undefined,
      status: data.status,
      regras: data.regras || undefined,
    };

    if (editing) {
      const { error } = await supabase.from('communities').update(payload).eq('id', editing.id);
      if (error) {
        toast('error', 'Erro ao atualizar comunidade');
      } else {
        await fetchCommunities();
        toast('success', 'Comunidade atualizada! ✅');
      }
    } else {
      const { error } = await supabase.from('communities').insert({ ...payload, creator_id: user.id });
      if (error) {
        toast('error', 'Erro ao criar comunidade');
      } else {
        await fetchCommunities();
        toast('success', 'Comunidade criada! 🚀');
      }
    }
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('communities').delete().eq('id', id);
    if (!error) {
      setCommunities(prev => prev.filter(c => c.id !== id));
      toast('success', 'Comunidade excluída');
    } else {
      toast('error', 'Erro ao excluir comunidade');
    }
    setDeleteConfirm(null);
  };

  const filtered = communities.filter(c => {
    const matchSearch = c.titulo.toLowerCase().includes(search.toLowerCase()) ||
      c.descricao?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !filterCat || c.categoria === filterCat;
    return matchSearch && matchCat;
  });

  const handleJoinCommunity = async (communityId: string) => {
    if (!user) {
      toast('error', 'Faça login para entrar na comunidade');
      return;
    }

    setJoining(prev => ({ ...prev, [communityId]: true }));
    const payload = {
      community_id: communityId,
      profile_id: user.id,
      data_entrada: new Date().toISOString(),
    };

    const { error } = await supabase.from('community_members').insert(payload);
    if (error) {
      toast('error', 'Erro ao entrar na comunidade');
    } else {
      setJoinedCommunityIds(prev => new Set(prev).add(communityId));
      toast('success', 'Você entrou na comunidade!');
    }
    setJoining(prev => ({ ...prev, [communityId]: false }));
  };

  const handleLeaveCommunity = async (communityId: string) => {
    if (!user) return;

    setJoining(prev => ({ ...prev, [communityId]: true }));
    const { error } = await supabase.from('community_members').delete().match({ community_id: communityId, profile_id: user.id });
    if (error) {
      toast('error', 'Erro ao sair da comunidade');
    } else {
      setJoinedCommunityIds(prev => {
        const next = new Set(prev);
        next.delete(communityId);
        return next;
      });
      toast('success', 'Você saiu da comunidade');
    }
    setJoining(prev => ({ ...prev, [communityId]: false }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">
            Comunidades com movimento.
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Encontre grupos reais, trends e desafios com cara de rede social.</p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" /> Nova comunidade
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, tema ou trend..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/95 text-sm text-slate-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
          />
        </div>
        <div className="relative">
          <select
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
            className="w-full sm:w-48 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none cursor-pointer"
          >
            <option value="">Todas as categorias</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {filterCat && (
          <Button variant="ghost" size="icon" onClick={() => setFilterCat('')}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 overflow-hidden animate-pulse">
              <div className="h-36 bg-slate-200 dark:bg-slate-700" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Users className="h-12 w-12 text-slate-400 dark:text-slate-500 mb-3" />
          <h3 className="text-lg font-bold text-slate-950 dark:text-white mb-1">Nada bateu ainda</h3>
          <p className="text-sm text-muted-foreground mb-4">Pesquisa ou crie sua primeira comunidade com um tema real.</p>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Criar agora</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(community => {
            const isOwner = user?.id === community.creator_id;
            const catColor = categoryColors[community.categoria] || 'cyan';
            return (
              <div key={community.id} className="group rounded-[28px] border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-950/95 overflow-hidden transition-colors duration-200">
                {/* Image */}
                <div className="relative h-36 bg-slate-100 dark:bg-slate-900 overflow-hidden">
                  {(() => {
                    const rawUrl = community.imagem_url;
                    const signedUrl = imageUrls[community.id];
                    const imageSrc = rawUrl
                      ? rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
                        ? rawUrl
                        : signedUrl
                      : null;

                    return imageSrc && !failedImages[community.id] ? (
                      <img
                        src={imageSrc}
                        alt={community.titulo}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          setFailedImages(prev => ({ ...prev, [community.id]: true }));
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Users className="h-12 w-12 text-slate-400 dark:text-slate-600" />
                      </div>
                    );
                  })()}
                  {/* Status badge */}
                  <div className="absolute top-3 right-3">
                    <span className={cn(
                      'flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold',
                      community.status === 'ativo'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    )}>
                      {community.status === 'ativo' ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      {community.status === 'ativo' ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  {/* Owner actions */}
                  {isOwner && (
                    <div className="absolute top-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(community)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-700 hover:bg-white shadow transition-colors">
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => setDeleteConfirm(community.id)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/90 text-white hover:bg-red-500 shadow transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-tight">
                      #{community.titulo}
                    </h3>
                    <Badge variant={catColor} size="sm">
                      <Tag className="h-3 w-3" />
                      {community.categoria}
                    </Badge>
                  </div>

                  {community.descricao && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                      {community.descricao}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar src={community.profiles?.avatar_url} name={community.profiles?.nome} size="xs" />
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[100px]">
                        {community.profiles?.nome || 'Criador'}
                      </span>
                    </div>
                    {joinedCommunityIds.has(community.id) ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={joining[community.id]}
                        onClick={() => handleLeaveCommunity(community.id)}
                      >
                        {joining[community.id] ? 'Saindo...' : 'Sair'}
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={joining[community.id]}
                        onClick={() => handleJoinCommunity(community.id)}
                      >
                        {joining[community.id] ? 'Entrando...' : 'Entrar'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Comunidade' : 'Criar Comunidade'}
        description={editing ? 'Atualize os dados da sua comunidade' : 'Preencha os dados para criar uma nova comunidade ou desafio'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Título da comunidade *"
            placeholder="Ex: DesafioIA, NichoGaming..."
            error={errors.titulo?.message}
            {...register('titulo')}
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Descrição</label>
            <textarea
              placeholder="Descreva o objetivo da comunidade..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none"
              rows={3}
              maxLength={300}
              {...register('descricao', { onChange: (e) => setDescLen(e.target.value.length) })}
            />
            <div className="flex justify-between">
              {errors.descricao && <p className="text-xs text-red-500">{errors.descricao.message}</p>}
              <p className={cn('text-xs ml-auto', descLen > 270 ? 'text-amber-500' : 'text-slate-400')}>{descLen}/300</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Categoria *</label>
            <select
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              {...register('categoria')}
            >
              <option value="">Selecione uma categoria</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.categoria && <p className="text-xs text-red-500">{errors.categoria.message}</p>}
          </div>

          <Input
            label="URL da imagem (capa)"
            type="url"
            placeholder="https://exemplo.com/imagem.jpg"
            hint="Use uma URL de imagem pública (.jpg, .png, .webp)"
            error={errors.imagem_url?.message}
            {...register('imagem_url')}
          />

          {/* Upload de imagem */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Ou fazer upload da capa</label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="text-xs"
              >
                <Upload className="h-4 w-4 mr-1" />
                Escolher imagem
              </Button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {selectedImageFile ? selectedImageFile.name : 'Selecione uma imagem do seu computador'}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedImageFile(file);
              }}
            />
            <p className="text-xs text-slate-400 dark:text-slate-500">Formatos: .jpg, .png, .webp, .gif</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Status</label>
            <div className="flex gap-3">
              {(['ativo', 'inativo'] as const).map(s => (
                <label key={s} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value={s} {...register('status')} className="accent-cyan-500" />
                  <span className="text-sm text-slate-700 dark:text-slate-300 capitalize">{s === 'ativo' ? '🟢 Ativo' : '⚫ Inativo'}</span>
                </label>
              ))}
            </div>
          </div>

          <Textarea
            label="Regras da comunidade"
            placeholder="Defina as regras e diretrizes..."
            rows={3}
            maxChars={500}
            charCount={0}
            {...register('regras')}
          />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={uploadingImage} loading={uploadingImage}>
              {editing ? 'Salvar alterações' : 'Criar comunidade'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Excluir comunidade"
        size="sm"
      >
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
            <Trash2 className="h-7 w-7 text-red-500" />
          </div>
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tem certeza que deseja excluir esta comunidade? Esta ação não pode ser desfeita.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirm(null)} className="flex-1">
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="flex-1">
              Excluir
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
