import { useState } from 'react';
import { Search, TrendingUp, Users, Hash, FileText } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

type SearchTab = 'all' | 'people' | 'communities' | 'trends';

const results = {
  people: [] as Array<{ id: string; nome: string; username: string; avatar_url: string; bio: string; followers: number }> ,
  communities: [] as Array<{ id: string; titulo: string; categoria: string; membros: number }> ,
  trends: [] as Array<{ tag: string; posts: string }> ,
};

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');

  const tabs = [
    { value: 'all', label: 'Tudo', icon: Search },
    { value: 'people', label: 'Pessoas', icon: Users },
    { value: 'communities', label: 'Comunidades', icon: FileText },
    { value: 'trends', label: 'Trends', icon: TrendingUp },
  ] as const;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-4">Explorar</h1>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar pessoas, comunidades, trends..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-sm shadow-sm"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 p-1">
        {tabs.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setTab(value as SearchTab)}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all',
              tab === value
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:block">{label}</span>
          </button>
        ))}
      </div>

      {/* Trends section */}
      {(tab === 'all' || tab === 'trends') && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-cyan-500" /> Em alta agora
          </h2>
          {results.trends.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Nenhuma tendência disponível no momento.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {results.trends.map((trend, i) => (
                <div key={trend.tag} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:shadow-md hover:border-cyan-300 dark:hover:border-cyan-700 cursor-pointer transition-all group">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/10 to-blue-600/10 text-cyan-600 dark:text-cyan-400 font-black text-sm shrink-0">
                    #{i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                      {trend.tag}
                    </p>
                    <p className="text-xs text-slate-400">{trend.posts} posts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* People section */}
      {(tab === 'all' || tab === 'people') && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-500" /> Pessoas em destaque
          </h2>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 divide-y divide-slate-100 dark:divide-slate-700/30 overflow-hidden">
            {results.people.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhum usuário encontrado.
              </div>
            ) : (
              results.people
                .filter(p => !query || p.nome.toLowerCase().includes(query.toLowerCase()))
                .map(person => (
                  <div key={person.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer">
                    <Avatar src={person.avatar_url} name={person.nome} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{person.nome}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">@{person.username} • {person.followers.toLocaleString()} seguidores</p>
                    </div>
                    <button className="shrink-0 px-3 py-1.5 rounded-lg border border-cyan-500/30 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 transition-colors">
                      Seguir
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Communities section */}
      {(tab === 'all' || tab === 'communities') && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Hash className="h-4 w-4 text-blue-500" /> Comunidades populares
          </h2>
          <div className="space-y-2">
            {results.communities.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhuma comunidade disponível.
              </div>
            ) : (
              results.communities
                .filter(c => !query || c.titulo.toLowerCase().includes(query.toLowerCase()))
                .map(community => (
                  <div key={community.id} className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:shadow-md transition-all cursor-pointer group">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-600 dark:text-cyan-400 font-black text-sm shrink-0">
                      #
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">#{community.titulo}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{community.membros.toLocaleString()} membros</p>
                    </div>
                    <Badge variant="cyan" size="sm">{community.categoria}</Badge>
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
