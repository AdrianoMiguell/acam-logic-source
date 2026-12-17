import { useEffect, useState } from "react";
import { Link } from "react-router";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { useConfig } from "@/contexts/ConfigContext";
import { Navbar } from "./components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Users,
  UserCheck,
  Handshake,
  TrendingUp,
  Shield,
  Megaphone,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  Sparkles,
  Gift,
  ShieldCheck,
  ArrowRight,
  Building,
  Settings,
} from "lucide-react";

interface ResumoPublico {
  socios_indicadores: {
    total: number;
    ativos: number;
  };
  metricas_comunidade: {
    novos_socios_este_mes: number;
    taxa_adesao_ativa_percentual: number;
  };
  total_beneficios: number;
  sobre: {
    nome: string;
    missao: string;
    localizacao: string;
    total_parceiros_medicos: number;
  };
  parceiros: {
    id: number;
    nome_empresa: string;
    ramo_atividade: string;
    beneficios: string[];
  }[];
}

const servicos = [
  {
    icon: Shield,
    titulo: "Segurança Comunitária",
    descricao:
      "Projetos de vigilância compartilhada e diálogo com o poder público por uma comunidade mais segura.",
  },
  {
    icon: Megaphone,
    titulo: "Representação Ativa",
    descricao:
      "Levamos as demandas prioritárias dos moradores à prefeitura, câmara e órgãos competentes.",
  },
  {
    icon: HeartHandshake,
    titulo: "Eventos e Ações Sociais",
    descricao:
      "Organização de mutirões, ações culturais, assembleias e campanhas solidárias no bairro.",
  },
  {
    icon: Gift,
    titulo: "Rede de Convênios",
    descricao:
      "Parcerias com clínicas, farmácias e comércios locais com descontos exclusivos para associados.",
  },
];

function Home() {
  const { isAuthenticated, usuario } = useAuth();
  const { configuracoes } = useConfig();
  const [resumo, setResumo] = useState<ResumoPublico | null>(null);

  useEffect(() => {
    api
      .get<ResumoPublico>("publico/resumo/")
      .then((res) => setResumo(res.data))
      .catch(() => {
        /* fallback silencioso caso a API ainda esteja iniciando */
      });
  }, []);

  const nomeAssociacao =
    configuracoes.nome_institucional?.trim() ||
    resumo?.sobre.nome ||
    "Associação Comunitária da Agrovila Massangano";
  const missao =
    resumo?.sobre.missao ||
    "Promover o bem-estar, integração e o desenvolvimento socioeconômico dos moradores da Agrovila Massangano.";
  const localizacao = resumo?.sobre.localizacao || "Agrovila Massangano, Petrolina - PE";

  const contatoEmail = (configuracoes.contato_email || "").trim();
  const contatoTelefone = (configuracoes.contato_telefone || "").trim();
  const contatoEndereco = (configuracoes.contato_endereco || "").trim();
  const canaisContato = [
    contatoEndereco
      ? { icone: MapPin, titulo: "Endereço", valor: contatoEndereco }
      : null,
    contatoTelefone
      ? { icone: Phone, titulo: "Telefone / WhatsApp", valor: contatoTelefone }
      : null,
    contatoEmail
      ? { icone: Mail, titulo: "E-mail", valor: contatoEmail }
      : null,
  ].filter(Boolean) as {
    icone: React.ComponentType<{ className?: string }>;
    titulo: string;
    valor: string;
  }[];

  const totalSocios = resumo?.socios_indicadores.total ?? 0;
  const sociosAtivos = resumo?.socios_indicadores.ativos ?? 0;
  const taxaRegularidade = resumo?.metricas_comunidade.taxa_adesao_ativa_percentual ?? 0;
  const totalParceiros = resumo?.sobre.total_parceiros_medicos ?? 0;
  const totalBeneficios = resumo?.total_beneficios ?? 0;
  const novosEsteMes = resumo?.metricas_comunidade.novos_socios_este_mes ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-back-main">
      <Navbar />

      <main className="flex-1">
        {/* HERO COM O MESMO PADRÃO VISUAL DO PAINEL DE LOGIN / CADASTRO */}
        <section
          id="inicio"
          className="relative overflow-hidden bg-gradient-to-br from-brand via-brand to-brand/85 text-white"
        >
          {/* Elementos decorativos familiares das telas de Login e Cadastro */}
          <div className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-36 -left-24 w-96 h-96 rounded-full bg-white/5" />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 relative">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Coluna Esquerda: Identidade e Chamada para Ação */}
              <div className="lg:col-span-7 space-y-5 animate-in fade-in duration-300">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{nomeAssociacao}</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-bold leading-tight text-white">
                  Juntos construímos uma comunidade mais forte na Agrovila Massangano
                </h1>

                <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                  {missao} Cadastre-se no portal para acompanhar sua situação cadastral, mensalidades e aproveitar benefícios exclusivos.
                </p>

                <ul className="grid sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  {[
                    { i: Gift, t: "Convênios e descontos reais" },
                    { i: Users, t: "Participação nas decisões" },
                    { i: ShieldCheck, t: "Gestão transparente digital" },
                  ].map(({ i: Ic, t }) => (
                    <li
                      key={t}
                      className="flex items-center gap-2.5 rounded-xl bg-white/10 border border-white/10 px-3 py-2 backdrop-blur-xs transition-colors hover:bg-white/15"
                    >
                      <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                        <Ic className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-white/95 font-medium leading-snug">{t}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {isAuthenticated ? (
                    <Link to="/dashboard">
                      <Button
                        size="lg"
                        className="h-10 px-5 bg-white text-brand hover:bg-white/90 font-bold shadow-md border-0"
                      >
                        Ir para meu Painel <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Link to="/cadastro">
                        <Button
                          size="lg"
                          className="h-10 px-5 bg-white text-brand hover:bg-white/90 font-bold shadow-md border-0"
                        >
                          Quero me associar <ArrowRight className="w-4 h-4 ml-1.5" />
                        </Button>
                      </Link>
                      <Link to="/login">
                        <Button
                          variant="outline"
                          size="lg"
                          className="h-10 px-5 bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white font-semibold"
                        >
                          Já sou sócio · Entrar
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Coluna Direita: Indicadores Públicos em Tempo Real (Visão Geral) */}
              <div className="lg:col-span-5 animate-in fade-in zoom-in-95 duration-300">
                <div className="rounded-2xl bg-white/10 border border-white/20 p-4 sm:p-5 backdrop-blur-sm shadow-xl space-y-3">
                  <div className="flex items-center justify-between text-xs text-white/90 px-0.5">
                    <span className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5" /> Transparência ACAM
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                      Dados em tempo real
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Card className="py-0 gap-0 bg-white border-0 shadow-sm transition-transform hover:-translate-y-0.5">
                      <CardContent className="px-3.5 py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-muted uppercase tracking-wide">
                            Total Sócios
                          </p>
                          <p className="text-xl font-bold text-ink leading-tight mt-0.5">
                            {totalSocios}
                          </p>
                          <p className="text-[10.5px] text-muted mt-0.5 truncate">
                            Cadastrados
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center text-brand shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="py-0 gap-0 bg-white border-0 shadow-sm transition-transform hover:-translate-y-0.5">
                      <CardContent className="px-3.5 py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-forest uppercase tracking-wide">
                            Sócios Ativos
                          </p>
                          <p className="text-xl font-bold text-forest leading-tight mt-0.5">
                            {sociosAtivos}
                          </p>
                          <p className="text-[10.5px] text-forest mt-0.5 truncate">
                            {taxaRegularidade}% regularidade
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-forest shrink-0">
                          <UserCheck className="w-4 h-4" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="py-0 gap-0 bg-white border-0 shadow-sm transition-transform hover:-translate-y-0.5">
                      <CardContent className="px-3.5 py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-muted uppercase tracking-wide">
                            Parceiros
                          </p>
                          <p className="text-xl font-bold text-ink leading-tight mt-0.5">
                            {totalParceiros}
                          </p>
                          <p className="text-[10.5px] text-muted mt-0.5 truncate">
                            {totalBeneficios > 0
                              ? `${totalBeneficios} benefícios ativos`
                              : "Vantagens ativas"}
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-brand shrink-0">
                          <Handshake className="w-4 h-4" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="py-0 gap-0 bg-white border-0 shadow-sm transition-transform hover:-translate-y-0.5">
                      <CardContent className="px-3.5 py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-gold uppercase tracking-wide">
                            Novos no Mês
                          </p>
                          <p className="text-xl font-bold text-gold leading-tight mt-0.5">
                            {novosEsteMes}
                          </p>
                          <p className="text-[10.5px] text-muted mt-0.5 truncate">
                            Adesões recentes
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-gold shrink-0">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 px-1 text-[11px] text-white/85">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-white/90" />
                      <span className="truncate">{localizacao}</span>
                    </span>
                    {!isAuthenticated && (
                      <Link
                        to="/cadastro"
                        className="font-semibold text-white underline underline-offset-2 hover:text-white/90 shrink-0"
                      >
                        Faça parte →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SOBRE & PARCEIROS CREDENCIADOS */}
        <section id="sobre" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-2.5">
              <span className="inline-block rounded-full bg-brand-light px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand">
                Quem Somos
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Representação, união e benefícios para quem vive na Agrovila Massangano
              </h2>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                A <strong>{nomeAssociacao}</strong> é uma entidade sem fins lucrativos criada para defender os interesses dos moradores, dialogar com o poder público e fortalecer o desenvolvimento comunitário, social e econômico do nosso bairro.
              </p>
            </div>

            <div className="md:col-span-5">
              <Card className="py-0 gap-0 border border-brand-light bg-white shadow-xs">
                <CardContent className="p-4 space-y-2 text-xs">
                  <p className="font-bold text-ink flex items-center gap-1.5 text-sm">
                    <Building className="w-4 h-4 text-brand" /> Dados Institucionais
                  </p>
                  <p className="text-muted">
                    <strong className="text-ink">Entidade:</strong> {nomeAssociacao}
                  </p>
                  <p className="text-muted leading-relaxed">
                    <strong className="text-ink">Missão:</strong> {missao}
                  </p>
                  <p className="text-[11px] text-brand font-semibold flex items-center gap-1 pt-1 border-t border-brand-light/50">
                    <MapPin className="w-3.5 h-3.5" /> {localizacao}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Vitrine de Convênios Reais do Backend (motiva novos cadastros!) */}
          {resumo && resumo.parceiros.length > 0 && (
            <div className="rounded-2xl border border-brand-light bg-white p-5 shadow-xs space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-ink flex items-center gap-1.5">
                    <Handshake className="w-4 h-4 text-forest" />
                    Alguns Convênios Disponíveis para Sócios
                  </h3>
                  <p className="text-xs text-muted">
                    Associe-se para ter acesso imediato aos descontos e vantagens cadastrados no sistema.
                  </p>
                </div>
                {!isAuthenticated && (
                  <Link to="/cadastro">
                    <Button size="sm" className="h-8 text-xs bg-brand text-white hover:bg-brand/85">
                      Criar minha conta de sócio
                    </Button>
                  </Link>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {resumo.parceiros.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-brand-light/80 bg-surface/40 p-3.5 space-y-2 transition-all hover:bg-surface/80 hover:border-brand/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-ink truncate">{p.nome_empresa}</span>
                      <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {p.ramo_atividade}
                      </span>
                    </div>
                    {p.beneficios.length > 0 ? (
                      <ul className="space-y-1 text-[11px] text-muted">
                        {p.beneficios.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <Gift className="w-3 h-3 text-forest shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-muted">Convênio ativo para associados ACAM.</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* FRENTES DE ATUAÇÃO */}
        <section id="servicos" className="bg-surface/80 border-y border-brand-light/60 py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-1">
              <span className="inline-block rounded-full bg-brand-light px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand">
                O Que Fazemos
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Frentes de atuação da associação
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                Trabalho contínuo para valorizar os moradores e fortalecer nossa comunidade.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {servicos.map((s) => (
                <Card
                  key={s.titulo}
                  className="py-0 gap-0 bg-white border border-brand-light/80 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-brand-light text-brand flex items-center justify-center">
                      <s.icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-ink">{s.titulo}</h3>
                    <p className="text-xs text-muted leading-relaxed">{s.descricao}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CONTATO DINÂMICO (100% CONFIGURÁVEL PELO ADMIN, SEM DADOS FIXOS) */}
        {(canaisContato.length > 0 || usuario?.perfil === "ADMIN") && (
          <section id="contato" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <div className="text-center max-w-xl mx-auto space-y-1 mb-6">
              <span className="inline-block rounded-full bg-brand-light px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand">
                Contato
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">Fale com a ACAM</h2>
              <p className="text-xs sm:text-sm text-muted">
                Dúvidas, sugestões ou informações sobre associação? Fale conosco pelos canais oficiais.
              </p>
            </div>

            {canaisContato.length > 0 ? (
              <div
                className={`grid gap-3.5 max-w-4xl mx-auto ${
                  canaisContato.length === 1
                    ? "max-w-sm"
                    : canaisContato.length === 2
                      ? "sm:grid-cols-2 max-w-2xl"
                      : "sm:grid-cols-3"
                }`}
              >
                {canaisContato.map((canal) => {
                  const Icone = canal.icone;
                  return (
                    <Card
                      key={canal.titulo}
                      className="py-0 gap-0 bg-white border border-brand-light shadow-xs"
                    >
                      <CardContent className="p-4 flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-light text-brand flex items-center justify-center shrink-0">
                          <Icone className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                            {canal.titulo}
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-ink break-words mt-0.5">
                            {canal.valor}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="max-w-lg mx-auto rounded-xl border border-dashed border-brand-light bg-white p-4 text-center space-y-2">
                <p className="text-xs text-muted">
                  Os canais públicos de contato (e-mail, telefone e endereço) ainda não foram preenchidos.
                </p>
                <Link to="/configuracoes">
                  <Button size="sm" variant="outline" className="h-8 text-xs border-brand-light text-brand">
                    <Settings className="w-3.5 h-3.5 mr-1.5" />
                    Cadastrar contato nas Configurações
                  </Button>
                </Link>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="mt-auto border-t border-brand-light px-4 py-5 text-center text-xs text-muted bg-white">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img
              src="/images/logo_acam.png"
              alt="Logo ACAM"
              className="h-7 w-7 object-contain opacity-85"
            />
            <span className="font-semibold text-ink">{nomeAssociacao}</span>
          </div>
          <div>
            © {new Date().getFullYear()} ACAM · {localizacao}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
