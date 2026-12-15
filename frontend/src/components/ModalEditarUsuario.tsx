import React, { useEffect, useState } from "react";
import api from "@/services/api";
import type { UsuarioSistema, UsuarioGerenciamentoUpdate } from "@/types/usuario";
import type { Socio } from "@/types/socio";
import { mascararCpf } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Shield, UserCheck, AlertTriangle, Link2, Sparkles, UserMinus } from "lucide-react";

interface ModalEditarUsuarioProps {
  usuario: UsuarioSistema | null;
  isOpen: boolean;
  onClose: () => void;
  onSalvar: (id: number, dados: UsuarioGerenciamentoUpdate) => Promise<void>;
}

type ModoVinculo = "existente" | "criar_auto" | "nenhum";

export function ModalEditarUsuario(props: ModalEditarUsuarioProps) {
  if (!props.isOpen || !props.usuario) return null;
  return (
    <ModalEditarUsuarioConteudo
      key={`${props.usuario.id}-${props.usuario.socio ?? "none"}-${props.usuario.is_active}`}
      {...props}
      usuario={props.usuario}
    />
  );
}

function ModalEditarUsuarioConteudo({
  usuario,
  onClose,
  onSalvar,
}: Omit<ModalEditarUsuarioProps, "usuario"> & { usuario: UsuarioSistema }) {
  const [perfil, setPerfil] = useState<"ADMIN" | "SOCIO">(usuario.perfil);
  const [isActive, setIsActive] = useState<boolean>(
    !usuario.is_active && usuario.status_solicitacao === "PENDENTE" ? true : usuario.is_active
  );
  const [modoVinculo, setModoVinculo] = useState<ModoVinculo>(
    usuario.socio ? "existente" : "criar_auto"
  );
  const [socioId, setSocioId] = useState<number | "">(usuario.socio ?? "");
  const [cpfSocio, setCpfSocio] = useState<string>(usuario.cpf || "");
  const [telefoneSocio, setTelefoneSocio] = useState<string>("");
  const [socios, setSocios] = useState<Socio[]>([]);
  const [carregandoSocios, setCarregandoSocios] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setCarregandoSocios(true);
    api
      .get<Socio[]>("socios/")
      .then((res) => {
        const lista = res.data;
        setSocios(lista);

        if (usuario.socio) {
          setModoVinculo("existente");
          setSocioId(usuario.socio);
          return;
        }

        // Se existir um sócio livre com o mesmo CPF da conta, pré-seleciona automaticamente!
        const livres = lista.filter(
          (s) => !s.usuario_vinculado_id || s.usuario_vinculado_id === usuario.id
        );
        const matchCpf = usuario.cpf
          ? livres.find((s) => s.cpf.replace(/\D/g, "") === usuario.cpf?.replace(/\D/g, ""))
          : undefined;

        if (matchCpf && matchCpf.id) {
          setModoVinculo("existente");
          setSocioId(matchCpf.id);
        } else if (livres.length > 0 && !usuario.cpf) {
          setModoVinculo("existente");
          setSocioId(livres[0].id ?? "");
        } else {
          setModoVinculo("criar_auto");
        }
      })
      .catch(() => setSocios([]))
      .finally(() => setCarregandoSocios(false));
  }, [usuario.id, usuario.socio, usuario.cpf]);

  const sociosDisponiveis = socios.filter(
    (s) => !s.usuario_vinculado_id || s.usuario_vinculado_id === usuario.id
  );
  const sociosOcupados = socios.filter(
    (s) => s.usuario_vinculado_id && s.usuario_vinculado_id !== usuario.id
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (perfil === "SOCIO" && modoVinculo === "existente" && socioId === "") {
      setErro("Selecione um cadastro de sócio na lista ou escolha criar ficha automaticamente.");
      return;
    }

    setSalvando(true);
    try {
      const payload: UsuarioGerenciamentoUpdate = {
        perfil,
        is_active: isActive,
      };

      if (perfil === "ADMIN") {
        payload.socio = usuario.socio ?? null;
      } else if (modoVinculo === "criar_auto") {
        payload.criar_socio_automatico = true;
        payload.cpf_socio = cpfSocio;
        payload.telefone_socio = telefoneSocio;
      } else if (modoVinculo === "existente") {
        payload.socio = socioId === "" ? null : Number(socioId);
      } else {
        payload.socio = null;
      }

      await onSalvar(usuario.id, payload);
      onClose();
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, string[] | string> } })?.response
        ?.data;
      if (data && typeof data === "object") {
        const msgs = Object.values(data)
          .map((v) => (Array.isArray(v) ? v.join(" ") : String(v)))
          .join(" | ");
        setErro(msgs || "Falha ao atualizar a conta.");
      } else {
        setErro("Falha ao atualizar a conta. Verifique os dados informados.");
      }
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="relative my-6 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-gray-100">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors cursor-pointer"
          type="button"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-lg bg-[var(--accent-bg)] text-[var(--accent)]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Autorizar & Vincular Conta</h3>
            <p className="text-xs text-gray-500">{usuario.email}</p>
          </div>
        </div>

        {erro && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Resumo somente leitura dos dados do usuário */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3.5 text-xs text-gray-600 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-sm text-gray-900 truncate">{usuario.nome_completo}</p>
              <p className="truncate">
                {usuario.email} {usuario.cpf ? `· CPF: ${usuario.cpf}` : "· Sem CPF na conta"}
              </p>
            </div>
            {!usuario.is_active && usuario.status_solicitacao === "PENDENTE" && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                Nova solicitação
              </span>
            )}
          </div>

          {/* Perfil */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-perfil">Nível de Permissão (Perfil)</Label>
            <select
              id="edit-perfil"
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as "ADMIN" | "SOCIO")}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="SOCIO">Sócio (Dashboard - Somente Leitura dos próprios dados)</option>
              <option value="ADMIN">Administrador (Acesso Geral + Gestão)</option>
            </select>
          </div>

          {/* Opções de vínculo com sócio */}
          {perfil === "SOCIO" && (
            <div className="space-y-2.5">
              <Label>Vínculo com Cadastro de Sócio</Label>

              <div className="grid grid-cols-1 gap-2">
                {/* Opção 1: Criar / vincular automaticamente pelos dados da conta */}
                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-all text-xs ${
                    modoVinculo === "criar_auto"
                      ? "border-brand bg-brand-light/40 ring-1 ring-brand"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="modoVinculo"
                    checked={modoVinculo === "criar_auto"}
                    onChange={() => {
                      setModoVinculo("criar_auto");
                      setIsActive(true);
                    }}
                    className="mt-0.5"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-gray-900">
                      <Sparkles className="w-3.5 h-3.5 text-brand" />
                      Criar ficha de Sócio automaticamente e vincular
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Cria (ou localiza pelo CPF) o registro de sócio usando o nome e e-mail desta conta.
                    </p>

                    {modoVinculo === "criar_auto" && (
                      <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                        <div className="space-y-1">
                          <Label htmlFor="auto-cpf" className="text-[11px]">
                            CPF do Sócio *
                          </Label>
                          <Input
                            id="auto-cpf"
                            placeholder="000.000.000-00"
                            value={cpfSocio}
                            onChange={(e) => setCpfSocio(mascararCpf(e.target.value))}
                            required={modoVinculo === "criar_auto"}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="auto-tel" className="text-[11px]">
                            Telefone / WhatsApp (opcional)
                          </Label>
                          <Input
                            id="auto-tel"
                            placeholder="(87) 99999-0000"
                            value={telefoneSocio}
                            onChange={(e) => setTelefoneSocio(e.target.value)}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </label>

                {/* Opção 2: Selecionar sócio já existente */}
                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-all text-xs ${
                    modoVinculo === "existente"
                      ? "border-brand bg-brand-light/40 ring-1 ring-brand"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="modoVinculo"
                    checked={modoVinculo === "existente"}
                    onChange={() => {
                      setModoVinculo("existente");
                      setIsActive(true);
                    }}
                    className="mt-0.5"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-gray-900">
                      <Link2 className="w-3.5 h-3.5 text-brand" />
                      Vincular a um Sócio já existente na lista ({sociosDisponiveis.length} disponível)
                    </div>

                    {modoVinculo === "existente" && (
                      <div>
                        {carregandoSocios ? (
                          <p className="text-[11px] text-gray-500">Carregando lista de sócios...</p>
                        ) : sociosDisponiveis.length === 0 ? (
                          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">
                            Não há fichas de sócio livres cadastradas no momento. Use a opção{" "}
                            <strong>"Criar ficha de Sócio automaticamente"</strong> acima!
                          </p>
                        ) : (
                          <select
                            id="edit-socio"
                            value={socioId}
                            onChange={(e) =>
                              setSocioId(e.target.value === "" ? "" : Number(e.target.value))
                            }
                            className="w-full rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                          >
                            <option value="">Selecione um sócio livre...</option>
                            {sociosDisponiveis.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.nome} ({s.cpf})
                              </option>
                            ))}
                            {sociosOcupados.map((s) => (
                              <option key={s.id} value={s.id} disabled>
                                {s.nome} ({s.cpf}) — já vinculado a {s.usuario_vinculado_nome}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                </label>

                {/* Opção 3: Sem vínculo */}
                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-all text-xs ${
                    modoVinculo === "nenhum"
                      ? "border-amber-400 bg-amber-50/50 ring-1 ring-amber-400"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="modoVinculo"
                    checked={modoVinculo === "nenhum"}
                    onChange={() => setModoVinculo("nenhum")}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 font-bold text-gray-900">
                      <UserMinus className="w-3.5 h-3.5 text-amber-600" />
                      Deixar conta sem vínculo de sócio
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Se a conta já possuía vínculo, ela será marcada como desvinculada e sairá da lista de pendências.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Switch de Ativação da Conta */}
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Acesso ao Sistema:{" "}
                  <span className={isActive ? "text-emerald-700" : "text-rose-700"}>
                    {isActive ? "Conta Ativa" : "Conta Inativa"}
                  </span>
                </p>
                <p className="text-xs text-gray-500">
                  {isActive
                    ? "Usuário autorizado a fazer login e entrar no painel."
                    : "Login bloqueado enquanto a conta estiver inativa."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isActive ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isActive ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              className="bg-brand text-white hover:bg-brand/85"
            >
              <UserCheck className="h-4 w-4 mr-1.5" />
              {salvando ? "Salvando..." : "Confirmar e Salvar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
