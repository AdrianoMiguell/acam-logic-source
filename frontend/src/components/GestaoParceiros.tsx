import React, { useEffect, useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Parceiro } from "@/types/socio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Handshake,
  Trash2,
  Building2,
  Gift,
  Phone,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { DialogNovoBeneficio } from "./DialogNovoBeneficio";

export function GestaoParceiros() {
  const { usuario } = useAuth();
  const isAdmin = usuario?.perfil === "ADMIN";
  const [parceiros, setParceiros] = useState<Parceiro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{
    tipo: "sucesso" | "erro";
    texto: string;
  } | null>(null);

  // Form Parceiro
  const [nomeEmpresa, setNomeEmpresa] = useState("");
  const [ramoAtividade, setRamoAtividade] = useState("");
  const [telefone, setTelefone] = useState("");

  // Form Benefício Modal/Inline
  const [parceiroSelecionado, setParceiroSelecionado] = useState<number | null>(
    null,
  );
  const [descricaoBeneficio, setDescricaoBeneficio] = useState("");
  const [regrasBeneficio, setRegrasBeneficio] = useState("");

  const carregarParceiros = async () => {
    setCarregando(true);
    try {
      const res = await api.get("parceiros/");
      setParceiros(res.data);
    } catch {
      mostrarMensagem("erro", "Erro ao carregar os parceiros e convênios.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarParceiros();
  }, []);

  const mostrarMensagem = (tipo: "sucesso" | "erro", texto: string) => {
    setMensagem({ tipo, texto });
    setTimeout(() => setMensagem(null), 3500);
  };

  const cadastrarParceiro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSalvando(true);
    try {
      await api.post("parceiros/", {
        nome_empresa: nomeEmpresa,
        ramo_atividade: ramoAtividade || "Comércio/Serviços",
        telefone,
      });
      setNomeEmpresa("");
      setRamoAtividade("");
      setTelefone("");
      mostrarMensagem("sucesso", "Parceiro cadastrado com sucesso!");
      await carregarParceiros();
    } catch {
      mostrarMensagem("erro", "Erro ao cadastrar parceiro.");
    } finally {
      setSalvando(false);
    }
  };

  const excluirParceiro = async (id: number, nome: string) => {
    if (!isAdmin) return;
    if (
      !window.confirm(`Deseja remover o parceiro "${nome}" e seus benefícios?`)
    )
      return;
    try {
      await api.delete(`parceiros/${id}/`);
      mostrarMensagem("sucesso", `Parceiro "${nome}" removido.`);
      setParceiros((prev) => prev.filter((p) => p.id !== id));
    } catch {
      mostrarMensagem("erro", "Erro ao excluir parceiro.");
    }
  };

  const cadastrarBeneficio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !parceiroSelecionado) return;
    setSalvando(true);
    try {
      await api.post("beneficios/", {
        parceiro: parceiroSelecionado,
        descricao: descricaoBeneficio,
        regras: regrasBeneficio || null,
      });
      setDescricaoBeneficio("");
      setRegrasBeneficio("");
      setParceiroSelecionado(null);
      mostrarMensagem("sucesso", "Benefício vinculado com sucesso!");
      await carregarParceiros();
    } catch {
      mostrarMensagem("erro", "Erro ao adicionar benefício.");
    } finally {
      setSalvando(false);
    }
  };

  const excluirBeneficio = async (beneficioId: number) => {
    if (!isAdmin) return;
    if (!window.confirm("Deseja realmente remover este benefício?")) return;
    try {
      await api.delete(`beneficios/${beneficioId}/`);
      mostrarMensagem("sucesso", "Benefício excluído.");
      await carregarParceiros();
    } catch {
      mostrarMensagem("erro", "Erro ao excluir benefício.");
    }
  };

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário Novo Parceiro (apenas Admin) */}
        {isAdmin && (
          <div className="lg:col-span-4 space-y-6">
          <Card className="border border-brand-light bg-white shadow-xs">
            <CardHeader className="pb-3 border-b border-brand-light">
              <CardTitle className="text-base font-bold text-ink flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand" /> Novo Parceiro /
                Convênio
              </CardTitle>
              <CardDescription className="text-xs text-muted">
                Empresas parceiras que oferecem vantagens aos sócios
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={cadastrarParceiro} className="space-y-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="nomeEmpresa"
                    className="text-xs font-semibold text-ink"
                  >
                    Nome da Empresa / Clínica *
                  </Label>
                  <Input
                    id="nomeEmpresa"
                    required
                    placeholder="Ex: Clínica São Francisco"
                    value={nomeEmpresa}
                    onChange={(e) => setNomeEmpresa(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="ramo"
                    className="text-xs font-semibold text-ink"
                  >
                    Ramo de Atividade
                  </Label>
                  <Input
                    id="ramo"
                    placeholder="Ex: Atendimento Médico, Farmácia..."
                    value={ramoAtividade}
                    onChange={(e) => setRamoAtividade(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="telParceiro"
                    className="text-xs font-semibold text-ink"
                  >
                    Telefone de Contato *
                  </Label>
                  <Input
                    id="telParceiro"
                    required
                    placeholder="(87) 3861-0000"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={salvando}
                  className="w-full mt-2 bg-brand text-white hover:bg-brand/80 h-9 text-xs font-semibold"
                >
                  {salvando ? "Salvando..." : "Cadastrar Parceiro"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Adicionar Benefício a um parceiro selecionado */}
          {parceiroSelecionado && (
            <Card className="border border-brand-light bg-surface/50 shadow-xs animate-in fade-in">
              <CardHeader className="pb-3 border-b border-brand-light">
                <CardTitle className="text-sm font-bold text-ink flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-forest" /> Adicionar Benefício
                  </span>
                  <button
                    onClick={() => setParceiroSelecionado(null)}
                    // onClick={() => openDialogBeneficios(null)}
                    className="text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    Cancelar
                  </button>
                </CardTitle>
                <CardDescription className="text-xs text-muted">
                  Vincular novo desconto ou benefício para:{" "}
                  <strong>
                    {
                      parceiros.find((p) => p.id === parceiroSelecionado)
                        ?.nome_empresa
                    }
                  </strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-3">
                <form onSubmit={cadastrarBeneficio} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold text-ink">
                      Descrição do Benefício *
                    </Label>
                    <Input
                      required
                      placeholder="Ex: 20% de desconto em consultas"
                      value={descricaoBeneficio}
                      onChange={(e) => setDescricaoBeneficio(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold text-ink">
                      Regras / Condições
                    </Label>
                    <Input
                      placeholder="Ex: Válido mediante apresentação da carteirinha"
                      value={regrasBeneficio}
                      onChange={(e) => setRegrasBeneficio(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={salvando}
                    className="w-full bg-forest text-white hover:bg-forest/80 h-8 text-xs font-semibold"
                  >
                    Salvar Benefício
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
          </div>
        )}

        {/* Lista de Parceiros e seus Benefícios */}
        <div className={isAdmin ? "lg:col-span-8" : "lg:col-span-12"}>
          <Card className="border border-brand-light bg-white shadow-xs">
            <CardHeader className="border-b border-brand-light pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-ink">
                    Parceiros Credenciados e Benefícios
                  </CardTitle>
                  <CardDescription className="text-xs text-muted">
                    {isAdmin
                      ? "Gestão de convênios, vantagens e parcerias comerciais da ACAM"
                      : "Convênios, descontos e benefícios disponíveis para sócios (somente leitura)"}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={carregarParceiros}
                  className="h-8 px-2 border-brand-light text-brand"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`}
                  />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-4">
              {carregando ? (
                <p className="py-8 text-center text-muted text-xs">
                  Carregando parceiros...
                </p>
              ) : parceiros.length === 0 ? (
                <div className="text-center py-10 text-muted space-y-2">
                  <Handshake className="w-8 h-8 mx-auto text-brand-light stroke-1" />
                  <p className="text-xs">Nenhum parceiro cadastrado ainda.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {parceiros.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-lg border border-brand-light/80 bg-surface/30 hover:bg-surface/60 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-brand-light/50">
                        <div>
                          <h4 className="font-bold text-sm text-ink">
                            {p.nome_empresa}
                          </h4>
                          <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                            <span className="bg-brand-light text-brand font-medium px-2 py-0.5 rounded-full text-[10px]">
                              {p.ramo_atividade}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-forest" />{" "}
                              {p.telefone}
                            </span>
                          </div>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            {p.id && (
                              <DialogNovoBeneficio
                                parceiro={p}
                                onBeneficioCriado={carregarParceiros}
                                onFeedback={mostrarMensagem}
                              />
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                p.id && excluirParceiro(p.id, p.nome_empresa)
                              }
                              className="h-7 px-2 text-xs border-brand-light text-red-600 hover:bg-red-50 hover:border-red-200"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Benefícios vinculados */}
                      <div className="mt-3">
                        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5">
                          Benefícios Ofertados
                        </p>
                        {!p.beneficios || p.beneficios.length === 0 ? (
                          <p className="text-xs text-muted italic">
                            Nenhum benefício associado ainda.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {p.beneficios.map((b) => (
                              <div
                                key={b.id}
                                className="p-2 rounded bg-white border border-brand-light flex items-start justify-between gap-2"
                              >
                                <div className="text-xs">
                                  <p className="font-semibold text-ink flex items-center gap-1">
                                    <Gift className="w-3 h-3 text-forest shrink-0" />
                                    {b.descricao}
                                  </p>
                                  {b.regras && (
                                    <p className="text-[11px] text-muted mt-0.5">
                                      {b.regras}
                                    </p>
                                  )}
                                </div>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => b.id && excluirBeneficio(b.id)}
                                    className="text-muted hover:text-red-600 cursor-pointer p-0.5"
                                    title="Remover benefício"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
