import { useEffect, useState } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { DashboardMetricas } from "@/types/socio";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTip } from "@/components/ui/help-tip";
import {
  Users,
  UserCheck,
  Handshake,
  TrendingUp,
  MapPin,
  Building,
  ShieldCheck,
  CreditCard,
  Clock,
} from "lucide-react";

export function VisaoGeralAdmin() {
  const { usuario } = useAuth();
  const isAdmin = usuario?.perfil === "ADMIN";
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
  const mr = metricas?.meu_resumo;

  return (
    <div className="space-y-3.5">
      {/* Cards de Métricas Principais */}
      {isAdmin ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide truncate">Total Sócios</p>
                <h3 className="text-xl font-bold text-ink leading-tight mt-0.5">{si?.total ?? 0}</h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">Cadastrados no sistema</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center text-brand shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-forest uppercase tracking-wide truncate">Sócios Ativos</p>
                <h3 className="text-xl font-bold text-forest leading-tight mt-0.5">{si?.ativos ?? 0}</h3>
                <p className="text-[11px] text-forest mt-0.5 truncate">
                  {mc?.taxa_adesao_ativa_percentual ?? 0}% de regularidade
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide truncate">Parceiros & Convênios</p>
                <h3 className="text-xl font-bold text-ink leading-tight mt-0.5">{sobre?.total_parceiros_medicos ?? 0}</h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">Vantagens ativas</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-brand shrink-0">
                <Handshake className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-gold uppercase tracking-wide truncate">Novos este mês</p>
                <h3 className="text-xl font-bold text-gold leading-tight mt-0.5">{mc?.novos_socios_este_mes ?? 0}</h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">Adesões recentes</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-gold shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide truncate">Meu Status</p>
                <h3 className="text-base font-bold text-ink leading-tight mt-0.5 truncate">
                  {mr?.socio_status ? (mr.socio_status === "ATIVO" ? "Ativo" : "Inativo") : "Não vinculado"}
                </h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">Situação cadastral</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center text-brand shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-forest uppercase tracking-wide truncate">Mensalidades Pagas</p>
                <h3 className="text-xl font-bold text-forest leading-tight mt-0.5">{mr?.mensalidades_pagas ?? 0}</h3>
                <p className="text-[11px] text-forest mt-0.5 truncate">Contribuições quitadas</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-gold uppercase tracking-wide truncate">Pendências</p>
                <h3 className="text-xl font-bold text-gold leading-tight mt-0.5">{mr?.mensalidades_pendentes ?? 0}</h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">Pendentes ou em atraso</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-gold shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 bg-white border-brand-light shadow-xs">
            <CardContent className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wide truncate">Parceiros & Convênios</p>
                <h3 className="text-xl font-bold text-ink leading-tight mt-0.5">{sobre?.total_parceiros_medicos ?? 0}</h3>
                <p className="text-[11px] text-muted mt-0.5 truncate">{mr?.total_beneficios ?? 0} benefícios disponíveis</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-brand shrink-0">
                <Handshake className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Seção Institucional & Informações de Apoio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs">
          <CardHeader className="px-4 py-2.5 border-b border-brand-light">
            <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-brand" />
              <span>Dados Institucionais</span>
              <HelpTip content="Identificação oficial e missão da entidade comunitária." />
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 py-3 space-y-2 text-xs">
            <div>
              <span className="font-semibold text-ink">Razão / Entidade: </span>
              <span className="text-muted">{sobre?.nome}</span>
            </div>
            <div>
              <span className="font-semibold text-ink block">Missão Institucional:</span>
              <p className="text-muted leading-snug mt-0.5">{sobre?.missao}</p>
            </div>
            <div className="flex items-center gap-1.5 text-muted pt-1.5 border-t border-brand-light/40 text-[11px]">
              <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
              <span>{sobre?.localizacao}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs">
          <CardHeader className="px-4 py-2.5 border-b border-brand-light">
            <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-forest" />
              <span>{isAdmin ? "Painel de Governança" : "Área do Sócio"}</span>
              <HelpTip
                content={
                  isAdmin
                    ? "Atalhos e orientações rápidas para gestão administrativa da ACAM."
                    : "Orientações rápidas para consultar seus dados, mensalidades e convênios."
                }
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 py-3 space-y-1.5 text-xs text-muted leading-snug">
            {isAdmin ? (
              <>
                <p>
                  • Navegue pela barra lateral entre <strong>Sócios</strong>, <strong>Mensalidades</strong>, <strong>Parceiros</strong> e <strong>Contas & Permissões</strong>.
                </p>
                <p>
                  • Para definir permissões ou cargos, acesse <strong>Contas & Permissões</strong> e clique em <em>Gerenciar</em>.
                </p>
                <p>
                  • Lance cobranças individuais na aba <strong>Mensalidades</strong> para prestação de contas.
                </p>
              </>
            ) : (
              <>
                <p>
                  • Em <strong>Meus Dados</strong>, consulte suas informações cadastrais de associado.
                </p>
                <p>
                  • Em <strong>Minhas Mensalidades</strong>, acompanhe pagamentos e pendências.
                </p>
                <p>
                  • Em <strong>Parceiros & Convênios</strong>, veja descontos e benefícios ativos.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
