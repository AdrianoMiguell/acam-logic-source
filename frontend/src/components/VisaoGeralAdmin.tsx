import { useEffect, useState } from "react";
import api from "@/services/api";
import type { DashboardMetricas } from "@/types/socio";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, UserCheck, Handshake, TrendingUp, MapPin, Building, ShieldCheck } from "lucide-react";

export function VisaoGeralAdmin() {
  const [metricas, setMetricas] = useState<DashboardMetricas | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregarMetricas() {
      try {
        const res = await api.get("dashboard/");
        setMetricas(res.data);
      } catch (err) {
        console.error("Erro ao carregar dados do dashboard:", err);
      } finally {
        setCarregando(false);
      }
    }
    carregarMetricas();
  }, []);

  if (carregando) {
    return <p className="text-xs text-muted py-8 text-center">Carregando indicadores da associação...</p>;
  }

  const si = metricas?.socios_indicadores;
  const sobre = metricas?.sobre;
  const mc = metricas?.metricas_comunidade;

  return (
    <div className="space-y-6">
      {/* Cards de Métricas Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted uppercase">Total Sócios</p>
              <h3 className="text-2xl font-bold text-ink mt-1">{si?.total ?? 0}</h3>
              <p className="text-[11px] text-muted mt-1">Cadastrados no sistema</p>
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
              <h3 className="text-2xl font-bold text-forest mt-1">{si?.ativos ?? 0}</h3>
              <p className="text-[11px] text-forest mt-1">
                {mc?.taxa_adesao_ativa_percentual ?? 0}% de regularidade
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-forest">
              <UserCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted uppercase">Parceiros Médicos & Convênios</p>
              <h3 className="text-2xl font-bold text-ink mt-1">{sobre?.total_parceiros_medicos ?? 0}</h3>
              <p className="text-[11px] text-muted mt-1">Vantagens ativas</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-brand">
              <Handshake className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-brand-light shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gold uppercase">Novos este mês</p>
              <h3 className="text-2xl font-bold text-gold mt-1">{mc?.novos_socios_este_mes ?? 0}</h3>
              <p className="text-[11px] text-muted mt-1">Adesões recentes</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-gold">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Seção Institucional & Informações de Apoio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border border-brand-light bg-white shadow-xs">
          <CardHeader className="pb-3 border-b border-brand-light">
            <CardTitle className="text-base font-bold text-ink flex items-center gap-2">
              <Building className="w-4 h-4 text-brand" /> Dados Institucionais
            </CardTitle>
            <CardDescription className="text-xs text-muted">
              Identificação da entidade comunitária
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <div>
              <span className="font-semibold text-ink block">Razão / Entidade:</span>
              <span className="text-muted">{sobre?.nome}</span>
            </div>
            <div>
              <span className="font-semibold text-ink block">Missão Institucional:</span>
              <p className="text-muted leading-relaxed mt-0.5">{sobre?.missao}</p>
            </div>
            <div className="flex items-center gap-1.5 text-muted pt-2 border-t border-brand-light/40">
              <MapPin className="w-3.5 h-3.5 text-brand" />
              <span>{sobre?.localizacao}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-brand-light bg-white shadow-xs">
          <CardHeader className="pb-3 border-b border-brand-light">
            <CardTitle className="text-base font-bold text-ink flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-forest" /> Painel de Governança
            </CardTitle>
            <CardDescription className="text-xs text-muted">
              Acesso e controles administrativos rápidos
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-2 text-xs text-muted">
            <p>
              • Use a barra lateral para navegar rapidamente entre os módulos: <strong>Sócios</strong>, <strong>Mensalidades</strong>, <strong>Parceiros</strong> e <strong>Contas & Permissões</strong>.
            </p>
            <p>
              • Para atribuir perfil de administrador a outro sócio, acesse a aba <strong>Contas & Permissões</strong> e clique em <em>Editar</em>.
            </p>
            <p>
              • O lançamento de mensalidades pode ser realizado de forma individual na aba <strong>Mensalidades</strong> para prestação de contas.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
