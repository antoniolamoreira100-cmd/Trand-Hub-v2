import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  TrendingUp, Home, Users, MessageCircle, User, Settings,
  Sun, Moon, Menu, X, Bell, Search, LogOut, Zap
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { Avatar } from '@/components/ui/Avatar';
import { supabase } from '@/lib/supabase';
import { cn } from '@/utils/cn';

const navLinks = [
  { to: '/feed', icon: Home, label: 'Feed' },
  { to: '/communities', icon: Users, label: 'Comunidades' },
  { to: '/chat', icon: MessageCircle, label: 'Chat' },
  { to: '/profile', icon: User, label: 'Perfil' },
];

export function Navbar() {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { toast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const handleNotifications = () => {
    toast('info', 'Notificações', 'Em breve você poderá ver notificações aqui.');
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 gap-4">
          {/* Logo */}
          <Link to="/feed" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-blue-500/30">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="hidden sm:block text-lg font-black bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 bg-clip-text text-transparent">
              Trend Hub
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                  location.pathname.startsWith(to)
                    ? 'bg-gradient-to-r from-cyan-500/10 to-blue-600/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </div>

          {/* Right section */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <Link
              to="/search"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <Search className="h-4 w-4" />
            </Link>

            {/* Notifications */}
            <button
              onClick={handleNotifications}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-xl p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Avatar src={profile?.avatar_url} name={profile?.nome} size="sm" />
                <span className="hidden lg:block text-sm font-medium text-slate-700 dark:text-slate-300 max-w-[100px] truncate">
                  {profile?.nome || 'Usuário'}
                </span>
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-20 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{profile?.nome}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{profile?.username ? `@${profile.username}` : 'Configure seu @username'}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to="/profile"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <User className="h-4 w-4" /> Meu Perfil
                      </Link>
                      <Link
                        to="/settings"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Settings className="h-4 w-4" /> Configurações
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 dark:border-slate-800 py-1">
                      <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <LogOut className="h-4 w-4" /> Sair
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3">
            <div className="flex flex-col gap-1">
              {navLinks.map(({ to, icon: Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                    location.pathname.startsWith(to)
                      ? 'bg-gradient-to-r from-cyan-500/10 to-blue-600/10 text-cyan-600 dark:text-cyan-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </Link>
              ))}
              <Link
                to="/settings"
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                onClick={() => setMobileOpen(false)}
              >
                <Settings className="h-5 w-5" />
                Configurações
              </Link>
            </div>
          </div>
        )}
      </nav>
      {/* Spacer */}
      <div className="h-16" />
    </>
  );
}

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-white/10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl">
      <div className="flex items-center justify-around px-2 py-2">
        {navLinks.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className={cn(
              'flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all',
              location.pathname.startsWith(to)
                ? 'text-cyan-500'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            )}
          >
            <Icon className={cn('h-5 w-5', location.pathname.startsWith(to) && 'drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]')} />
            <span className="text-[10px] font-medium">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function TrendingPanel() {
  const { user } = useAuth();
  const [trends, setTrends] = useState<Array<{ tag: string; posts: number }>>([
    { tag: '#React', posts: 1256 },
    { tag: '#TypeScript', posts: 892 },
    { tag: '#WebDevelopment', posts: 745 },
    { tag: '#JavaScript', posts: 634 },
    { tag: '#TailwindCSS', posts: 521 },
  ]);

  useEffect(() => {
    const fetchTrends = async () => {
      try {
        const { data: posts } = await supabase
          .from('posts')
          .select('conteudo')
          .order('data_criacao', { ascending: false })
          .limit(100);

        if (!posts) return;

        const tagCounts = new Map<string, number>();
        const hashtagRegex = /#\w+/g;

        posts.forEach(post => {
          const matches = post.conteudo?.match(hashtagRegex) || [];
          matches.forEach(tag => {
            const lowerTag = tag.toLowerCase();
            tagCounts.set(lowerTag, (tagCounts.get(lowerTag) || 0) + 1);
          });
        });

        const topTrends = Array.from(tagCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([tag, count]) => ({ tag, posts: count }));

        if (topTrends.length > 0) {
          setTrends(topTrends);
        }
      } catch {
        // Keep default trends on error
      }
    };

    if (user) {
      fetchTrends();
    }
  }, [user]);

  const channel = useRef<any>(null);

  useEffect(() => {
    if (!user) return;

    channel.current = supabase.channel('posts-trends')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        () => {
          // Refetch trends when new post is added
          const fetchTrends = async () => {
            try {
              const { data: posts } = await supabase
                .from('posts')
                .select('conteudo')
                .order('data_criacao', { ascending: false })
                .limit(100);

              if (!posts) return;

              const tagCounts = new Map<string, number>();
              const hashtagRegex = /#\w+/g;

              posts.forEach(post => {
                const matches = post.conteudo?.match(hashtagRegex) || [];
                matches.forEach(tag => {
                  const lowerTag = tag.toLowerCase();
                  tagCounts.set(lowerTag, (tagCounts.get(lowerTag) || 0) + 1);
                });
              });

              const topTrends = Array.from(tagCounts.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([tag, count]) => ({ tag, posts: count }));

              if (topTrends.length > 0) {
                setTrends(topTrends);
              }
            } catch {
              // Keep current trends on error
            }
          };

          fetchTrends();
        }
      )
      .subscribe();

    return () => {
      channel.current?.unsubscribe();
    };
  }, [user]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/50 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-cyan-500" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Em alta agora</h3>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-700/30">
        {trends.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Nenhuma tendência disponível no momento.
          </div>
        ) : (
          trends.map((t, i) => (
            <div key={t.tag} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 cursor-pointer transition-colors">
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500">#{i + 1} Trend</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white">{t.tag}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.posts.toLocaleString()} posts</p>
              </div>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
