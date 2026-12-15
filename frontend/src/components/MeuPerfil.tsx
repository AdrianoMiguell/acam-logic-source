import { useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { PerfilUsuario } from "@/components/PerfilUsuario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mascararCep, mascararCpf, CIDADE_PADRAO, ESTADO_PADRAO } from "@/lib/formatters";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Pencil, Save, X, Eye, EyeOff } from "lucide-react";

type Msg = { tipo: "sucesso" | "erro"; texto: string } | null;

function extrairErros(err: unknown): Record<string, string> {
  const data = (err as { response?: { data?: Record<string, string[] | string> } })?.response?.data;
  const out: Record<string, string> = {};
  if (data && typeof data === "object") {
    Object.entries(data).forEach(([k, v]) => (out[k] = Array.isArray(v) ? v.join(" ") : String(v)));
  }
  return out;
}

function Aviso({ msg }: { msg: Msg }) {
  if (!msg) return null;
  const ok = msg.tipo === "sucesso";
  return (
    <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-700"}`}>
      {ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      <span>{msg.texto}</span>
    </div>
  );
}

function Campo({ id, label, erro, children }: { id: string; label: string; erro?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs font-semibold text-ink">{label}</Label>
      {children}
      {erro && <p className="text-xs text-red-600">{erro}</p>}
    </div>
  );
}

export function MeuPerfil() {
  const { usuario, atualizarUsuario } = useAuth();
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    nome_completo: "", email: "", cpf: "", data_nascimento: "",
    cep: "", rua: "", numero: "", complemento: "", bairro: "",
  });

  const [senhaForm, setSenhaForm] = useState({ senha_atual: "", nova_senha: "", nova_senha_confirm: "" });
  const [senhaMsg, setSenhaMsg] = useState<Msg>(null);
  const [senhaErros, setSenhaErros] = useState<Record<string, string>>({});
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  if (!usuario) return null;

  function iniciarEdicao() {
    if (!usuario) return;
    setForm({
      nome_completo: usuario.nome_completo || "",
      email: usuario.email || "",
      cpf: usuario.cpf || "",
      data_nascimento: usuario.data_nascimento || "",
      cep: usuario.cep || "",
      rua: usuario.rua || "",
      numero: usuario.numero || "",
      complemento: usuario.complemento || "",
      bairro: usuario.bairro || "",
    });
    setErros({});
    setMsg(null);
    setEditando(true);
  }

  const set = (campo: keyof typeof form, mascara?: (v: string) => string) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [campo]: mascara ? mascara(e.target.value) : e.target.value }));
      if (erros[campo]) setErros((x) => ({ ...x, [campo]: "" }));
    };

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErros({});
    try {
      const { data } = await api.patch("auth/me/", form);
      atualizarUsuario(data);
      setEditando(false);
      setMsg({ tipo: "sucesso", texto: "Seus dados foram atualizados com sucesso!" });
      setTimeout(() => setMsg(null), 4000);
    } catch (err) {
      setErros(extrairErros(err));
      setMsg({ tipo: "erro", texto: "Não foi possível salvar. Confira os campos destacados." });
    } finally {
      setSalvando(false);
    }
  }

  async function trocarSenha(e: React.FormEvent) {
    e.preventDefault();
    setTrocandoSenha(true);
    setSenhaErros({});
    setSenhaMsg(null);
    try {
      await api.post("auth/senha/alterar/", senhaForm);
      setSenhaForm({ senha_atual: "", nova_senha: "", nova_senha_confirm: "" });
      setSenhaMsg({ tipo: "sucesso", texto: "Senha alterada com sucesso!" });
    } catch (err) {
      setSenhaErros(extrairErros(err));
      setSenhaMsg({ tipo: "erro", texto: "Não foi possível alterar a senha." });
    } finally {
      setTrocandoSenha(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Aviso msg={msg} />

      {!editando ? (
        <>
          <PerfilUsuario dados={{ ...usuario, is_active: true }} />
          <div className="flex justify-end">
            <Button onClick={iniciarEdicao} className="bg-brand text-white hover:bg-brand/80">
              <Pencil className="w-4 h-4 mr-2" /> Editar meus dados
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={salvar} className="rounded-2xl border border-brand-light bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">Editar meus dados</h3>
            <button type="button" onClick={() => setEditando(false)} className="text-muted hover:text-ink"><X className="w-5 h-5" /></button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Campo id="m-nome" label="Nome completo" erro={erros.nome_completo}>
                <Input id="m-nome" value={form.nome_completo} onChange={set("nome_completo")} required />
              </Campo>
            </div>
            <Campo id="m-email" label="E-mail (usado no login)" erro={erros.email}>
              <Input id="m-email" type="email" value={form.email} onChange={set("email")} required />
            </Campo>
            <Campo id="m-nasc" label="Data de nascimento" erro={erros.data_nascimento}>
              <Input id="m-nasc" type="date" value={form.data_nascimento} onChange={set("data_nascimento")} required />
            </Campo>
            <Campo id="m-cpf" label="CPF" erro={erros.cpf}>
              <Input id="m-cpf" value={form.cpf} onChange={set("cpf", mascararCpf)} required />
            </Campo>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Localização · {CIDADE_PADRAO} - {ESTADO_PADRAO}
            </p>
            <div className="grid sm:grid-cols-3 gap-4">
              <Campo id="m-cep" label="CEP" erro={erros.cep}>
                <Input id="m-cep" value={form.cep} onChange={set("cep", mascararCep)} required />
              </Campo>
              <div className="sm:col-span-2">
                <Campo id="m-bairro" label="Bairro" erro={erros.bairro}>
                  <Input id="m-bairro" value={form.bairro} onChange={set("bairro")} required />
                </Campo>
              </div>
              <div className="sm:col-span-2">
                <Campo id="m-rua" label="Rua" erro={erros.rua}>
                  <Input id="m-rua" value={form.rua} onChange={set("rua")} required />
                </Campo>
              </div>
              <Campo id="m-num" label="Número" erro={erros.numero}>
                <Input id="m-num" value={form.numero} onChange={set("numero")} required />
              </Campo>
              <div className="sm:col-span-3">
                <Campo id="m-comp" label="Complemento" erro={erros.complemento}>
                  <Input id="m-comp" value={form.complemento} onChange={set("complemento")} />
                </Campo>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setEditando(false)} disabled={salvando}>Cancelar</Button>
            <Button type="submit" disabled={salvando} className="bg-brand text-white hover:bg-brand/80">
              {salvando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar alterações
            </Button>
          </div>
        </form>
      )}

      {/* Segurança */}
      <form onSubmit={trocarSenha} className="rounded-2xl border border-brand-light bg-white p-6 shadow-xs space-y-4">
        <h3 className="flex items-center gap-2 text-base font-bold text-ink">
          <KeyRound className="w-4 h-4 text-brand" /> Segurança · Alterar senha
        </h3>
        <Aviso msg={senhaMsg} />
        <div className="grid sm:grid-cols-3 gap-4">
          <Campo id="s-atual" label="Senha atual" erro={senhaErros.senha_atual}>
            <Input id="s-atual" type={mostrarSenha ? "text" : "password"} value={senhaForm.senha_atual}
              onChange={(e) => setSenhaForm((f) => ({ ...f, senha_atual: e.target.value }))} required />
          </Campo>
          <Campo id="s-nova" label="Nova senha" erro={senhaErros.nova_senha}>
            <Input id="s-nova" type={mostrarSenha ? "text" : "password"} value={senhaForm.nova_senha}
              onChange={(e) => setSenhaForm((f) => ({ ...f, nova_senha: e.target.value }))} required minLength={6} />
          </Campo>
          <Campo id="s-conf" label="Confirmar nova senha" erro={senhaErros.nova_senha_confirm}>
            <Input id="s-conf" type={mostrarSenha ? "text" : "password"} value={senhaForm.nova_senha_confirm}
              onChange={(e) => setSenhaForm((f) => ({ ...f, nova_senha_confirm: e.target.value }))} required />
          </Campo>
        </div>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setMostrarSenha((s) => !s)} className="flex items-center gap-1.5 text-xs text-muted hover:text-brand">
            {mostrarSenha ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {mostrarSenha ? "Ocultar" : "Mostrar"} senhas
          </button>
          <Button type="submit" disabled={trocandoSenha} variant="outline" className="border-brand text-brand hover:bg-brand-light">
            {trocandoSenha ? "Alterando..." : "Alterar senha"}
          </Button>
        </div>
      </form>
    </div>
  );
}
