import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun, Moon, Palette, Bell, Shield, User, LogOut, Trash2,
  ChevronRight, Monitor, Eye, Globe, Lock
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type SettingSection = {
  id: string;
  icon: React.ElementType;
  label: string;
  description: string;
};

const sections: SettingSection[] = [
  { id: 'appearance', icon: Palette, label: 'Aparência', description: 'Tema, cores e preferências visuais' },
  { id: 'account', icon: User, label: 'Conta', description: 'Gerenciar dados e segurança' },
  { id: 'notifications', icon: Bell, label: 'Notificações', description: 'Configurar alertas e notificações' },
  { id: 'privacy', icon: Shield, label: 'Privacidade', description: 'Visibilidade e dados pessoais' },
];

const colorPalette = [
  { name: 'Ciano', value: '#06b6d4', class: 'bg-cyan-500' },
  { name: 'Azul', value: '#2563eb', class: 'bg-blue-600' },
  { name: 'Violeta', value: '#8b5cf6', class: 'bg-violet-500' },
  { name: 'Cinza', value: '#64748b', class: 'bg-slate-500' },
  { name: 'Escuro', value: '#0f172a', class: 'bg-slate-900' },
];

export function SettingsPage() {
  const { profile, signOut, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('appearance');
  const [accentColor, setAccentColor] = useState('#06b6d4');
  const [notifications, setNotifications] = useState({
    likes: true, comments: true, follows: true, messages: true, trends: false,
  });
  const [privacy, setPrivacy] = useState({
    publicProfile: true, showEmail: false, allowMessages: true,
  });
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    if (deleteText !== 'EXCLUIR') {
      toast('error', 'Digite EXCLUIR para confirmar');
      return;
    }
    toast('info', 'Funcionalidade disponível com Supabase configurado');
    setDeleteConfirm(false);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Configurações</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Gerencie suas preferências e conta</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sidebar */}
        <div className="md:col-span-1">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 overflow-hidden">
            {sections.map(section => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all',
                    'border-b border-slate-100 dark:border-slate-700/50 last:border-0',
                    activeSection === section.id
                      ? 'bg-gradient-to-r from-cyan-500/10 to-blue-600/10 text-cyan-600 dark:text-cyan-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/30'
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{section.label}</p>
                  </div>
                  <ChevronRight className={cn('h-4 w-4 shrink-0 transition-transform', activeSection === section.id && 'rotate-90')} />
                </button>
              );
            })}
            <div className="p-3 space-y-1">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm font-semibold"
              >
                <LogOut className="h-4 w-4" /> Sair da conta
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 p-6">

            {/* Appearance */}
            {activeSection === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Aparência</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Personalize a aparência do Trend Hub</p>
                </div>

                {/* Theme */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Tema</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'light', icon: Sun, label: 'Claro', preview: 'bg-white border-slate-200' },
                      { value: 'dark', icon: Moon, label: 'Escuro', preview: 'bg-slate-900 border-slate-700' },
                      { value: 'system', icon: Monitor, label: 'Sistema', preview: 'bg-gradient-to-br from-white to-slate-900 border-slate-400' },
                    ].map(option => {
                      const Icon = option.icon;
                      const isActive = option.value === 'system' ? false : theme === option.value;
                      return (
                        <button
                          key={option.value}
                          onClick={() => option.value !== 'system' && setTheme(option.value as 'light' | 'dark')}
                          className={cn(
                            'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
                            isActive
                              ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20'
                              : 'border-slate-200 dark:border-slate-700 hover:border-cyan-300 dark:hover:border-cyan-700'
                          )}
                        >
                          <div className={cn('h-12 w-full rounded-lg border', option.preview)} />
                          <div className="flex items-center gap-1.5">
                            <Icon className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{option.label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Palette */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Paleta de cores</h3>
                  <div className="flex gap-3 flex-wrap">
                    {colorPalette.map(color => (
                      <button
                        key={color.value}
                        onClick={() => setAccentColor(color.value)}
                        className="flex flex-col items-center gap-1.5 group"
                        title={color.name}
                      >
                        <div className={cn(
                          'h-10 w-10 rounded-full transition-all',
                          color.class,
                          accentColor === color.value
                            ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 ring-current scale-110'
                            : 'hover:scale-105'
                        )} />
                        <span className="text-xs text-slate-500 dark:text-slate-400">{color.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-2">* A personalização de cores por acento será aplicada na próxima versão</p>
                </div>

                {/* Font Size */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Tamanho da fonte</h3>
                  <div className="flex gap-2">
                    {['Pequena', 'Média', 'Grande'].map((size, i) => (
                      <button key={size} className={cn(
                        'px-4 py-2 rounded-xl border text-sm font-medium transition-all',
                        i === 1 ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-cyan-300'
                      )}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Account */}
            {activeSection === 'account' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Conta</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Gerencie suas informações e segurança</p>
                </div>

                {/* Account info */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Informações da conta</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/50">
                      <span className="text-sm text-slate-600 dark:text-slate-400">Nome</span>
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{profile?.nome}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/50">
                      <span className="text-sm text-slate-600 dark:text-slate-400">E-mail</span>
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{user?.email}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-sm text-slate-600 dark:text-slate-400">Username</span>
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{profile?.username ? `@${profile.username}` : '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1" onClick={() => navigate('/profile')}>
                    <User className="h-4 w-4" /> Editar perfil
                  </Button>
                  <Button variant="secondary" className="flex-1" onClick={() => navigate('/forgot-password')}>
                    <Lock className="h-4 w-4" /> Alterar senha
                  </Button>
                </div>

                {/* Danger zone */}
                <div className="rounded-xl border-2 border-red-200 dark:border-red-900/30 p-4 space-y-3">
                  <h3 className="text-sm font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                    <Shield className="h-4 w-4" /> Zona de perigo
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Estas ações são irreversíveis. Proceda com cautela.</p>
                  {!deleteConfirm ? (
                    <Button variant="danger" size="sm" onClick={() => setDeleteConfirm(true)}>
                      <Trash2 className="h-4 w-4" /> Excluir minha conta
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                        Digite <strong>EXCLUIR</strong> para confirmar
                      </p>
                      <input
                        type="text"
                        value={deleteText}
                        onChange={e => setDeleteText(e.target.value)}
                        className="w-full rounded-xl border border-red-300 dark:border-red-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                        placeholder="EXCLUIR"
                      />
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => { setDeleteConfirm(false); setDeleteText(''); }}>
                          Cancelar
                        </Button>
                        <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
                          Confirmar exclusão
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notifications */}
            {activeSection === 'notifications' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Notificações</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Escolha o que deseja ser notificado</p>
                </div>

                <div className="space-y-3">
                  {[
                    { key: 'likes', icon: '❤️', label: 'Curtidas', desc: 'Quando alguém curtir seu post' },
                    { key: 'comments', icon: '💬', label: 'Comentários', desc: 'Quando alguém comentar no seu post' },
                    { key: 'follows', icon: '👥', label: 'Novos seguidores', desc: 'Quando alguém começar a te seguir' },
                    { key: 'messages', icon: '✉️', label: 'Mensagens diretas', desc: 'Quando receber mensagens privadas' },
                    { key: 'trends', icon: '🔥', label: 'Trends em alta', desc: 'Novidades sobre trends populares' },
                  ].map(item => (
                    <div key={item.key} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{item.icon}</span>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setNotifications(n => ({ ...n, [item.key]: !n[item.key as keyof typeof n] }))}
                        className={cn(
                          'relative h-6 w-11 rounded-full transition-colors',
                          notifications[item.key as keyof typeof notifications] ? 'bg-cyan-500' : 'bg-slate-200 dark:bg-slate-700'
                        )}
                      >
                        <div className={cn(
                          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                          notifications[item.key as keyof typeof notifications] ? 'translate-x-5' : 'translate-x-0.5'
                        )} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy */}
            {activeSection === 'privacy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Privacidade</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Controle sua visibilidade e dados</p>
                </div>

                <div className="space-y-3">
                  {[
                    { key: 'publicProfile', icon: Globe, label: 'Perfil público', desc: 'Qualquer pessoa pode ver seu perfil' },
                    { key: 'showEmail', icon: Eye, label: 'Mostrar e-mail', desc: 'Exibir e-mail no perfil público' },
                    { key: 'allowMessages', icon: Lock, label: 'Receber mensagens', desc: 'Permitir mensagens de qualquer usuário' },
                  ].map(item => {
                    const Icon = item.icon;
                    return (
                      <div key={item.key} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                            <Icon className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setPrivacy(p => ({ ...p, [item.key]: !p[item.key as keyof typeof p] }))}
                          className={cn(
                            'relative h-6 w-11 rounded-full transition-colors',
                            privacy[item.key as keyof typeof privacy] ? 'bg-cyan-500' : 'bg-slate-200 dark:bg-slate-700'
                          )}
                        >
                          <div className={cn(
                            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                            privacy[item.key as keyof typeof privacy] ? 'translate-x-5' : 'translate-x-0.5'
                          )} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-700/30 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    🔒 Seus dados são protegidos de acordo com nossa Política de Privacidade. Utilizamos Supabase com Row Level Security (RLS) para garantir que apenas você acesse seus dados privados.
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
