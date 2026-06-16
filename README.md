# 🚀 Trend Hub — Rede Social de Trends

> Plataforma de rede social baseada em trends, desafios criativos, comunidades de nicho e conteúdos curtos.

![Trend Hub](public/og-image.png)

## ✨ Funcionalidades

- 🔥 **Feed em tempo real** — Conteúdos curtos, curtidas e comentários com atualização otimista
- 🏘️ **Comunidades de nicho** — CRUD completo com controle de acesso por criador
- 💬 **Chat/Direct** — Mensagens privadas em tempo real via Supabase Realtime
- 👤 **Perfis editáveis** — Avatar, bio, username, seguidores e seguindo
- 🌙 **Modo claro/escuro** — Troca de tema com persistência no localStorage
- 🔐 **Autenticação completa** — Login, cadastro, redefinição de senha via Supabase Auth

## 🛠️ Tech Stack

| Tecnologia | Uso |
|---|---|
| Vite + React 19 | Base do projeto |
| TypeScript | Tipagem estática |
| Tailwind CSS v4 | Estilização |
| Supabase | Auth, Database, Storage, Realtime |
| React Router v7 | Navegação SPA |
| React Hook Form + Zod | Formulários e validação |
| Lucide React | Ícones |
| date-fns | Formatação de datas |

## 🎨 Paleta de Cores

| Nome | HEX | Uso |
|---|---|---|
| Ciano | `#06b6d4` | Cor principal, links, CTAs |
| Azul | `#2563eb` | Gradientes, botões |
| Violeta | `#8b5cf6` | Badges, categorias |
| Cinza | `#64748b` | Textos secundários |
| Escuro | `#0f172a` | Backgrounds dark |

## 🚀 Setup e Instalação

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/trend-hub.git
cd trend-hub
```

### 2. Instale as dependências

```bash
npm install
# ou
pnpm install
```

### 3. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env` com seus dados do Supabase:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
VITE_SUPABASE_STORAGE_BUCKET=media
VITE_APP_URL=http://localhost:5173
```

### 4. Configure o Supabase

1. Crie um projeto em [app.supabase.com](https://app.supabase.com)
2. Acesse **SQL Editor** e execute o script `supabase/schema.sql`
3. Vá em **Storage** e crie um bucket chamado `media` (público)
4. Configure as **Redirect URLs** em Authentication → URL Configuration:
   - `http://localhost:5173/**` (desenvolvimento)
   - `https://seu-app.vercel.app/**` (produção)

### 5. Rode o projeto

```bash
npm run dev
```

Acesse `http://localhost:5173`

## 🗄️ Banco de Dados

### Tabelas

| Tabela | Descrição |
|---|---|
| `profiles` | Perfis dos usuários |
| `connections` | Relacionamentos seguidores/seguindo |
| `communities` | Comunidades e desafios |
| `posts` | Publicações (texto, foto, vídeo) |
| `likes` | Curtidas nos posts |
| `comments` | Comentários nos posts |
| `messages` | Mensagens diretas privadas |

Todas as tabelas têm **Row Level Security (RLS)** ativada.

## 🌐 Deploy na Vercel

1. Faça push do projeto para o GitHub
2. Importe o repositório na [Vercel](https://vercel.com)
3. Configure as variáveis de ambiente no painel da Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL` (URL da Vercel)
4. O `vercel.json` já está configurado para SPA routing

## 📱 Rotas

| Rota | Tela |
|---|---|
| `/login` | Tela de login |
| `/register` | Tela de cadastro |
| `/forgot-password` | Redefinição de senha |
| `/feed` | Feed principal |
| `/communities` | Comunidades e desafios |
| `/chat` | Chat/Direct |
| `/profile` | Perfil do usuário logado |
| `/profile/:userId` | Perfil de outro usuário |
| `/settings` | Configurações |
| `/search` | Busca e explorar |

## 🔒 Segurança

- Todas as rotas protegidas requerem autenticação
- RLS ativada em todas as tabelas do Supabase
- Variáveis sensíveis apenas no `.env` (nunca no código)
- Validação rigorosa com Zod em todos os formulários

## 📝 Licença

MIT
