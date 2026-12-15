import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Socio } from "../types/socio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, UserPlus, Search, Trash2, CheckCircle2, AlertCircle, RefreshCw, Phone, Mail } from "lucide-react";

function formatarData(dataStr?: string | null) {
  if (!dataStr) return "-";
  const partes = dataStr.split("T")[0].split("-");
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return dataStr;
}

export function ListaSocios() {
  const { usuario } = useAuth();
  const isAdmin = usuario?.perfil === "ADMIN";
  const [socios, setSocios] = useState<Socio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState<string>("TODOS");
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  // Form
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [statusSocio, setStatusSocio] = useState("ATIVO");

  const carregarSocios = async () => {
    setCarregando(true);
    try {
      const response = await api.get("socios/");
      setSocios(response.data);
    } catch (err) {
      console.error("Erro ao carregar sócios:", err);
      mostrarMensagem("erro", "Não foi possível carregar a lista de sócios.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarSocios();
  }, []);

  const mostrarMensagem = (tipo: "sucesso" | "erro", texto: string) => {
    setMensagem({ tipo, texto });
    setTimeout(() => setMensagem(null), 3500);
  };

  const criarSocio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSalvando(true);
    try {
      await api.post("socios/", {
        nome,
        email: email || null,
        cpf,
        telefone,
        status: statusSocio,
      });
      setNome("");
      setEmail("");
      setCpf("");
      setTelefone("");
      setStatusSocio("ATIVO");
      mostrarMensagem("sucesso", "Sócio cadastrado com sucesso!");
      await carregarSocios();
    } catch (err: unknown) {
      console.error("Erro ao cadastrar:", err);
      mostrarMensagem("erro", "Erro ao cadastrar sócio. Verifique se o CPF já está em uso.");
    } finally {
      setSalvando(false);
    }
  };

  const deletarSocio = async (id: number, nomeSocio: string) => {
    if (!isAdmin) return;
    if (!window.confirm(`Deseja realmente remover o sócio "${nomeSocio}"?`)) return;
    try {
      await api.delete(`socios/${id}/`);
      mostrarMensagem("sucesso", `Sócio "${nomeSocio}" removido com sucesso.`);
      setSocios((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error("Erro ao excluir sócio:", err);
      mostrarMensagem("erro", "Erro ao excluir sócio.");
    }
  };

  const alternarStatus = async (socio: Socio) => {
    if (!isAdmin) return;
    const novoStatus = socio.status === "ATIVO" ? "INATIVO" : "ATIVO";
    try {
      await api.patch(`socios/${socio.id}/`, { status: novoStatus });
      setSocios((prev) =>
        prev.map((s) => (s.id === socio.id ? { ...s, status: novoStatus } : s))
      );
      mostrarMensagem("sucesso", `Status do sócio atualizado para ${novoStatus}.`);
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
      mostrarMensagem("erro", "Erro ao atualizar status do sócio.");
    }
  };

  const sociosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return socios.filter((s) => {
      const matchTermo =
        !termo ||
        s.nome.toLowerCase().includes(termo) ||
        (s.email && s.email.toLowerCase().includes(termo)) ||
        s.cpf.includes(termo);
      const matchStatus = statusFiltro === "TODOS" || s.status === statusFiltro;
      return matchTermo && matchStatus;
    });
  }, [socios, busca, statusFiltro]);

  const totais = useMemo(() => {
    return {
      total: socios.length,
      ativos: socios.filter((s) => s.status === "ATIVO").length,
      inativos: socios.filter((s) => s.status === "INATIVO").length,
    };
  }, [socios]);

  return (
    <div className="space-y-6">
      {/* Top Banner de Métricas (apenas Admin) */}
      {isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="bg-white border-brand-light shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted uppercase">Total de Sócios</p>
                <h3 className="text-2xl font-bold text-ink mt-1">{totais.total}</h3>
              </div>
              <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center text-brand">
                <Users className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-brand-light shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-forest uppercase">Sócios Ativos</p>
                <h3 className="text-2xl font-bold text-forest mt-1">{totais.ativos}</h3>
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-forest">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-brand-light shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted uppercase">Inativos / Pendentes</p>
                <h3 className="text-2xl font-bold text-muted mt-1">{totais.inativos}</h3>
              </div>
              <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-muted">
                <AlertCircle className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {mensagem && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center gap-2 border ${
            mensagem.tipo === "sucesso"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {mensagem.tipo === "sucesso" ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{mensagem.texto}</span>
        </div>
      )}

      {/* Grid: Formulário de Cadastro (apenas Admin) e Tabela */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário lateral */}
        {isAdmin && (
          <div className="lg:col-span-4">
          <Card className="border border-brand-light bg-white shadow-xs sticky top-4">
            <CardHeader className="pb-3 border-b border-brand-light">
              <CardTitle className="text-base font-bold text-ink flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-brand" /> Novo Sócio
              </CardTitle>
              <CardDescription className="text-xs text-muted">
                Preencha os dados cadastrais do novo membro
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={criarSocio} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="nome" className="text-xs font-semibold text-ink">
                    Nome Completo *
                  </Label>
                  <Input
                    id="nome"
                    required
                    placeholder="Ex: Maria das Dores"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cpf" className="text-xs font-semibold text-ink">
                    CPF *
                  </Label>
                  <Input
                    id="cpf"
                    required
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="telefone" className="text-xs font-semibold text-ink">
                    Telefone / WhatsApp *
                  </Label>
                  <Input
                    id="telefone"
                    required
                    placeholder="(87) 99999-9999"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="email" className="text-xs font-semibold text-ink">
                    E-mail (opcional)
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="maria@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="status" className="text-xs font-semibold text-ink">
                    Status Inicial
                  </Label>
                  <select
                    id="status"
                    value={statusSocio}
                    onChange={(e) => setStatusSocio(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                  >
                    <option value="ATIVO">Ativo</option>
                    <option value="INATIVO">Inativo</option>
                    <option value="PENDENTE">Pendente</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  disabled={salvando}
                  className="w-full mt-2 bg-brand text-white hover:bg-brand/80 h-9 text-xs font-semibold"
                >
                  {salvando ? "Salvando..." : "Cadastrar Sócio"}
                </Button>
              </form>
            </CardContent>
          </Card>
          </div>
        )}

        {/* Tabela de Listagem */}
        <div className={isAdmin ? "lg:col-span-8" : "lg:col-span-12"}>
          <Card className="border border-brand-light bg-white shadow-xs">
            <CardHeader className="border-b border-brand-light pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-ink">
                    {isAdmin ? "Relação de Sócios" : "Meus Dados de Sócio"}
                  </CardTitle>
                  <CardDescription className="text-xs text-muted">
                    {isAdmin
                      ? "Consulta, alteração de status e gestão dos associados"
                      : "Visualização do seu cadastro junto à ACAM (somente leitura)"}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {isAdmin && (
                    <>
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                        <Input
                          placeholder="Buscar por nome, CPF ou e-mail..."
                          value={busca}
                          onChange={(e) => setBusca(e.target.value)}
                          className="h-8 pl-8 text-xs w-52 sm:w-64"
                        />
                      </div>
                      <select
                        value={statusFiltro}
                        onChange={(e) => setStatusFiltro(e.target.value)}
                        className="h-8 px-2 rounded-md border border-gray-200 text-xs bg-white text-ink"
                      >
                        <option value="TODOS">Todos os status</option>
                        <option value="ATIVO">Ativos</option>
                        <option value="INATIVO">Inativos</option>
                      </select>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={carregarSocios}
                    className="h-8 px-2 border-brand-light text-brand"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface/80 border-b border-brand-light text-muted uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3">Sócio</th>
                      <th className="px-4 py-3">CPF</th>
                      <th className="px-4 py-3">Contato</th>
                      <th className="px-4 py-3">Cadastro</th>
                      <th className="px-4 py-3">Status</th>
                      {isAdmin && <th className="px-4 py-3 text-right">Ações</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {carregando ? (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5} className="py-8 text-center text-muted">
                          Carregando sócios...
                        </td>
                      </tr>
                    ) : sociosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5} className="py-8 text-center text-muted">
                          {isAdmin
                            ? "Nenhum sócio encontrado."
                            : "Seu usuário ainda não está vinculado a um cadastro de sócio."}
                        </td>
                      </tr>
                    ) : (
                      sociosFiltrados.map((s) => (
                        <tr key={s.id} className="hover:bg-brand-light/30 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-semibold text-ink block">{s.nome}</span>
                            {s.email && (
                              <span className="text-[11px] text-muted flex items-center gap-1 mt-0.5">
                                <Mail className="w-3 h-3" /> {s.email}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-muted">{s.cpf}</td>
                          <td className="px-4 py-3 text-muted">
                            {s.telefone ? (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-forest" /> {s.telefone}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {formatarData(s.data_cadastro)}
                          </td>
                          <td className="px-4 py-3">
                            {isAdmin ? (
                              <button
                                type="button"
                                onClick={() => alternarStatus(s)}
                                title="Clique para alternar status"
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-opacity hover:opacity-80 ${
                                  s.status === "ATIVO"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-surface text-muted border border-gray-200"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full mr-1 ${
                                    s.status === "ATIVO" ? "bg-emerald-600" : "bg-gray-400"
                                  }`}
                                />
                                {s.status === "ATIVO" ? "Ativo" : "Inativo"}
                              </button>
                            ) : (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  s.status === "ATIVO"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-surface text-muted border border-gray-200"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full mr-1 ${
                                    s.status === "ATIVO" ? "bg-emerald-600" : "bg-gray-400"
                                  }`}
                                />
                                {s.status === "ATIVO" ? "Ativo" : "Inativo"}
                              </span>
                            )}
                          </td>
                          {isAdmin && (
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => s.id && deletarSocio(s.id, s.nome)}
                                  className="h-7 px-2 text-xs border-brand-light text-red-600 hover:bg-red-50 hover:border-red-200"
                                  title="Excluir sócio"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
