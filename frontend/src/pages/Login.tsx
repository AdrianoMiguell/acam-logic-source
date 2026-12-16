import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatarContagemRegressiva } from '../lib/formatters';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { HelpTip } from '../components/ui/help-tip';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Link2Off,
  Clock,
  RefreshCw,
  CheckCircle2,
  Mail,
  Lock,
  Loader2,
  Sparkles,
  Gift,
  Users,
  ShieldCheck,
} from 'lucide-react';

interface EstadoRecusa {
  aberto: boolean;
  recusasCount: number;
  proximaIso: string | null;
  segundosIniciais: number;
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<{ tipo: 'erro' | 'pendente' | 'sucesso'; texto: string } | null>(null);

  // Popup de conta recusada / desvinculada com timer progressivo
  const [recusa, setRecusa] = useState<EstadoRecusa | null>(null);
  const [restante, setRestante] = useState(0);
  const [reenviando, setReenviando] = useState(false);
  const [erroReenvio, setErroReenvio] = useState<string | null>(null);

  useEffect(() => {
    if (!recusa?.aberto) return;
    const calcular = () => {
      if (recusa.proximaIso) {
        const diff = Math.ceil((new Date(recusa.proximaIso).getTime() - Date.now()) / 1000);
        setRestante(Math.max(0, diff));
      } else {
        setRestante(0);
      }
    };
    if (recusa.proximaIso) {
      calcular();
      const t = window.setInterval(calcular, 1000);
      return () => window.clearInterval(t);
    } else {
      setRestante(recusa.segundosIniciais);
      if (recusa.segundosIniciais <= 0) return;
      const t = window.setInterval(() => {
        setRestante((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => window.clearInterval(t);
    }
  }, [recusa]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setErroReenvio(null);
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err: unknown) {
      const anyErr = err as {
        response?: {
          data?: {
            detail?: string;
            code?: string;
            recusas_count?: string | number;
            segundos_para_reenvio?: string | number;
            proxima_solicitacao_em?: string;
          };
        };
      };
      const data = anyErr?.response?.data;
      if (data?.code === 'account_rejected') {
        setRecusa({
          aberto: true,
          recusasCount: Number(data.recusas_count || 1),
          proximaIso: data.proxima_solicitacao_em || null,
          segundosIniciais: Number(data.segundos_para_reenvio || 0),
        });
      } else if (data?.code === 'account_pending_approval') {
        setErro({
          tipo: 'pendente',
          texto:
            data.detail ||
            'Sua conta está aguardando validação de um administrador. Você terá acesso assim que for aprovada.',
        });
      } else {
        setErro({
          tipo: 'erro',
          texto: data?.detail || 'E-mail ou senha incorretos. Verifique e tente novamente.',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleReenviarSolicitacao() {
    setReenviando(true);
    setErroReenvio(null);
    try {
      const res = await api.post<{ detail: string }>('auth/reenviar-solicitacao/', {
        email: form.email,
        password: form.password,
      });
      setRecusa(null);
      setErro({
        tipo: 'sucesso',
        texto:
          res.data.detail ||
          'Solicitação reenviada com sucesso! Aguarde a validação de um administrador.',
      });
    } catch (err: unknown) {
      const data = (
        err as {
          response?: {
            data?: {
              detail?: string;
              segundos_para_reenvio?: number;
              proxima_solicitacao_em?: string;
            };
          };
        }
      )?.response?.data;
      if (data?.segundos_para_reenvio !== undefined) {
        setRestante(Number(data.segundos_para_reenvio));
      }
      setErroReenvio(data?.detail || 'Não foi possível reenviar a solicitação agora.');
    } finally {
      setReenviando(false);
    }
  }

  const inputCls = 'h-10 bg-white';

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(320px,2fr)_3fr] bg-surface">
      {/* Painel lateral decorativo (mesmo visual do Cadastro) */}
      <aside className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-brand via-brand to-brand/80 text-white p-10 flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-white/5" />

        <Link to="/" className="relative flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-white/15">
            <img src="/images/logo_acam.png" alt="Logo ACAM" className="h-10 w-10 object-contain" />
          </div>
          <span className="font-bold text-xl tracking-tight">ACAM</span>
        </Link>

        <div className="relative space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> Área do Associado
            </span>
            <h1 className="text-3xl font-bold leading-tight text-white">
              Bem-vindo à comunidade da Agrovila Massangano
            </h1>
            <p className="text-white/80 text-sm leading-relaxed">
              Acesse sua conta para acompanhar seus dados cadastrais, mensalidades e benefícios exclusivos da associação.
            </p>
          </div>

          <ul className="space-y-3 text-sm">
            {[
              { i: Gift, t: 'Benefícios e convênios exclusivos para sócios' },
              { i: Users, t: 'Voz ativa nas decisões do bairro' },
              { i: ShieldCheck, t: 'Acesso rápido e seguro para sócios e gestores' },
            ].map(({ i: Ic, t }) => (
              <li key={t} className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Ic className="w-4 h-4" />
                </span>
                <span className="text-white/90">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">Petrolina - PE</p>
      </aside>

      {/* Formulário de Login */}
      <main className="flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden text-center space-y-2">
            <img src="/images/logo_acam.png" alt="Logo ACAM" className="w-16 h-16 object-contain mx-auto" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-ink">Entrar na conta</h2>
            <p className="text-sm text-muted">
              Acesso para sócios e administradores. Informe suas credenciais abaixo.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {erro && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
                  erro.tipo === 'sucesso'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : erro.tipo === 'pendente'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {erro.tipo === 'sucesso' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{erro.texto}</span>
              </div>
            )}

            <div className="rounded-xl border border-brand-light bg-surface/40 p-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Mail className="w-3.5 h-3.5 text-brand" /> E-mail
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="seu@email.com"
                  className={inputCls}
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Lock className="w-3.5 h-3.5 text-brand" /> Senha
                  </Label>
                  <Link to="/esqueci-senha" className="text-xs font-medium text-brand hover:underline">
                    Esqueci minha senha
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    required
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(s => !s)}
                    aria-label="Mostrar senha"
                    aria-pressed={showPass}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-brand cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full h-11 bg-brand text-white hover:bg-brand/80 font-semibold shadow-md"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Entrando...
                </>
              ) : (
                'Entrar no painel'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Não tem conta?{' '}
            <Link to="/cadastro" className="text-brand hover:underline font-medium">
              Cadastre-se
            </Link>
            <span className="mx-2">·</span>
            <Link to="/" className="hover:underline hover:text-brand">
              Voltar ao site
            </Link>
          </p>
        </div>
      </main>

      {/* Popup quando a solicitação foi recusada / conta desvinculada */}
      <Dialog
        open={Boolean(recusa?.aberto)}
        onOpenChange={(open) => setRecusa((prev) => (prev ? { ...prev, aberto: open } : null))}
      >
        <DialogContent className="sm:max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5 text-rose-800">
              <Link2Off className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Solicitação Não Aprovada</span>
              <HelpTip
                content={
                  (recusa?.recusasCount ?? 0) > 1
                    ? `Esta solicitação já foi recusada/removida ${recusa?.recusasCount} vezes. A cada remoção, o tempo de espera para novo envio aumenta progressivamente.`
                    : "Você pode enviar uma nova solicitação para análise dos administradores assim que o botão estiver liberado."
                }
              />
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-2 text-xs text-gray-700">
            <p className="leading-snug">
              Sua solicitação de acesso e vínculo com a ACAM não foi aprovada ou foi desvinculada pela administração.
            </p>
            {restante > 0 && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-900 font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Aguarde {formatarContagemRegressiva(restante)} para reenviar</span>
              </div>
            )}
          </div>

          {erroReenvio && (
            <p className="text-xs text-rose-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> {erroReenvio}
            </p>
          )}

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7.5 text-xs"
              onClick={() => setRecusa(null)}
            >
              Fechar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={reenviando || restante > 0}
              onClick={handleReenviarSolicitacao}
              className="h-7.5 text-xs bg-brand text-white hover:bg-brand/85"
            >
              {restante > 0 ? (
                <>
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Aguarde {formatarContagemRegressiva(restante)}
                </>
              ) : (
                <>
                  <RefreshCw className={`w-3.5 h-3.5 mr-1 ${reenviando ? 'animate-spin' : ''}`} />
                  {reenviando ? 'Reenviando...' : 'Solicitar Novamente'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
