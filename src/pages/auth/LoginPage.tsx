import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Mail, Lock, Zap, TrendingUp, Users, MessageCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const schema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});

type FormData = z.infer<typeof schema>;

const features = [
  { icon: TrendingUp, title: 'Trends em tempo real', desc: 'Fique por dentro do que está bombando agora' },
  { icon: Users, title: 'Comunidades de nicho', desc: 'Encontre sua tribo e crie conteúdo junto' },
  { icon: MessageCircle, title: 'Desafios criativos', desc: 'Participe de desafios e ganhe destaque' },
];

export function LoginPage() {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const { error } = await signIn(data.email, data.password);
    setLoading(false);
    if (error) {
      toast('error', 'Falha no login', 'E-mail ou senha incorretos. Verifique suas credenciais.');
    } else {
      toast('success', 'Bem-vindo de volta! 🚀', 'Redirecionando para o feed...');
      navigate('/feed');
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950">
      {/* Left - Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col items-center justify-center p-12 overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 h-full w-full bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900" />
          <div className="absolute top-1/4 left-1/4 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-blue-500/5 blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }} />
        </div>

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(rgba(6,182,212,1) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />

        <div className="relative z-10 max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-2xl shadow-cyan-500/30">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-black bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-500 bg-clip-text text-transparent">
              Trend Hub
            </span>
          </div>

          <h1 className="text-4xl font-black text-white leading-tight mb-4">
            Onde as{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              trends
            </span>{' '}
            acontecem
          </h1>

          <p className="text-slate-400 text-lg mb-10 leading-relaxed">
            Descubra, crie e participe das tendências que estão moldando a cultura digital.
          </p>

          <div className="space-y-4">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20">
                  <Icon className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="flex gap-6 mt-10">
            {[
              { value: '50K+', label: 'Usuários' },
              { value: '1.2K', label: 'Comunidades' },
              { value: '500K+', label: 'Posts' },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <p className="text-xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">{stat.value}</p>
                <p className="text-xs text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Login Form */}
      <div className="flex flex-1 items-center justify-center p-6 relative">
        <div className="absolute inset-0 lg:hidden">
          <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center justify-center gap-3 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-black bg-gradient-to-r from-cyan-400 to-violet-500 bg-clip-text text-transparent">
              Trend Hub
            </span>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-2xl">
            <h2 className="text-2xl font-black text-white mb-1">Entrar na conta</h2>
            <p className="text-slate-400 text-sm mb-7">Bem-vindo de volta! Digite suas credenciais</p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                label="E-mail"
                type="email"
                placeholder="seu@email.com"
                autoComplete="email"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Senha"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="current-password"
                leftIcon={<Lock className="h-4 w-4" />}
                error={errors.password?.message}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('password')}
              />

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
                >
                  Esqueci minha senha
                </Link>
              </div>

              <Button type="submit" size="lg" loading={loading} className="w-full">
                {loading ? 'Entrando...' : 'Entrar agora'}
              </Button>
            </form>

            <div className="text-center">
              <p className="text-slate-400 text-sm">
                Não tem conta?{' '}
                <Link to="/register" className="text-cyan-400 hover:text-cyan-300 font-bold transition-colors">
                  Criar conta grátis
                </Link>
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-slate-600 mt-5">
            Ao entrar, você concorda com os{' '}
            <span className="text-slate-500 cursor-pointer hover:text-slate-400">Termos de Uso</span>
            {' '}e{' '}
            <span className="text-slate-500 cursor-pointer hover:text-slate-400">Política de Privacidade</span>
          </p>
        </div>
      </div>
    </div>
  );
}
