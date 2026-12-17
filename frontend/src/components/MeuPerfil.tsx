import { useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { normalizarCargoAssociacao } from "@/types/usuario";
import { PerfilUsuario } from "@/components/PerfilUsuario";
import { SeletorCargoAssociacao } from "@/components/SeletorCargoAssociacao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mascararCep, mascararCpf, mascararTelefone, CIDADE_PADRAO, ESTADO_PADRAO } from "@/lib/formatters";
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
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-700"}`}>
      {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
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
    nome_completo: "", email: "", cpf: "", telefone: "", data_nascimento: "",
    cep: "", rua: "", numero: "", complemento: "", bairro: "", cargo_associacao: "",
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
      telefone: usuario.telefone || "",
      data_nascimento: usuario.data_nascimento || "",
      cep: usuario.cep || "",
      rua: usuario.rua || "",
      numero: usuario.numero || "",
      complemento: usuario.complemento || "",
      bairro: usuario.bairro || "",
      cargo_associacao: normalizarCargoAssociacao(usuario.cargo_associacao),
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
    <div className="max-w-5xl space-y-3.5">
      <Aviso msg={msg} />

      {!editando ? (
        <>
          <PerfilUsuario dados={{ ...usuario, is_active: true }} />
          <div className="flex justify-end">
            <Button size="sm" onClick={iniciarEdicao} className="h-8 text-xs bg-brand text-white hover:bg-brand/80">
              <Pencil className="w-3.5 h-3.5 mr-1.5" /> Editar meus dados
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={salvar} className="rounded-xl border border-brand-light bg-white p-4 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h3 className="text-sm font-bold text-ink">Editar meus dados</h3>
            <button type="button" onClick={() => setEditando(false)} className="text-muted hover:text-ink cursor-pointer"><X className="w-4 h-4" /></button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <Campo id="m-nome" label="Nome completo" erro={erros.nome_completo}>
                <Input id="m-nome" className="h-8 text-xs" value={form.nome_completo} onChange={set("nome_completo")} required />
              </Campo>
            </div>
            <div className="sm:col-span-2">
              <Campo id="m-email" label="E-mail (usado no login)" erro={erros.email}>
                <Input id="m-email" type="email" className="h-8 text-xs" autoComplete="email" value={form.email} onChange={set("email")} required />
              </Campo>
            </div>
            <Campo id="m-tel" label="Telefone / WhatsApp" erro={erros.telefone}>
              <Input id="m-tel" type="tel" className="h-8 text-xs" inputMode="tel" autoComplete="tel" placeholder="(87) 99999-9999" value={form.telefone} onChange={set("telefone", mascararTelefone)} required />
            </Campo>
            <Campo id="m-nasc" label="Data de nascimento" erro={erros.data_nascimento}>
              <Input id="m-nasc" type="date" className="h-8 text-xs" value={form.data_nascimento} onChange={set("data_nascimento")} required />
            </Campo>
            <Campo id="m-cpf" label="CPF" erro={erros.cpf}>
              <Input id="m-cpf" className="h-8 text-xs" value={form.cpf} onChange={set("cpf", mascararCpf)} required />
            </Campo>
            {usuario.perfil === "ADMIN" && (
              <div className="sm:col-span-2 lg:col-span-1">
                <SeletorCargoAssociacao
                  id="m-cargo"
                  valor={form.cargo_associacao}
                  onChange={(novoCargo) => setForm((f) => ({ ...f, cargo_associacao: novoCargo }))}
                  ajuda="Define o seu papel ou responsabilidade atual na associação."
                />
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1 border-t border-gray-100">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Localização · {CIDADE_PADRAO} - {ESTADO_PADRAO}
            </p>
            <div className="grid sm:grid-cols-4 gap-3">
              <Campo id="m-cep" label="CEP" erro={erros.cep}>
                <Input id="m-cep" className="h-8 text-xs" value={form.cep} onChange={set("cep", mascararCep)} required />
              </Campo>
              <Campo id="m-bairro" label="Bairro" erro={erros.bairro}>
                <Input id="m-bairro" className="h-8 text-xs" value={form.bairro} onChange={set("bairro")} required />
              </Campo>
              <Campo id="m-rua" label="Rua" erro={erros.rua}>
                <Input id="m-rua" className="h-8 text-xs" value={form.rua} onChange={set("rua")} required />
              </Campo>
              <Campo id="m-num" label="Número" erro={erros.numero}>
                <Input id="m-num" className="h-8 text-xs" value={form.numero} onChange={set("numero")} required />
              </Campo>
              <div className="sm:col-span-4">
                <Campo id="m-comp" label="Complemento (opcional)" erro={erros.complemento}>
                  <Input id="m-comp" className="h-8 text-xs" value={form.complemento} onChange={set("complemento")} />
                </Campo>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-2.5">
            <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => setEditando(false)} disabled={salvando}>Cancelar</Button>
            <Button type="submit" size="sm" disabled={salvando} className="h-8 text-xs bg-brand text-white hover:bg-brand/80">
              {salvando ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              Salvar alterações
            </Button>
          </div>
        </form>
      )}

      {/* Segurança */}
      <form onSubmit={trocarSenha} className="rounded-xl border border-brand-light bg-white p-4 shadow-xs space-y-3">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <KeyRound className="w-3.5 h-3.5 text-brand" /> Segurança · Alterar senha
        </h3>
        <Aviso msg={senhaMsg} />
        <div className="grid sm:grid-cols-3 gap-3">
          <Campo id="s-atual" label="Senha atual" erro={senhaErros.senha_atual}>
            <Input id="s-atual" className="h-8 text-xs" type={mostrarSenha ? "text" : "password"} value={senhaForm.senha_atual}
              onChange={(e) => setSenhaForm((f) => ({ ...f, senha_atual: e.target.value }))} required />
          </Campo>
          <Campo id="s-nova" label="Nova senha" erro={senhaErros.nova_senha}>
            <Input id="s-nova" className="h-8 text-xs" type={mostrarSenha ? "text" : "password"} value={senhaForm.nova_senha}
              onChange={(e) => setSenhaForm((f) => ({ ...f, nova_senha: e.target.value }))} required minLength={6} />
          </Campo>
          <Campo id="s-conf" label="Confirmar nova senha" erro={senhaErros.nova_senha_confirm}>
            <Input id="s-conf" className="h-8 text-xs" type={mostrarSenha ? "text" : "password"} value={senhaForm.nova_senha_confirm}
              onChange={(e) => setSenhaForm((f) => ({ ...f, nova_senha_confirm: e.target.value }))} required />
          </Campo>
        </div>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setMostrarSenha((s) => !s)} className="flex items-center gap-1.5 text-xs text-muted hover:text-brand cursor-pointer">
            {mostrarSenha ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {mostrarSenha ? "Ocultar" : "Mostrar"} senhas
          </button>
          <Button type="submit" size="sm" disabled={trocandoSenha} variant="outline" className="h-8 text-xs border-brand text-brand hover:bg-brand-light">
            {trocandoSenha ? "Alterando..." : "Alterar senha"}
          </Button>
        </div>
      </form>
    </div>
  );
}
