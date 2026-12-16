import { useEffect, useState, useMemo, useCallback } from "react";
import api from "@/services/api";
import type { UsuarioSistema, UsuarioGerenciamentoUpdate } from "@/types/usuario";
import { useAuth } from "@/contexts/AuthContext";
import { ModalEditarUsuario } from "./ModalEditarUsuario";
import { PerfilUsuario } from "./PerfilUsuario";
import {
  dispararAtualizacaoUsuarios,
  EVENTO_USUARIOS_ATUALIZADOS,
} from "./NotificacoesAdmin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTip } from "@/components/ui/help-tip";
import {
  Users,
  Shield,
  ShieldAlert,
  Eye,
  X,
  Power,
  Search,
  RefreshCw,
  AlertCircle,
  UserCheck,
  Link2,
  Link2Off,
  XCircle,
  Clock,
  Sparkles,
  UserCog,
  Loader2,
  Award,
  Phone,
} from "lucide-react";

type FiltroLista = "TODOS" | "SOLICITACOES" | "VINCULADOS" | "RECUSADOS" | "INATIVOS";

export function ListaUsuarios({
  usuarioIdParaAbrir,
  onUsuarioAberto,
}: {
  usuarioIdParaAbrir?: number | null;
  onUsuarioAberto?: () => void;
}) {
  const { usuario: adminLogado } = useAuth();
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<FiltroLista>("TODOS");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Modais
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState<UsuarioSistema | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [usuarioDetalhe, setUsuarioDetalhe] = useState<UsuarioSistema | null>(null);
  const [vinculandoId, setVinculandoId] = useState<number | null>(null);

  const carregarUsuarios = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const response = await api.get<UsuarioSistema[]>("usuarios/");
      setUsuarios(response.data);
    } catch {
      setErro("Não foi possível carregar os usuários.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarUsuarios();
    const recarregar = () => carregarUsuarios();
    window.addEventListener(EVENTO_USUARIOS_ATUALIZADOS, recarregar);
    return () => window.removeEventListener(EVENTO_USUARIOS_ATUALIZADOS, recarregar);
  }, [carregarUsuarios]);

  // Se o admin clicou em "Vincular / Validar" dentro do popup de notificações, abre o modal direto!
  useEffect(() => {
    if (!usuarioIdParaAbrir || usuarios.length === 0) return;
    const alvo = usuarios.find((u) => u.id === usuarioIdParaAbrir);
    if (alvo) {
      setUsuarioEmEdicao(alvo);
      setModalAberto(true);
      onUsuarioAberto?.();
    }
  }, [usuarioIdParaAbrir, usuarios, onUsuarioAberto]);

  const dispararMensagem = (msg: string) => {
    setMensagemSucesso(msg);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  // Alternar Conta Ativa / Inativa com 1 clique
  const alternarStatus = async (user: UsuarioSistema) => {
    if (user.id === adminLogado?.id) {
      alert("Você não pode inativar sua própria conta de administrador!");
      return;
    }
    const novoStatus = !user.is_active;
    try {
      const res = await api.patch<UsuarioSistema>(`usuarios/${user.id}/`, {
        is_active: novoStatus,
      });
      setUsuarios((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
      dispararAtualizacaoUsuarios();
      dispararMensagem(
        `Conta de ${user.nome_completo} ${novoStatus ? "ativada" : "inativada"} com sucesso!`
      );
    } catch {
      alert("Erro ao alterar status de acesso da conta.");
    }
  };

  // Recusar solicitação ou desvincular sócio (sem apagar a conta!)
  const recusarOuDesvincular = async (user: UsuarioSistema) => {
    if (user.id === adminLogado?.id) return;
    const temVinculo = Boolean(user.socio);
    const textoConfirm = temVinculo
      ? `Deseja remover o vínculo de sócio de "${user.nome_completo}"?\nA conta não será excluída e não ficará na lista de pendências até que o usuário solicite novo vínculo.`
      : `Deseja recusar a solicitação de "${user.nome_completo}"?\nEle sairá da lista de solicitações pendentes (sem apagar a conta) e poderá solicitar novamente após o tempo de espera.`;

    if (!window.confirm(textoConfirm)) return;

    try {
      const res = await api.post<UsuarioSistema>(`usuarios/${user.id}/recusar/`);
      setUsuarios((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
      dispararAtualizacaoUsuarios();
      dispararMensagem(
        temVinculo
          ? `Vínculo de ${user.nome_completo} removido com sucesso.`
          : `Solicitação de ${user.nome_completo} recusada e retirada das pendências.`
      );
    } catch {
      alert("Erro ao recusar/desvincular a conta.");
    }
  };

  // Vincular automaticamente em 1 clique usando todos os dados já cadastrados na conta!
  const vincularAutomaticamente = async (user: UsuarioSistema) => {
    if (!user.cpf) {
      // Conta legada sem CPF: abre o modal para preencher apenas o CPF ausente
      setUsuarioEmEdicao(user);
      setModalAberto(true);
      return;
    }

    setVinculandoId(user.id);
    setErro(null);
    try {
      const res = await api.post<UsuarioSistema>(`usuarios/${user.id}/vincular-automatico/`, {});
      setUsuarios((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
      dispararAtualizacaoUsuarios();
      dispararMensagem(
        `Sócio criado e vinculado automaticamente com os dados da conta de ${res.data.nome_completo}!`
      );
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, string[] | string> } })?.response
        ?.data;
      const detalhe =
        data && typeof data === "object"
          ? Object.values(data)
              .map((v) => (Array.isArray(v) ? v.join(" ") : String(v)))
              .join(" | ")
          : null;
      setErro(detalhe || "Não foi possível vincular automaticamente esta conta.");
    } finally {
      setVinculandoId(null);
    }
  };

  // Salvar vínculo / perfil / status na associação / ativação do modal
  const salvarEdicao = async (id: number, dados: UsuarioGerenciamentoUpdate) => {
    const res = await api.patch<UsuarioSistema>(`usuarios/${id}/`, dados);
    setUsuarios((prev) => prev.map((u) => (u.id === id ? res.data : u)));
    dispararAtualizacaoUsuarios();
    dispararMensagem(`Configurações de ${res.data.nome_completo} salvas com sucesso!`);
  };

  const ehSolicitacaoPendente = (u: UsuarioSistema) =>
    u.status_solicitacao !== "RECUSADO" &&
    (!u.is_active || (u.perfil === "SOCIO" && !u.socio));

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return usuarios.filter((u) => {
      const matchTermo =
        !termo ||
        u.username.toLowerCase().includes(termo) ||
        (u.nome_completo || "").toLowerCase().includes(termo) ||
        (u.cpf || "").includes(termo) ||
        (u.telefone || "").includes(termo) ||
        (u.cargo_associacao || "").toLowerCase().includes(termo) ||
        u.email.toLowerCase().includes(termo);

      let matchStatus = true;
      if (filtroStatus === "SOLICITACOES") matchStatus = ehSolicitacaoPendente(u);
      else if (filtroStatus === "VINCULADOS")
        matchStatus = u.is_active && (u.perfil === "ADMIN" || Boolean(u.socio));
      else if (filtroStatus === "RECUSADOS") matchStatus = u.status_solicitacao === "RECUSADO";
      else if (filtroStatus === "INATIVOS") matchStatus = !u.is_active;

      return matchTermo && matchStatus;
    });
  }, [usuarios, busca, filtroStatus]);

  const totais = useMemo(() => {
    return {
      total: usuarios.length,
      admins: usuarios.filter((u) => u.perfil === "ADMIN").length,
      vinculados: usuarios.filter((u) => u.perfil === "SOCIO" && Boolean(u.socio)).length,
      pendentes: usuarios.filter((u) => ehSolicitacaoPendente(u)).length,
    };
  }, [usuarios]);

  return (
    <div className="space-y-3.5">
      {/* Resumo em cards clicáveis para filtrar rápido */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card
          onClick={() => setFiltroStatus("TODOS")}
          className="py-0 gap-0 px-3.5 py-2.5 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-brand/40 transition-colors"
        >
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
            Total de Contas
          </p>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="text-xl font-bold text-gray-900 leading-tight">{totais.total}</span>
            <Users className="h-4 w-4 text-gray-400" />
          </div>
        </Card>

        <Card className="py-0 gap-0 px-3.5 py-2.5 bg-white border border-gray-200/80 shadow-xs">
          <p className="text-[11px] font-semibold text-purple-600 uppercase tracking-wide">
            Administradores
          </p>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="text-xl font-bold text-purple-700 leading-tight">{totais.admins}</span>
            <Shield className="h-4 w-4 text-purple-500" />
          </div>
        </Card>

        <Card
          onClick={() => setFiltroStatus("VINCULADOS")}
          className="py-0 gap-0 px-3.5 py-2.5 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-teal-300 transition-colors"
        >
          <p className="text-[11px] font-semibold text-teal-600 uppercase tracking-wide">
            Sócios Vinculados
          </p>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="text-xl font-bold text-teal-700 leading-tight">{totais.vinculados}</span>
            <UserCheck className="h-4 w-4 text-teal-500" />
          </div>
        </Card>

        <Card
          onClick={() => setFiltroStatus("SOLICITACOES")}
          className="py-0 gap-0 px-3.5 py-2.5 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-amber-300 transition-colors"
        >
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wide">
            Solicitações Pendentes
          </p>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="text-xl font-bold text-amber-700 leading-tight">{totais.pendentes}</span>
            <ShieldAlert className="h-4 w-4 text-amber-500" />
          </div>
        </Card>
      </div>

      {mensagemSucesso && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-center justify-between animate-in fade-in">
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {erro && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <Card className="py-0 gap-0 border border-gray-200 bg-white shadow-xs">
        <CardHeader className="border-b border-gray-100 px-4 py-2.5">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span>Gerenciamento de Contas, Vínculos e Solicitações</span>
              <HelpTip content="Ative ou inative o acesso, vincule contas ao cadastro de sócio ou recuse solicitações pendentes sem apagar contas." />
            </CardTitle>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="search"
                  placeholder="Buscar nome, CPF ou e-mail..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="h-7 w-48 sm:w-56 rounded-md border border-gray-200 pl-7 pr-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value as FiltroLista)}
                className="h-7 rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="TODOS">Todas as contas</option>
                <option value="SOLICITACOES">Solicitações pendentes</option>
                <option value="VINCULADOS">Vinculados / Ativos</option>
                <option value="RECUSADOS">Recusados / Desvinculados</option>
                <option value="INATIVOS">Contas inativas</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={carregarUsuarios}
                disabled={carregando}
                className="h-7 px-2"
                title="Atualizar lista"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${carregando ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-gray-50/75 border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Usuário / Contato</th>
                  <th className="px-3 py-2">Permissão & Papel</th>
                  <th className="px-3 py-2">Vínculo de Sócio</th>
                  <th className="px-3 py-2">Acesso</th>
                  <th className="px-3 py-2 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {carregando ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      Carregando usuários...
                    </td>
                  </tr>
                ) : usuariosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      Nenhuma conta encontrada para este filtro.
                    </td>
                  </tr>
                ) : (
                  usuariosFiltrados.map((u) => {
                    const isSelf = u.id === adminLogado?.id;
                    const pendente = ehSolicitacaoPendente(u);
                    const podeRecusarOuDesvincular =
                      !isSelf &&
                      u.perfil === "SOCIO" &&
                      (Boolean(u.socio) || u.status_solicitacao !== "RECUSADO");

                    return (
                      <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-3 py-2">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5 leading-snug">
                            {u.nome_completo || u.username}
                            {isSelf && (
                              <span className="rounded bg-gray-100 px-1.5 py-0.2 text-[10px] text-gray-600 font-semibold">
                                Você
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500 leading-snug">{u.email}</div>
                          <div className="text-[10.5px] text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-0">
                            <span>{u.cpf ? `CPF: ${u.cpf}` : "CPF não informado"}</span>
                            {u.telefone && (
                              <span className="inline-flex items-center gap-1 text-gray-500">
                                <Phone className="h-2.5 w-2.5" /> {u.telefone}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {u.perfil === "ADMIN" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 border border-purple-200">
                                <Shield className="h-2.5 w-2.5" /> Admin
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700 border border-teal-200">
                                <UserCheck className="h-2.5 w-2.5" /> Sócio
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 rounded bg-amber-50/80 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-900 border border-amber-200/80">
                              <Award className="h-2.5 w-2.5 text-amber-600 shrink-0" />
                              {u.cargo_associacao ||
                                (u.perfil === "ADMIN" && !u.socio ? "Apenas Admin" : "Sócio")}
                            </span>
                          </div>
                        </td>

                        {/* Coluna Vínculo / Solicitação */}
                        <td className="px-3 py-2">
                          {u.socio ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                              <Link2 className="h-2.5 w-2.5" /> {u.socio_nome || `Sócio #${u.socio}`}
                            </span>
                          ) : u.perfil === "ADMIN" ? (
                            <span className="text-[11px] text-gray-500">
                              {u.cargo_associacao === "Administrador" || !u.cargo_associacao
                                ? "Gestão administrativa"
                                : "Gestor (sem ficha)"}
                            </span>
                          ) : u.status_solicitacao === "RECUSADO" ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 border border-rose-200">
                                <XCircle className="h-2.5 w-2.5" /> Recusado / Desvinculado
                              </span>
                              {(u.recusas_count ?? 0) > 0 && (
                                <p className="text-[10px] text-gray-400 pl-1">
                                  {u.recusas_count}ª remoção
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                              <Clock className="h-2.5 w-2.5" /> Aguardando Vínculo
                            </span>
                          )}
                        </td>

                        {/* Coluna Acesso (Conta Ativa / Inativa) */}
                        <td className="px-3 py-2">
                          {u.is_active ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200 whitespace-nowrap">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Ativa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700 border border-gray-300 whitespace-nowrap">
                              <span className="h-1.5 w-1.5 rounded-full bg-gray-500" /> Inativa
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-2 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            {/* 1. Botão Rápido: Vincular Automaticamente em 1 clique! */}
                            {u.perfil === "SOCIO" && !u.socio && (
                              <Button
                                variant="default"
                                size="xs"
                                disabled={vinculandoId === u.id}
                                title="Criar sócio automaticamente com os dados desta conta e ativar acesso"
                                onClick={() => vincularAutomaticamente(u)}
                                className="h-6.5 px-2 text-[11px] bg-brand text-white hover:bg-brand/85"
                              >
                                {vinculandoId === u.id ? (
                                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3 mr-1" />
                                )}
                                {vinculandoId === u.id ? "Vinculando..." : "Vincular"}
                              </Button>
                            )}

                            {/* 2. Botão Gerenciar */}
                            <Button
                              variant="outline"
                              size="xs"
                              title="Definir status/função na associação, permissão e opções de vínculo"
                              onClick={() => {
                                setUsuarioEmEdicao(u);
                                setModalAberto(true);
                              }}
                              className={
                                pendente && u.socio
                                  ? "h-6.5 px-2 text-[11px] bg-brand text-white hover:bg-brand/85"
                                  : "h-6.5 px-2 text-[11px] border-gray-200 hover:text-brand hover:border-brand-light"
                              }
                            >
                              <UserCog className="h-3 w-3 mr-1" />
                              Gerenciar
                            </Button>

                            {/* 3. Botão Ativar / Inativar Conta */}
                            <Button
                              variant="outline"
                              size="xs"
                              title={
                                u.is_active
                                  ? "Inativar acesso ao sistema"
                                  : "Ativar acesso ao sistema"
                              }
                              disabled={isSelf}
                              onClick={() => alternarStatus(u)}
                              className={`h-6.5 px-2 text-[11px] ${
                                u.is_active
                                  ? "border-gray-200 text-gray-700 hover:text-amber-700 hover:border-amber-300 hover:bg-amber-50"
                                  : "border-emerald-300 text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100"
                              }`}
                            >
                              <Power className="h-3 w-3 mr-1" />
                              {u.is_active ? "Inativar" : "Ativar"}
                            </Button>

                            {/* 4. Botão Recusar / Remover vínculo */}
                            {podeRecusarOuDesvincular && (
                              <Button
                                variant="outline"
                                size="xs"
                                title={
                                  u.socio
                                    ? "Remover vínculo de sócio (sem apagar a conta)"
                                    : "Recusar e retirar da lista de solicitações pendentes"
                                }
                                onClick={() => recusarOuDesvincular(u)}
                                className="h-6.5 px-2 text-[11px] border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
                              >
                                {u.socio ? (
                                  <>
                                    <Link2Off className="h-3 w-3 mr-1" /> Desvincular
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3 w-3 mr-1" /> Recusar
                                  </>
                                )}
                              </Button>
                            )}

                            {/* 5. Botão Ver Dados Pessoais */}
                            <Button
                              variant="outline"
                              size="xs"
                              title="Ver dados pessoais e localização"
                              onClick={() => setUsuarioDetalhe(u)}
                              className="h-6.5 px-1.5 text-[11px] border-gray-200 hover:text-brand hover:border-brand-light"
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Detalhes do usuário */}
      {usuarioDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-xs"
          onClick={() => setUsuarioDetalhe(null)}
        >
          <div
            className="relative my-4 w-full max-w-2xl rounded-xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUsuarioDetalhe(null)}
              className="absolute right-2.5 top-2.5 z-10 rounded-md bg-white/80 p-1 text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <PerfilUsuario dados={usuarioDetalhe} compacto />
          </div>
        </div>
      )}

      {/* Modal de autorização e vínculo */}
      <ModalEditarUsuario
        usuario={usuarioEmEdicao}
        isOpen={modalAberto}
        onClose={() => {
          setModalAberto(false);
          setUsuarioEmEdicao(null);
        }}
        onSalvar={salvarEdicao}
      />
    </div>
  );
}
