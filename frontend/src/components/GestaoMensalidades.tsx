import React, { useEffect, useMemo, useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Mensalidade, Socio } from "@/types/socio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
    <div className="space-y-6">
      {/* Cards de Métricas Financeiras */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-forest uppercase">
                {isAdmin ? "Arrecadado" : "Total Pago"}
              </p>
              <h3 className="text-xl font-bold text-forest mt-1">
                R$ {totais.arrecadado.toFixed(2)}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-forest">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-forest uppercase">Mensalidades Pagas</p>
              <h3 className="text-xl font-bold text-forest mt-1">{totais.totalPagas}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-forest">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gold uppercase">Pendentes</p>
              <h3 className="text-xl font-bold text-gold mt-1">{totais.totalPendentes}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-gold">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-red-600 uppercase">Atrasadas</p>
              <h3 className="text-xl font-bold text-red-600 mt-1">{totais.totalAtrasadas}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600">
              <AlertCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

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

      {/* Grid: Lançamento de Mensalidade (apenas Admin) e Listagem */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário de Lançamento */}
        {isAdmin && (
          <div className="lg:col-span-4">
          <Card className="border border-brand-light bg-white shadow-xs sticky top-4">
            <CardHeader className="pb-3 border-b border-brand-light">
              <CardTitle className="text-base font-bold text-ink flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-brand" /> Lançar Mensalidade
              </CardTitle>
              <CardDescription className="text-xs text-muted">
                Gere a cobrança mensal de contribuição para um sócio
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={lancarMensalidade} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="socioSel" className="text-xs font-semibold text-ink">
                    Selecione o Sócio *
                  </Label>
                  <select
                    id="socioSel"
                    value={socioId}
                    onChange={(e) => setSocioId(Number(e.target.value))}
                    required
                    className="w-full h-8 px-2.5 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                  >
                    <option value="">Selecione...</option>
                    {socios.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome} ({s.cpf})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="mesRef" className="text-xs font-semibold text-ink">
                    Mês de Referência *
                  </Label>
                  <Input
                    id="mesRef"
                    type="date"
                    required
                    value={mesReferencia}
                    onChange={(e) => setMesReferencia(e.target.value)}
                    className="h-8 text-sm"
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
                    className="h-8 text-sm"
                  />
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
                    className="w-full h-8 px-2.5 rounded-md border border-gray-200 text-xs bg-white text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                  >
                    <option value="PENDENTE">Pendente</option>
                    <option value="PAGO">Pago</option>
                    <option value="ATRASADO">Atrasado</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  disabled={salvando}
                  className="w-full mt-2 bg-brand text-white hover:bg-brand/80 h-9 text-xs font-semibold"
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
          <Card className="border border-brand-light bg-white shadow-xs">
            <CardHeader className="border-b border-brand-light pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-ink">
                    {isAdmin ? "Histórico de Mensalidades" : "Minhas Mensalidades"}
                  </CardTitle>
                  <CardDescription className="text-xs text-muted">
                    {isAdmin
                      ? "Controle de pagamentos das taxas de manutenção da ACAM"
                      : "Acompanhamento das suas contribuições mensais (somente leitura)"}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={carregarDados}
                  className="h-8 px-2 border-brand-light text-brand"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface/80 border-b border-brand-light text-muted uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3">Sócio</th>
                      <th className="px-4 py-3">Referência</th>
                      <th className="px-4 py-3">Valor</th>
                      <th className="px-4 py-3">Status</th>
                      {isAdmin && <th className="px-4 py-3 text-right">Ação / Baixa</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {carregando ? (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="py-8 text-center text-muted">
                          Carregando mensalidades...
                        </td>
                      </tr>
                    ) : mensalidades.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="py-8 text-center text-muted">
                          {isAdmin
                            ? "Nenhuma mensalidade lançada até o momento."
                            : "Nenhuma mensalidade encontrada para o seu cadastro."}
                        </td>
                      </tr>
                    ) : (
                      mensalidades.map((m) => (
                        <tr key={m.id} className="hover:bg-brand-light/30 transition-colors">
                          <td className="px-4 py-3 font-semibold text-ink">
                            {m.socio_nome || `Sócio #${m.socio}`}
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {m.mes_referencia ? m.mes_referencia.substring(0, 7) : "-"}
                          </td>
                          <td className="px-4 py-3 font-semibold text-ink">
                            R$ {Number(m.valor).toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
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
                            <td className="px-4 py-3 text-right">
                              {m.status_pagamento !== "PAGO" ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => alterarStatusPagamento(m, "PAGO")}
                                  className="h-6 px-2 text-[10px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                >
                                  Dar Baixa
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => alterarStatusPagamento(m, "PENDENTE")}
                                  className="h-6 px-2 text-[10px] border-gray-200 text-muted hover:bg-surface"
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
