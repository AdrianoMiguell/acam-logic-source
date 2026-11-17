import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { UserPlus, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';

interface FormData {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  password_confirm: string;
}

export function Cadastro() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormData>({
    username: '', email: '', first_name: '', last_name: '',
    password: '', password_confirm: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  function handleChange(field: keyof FormData) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(f => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (form.password !== form.password_confirm) {
      setErro('As senhas não coincidem.');
      return;
    }
    setLoading(true);
    try {
      await api.post('auth/registro/', { ...form, perfil: 'SOCIO' });
      setSucesso(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: unknown) {
      const anyErr = err as { response?: { data?: Record<string, string[]> } };
      const data = anyErr?.response?.data;
      if (data) {
        const msgs = Object.entries(data)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join(' | ');
        setErro(msgs);
      } else {
        setErro('Erro ao criar conta. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (sucesso) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--code-bg)] px-4">
        <Card className="w-full max-w-md text-center p-8 space-y-4">
          <CheckCircle className="w-14 h-14 text-green-500 mx-auto" />
          <h2 className="text-xl font-bold text-[var(--text-h)]">Conta criada com sucesso!</h2>
          <p className="text-[var(--text)] text-sm">Redirecionando para o login...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--code-bg)] px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--accent-bg)] mb-2">
            <UserPlus className="w-7 h-7 text-[var(--accent)]" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-h)]">Criar conta</h1>
          <p className="text-sm text-[var(--text)]">Associe-se à ACAM digitalmente</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Seus dados</CardTitle>
            <CardDescription>Preencha as informações abaixo para se cadastrar</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && (
                <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  {erro}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="first_name">Nome</Label>
                  <Input id="first_name" placeholder="João" value={form.first_name} onChange={handleChange('first_name')} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="last_name">Sobrenome</Label>
                  <Input id="last_name" placeholder="Silva" value={form.last_name} onChange={handleChange('last_name')} required />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="username">Usuário</Label>
                <Input id="username" placeholder="joao.silva" value={form.username} onChange={handleChange('username')} required />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" placeholder="joao@exemplo.com" value={form.email} onChange={handleChange('email')} required />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Mínimo 6 caracteres"
                    value={form.password}
                    onChange={handleChange('password')}
                    required
                    className="pr-10"
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text)] hover:text-[var(--accent)]">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password_confirm">Confirmar senha</Label>
                <Input
                  id="password_confirm"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Repita a senha"
                  value={form.password_confirm}
                  onChange={handleChange('password_confirm')}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Criando conta...' : 'Criar conta'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-[var(--text)]">
              Já tem conta?{' '}
              <Link to="/login" className="text-[var(--accent)] hover:underline font-medium">
                Faça login
              </Link>
            </p>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-[var(--text)]">
          <Link to="/" className="hover:underline">← Voltar ao site</Link>
        </p>
      </div>
    </div>
  );
}
