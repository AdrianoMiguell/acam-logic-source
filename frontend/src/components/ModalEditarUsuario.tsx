import React, { useEffect, useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { UsuarioSistema, UsuarioGerenciamentoUpdate } from "@/types/usuario";
import type { Socio } from "@/types/socio";
import { mascararCpf, mascararTelefone, enderecoEmLinha } from "@/lib/formatters";
import { SeletorCargoAssociacao } from "@/components/SeletorCargoAssociacao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HelpTip } from "@/components/ui/help-tip";
import {
  X,
  Shield,
  UserCheck,
  AlertTriangle,
  Link2,
  Sparkles,
  UserMinus,
  CheckCircle2,
  Phone,
  IdCard,
  MapPin,
} from "lucide-react";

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
      key={`${props.usuario.id}-${props.usuario.socio ?? "none"}-${props.usuario.is_active}-${props.usuario.cargo_associacao ?? ""}`}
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
  const { usuario: adminLogado, atualizarUsuario } = useAuth();
  const isSelf = adminLogado?.id === usuario.id;

  const [perfil, setPerfil] = useState<"ADMIN" | "SOCIO">(usuario.perfil);
  const [cargoAssociacao, setCargoAssociacao] = useState<string>(
    usuario.cargo_associacao ||
      (usuario.perfil === "ADMIN" && !usuario.socio ? "Administrador" : "Sócio")
  );
  const [isActive, setIsActive] = useState<boolean>(
    !usuario.is_active && usuario.status_solicitacao === "PENDENTE" ? true : usuario.is_active
  );
  const [modoVinculo, setModoVinculo] = useState<ModoVinculo>(
    usuario.socio
      ? "existente"
      : usuario.perfil === "ADMIN"
        ? "nenhum"
        : "criar_auto"
  );
  const [socioId, setSocioId] = useState<number | "">(usuario.socio ?? "");
  const [cpfSocio, setCpfSocio] = useState<string>(usuario.cpf || "");
  const [telefoneSocio, setTelefoneSocio] = useState<string>(usuario.telefone || "");
  const [socios, setSocios] = useState<Socio[]>([]);
  const [carregandoSocios, setCarregandoSocios] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const temCpfNaConta = Boolean(usuario.cpf && usuario.cpf.trim());
  const temTelefoneNaConta = Boolean(usuario.telefone && usuario.telefone.trim());
  const enderecoResumo = enderecoEmLinha(usuario);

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

        if (usuario.perfil === "ADMIN") {
          setModoVinculo("nenhum");
          return;
        }

        // Padrão automático: cria (ou atualiza caso o CPF já exista livre) a ficha de sócio direto pelos dados da conta
        setModoVinculo("criar_auto");
      })
      .catch(() => setSocios([]))
      .finally(() => setCarregandoSocios(false));
  }, [usuario.id, usuario.socio, usuario.perfil]);

  const sociosDisponiveis = socios.filter(
    (s) => !s.usuario_vinculado_id || s.usuario_vinculado_id === usuario.id
  );
  const sociosOcupados = socios.filter(
    (s) => s.usuario_vinculado_id && s.usuario_vinculado_id !== usuario.id
  );

  const handlePerfilChange = (novoPerfil: "ADMIN" | "SOCIO") => {
    setPerfil(novoPerfil);
    if (novoPerfil === "ADMIN") {
      if (cargoAssociacao === "Sócio" && !usuario.socio) {
        setCargoAssociacao("Administrador");
        setModoVinculo("nenhum");
      }
    } else {
      if (cargoAssociacao === "Administrador") {
        setCargoAssociacao("Sócio");
      }
      if (modoVinculo === "nenhum") {
        setModoVinculo(usuario.socio ? "existente" : "criar_auto");
      }
    }
  };

  const handleCargoChange = (novoCargo: string) => {
    setCargoAssociacao(novoCargo);
    if (novoCargo === "Administrador") {
      setModoVinculo("nenhum");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    const cargoFinal = cargoAssociacao.trim();
    if (!cargoFinal) {
      setErro("Informe o status ou função desta pessoa na associação.");
      return;
    }

    if (modoVinculo === "existente" && socioId === "") {
      setErro("Selecione um cadastro de sócio na lista ou escolha o vínculo automático.");
      return;
    }

    setSalvando(true);
    try {
      const payload: UsuarioGerenciamentoUpdate = {
        perfil,
        cargo_associacao: cargoFinal,
        is_active: isActive,
      };

      if (cargoFinal === "Administrador" || modoVinculo === "nenhum") {
        payload.socio = null;
      } else if (modoVinculo === "criar_auto") {
        payload.criar_socio_automatico = true;
        if (!temCpfNaConta) {
          payload.cpf_socio = cpfSocio;
        }
        if (!temTelefoneNaConta && telefoneSocio.trim()) {
          payload.telefone_socio = telefoneSocio;
        }
      } else if (modoVinculo === "existente") {
        payload.socio = socioId === "" ? null : Number(socioId);
      }

      await onSalvar(usuario.id, payload);
      if (isSelf && adminLogado) {
        atualizarUsuario({ ...adminLogado, cargo_associacao: cargoFinal });
      }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="relative my-3 w-full max-w-md rounded-xl bg-white p-4 shadow-xl border border-gray-100">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors cursor-pointer"
          type="button"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 mb-3 pr-6">
          <div className="p-1.5 rounded-lg bg-[var(--accent-bg)] text-[var(--accent)] shrink-0">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-gray-900 leading-tight">
                Gerenciar & Vincular Conta
              </h3>
              <HelpTip content="Defina o nível de permissão, função na associação, vínculo cadastral de sócio e liberação de login." />
            </div>
            <p className="text-[11px] text-gray-500 truncate">{usuario.email}</p>
          </div>
        </div>

        {erro && (
          <div className="mb-2.5 flex items-start gap-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700 border border-red-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-2.5">
          {/* Resumo somente leitura dos dados da conta */}
          <div className="rounded-lg border border-gray-100 bg-gray-50/80 px-3 py-2 text-xs text-gray-600 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-xs text-gray-900 truncate">{usuario.nome_completo}</p>
              {!usuario.is_active && usuario.status_solicitacao === "PENDENTE" && (
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Nova solicitação
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-gray-600">
              <span className="inline-flex items-center gap-1">
                <IdCard className="w-3 h-3 text-gray-400" />
                {usuario.cpf || "Sem CPF"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3 text-gray-400" />
                {usuario.telefone || "Sem telefone"}
              </span>
              {enderecoResumo && (
                <span className="inline-flex items-center gap-1 text-gray-500 truncate max-w-full">
                  <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                  <span className="truncate">{enderecoResumo}</span>
                </span>
              )}
            </div>
          </div>

          {/* Nível de Permissão */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="edit-perfil" className="text-xs font-semibold text-ink">
                Nível de Permissão no Sistema
              </Label>
              <HelpTip content="Sócio: acessa o painel do associado em modo leitura. Administrador: acesso completo para gerenciar sócios, mensalidades, convênios e contas." />
            </div>
            <select
              id="edit-perfil"
              value={perfil}
              disabled={isSelf}
              onChange={(e) => handlePerfilChange(e.target.value as "ADMIN" | "SOCIO")}
              className="w-full h-8 rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-60"
            >
              <option value="SOCIO">Sócio (Painel do Associado - Somente Leitura)</option>
              <option value="ADMIN">Administrador (Acesso Geral + Gestão)</option>
            </select>
          </div>

          {/* Status / Papel na Associação (Pré-formatado + Outros) */}
          <SeletorCargoAssociacao
            id="edit-cargo-associacao"
            valor={cargoAssociacao}
            onChange={handleCargoChange}
            label="Status / Função na Associação"
            ajuda="Identifica o que esta conta representa na ACAM (ex: Sócio, Diretor, Apenas Admin ou Outros)."
          />

          {/* Opções de vínculo com sócio */}
          {cargoAssociacao === "Administrador" ? (
            <div className="rounded-lg border border-purple-200 bg-purple-50/50 px-3 py-2 text-xs text-purple-800">
              Conta marcada como <strong>Administrador</strong> (sem ficha de sócio).
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-semibold text-ink">
                  Vínculo com Cadastro de Sócio
                </Label>
                <HelpTip content="Escolha como relacionar esta conta de login a uma ficha cadastral de sócio da ACAM." />
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {/* Opção 1: Criar / vincular automaticamente pelos dados da conta */}
                <div
                  className={`rounded-lg border px-2.5 py-2 transition-all text-xs ${
                    modoVinculo === "criar_auto"
                      ? "border-brand bg-brand-light/40 ring-1 ring-brand"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 flex-1 cursor-pointer min-w-0">
                      <input
                        type="radio"
                        name="modoVinculo"
                        checked={modoVinculo === "criar_auto"}
                        onChange={() => {
                          setModoVinculo("criar_auto");
                          if (!isSelf) setIsActive(true);
                        }}
                        className="shrink-0"
                      />
                      <Sparkles className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span className="font-semibold text-gray-900 leading-snug">
                        Criar e vincular Sócio automaticamente
                      </span>
                    </label>
                    <HelpTip content="Copia automaticamente todos os dados cadastrados na conta (nome, CPF, telefone, e-mail, nascimento e endereço) para a ficha de sócio, sem precisar digitar nada novamente." />
                  </div>

                  {modoVinculo === "criar_auto" && temCpfNaConta && (
                    <div className="mt-1.5 rounded border border-emerald-200 bg-emerald-50/70 px-2 py-1 text-[10.5px] text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">
                        Pronto com CPF <strong>{usuario.cpf}</strong>
                        {temTelefoneNaConta ? <> · <strong>{usuario.telefone}</strong></> : null}
                      </span>
                    </div>
                  )}

                  {/* Fallback apenas para contas antigas/legadas que não possuam CPF ou telefone */}
                  {modoVinculo === "criar_auto" && (!temCpfNaConta || !temTelefoneNaConta) && (
                    <div className="grid sm:grid-cols-2 gap-2 pt-2">
                      {!temCpfNaConta && (
                        <div className="space-y-0.5">
                          <Label htmlFor="auto-cpf" className="text-[11px]">
                            CPF (ausente na conta) *
                          </Label>
                          <Input
                            id="auto-cpf"
                            inputMode="numeric"
                            placeholder="000.000.000-00"
                            value={cpfSocio}
                            onChange={(e) => setCpfSocio(mascararCpf(e.target.value))}
                            required={modoVinculo === "criar_auto" && !temCpfNaConta}
                            className="h-7.5 text-xs bg-white"
                          />
                        </div>
                      )}
                      {!temTelefoneNaConta && (
                        <div className="space-y-0.5">
                          <Label htmlFor="auto-tel" className="text-[11px]">
                            Telefone (opcional)
                          </Label>
                          <Input
                            id="auto-tel"
                            type="tel"
                            inputMode="tel"
                            placeholder="(87) 99999-0000"
                            value={telefoneSocio}
                            onChange={(e) => setTelefoneSocio(mascararTelefone(e.target.value))}
                            className="h-7.5 text-xs bg-white"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Opção 2: Selecionar sócio já existente */}
                <div
                  className={`rounded-lg border px-2.5 py-2 transition-all text-xs ${
                    modoVinculo === "existente"
                      ? "border-brand bg-brand-light/40 ring-1 ring-brand"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 flex-1 cursor-pointer min-w-0">
                      <input
                        type="radio"
                        name="modoVinculo"
                        checked={modoVinculo === "existente"}
                        onChange={() => {
                          setModoVinculo("existente");
                          if (!isSelf) setIsActive(true);
                        }}
                        className="shrink-0"
                      />
                      <Link2 className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span className="font-semibold text-gray-900 leading-snug">
                        Vincular a ficha já cadastrada ({sociosDisponiveis.length} livre{sociosDisponiveis.length === 1 ? "" : "s"})
                      </span>
                    </label>
                    <HelpTip content="Conecta esta conta de usuário a uma ficha de sócio que já foi cadastrada manualmente no sistema." />
                  </div>

                  {modoVinculo === "existente" && (
                    <div className="mt-1.5">
                      {carregandoSocios ? (
                        <p className="text-[11px] text-gray-500">Carregando lista de sócios...</p>
                      ) : sociosDisponiveis.length === 0 ? (
                        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                          Nenhuma ficha livre. Use a opção de vínculo automático acima.
                        </p>
                      ) : (
                        <select
                          id="edit-socio"
                          value={socioId}
                          onChange={(e) =>
                            setSocioId(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          className="w-full h-7.5 rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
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

                {/* Opção 3: Sem vínculo */}
                <div
                  className={`rounded-lg border px-2.5 py-2 transition-all text-xs ${
                    modoVinculo === "nenhum"
                      ? "border-amber-400 bg-amber-50/50 ring-1 ring-amber-400"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 flex-1 cursor-pointer min-w-0">
                      <input
                        type="radio"
                        name="modoVinculo"
                        checked={modoVinculo === "nenhum"}
                        onChange={() => setModoVinculo("nenhum")}
                        className="shrink-0"
                      />
                      <UserMinus className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="font-semibold text-gray-900 leading-snug">
                        Deixar conta sem vínculo de sócio
                      </span>
                    </label>
                    <HelpTip
                      content={
                        perfil === "ADMIN"
                          ? "Mantém apenas o acesso administrativo sem ficha de associado."
                          : "Se a conta já possuía vínculo, ela será marcada como desvinculada e sairá da lista de pendências."
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Switch de Ativação da Conta */}
          <div className="rounded-lg border border-gray-200 bg-gray-50/70 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-semibold text-gray-900">
                  Acesso ao Sistema:{" "}
                  <span className={isActive ? "text-emerald-700" : "text-rose-700"}>
                    {isActive ? "Conta Ativa" : "Conta Inativa"}
                  </span>
                </p>
                <HelpTip
                  content={
                    isActive
                      ? "Usuário autorizado a fazer login e entrar no painel."
                      : "Login bloqueado enquanto a conta estiver inativa."
                  }
                />
              </div>
              <button
                type="button"
                disabled={isSelf}
                onClick={() => setIsActive(!isActive)}
                aria-pressed={isActive}
                aria-label="Alternar ativação da conta"
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${
                  isActive ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isActive ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={salvando}
              className="h-8 text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={salvando}
              className="h-8 text-xs bg-brand text-white hover:bg-brand/85"
            >
              <UserCheck className="h-3.5 w-3.5 mr-1" />
              {salvando ? "Salvando..." : "Confirmar e Salvar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
