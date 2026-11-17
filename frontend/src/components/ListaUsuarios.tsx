import { useEffect, useState, useMemo } from "react";
import api from "@/services/api";
import type { UsuarioSistema } from "@/types/usuario";
import { useAuth } from "@/contexts/AuthContext";
import { ModalEditarUsuario } from "./ModalEditarUsuario";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Users,
  Shield,
  ShieldAlert,
  Trash2,
  Edit,
  Power,
  Search,
  RefreshCw,
  AlertCircle,
  UserCheck,
} from "lucide-react";

export function ListaUsuarios() {
  const { usuario: adminLogado } = useAuth();
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Modal de Edição
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState<UsuarioSistema | null>(null);
  const [modalAberto, setModalAberto] = useState(false);

  const carregarUsuarios = async () => {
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
  };

  useEffect(() => {
    carregarUsuarios();
  }, []);

  const dispararMensagem = (msg: string) => {
    setMensagemSucesso(msg);
    setTimeout(() => setMensagemSucesso(null), 3500);
  };

  // Alternar Ativo/Inativo com 1 clique
  const alternarStatus = async (user: UsuarioSistema) => {
    if (user.id === adminLogado?.id) {
      alert("Você não pode inativar seu próprio usuário logado!");
      return;
    }
    const novoStatus = !user.is_active;
    try {
      await api.patch(`usuarios/${user.id}/`, { is_active: novoStatus });
      setUsuarios((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: novoStatus } : u))
      );
      dispararMensagem(
        `Usuário @${user.username} ${novoStatus ? "ativado" : "inativado"} com sucesso!`
      );
    } catch {
      alert("Erro ao alterar status do usuário.");
    }
  };

  // Excluir usuário
  const deletarUsuario = async (user: UsuarioSistema) => {
    if (user.id === adminLogado?.id) {
      alert("Você não pode excluir sua própria conta de administrador!");
      return;
    }
    const confirmou = window.confirm(
      `Deseja realmente excluir permanentemente a conta de @${user.username} (${user.first_name} ${user.last_name})?`
    );
    if (!confirmou) return;

    try {
      await api.delete(`usuarios/${user.id}/`);
      setUsuarios((prev) => prev.filter((u) => u.id !== user.id));
      dispararMensagem(`Usuário @${user.username} removido com sucesso.`);
    } catch {
      alert("Erro ao excluir usuário.");
    }
  };

  // Salvar edição do modal
  const salvarEdicao = async (id: number, dados: Partial<UsuarioSistema>) => {
    const res = await api.patch<UsuarioSistema>(`usuarios/${id}/`, dados);
    setUsuarios((prev) => prev.map((u) => (u.id === id ? res.data : u)));
    dispararMensagem(`Dados de @${res.data.username} atualizados com sucesso!`);
  };

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return usuarios;
    return usuarios.filter(
      (u) =>
        u.username.toLowerCase().includes(termo) ||
        u.email.toLowerCase().includes(termo) ||
        `${u.first_name} ${u.last_name}`.toLowerCase().includes(termo)
    );
  }, [usuarios, busca]);

  const totais = useMemo(() => {
    return {
      total: usuarios.length,
      admins: usuarios.filter((u) => u.perfil === "ADMIN").length,
      socios: usuarios.filter((u) => u.perfil === "SOCIO").length,
      inativos: usuarios.filter((u) => !u.is_active).length,
    };
  }, [usuarios]);

  return (
    <div className="space-y-6">
      {/* Resumo em cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-4 bg-white border border-gray-200/80 shadow-xs">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total de Usuários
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

        <Card className="p-4 bg-white border border-gray-200/80 shadow-xs">
          <p className="text-xs font-medium text-teal-600 uppercase tracking-wider">
            Sócios Cadastrados
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-teal-700">{totais.socios}</span>
            <UserCheck className="h-5 w-5 text-teal-500" />
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80 shadow-xs">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">
            Inativos / Bloqueados
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-red-700">{totais.inativos}</span>
            <ShieldAlert className="h-5 w-5 text-red-500" />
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
                Gerenciamento de Contas e Acessos
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Altere permissões (Admin/Sócio), ative/inative acessos ou exclua contas do sistema.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  placeholder="Filtrar contas..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="h-9 w-60 rounded-md border border-gray-200 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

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
                  <th className="px-5 py-3">Usuário / Nome</th>
                  <th className="px-5 py-3">E-mail</th>
                  <th className="px-5 py-3">Permissão (Perfil)</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ações</th>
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
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                ) : (
                  usuariosFiltrados.map((u) => {
                    const isSelf = u.id === adminLogado?.id;
                    return (
                      <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-gray-900 flex items-center gap-1.5">
                            {u.first_name || u.last_name
                              ? `${u.first_name} ${u.last_name}`
                              : u.username}
                            {isSelf && (
                              <span className="rounded-sm bg-gray-100 px-1.5 py-0.2 text-[10px] text-gray-600 font-semibold">
                                Você
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400">@{u.username}</span>
                        </td>

                        <td className="px-5 py-3.5 text-gray-600">
                          {u.email || <span className="text-gray-400 italic">Sem e-mail</span>}
                        </td>

                        <td className="px-5 py-3.5">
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

                        <td className="px-5 py-3.5">
                          {u.is_active ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Ativo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 border border-red-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-red-600" /> Inativo
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Botão de Toggle Ativar/Inativar */}
                            <Button
                              variant="outline"
                              size="sm"
                              title={u.is_active ? "Inativar conta" : "Ativar conta"}
                              disabled={isSelf}
                              onClick={() => alternarStatus(u)}
                              className={`h-8 px-2 text-xs border-gray-200 ${
                                u.is_active
                                  ? "hover:text-amber-600 hover:border-amber-200"
                                  : "hover:text-emerald-600 hover:border-emerald-200"
                              }`}
                            >
                              <Power className="h-3.5 w-3.5 mr-1" />
                              {u.is_active ? "Inativar" : "Ativar"}
                            </Button>

                            {/* Botão Editar Permissões */}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Editar permissão e dados"
                              onClick={() => {
                                setUsuarioEmEdicao(u);
                                setModalAberto(true);
                              }}
                              className="h-8 px-2 text-xs border-gray-200 hover:text-blue-600 hover:border-blue-200"
                            >
                              <Edit className="h-3.5 w-3.5 mr-1" />
                              Editar
                            </Button>

                            {/* Botão Deletar */}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Excluir conta definitivamente"
                              disabled={isSelf}
                              onClick={() => deletarUsuario(u)}
                              className="h-8 px-2 text-xs border-gray-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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

      {/* Modal de edição */}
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
