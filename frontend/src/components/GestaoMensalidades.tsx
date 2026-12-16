import React, { useEffect, useMemo, useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Mensalidade, Socio } from "@/types/socio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTip } from "@/components/ui/help-tip";
import { DollarSign, CheckCircle2, Clock, AlertCircle, RefreshCw, CreditCard } from "lucide-react";

export function GestaoMensalidades() {
  const { usuario } = useAuth();
  const isAdmin = usuario?.perfil === "ADMIN";
  const [mensalidades, setMensalidades] = useState<Mensalidade[]>([]);
  const [socios, setSocios] = useState<Socio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  // Form Lançamento
  const [socioId, setSocioId] = useState<number | "">("");
  const [mesReferencia, setMesReferencia] = useState(() => {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    return `${ano}-${mes}-01`;
  });
  const [valor, setValor] = useState("20.00");
  const [statusPagamento, setStatusPagamento] = useState<"PENDENTE" | "PAGO" | "ATRASADO">("PENDENTE");

  const carregarDados = async () => {
    setCarregando(true);
    try {
      if (isAdmin) {
        const [resMensalidades, resSocios] = await Promise.all([
          api.get("mensalidades/"),
          api.get("socios/"),
        ]);
        setMensalidades(resMensalidades.data);
        setSocios(resSocios.data);
        if (resSocios.data.length > 0 && socioId === "") {
          setSocioId(resSocios.data[0].id);
        }
      } else {
        const resMensalidades = await api.get("mensalidades/");
        setMensalidades(resMensalidades.data);
      }
    } catch {
      mostrarMensagem("erro", "Erro ao carregar mensalidades.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const mostrarMensagem = (tipo: "sucesso" | "erro", texto: string) => {
    setMensagem({ tipo, texto });
    setTimeout(() => setMensagem(null), 3500);
  };

  const lancarMensalidade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !socioId) return;
    setSalvando(true);
    try {
      await api.post("mensalidades/", {
        socio: socioId,
        mes_referencia: mesReferencia,
        valor: parseFloat(valor),
        status_pagamento: statusPagamento,
        data_pagamento: statusPagamento === "PAGO" ? new Date().toISOString().split("T")[0] : null,
      });
      mostrarMensagem("sucesso", "Mensalidade lançada com sucesso!");
      await carregarDados();
    } catch {
      mostrarMensagem("erro", "Erro ao lançar mensalidade (verifique se já existe para este mês).");
    } finally {
      setSalvando(false);
    }
  };

  const alterarStatusPagamento = async (m: Mensalidade, novoStatus: "PENDENTE" | "PAGO" | "ATRASADO") => {
    if (!isAdmin) return;
    try {
      const dataPagamento = novoStatus === "PAGO" ? new Date().toISOString().split("T")[0] : null;
      await api.patch(`mensalidades/${m.id}/`, {
        status_pagamento: novoStatus,
        data_pagamento: dataPagamento,
      });
      setMensalidades((prev) =>
        prev.map((item) =>
          item.id === m.id
            ? { ...item, status_pagamento: novoStatus, data_pagamento: dataPagamento }
            : item
        )
      );
      mostrarMensagem("sucesso", `Mensalidade marcada como ${novoStatus}.`);
    } catch {
      mostrarMensagem("erro", "Erro ao atualizar status do pagamento.");
    }
  };

  const totais = useMemo(() => {
    const totalPagas = mensalidades.filter((m) => m.status_pagamento === "PAGO").length;
    const totalPendentes = mensalidades.filter((m) => m.status_pagamento === "PENDENTE").length;
    const totalAtrasadas = mensalidades.filter((m) => m.status_pagamento === "ATRASADO").length;
    const arrecadado = mensalidades
      .filter((m) => m.status_pagamento === "PAGO")
      .reduce((acc, curr) => acc + Number(curr.valor), 0);

    return { totalPagas, totalPendentes, totalAtrasadas, arrecadado };
  }, [mensalidades]);

  return (
    <div className="space-y-3.5">
      {/* Cards de Métricas Financeiras */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
          <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-forest uppercase tracking-wide">
                {isAdmin ? "Arrecadado" : "Total Pago"}
              </p>
              <h3 className="text-lg font-bold text-forest leading-tight mt-0.5">
                R$ {totais.arrecadado.toFixed(2)}
              </h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
          <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-forest uppercase tracking-wide">Pagas</p>
              <h3 className="text-lg font-bold text-forest leading-tight mt-0.5">{totais.totalPagas}</h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
          <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-gold uppercase tracking-wide">Pendentes</p>
              <h3 className="text-lg font-bold text-gold leading-tight mt-0.5">{totais.totalPendentes}</h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-gold shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
          <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-red-600 uppercase tracking-wide">Atrasadas</p>
              <h3 className="text-lg font-bold text-red-600 leading-tight mt-0.5">{totais.totalAtrasadas}</h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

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

      {/* Grid: Lançamento de Mensalidade (apenas Admin) e Listagem */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Formulário de Lançamento */}
        {isAdmin && (
          <div className="lg:col-span-4">
            <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs sticky top-3">
              <CardHeader className="px-4 py-2.5 border-b border-brand-light">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-brand" />
                  <span>Lançar Mensalidade</span>
                  <HelpTip content="Gera uma cobrança mensal individual de contribuição para o sócio selecionado." />
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 py-3">
                <form onSubmit={lancarMensalidade} className="space-y-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="socioSel" className="text-xs font-semibold text-ink">
                      Selecione o Sócio *
                    </Label>
                    <select
                      id="socioSel"
                      value={socioId}
                      onChange={(e) => setSocioId(Number(e.target.value))}
                      required
                      className="w-full h-7.5 px-2 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                    >
                      <option value="">Selecione...</option>
                      {socios.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome} ({s.cpf})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor="mesRef" className="text-xs font-semibold text-ink">
                        Referência *
                      </Label>
                      <Input
                        id="mesRef"
                        type="date"
                        required
                        value={mesReferencia}
                        onChange={(e) => setMesReferencia(e.target.value)}
                        className="h-7.5 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="val" className="text-xs font-semibold text-ink">
                        Valor (R$) *
                      </Label>
                      <Input
                        id="val"
                        type="number"
                        step="0.01"
                        required
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        className="h-7.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="statusPag" className="text-xs font-semibold text-ink">
                      Status Inicial
                    </Label>
                    <select
                      id="statusPag"
                      value={statusPagamento}
                      onChange={(e) =>
                        setStatusPagamento(e.target.value as "PENDENTE" | "PAGO" | "ATRASADO")
                      }
                      className="w-full h-7.5 px-2 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                    >
                      <option value="PENDENTE">Pendente</option>
                      <option value="PAGO">Pago</option>
                      <option value="ATRASADO">Atrasado</option>
                    </select>
                  </div>

                  <Button
                    type="submit"
                    disabled={salvando}
                    className="w-full mt-1 bg-brand text-white hover:bg-brand/80 h-8 text-xs font-semibold"
                  >
                    {salvando ? "Lançando..." : "Registrar Mensalidade"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabela de Mensalidades */}
        <div className={isAdmin ? "lg:col-span-8" : "lg:col-span-12"}>
          <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs">
            <CardHeader className="border-b border-brand-light px-4 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <span>{isAdmin ? "Histórico de Mensalidades" : "Minhas Mensalidades"}</span>
                  <HelpTip
                    content={
                      isAdmin
                        ? "Controle de pagamentos das taxas de manutenção da ACAM."
                        : "Acompanhamento das suas contribuições mensais (somente leitura)."
                    }
                  />
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={carregarDados}
                  className="h-7 px-2 border-brand-light text-brand"
                  title="Atualizar lista"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface/80 border-b border-brand-light text-muted text-[11px] uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2">Sócio</th>
                      <th className="px-3 py-2">Referência</th>
                      <th className="px-3 py-2">Valor</th>
                      <th className="px-3 py-2">Status</th>
                      {isAdmin && <th className="px-3 py-2 text-right">Ação / Baixa</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {carregando ? (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="py-6 text-center text-muted">
                          Carregando mensalidades...
                        </td>
                      </tr>
                    ) : mensalidades.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="py-6 text-center text-muted">
                          {isAdmin
                            ? "Nenhuma mensalidade lançada até o momento."
                            : "Nenhuma mensalidade encontrada para o seu cadastro."}
                        </td>
                      </tr>
                    ) : (
                      mensalidades.map((m) => (
                        <tr key={m.id} className="hover:bg-brand-light/30 transition-colors">
                          <td className="px-3 py-2 font-semibold text-ink">
                            {m.socio_nome || `Sócio #${m.socio}`}
                          </td>
                          <td className="px-3 py-2 text-muted font-mono">
                            {m.mes_referencia ? m.mes_referencia.substring(0, 7) : "-"}
                          </td>
                          <td className="px-3 py-2 font-semibold text-ink">
                            R$ {Number(m.valor).toFixed(2)}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                m.status_pagamento === "PAGO"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : m.status_pagamento === "ATRASADO"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {m.status_pagamento}
                            </span>
                          </td>
                          {isAdmin && (
                            <td className="px-3 py-2 text-right">
                              {m.status_pagamento !== "PAGO" ? (
                                <Button
                                  variant="outline"
                                  size="xs"
                                  onClick={() => alterarStatusPagamento(m, "PAGO")}
                                  className="h-6 px-2 text-[10.5px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                >
                                  Dar Baixa
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="xs"
                                  onClick={() => alterarStatusPagamento(m, "PENDENTE")}
                                  className="h-6 px-2 text-[10.5px] border-gray-200 text-muted hover:bg-surface"
                                >
                                  Estornar
                                </Button>
                              )}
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
