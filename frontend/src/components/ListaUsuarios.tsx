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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

  // Salvar vínculo / perfil / ativação do modal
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
    <div className="space-y-6">
      {/* Resumo em cards clicáveis para filtrar rápido */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card
          onClick={() => setFiltroStatus("TODOS")}
          className="p-4 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-brand/40 transition-colors"
        >
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total de Contas
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">{totais.total}</span>
            <Users className="h-5 w-5 text-gray-400" />
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80 shadow-xs">
          <p className="text-xs font-medium text-purple-600 uppercase tracking-wider">
            Administradores
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-purple-700">{totais.admins}</span>
            <Shield className="h-5 w-5 text-purple-500" />
          </div>
        </Card>

        <Card
          onClick={() => setFiltroStatus("VINCULADOS")}
          className="p-4 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-teal-300 transition-colors"
        >
          <p className="text-xs font-medium text-teal-600 uppercase tracking-wider">
            Sócios Vinculados
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-teal-700">{totais.vinculados}</span>
            <UserCheck className="h-5 w-5 text-teal-500" />
          </div>
        </Card>

        <Card
          onClick={() => setFiltroStatus("SOLICITACOES")}
          className="p-4 bg-white border border-gray-200/80 shadow-xs cursor-pointer hover:border-amber-300 transition-colors"
        >
          <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">
            Solicitações Pendentes
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-amber-700">{totais.pendentes}</span>
            <ShieldAlert className="h-5 w-5 text-amber-500" />
          </div>
        </Card>
      </div>

      {mensagemSucesso && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800 flex items-center justify-between animate-in fade-in">
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {erro && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <Card className="border border-gray-200 bg-white shadow-xs">
        <CardHeader className="border-b border-gray-100 pb-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                Gerenciamento de Contas, Vínculos e Solicitações
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Ative ou inative o acesso, vincule contas ao cadastro de sócio ou recuse solicitações pendentes sem apagar contas.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  placeholder="Buscar por nome, CPF ou e-mail..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="h-9 w-56 sm:w-64 rounded-md border border-gray-200 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value as FiltroLista)}
                className="h-9 rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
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
                className="h-9"
              >
                <RefreshCw className={`h-4 w-4 ${carregando ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-gray-50/75 border-b border-gray-200 text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Usuário / CPF</th>
                  <th className="px-4 py-3">Permissão</th>
                  <th className="px-4 py-3">Vínculo de Sócio</th>
                  <th className="px-4 py-3">Acesso (Conta)</th>
                  <th className="px-4 py-3 text-right">Ações do Administrador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {carregando ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500">
                      Carregando usuários...
                    </td>
                  </tr>
                ) : usuariosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500">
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
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                            {u.nome_completo || u.username}
                            {isSelf && (
                              <span className="rounded-sm bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600 font-semibold">
                                Você
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                          <div className="text-[11px] text-gray-400">
                            {u.cpf ? `CPF: ${u.cpf}` : "CPF não informado"}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          {u.perfil === "ADMIN" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
                              <Shield className="h-3 w-3" /> Administrador
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 border border-teal-200">
                              <UserCheck className="h-3 w-3" /> Sócio
                            </span>
                          )}
                        </td>

                        {/* Coluna Vínculo / Solicitação */}
                        <td className="px-4 py-3.5">
                          {u.perfil === "ADMIN" ? (
                            <span className="text-xs text-gray-500">Acesso gestor completo</span>
                          ) : u.socio ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                              <Link2 className="h-3 w-3" /> {u.socio_nome || `Sócio #${u.socio}`}
                            </span>
                          ) : u.status_solicitacao === "RECUSADO" ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 border border-rose-200">
                                <XCircle className="h-3 w-3" /> Recusado / Desvinculado
                              </span>
                              {(u.recusas_count ?? 0) > 0 && (
                                <p className="text-[10px] text-gray-400 pl-1">
                                  {u.recusas_count}ª remoção
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                              <Clock className="h-3 w-3" /> Aguardando Vínculo
                            </span>
                          )}
                        </td>

                        {/* Coluna Acesso (Conta Ativa / Inativa) */}
                        <td className="px-4 py-3.5">
                          {u.is_active ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Conta Ativa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 border border-gray-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-gray-500" /> Conta Inativa
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {/* 1. Botão Principal: Vincular / Autorizar */}
                            <Button
                              variant={pendente ? "default" : "outline"}
                              size="sm"
                              title="Configurar vínculo de sócio, permissão e acesso"
                              onClick={() => {
                                setUsuarioEmEdicao(u);
                                setModalAberto(true);
                              }}
                              className={
                                pendente
                                  ? "h-8 px-2.5 text-xs bg-brand text-white hover:bg-brand/85"
                                  : "h-8 px-2.5 text-xs border-gray-200 hover:text-brand hover:border-brand-light"
                              }
                            >
                              <Link2 className="h-3.5 w-3.5 mr-1" />
                              {u.perfil === "SOCIO" && !u.socio ? "Vincular" : "Gerenciar"}
                            </Button>

                            {/* 2. Botão Intuitivo: Ativar / Inativar Conta */}
                            <Button
                              variant="outline"
                              size="sm"
                              title={
                                u.is_active
                                  ? "Inativar acesso ao sistema"
                                  : "Ativar acesso ao sistema"
                              }
                              disabled={isSelf}
                              onClick={() => alternarStatus(u)}
                              className={`h-8 px-2.5 text-xs ${
                                u.is_active
                                  ? "border-gray-200 text-gray-700 hover:text-amber-700 hover:border-amber-300 hover:bg-amber-50"
                                  : "border-emerald-300 text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100"
                              }`}
                            >
                              <Power className="h-3.5 w-3.5 mr-1" />
                              {u.is_active ? "Inativar" : "Ativar"}
                            </Button>

                            {/* 3. Botão Seguro: Recusar solicitação / Remover vínculo (substitui exclusão!) */}
                            {podeRecusarOuDesvincular && (
                              <Button
                                variant="outline"
                                size="sm"
                                title={
                                  u.socio
                                    ? "Remover vínculo de sócio (sem apagar a conta)"
                                    : "Recusar e retirar da lista de solicitações pendentes"
                                }
                                onClick={() => recusarOuDesvincular(u)}
                                className="h-8 px-2.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
                              >
                                {u.socio ? (
                                  <>
                                    <Link2Off className="h-3.5 w-3.5 mr-1" /> Desvincular
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3.5 w-3.5 mr-1" /> Recusar
                                  </>
                                )}
                              </Button>
                            )}

                            {/* 4. Botão Ver Dados Pessoais */}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Ver dados pessoais e localização"
                              onClick={() => setUsuarioDetalhe(u)}
                              className="h-8 px-2 text-xs border-gray-200 hover:text-brand hover:border-brand-light"
                            >
                              <Eye className="h-3.5 w-3.5" />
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
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setUsuarioDetalhe(null)}
        >
          <div
            className="relative my-6 w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUsuarioDetalhe(null)}
              className="absolute right-3 top-3 z-10 rounded-md bg-white/80 p-1 text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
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
