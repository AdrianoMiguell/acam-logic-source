import { useState } from 'react';
import { Link } from 'react-router';
import api from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { mascararCpf, mascararCep, mascararTelefone, CIDADE_PADRAO, ESTADO_PADRAO } from '../lib/formatters';
import {
  Eye, EyeOff, AlertCircle, Clock, User, Mail, Lock, IdCard, CalendarDays,
  MapPin, Home as HomeIcon, Hash, Loader2, Sparkles, ShieldCheck, Gift, Users, Phone,
} from 'lucide-react';

interface FormData {
  nome_completo: string;
  email: string;
  cpf: string;
  telefone: string;
  data_nascimento: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  password: string;
  password_confirm: string;
}

const FORM_INICIAL: FormData = {
  nome_completo: '', email: '', cpf: '', telefone: '', data_nascimento: '',
  cep: '', rua: '', numero: '', complemento: '', bairro: '',
  password: '', password_confirm: '',
};

const ROTULOS: Record<string, string> = {
  nome_completo: 'Nome completo', email: 'E-mail', cpf: 'CPF', telefone: 'Telefone / WhatsApp',
  data_nascimento: 'Data de nascimento', cep: 'CEP', rua: 'Rua', numero: 'Número',
  bairro: 'Bairro', password: 'Senha', password_confirm: 'Confirmação de senha',
};

function Campo({
  id, label, icone: Icone, erro, children, dica,
}: {
  id: string; label: string; icone: React.ComponentType<{ className?: string }>;
  erro?: string; children: React.ReactNode; dica?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-xs font-semibold text-ink">
        <Icone className="w-3.5 h-3.5 text-brand" /> {label}
      </Label>
      {children}
      {erro ? (
        <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erro}</p>
      ) : dica ? (
        <p className="text-[11px] text-muted">{dica}</p>
      ) : null}
    </div>
  );
}

function Secao({
  numero, titulo, descricao, children,
}: { numero: number; titulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center shadow-sm">
          {numero}
        </span>
        <div>
          <h3 className="text-sm font-bold text-ink leading-tight">{titulo}</h3>
          <p className="text-xs text-muted">{descricao}</p>
        </div>
      </div>
      <div className="rounded-xl border border-brand-light bg-surface/40 p-4 space-y-4">{children}</div>
    </section>
  );
}

export function Cadastro() {
  const [form, setForm] = useState<FormData>(FORM_INICIAL);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [sucesso, setSucesso] = useState(false);

  function atualizar(campo: keyof FormData, valor: string) {
    setForm(f => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros(e => ({ ...e, [campo]: '' }));
  }

  function handleChange(campo: keyof FormData, mascara?: (v: string) => string) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      atualizar(campo, mascara ? mascara(e.target.value) : e.target.value);
  }

  async function buscarCep(valor: string) {
    const digitos = valor.replace(/\D/g, '');
    if (digitos.length !== 8) return;
    setBuscandoCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
      const dados = await res.json();
      if (!dados.erro) {
        setForm(f => ({
          ...f,
          rua: f.rua || dados.logradouro || '',
          bairro: f.bairro || dados.bairro || '',
        }));
      }
    } catch {
      /* preenchimento automático é opcional */
    } finally {
      setBuscandoCep(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErroGeral(null);
    setErros({});

    if (form.nome_completo.trim().split(/\s+/).length < 2) {
      setErros({ nome_completo: 'Informe nome e sobrenome.' });
      return;
    }
    if (form.telefone.replace(/\D/g, '').length < 10) {
      setErros({ telefone: 'Informe o telefone ou WhatsApp com DDD.' });
      return;
    }
    if (form.password !== form.password_confirm) {
      setErros({ password_confirm: 'As senhas não coincidem.' });
      return;
    }

    setLoading(true);
    try {
      await api.post('auth/registro/', form);
      setSucesso(true);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, string[] | string> } })?.response?.data;
      if (data && typeof data === 'object') {
        const novos: Record<string, string> = {};
        const gerais: string[] = [];
        Object.entries(data).forEach(([k, v]) => {
          const msg = Array.isArray(v) ? v.join(' ') : String(v);
          if (k in ROTULOS) novos[k] = msg;
          else gerais.push(msg);
        });
        setErros(novos);
        if (gerais.length || Object.keys(novos).length === 0) {
          setErroGeral(gerais.join(' ') || 'Erro ao criar conta. Tente novamente.');
        } else {
          setErroGeral('Confira os campos destacados abaixo.');
        }
      } else {
        setErroGeral('Erro ao criar conta. Verifique sua conexão e tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (sucesso) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-light via-white to-surface px-4">
        <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-brand-light p-8 text-center space-y-5">
          <div className="relative mx-auto w-20 h-20">
            <span className="absolute inset-0 rounded-full bg-amber-100 animate-ping opacity-60" />
            <div className="relative w-20 h-20 rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-gold">
              <Clock className="w-10 h-10" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-ink">Cadastro enviado! 🎉</h2>
          <p className="text-muted text-sm leading-relaxed">
            Recebemos seus dados, <strong className="text-ink">{form.nome_completo.split(' ')[0]}</strong>.
            Sua conta está <strong>em análise</strong> pela administração da ACAM.
            Assim que for validada, você poderá entrar e acessar seu painel.
          </p>
          <ol className="text-left text-xs space-y-2 rounded-xl bg-surface/60 border border-brand-light p-4">
            <li className="flex items-center gap-2 text-forest font-semibold"><span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center">✓</span> Cadastro realizado</li>
            <li className="flex items-center gap-2 text-gold font-semibold"><span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center">2</span> Validação pela administração</li>
            <li className="flex items-center gap-2 text-muted"><span className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">3</span> Acesso liberado ao painel</li>
          </ol>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
            <Link to="/login" className="flex-1"><Button className="w-full bg-brand text-white hover:bg-brand/80">Ir para o Login</Button></Link>
            <Link to="/" className="flex-1"><Button variant="outline" className="w-full border-brand-light text-brand">Voltar ao site</Button></Link>
          </div>
        </div>
      </div>
    );
  }

  const inputCls = 'h-10 bg-white';

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(320px,2fr)_3fr] bg-surface">
      {/* Painel lateral decorativo */}
      <aside className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-brand via-brand to-brand/80 text-white p-10 flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-white/5" />
        <Link to="/" className="relative flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-white/15"><img src="/images/logo_acam.png" alt="Logo ACAM" className="h-10 w-10 object-contain" /></div>
          <span className="font-bold text-xl tracking-tight">ACAM</span>
        </Link>
        <div className="relative space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> Seja sócio
            </span>
            <h1 className="text-3xl font-bold leading-tight text-white">Faça parte da comunidade da Agrovila Massangano</h1>
            <p className="text-white/80 text-sm leading-relaxed">Cadastre-se em poucos minutos e acompanhe seus dados, mensalidades e benefícios.</p>
          </div>
          <ul className="space-y-3 text-sm">
            {[
              { i: Gift, t: 'Benefícios e convênios exclusivos para sócios' },
              { i: Users, t: 'Voz ativa nas decisões do bairro' },
              { i: ShieldCheck, t: 'Seus dados protegidos e validados pela associação' },
            ].map(({ i: Ic, t }) => (
              <li key={t} className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0"><Ic className="w-4 h-4" /></span>
                <span className="text-white/90">{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">Petrolina - PE</p>
      </aside>

      {/* Formulário */}
      <main className="px-4 py-8 sm:px-8 lg:px-12 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl space-y-6">
          <div className="lg:hidden text-center space-y-2">
            <img src="/images/logo_acam.png" alt="Logo ACAM" className="w-16 h-16 object-contain mx-auto" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink">Criar conta</h2>
            <p className="text-sm text-muted">Preencha seus dados. Sua conta será validada por um administrador antes do primeiro acesso.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-7">
            {erroGeral && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {erroGeral}
              </div>
            )}

            <Secao numero={1} titulo="Dados pessoais" descricao="Quem é você? Estes dados também formarão sua ficha de sócio.">
              <Campo id="nome_completo" label="Nome completo" icone={User} erro={erros.nome_completo}>
                <Input id="nome_completo" name="nome_completo" autoComplete="name" className={inputCls} placeholder="Ex: João da Silva" value={form.nome_completo} onChange={handleChange('nome_completo')} required autoFocus />
              </Campo>
              <div className="grid sm:grid-cols-3 gap-4">
                <Campo id="cpf" label="CPF" icone={IdCard} erro={erros.cpf}>
                  <Input id="cpf" name="cpf" className={inputCls} inputMode="numeric" placeholder="000.000.000-00" value={form.cpf} onChange={handleChange('cpf', mascararCpf)} required />
                </Campo>
                <Campo id="telefone" label="Telefone / WhatsApp" icone={Phone} erro={erros.telefone}>
                  <Input id="telefone" name="telefone" type="tel" inputMode="tel" autoComplete="tel" className={inputCls} placeholder="(87) 99999-9999" value={form.telefone} onChange={handleChange('telefone', mascararTelefone)} required />
                </Campo>
                <Campo id="data_nascimento" label="Data de nascimento" icone={CalendarDays} erro={erros.data_nascimento}>
                  <Input id="data_nascimento" name="data_nascimento" type="date" autoComplete="bday" className={inputCls} max={new Date().toISOString().split('T')[0]} value={form.data_nascimento} onChange={handleChange('data_nascimento')} required />
                </Campo>
              </div>
            </Secao>

            <Secao numero={2} titulo="Onde você mora" descricao="Sua localização atual no bairro">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light text-brand text-xs font-semibold px-3 py-1">
                  <MapPin className="w-3.5 h-3.5" /> {CIDADE_PADRAO} - {ESTADO_PADRAO}
                </span>
                <span className="text-[11px] text-muted self-center">Cidade e estado já definidos para o bairro</span>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Campo id="cep" label="CEP" icone={MapPin} erro={erros.cep}
                  dica={buscandoCep ? <span className="inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Buscando endereço...</span> : 'Preenche rua e bairro automaticamente'}>
                  <Input id="cep" name="cep" autoComplete="postal-code" className={inputCls} inputMode="numeric" placeholder="56300-000" value={form.cep}
                    onChange={e => { const v = mascararCep(e.target.value); atualizar('cep', v); buscarCep(v); }} required />
                </Campo>
                <div className="sm:col-span-2">
                  <Campo id="bairro" label="Bairro" icone={HomeIcon} erro={erros.bairro}>
                    <Input id="bairro" name="bairro" autoComplete="address-level3" className={inputCls} placeholder="Ex: Massangano" value={form.bairro} onChange={handleChange('bairro')} required />
                  </Campo>
                </div>
              </div>
              <div className="grid sm:grid-cols-[1fr_120px] gap-4">
                <Campo id="rua" label="Rua" icone={MapPin} erro={erros.rua}>
                  <Input id="rua" name="rua" autoComplete="address-line1" className={inputCls} placeholder="Nome da rua" value={form.rua} onChange={handleChange('rua')} required />
                </Campo>
                <Campo id="numero" label="Número" icone={Hash} erro={erros.numero}>
                  <Input id="numero" name="numero" className={inputCls} placeholder="S/N" value={form.numero} onChange={handleChange('numero')} required />
                </Campo>
              </div>
              <Campo id="complemento" label="Complemento (opcional)" icone={HomeIcon} erro={erros.complemento}>
                <Input id="complemento" name="complemento" autoComplete="address-line2" className={inputCls} placeholder="Casa, apto, ponto de referência..." value={form.complemento} onChange={handleChange('complemento')} />
              </Campo>
            </Secao>

            <Secao numero={3} titulo="Acesso à conta" descricao="Use seu e-mail para entrar no sistema">
              <Campo id="email" label="E-mail" icone={Mail} erro={erros.email}>
                <Input id="email" name="email" type="email" autoComplete="username" spellCheck={false} className={inputCls} placeholder="joao@exemplo.com" value={form.email} onChange={handleChange('email')} required />
              </Campo>
              <div className="grid sm:grid-cols-2 gap-4">
                <Campo id="password" label="Senha" icone={Lock} erro={erros.password} dica="Mínimo de 6 caracteres">
                  <div className="relative">
                    <Input id="password" name="password" type={showPass ? 'text' : 'password'} autoComplete="new-password" minLength={6} className={`${inputCls} pr-10`} value={form.password} onChange={handleChange('password')} required />
                    <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-brand" aria-label="Mostrar senha" aria-pressed={showPass}>
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Campo>
                <Campo id="password_confirm" label="Confirmar senha" icone={Lock} erro={erros.password_confirm}>
                  <Input id="password_confirm" name="password_confirm" type={showPass ? 'text' : 'password'} autoComplete="new-password" minLength={6} className={inputCls} value={form.password_confirm} onChange={handleChange('password_confirm')} required />
                </Campo>
              </div>
            </Secao>

            <Button type="submit" size="lg" className="w-full h-11 bg-brand text-white hover:bg-brand/80 font-semibold shadow-md" disabled={loading}>
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enviando cadastro...</> : 'Enviar cadastro para validação'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Já tem conta?{' '}<Link to="/login" className="text-brand hover:underline font-medium">Faça login</Link>
            <span className="mx-2">·</span>
            <Link to="/" className="hover:underline hover:text-brand">Voltar ao site</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
