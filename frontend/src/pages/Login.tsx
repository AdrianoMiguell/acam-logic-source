import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatarContagemRegressiva } from '../lib/formatters';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Eye, EyeOff, AlertCircle, Link2Off, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo / cabeçalho */}
        <div className="text-center space-y-2">
          <img
            src="/images/logo_acam.png"
            alt="Logo ACAM"
            className="w-20 h-20 object-contain mx-auto drop-shadow-sm"
          />
          <h1 className="text-2xl font-bold text-ink">Entrar na ACAM</h1>
          <p className="text-sm text-muted">Acesso para sócios e administradores</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-ink">Acesse sua conta</CardTitle>
            <CardDescription className="text-muted">Informe suas credenciais para continuar</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && (
                <div
                  className={`flex items-start gap-2 rounded-md border p-3 text-sm ${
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

              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <Link to="/esqueci-senha" className="text-xs text-brand hover:underline">Esqueci minha senha</Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-brand"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full bg-brand text-white hover:bg-brand/80" disabled={loading}>
                {loading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              Não tem conta?{' '}
              <Link to="/cadastro" className="text-brand hover:underline font-medium">
                Cadastre-se
              </Link>
            </p>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted">
          <Link to="/" className="hover:underline hover:text-brand">← Voltar ao site</Link>
        </p>
      </div>

      {/* Popup quando a solicitação foi recusada / conta desvinculada */}
      <Dialog
        open={Boolean(recusa?.aberto)}
        onOpenChange={(open) => setRecusa((prev) => (prev ? { ...prev, aberto: open } : null))}
      >
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-800">
              <Link2Off className="w-5 h-5 text-rose-600" />
              Solicitação Recusada / Conta Desvinculada
            </DialogTitle>
            <DialogDescription className="text-xs text-muted leading-relaxed pt-1">
              Sua solicitação de acesso e vínculo com a ACAM não foi aprovada ou foi removida pela administração.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-gray-100 bg-surface/60 p-3.5 space-y-2 text-xs text-gray-700">
            <p>
              Você pode enviar uma <strong>nova solicitação</strong> para análise dos administradores clicando no botão abaixo.
            </p>
            {(recusa?.recusasCount ?? 0) > 1 && (
              <p className="text-amber-800 font-medium">
                • Esta solicitação já foi recusada/removida {recusa?.recusasCount} vezes. A cada remoção, o tempo de espera para novo envio aumenta progressivamente.
              </p>
            )}
            {restante > 0 && (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900 font-semibold">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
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
              onClick={() => setRecusa(null)}
            >
              Fechar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={reenviando || restante > 0}
              onClick={handleReenviarSolicitacao}
              className="bg-brand text-white hover:bg-brand/85"
            >
              {restante > 0 ? (
                <>
                  <Clock className="w-3.5 h-3.5 mr-1.5" />
                  Aguarde {formatarContagemRegressiva(restante)}
                </>
              ) : (
                <>
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${reenviando ? 'animate-spin' : ''}`} />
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
