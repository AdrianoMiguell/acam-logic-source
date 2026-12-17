import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Socio } from "../types/socio";
import { normalizarCargoAssociacao } from "@/types/usuario";
import { mascararCpf, mascararTelefone } from "@/lib/formatters";
import { EVENTO_USUARIOS_ATUALIZADOS } from "./NotificacoesAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTip } from "@/components/ui/help-tip";
import { Users, UserPlus, Search, Trash2, CheckCircle2, AlertCircle, RefreshCw, Phone, Mail, Award, MapPin } from "lucide-react";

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
    const recarregar = () => carregarSocios();
    window.addEventListener(EVENTO_USUARIOS_ATUALIZADOS, recarregar);
    return () => window.removeEventListener(EVENTO_USUARIOS_ATUALIZADOS, recarregar);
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
    <div className="space-y-3.5">
      {/* Top Banner de Métricas (apenas Admin) */}
      {isAdmin && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide">Total de Sócios</p>
                <h3 className="text-xl font-bold text-ink leading-tight mt-0.5">{totais.total}</h3>
              </div>
              <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center text-brand shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-forest uppercase tracking-wide">Sócios Ativos</p>
                <h3 className="text-xl font-bold text-forest leading-tight mt-0.5">{totais.ativos}</h3>
              </div>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide">Inativos / Pendentes</p>
                <h3 className="text-xl font-bold text-muted leading-tight mt-0.5">{totais.inativos}</h3>
              </div>
              <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-muted shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {mensagem && (
        <div
          className={`px-3 py-2 rounded-lg text-xs flex items-center gap-2 border ${
            mensagem.tipo === "sucesso"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {mensagem.tipo === "sucesso" ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" />
          )}
          <span>{mensagem.texto}</span>
        </div>
      )}

      {/* Grid: Formulário de Cadastro (apenas Admin) e Tabela */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Formulário lateral */}
        {isAdmin && (
          <div className="lg:col-span-4">
            <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs sticky top-3">
              <CardHeader className="px-4 py-2.5 border-b border-brand-light">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-brand" />
                  <span>Novo Sócio</span>
                  <HelpTip content="Cadastro manual direto de um membro na lista de sócios da ACAM." />
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 py-3">
                <form onSubmit={criarSocio} className="space-y-2.5">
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
                      className="h-7.5 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor="cpf" className="text-xs font-semibold text-ink">
                        CPF *
                      </Label>
                      <Input
                        id="cpf"
                        required
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(mascararCpf(e.target.value))}
                        className="h-7.5 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="telefone" className="text-xs font-semibold text-ink">
                        Telefone / WhatsApp *
                      </Label>
                      <Input
                        id="telefone"
                        type="tel"
                        inputMode="tel"
                        required
                        placeholder="(87) 99999-9999"
                        value={telefone}
                        onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                        className="h-7.5 text-xs"
                      />
                    </div>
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
                      className="h-7.5 text-xs"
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
                      className="w-full h-7.5 px-2 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                    >
                      <option value="ATIVO">Ativo</option>
                      <option value="INATIVO">Inativo</option>
                      <option value="PENDENTE">Pendente</option>
                    </select>
                  </div>

                  <Button
                    type="submit"
                    disabled={salvando}
                    className="w-full mt-1 bg-brand text-white hover:bg-brand/80 h-8 text-xs font-semibold"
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
          <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs">
            <CardHeader className="border-b border-brand-light px-4 py-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <span>{isAdmin ? "Relação de Sócios" : "Meus Dados de Sócio"}</span>
                  <HelpTip
                    content={
                      isAdmin
                        ? "Consulte associados, clique no selo de status para ativar/inativar ou gerencie registros."
                        : "Visualização do seu cadastro oficial de sócio junto à ACAM (somente leitura)."
                    }
                  />
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  {isAdmin && (
                    <>
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                        <Input
                          placeholder="Buscar nome, CPF ou e-mail..."
                          value={busca}
                          onChange={(e) => setBusca(e.target.value)}
                          className="h-7 pl-7 text-xs w-44 sm:w-56"
                        />
                      </div>
                      <select
                        value={statusFiltro}
                        onChange={(e) => setStatusFiltro(e.target.value)}
                        className="h-7 px-2 rounded-md border border-gray-200 text-xs bg-white text-ink"
                      >
                        <option value="TODOS">Todos</option>
                        <option value="ATIVO">Ativos</option>
                        <option value="INATIVO">Inativos</option>
                      </select>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={carregarSocios}
                    className="h-7 px-2 border-brand-light text-brand"
                    title="Atualizar lista"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface/80 border-b border-brand-light text-muted text-[11px] uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2">Sócio</th>
                      <th className="px-3 py-2">CPF</th>
                      <th className="px-3 py-2">Contato</th>
                      <th className="px-3 py-2">Cadastro</th>
                      <th className="px-3 py-2">Status</th>
                      {isAdmin && <th className="px-3 py-2 text-right">Ações</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {carregando ? (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5} className="py-6 text-center text-muted">
                          Carregando sócios...
                        </td>
                      </tr>
                    ) : sociosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5} className="py-6 text-center text-muted">
                          {isAdmin
                            ? "Nenhum sócio encontrado."
                            : "Seu usuário ainda não está vinculado a um cadastro de sócio."}
                        </td>
                      </tr>
                    ) : (
                      sociosFiltrados.map((s) => (
                        <tr key={s.id} className="hover:bg-brand-light/30 transition-colors">
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-ink">{s.nome}</span>
                              {s.usuario_vinculado_cargo && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.2 text-[10px] font-semibold text-amber-900">
                                  <Award className="w-2.5 h-2.5 text-amber-600" />
                                  {normalizarCargoAssociacao(s.usuario_vinculado_cargo)}
                                </span>
                              )}
                            </div>
                            {s.email && (
                              <span className="text-[11px] text-muted flex items-center gap-1">
                                <Mail className="w-2.5 h-2.5" /> {s.email}
                              </span>
                            )}
                            {(s.rua || s.bairro) && (
                              <span className="text-[10.5px] text-muted flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5 text-brand" />
                                {[s.rua && `${s.rua}${s.numero ? `, ${s.numero}` : ""}`, s.bairro]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-muted whitespace-nowrap">{s.cpf}</td>
                          <td className="px-3 py-2 text-muted whitespace-nowrap">
                            {s.telefone ? (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-forest" /> {s.telefone}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="px-3 py-2 text-muted whitespace-nowrap">
                            {formatarData(s.data_cadastro)}
                          </td>
                          <td className="px-3 py-2">
                            {isAdmin ? (
                              <button
                                type="button"
                                onClick={() => alternarStatus(s)}
                                title="Clique para alternar status"
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold cursor-pointer transition-opacity hover:opacity-80 ${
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
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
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
                            <td className="px-3 py-2 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="outline"
                                  size="xs"
                                  onClick={() => s.id && deletarSocio(s.id, s.nome)}
                                  className="h-6.5 px-1.5 text-xs border-brand-light text-red-600 hover:bg-red-50 hover:border-red-200"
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
