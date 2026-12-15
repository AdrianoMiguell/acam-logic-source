import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { AlertCircle, CheckCircle2, Mail, KeyRound } from 'lucide-react';

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-light via-white to-surface px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <img src="/images/logo_acam.png" alt="Logo ACAM" className="w-20 h-20 object-contain mx-auto drop-shadow-sm" />
        </div>
        {children}
        <p className="text-center text-xs text-muted">
          <Link to="/login" className="hover:underline hover:text-brand">← Voltar ao login</Link>
        </p>
      </div>
    </div>
  );
}

export function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      await api.post('auth/senha/esqueci/', { email });
      setEnviado(true);
    } catch {
      setErro('Não foi possível enviar agora. Tente novamente em alguns minutos.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Moldura>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-ink"><KeyRound className="w-5 h-5 text-brand" /> Esqueci minha senha</CardTitle>
          <CardDescription className="text-muted">Informe seu e-mail e enviaremos um link para criar uma nova senha.</CardDescription>
        </CardHeader>
        <CardContent>
          {enviado ? (
            <div className="space-y-3 text-center py-2">
              <CheckCircle2 className="w-12 h-12 text-forest mx-auto" />
              <p className="text-sm text-muted">
                Se o e-mail <strong className="text-ink">{email}</strong> estiver cadastrado e a conta validada,
                você receberá o link em instantes. Ele vale por 2 horas.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && (
                <div className="flex items-center gap-2 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {erro}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-brand" /> E-mail</Label>
                <Input id="email" type="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
              </div>
              <Button type="submit" className="w-full bg-brand text-white hover:bg-brand/80" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar link de redefinição'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </Moldura>
  );
}

export function RedefinirSenha() {
  const [params] = useSearchParams();
  const uid = params.get('uid') || '';
  const token = params.get('token') || '';
  const [form, setForm] = useState({ nova_senha: '', nova_senha_confirm: '' });
  const [loading, setLoading] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (form.nova_senha !== form.nova_senha_confirm) {
      setErro('As senhas não coincidem.');
      return;
    }
    setLoading(true);
    try {
      await api.post('auth/senha/redefinir/', { uid, token, ...form });
      setSucesso(true);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, string[] | string> } })?.response?.data;
      const primeiro = data ? Object.values(data)[0] : null;
      setErro(Array.isArray(primeiro) ? primeiro.join(' ') : (primeiro as string) || 'Não foi possível redefinir a senha.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Moldura>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-ink"><KeyRound className="w-5 h-5 text-brand" /> Criar nova senha</CardTitle>
          <CardDescription className="text-muted">Escolha uma nova senha para acessar sua conta.</CardDescription>
        </CardHeader>
        <CardContent>
          {!uid || !token ? (
            <p className="text-sm text-red-700">Link inválido. <Link to="/esqueci-senha" className="underline">Solicite um novo</Link>.</p>
          ) : sucesso ? (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-12 h-12 text-forest mx-auto" />
              <p className="text-sm text-muted">Senha redefinida com sucesso!</p>
              <Link to="/login"><Button className="w-full bg-brand text-white hover:bg-brand/80">Ir para o login</Button></Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && (
                <div className="flex items-center gap-2 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {erro}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="nova">Nova senha</Label>
                <Input id="nova" type="password" minLength={6} placeholder="Mínimo 6 caracteres" value={form.nova_senha} onChange={e => setForm(f => ({ ...f, nova_senha: e.target.value }))} required autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="conf">Confirmar nova senha</Label>
                <Input id="conf" type="password" value={form.nova_senha_confirm} onChange={e => setForm(f => ({ ...f, nova_senha_confirm: e.target.value }))} required />
              </div>
              <Button type="submit" className="w-full bg-brand text-white hover:bg-brand/80" disabled={loading}>
                {loading ? 'Salvando...' : 'Redefinir senha'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </Moldura>
  );
}
