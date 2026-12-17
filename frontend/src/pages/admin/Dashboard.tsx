import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "@/contexts/AuthContext";
import { normalizarCargoAssociacao } from "@/types/usuario";
import { VisaoGeralAdmin } from "@/components/VisaoGeralAdmin";
import { ListaSocios } from "@/components/ListaSocios";
import { GestaoMensalidades } from "@/components/GestaoMensalidades";
import { GestaoParceiros } from "@/components/GestaoParceiros";
import { ListaUsuarios } from "@/components/ListaUsuarios";
import { MeuPerfil } from "@/components/MeuPerfil";
import { GestaoConfiguracoes } from "@/components/GestaoConfiguracoes";
import { NotificacoesAdmin } from "@/components/NotificacoesAdmin";
import { AvisoVinculoSocio } from "@/components/AvisoVinculoSocio";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Building2,
  UserCog,
  UserCircle,
  Settings,
  LogOut,
  ChevronRight,
  Shield,
  User,
  Lock,
  Menu,
  X,
} from "lucide-react";

type ModuloAdmin =
  | "dashboard"
  | "perfil"
  | "socios"
  | "mensalidades"
  | "parceiros"
  | "usuarios"
  | "configuracoes";

interface MenuItem {
  id: ModuloAdmin;
  label: string;
  socioLabel?: string;
  descricao: string;
  socioDescricao?: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: "dashboard",
    label: "Visão Geral",
    descricao: "Métricas e resumo",
    socioDescricao: "Seu resumo e informações da ACAM",
    icon: LayoutDashboard,
  },
  {
    id: "perfil",
    label: "Meu Perfil",
    descricao: "Seus dados pessoais e localização",
    icon: UserCircle,
  },
  {
    id: "socios",
    label: "Sócios",
    socioLabel: "Meus Dados",
    descricao: "Cadastro e listagem",
    socioDescricao: "Seus dados cadastrais de sócio",
    icon: Users,
  },
  {
    id: "mensalidades",
    label: "Mensalidades",
    socioLabel: "Minhas Mensalidades",
    descricao: "Controle financeiro",
    socioDescricao: "Seu histórico de contribuições",
    icon: CreditCard,
  },
  {
    id: "parceiros",
    label: "Parceiros & Convênios",
    descricao: "Benefícios aos sócios",
    socioDescricao: "Benefícios disponíveis para você",
    icon: Building2,
  },
  {
    id: "usuarios",
    label: "Contas & Permissões",
    descricao: "Gestão de acessos",
    icon: UserCog,
    adminOnly: true,
  },
  {
    id: "configuracoes",
    label: "Configurações",
    descricao: "Temas e chave-valor",
    icon: Settings,
    adminOnly: true,
  },
];

export function Dashboard({
  moduloInicial = "dashboard",
}: {
  moduloInicial?: ModuloAdmin;
}) {
  const [moduloAtivo, setModuloAtivo] = useState<ModuloAdmin>(moduloInicial);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const [pendenciasContas, setPendenciasContas] = useState(0);
  const [usuarioParaAbrir, setUsuarioParaAbrir] = useState<number | null>(null);
  const { usuario, logout } = useAuth();

  const isAdmin = usuario?.perfil === "ADMIN";
  const menuItemsVisiveis = MENU_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const moduloSeguro: ModuloAdmin =
    !isAdmin && (moduloAtivo === "usuarios" || moduloAtivo === "configuracoes")
      ? "dashboard"
      : moduloAtivo;
  const moduloAtual = menuItemsVisiveis.find((m) => m.id === moduloSeguro);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface text-xs">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex md:w-56 flex-col bg-white border-r border-gray-200/80 select-none shadow-xs">
        {/* Topo do Menu: Logo ACAM integrado com preenchimento da navbar */}
        <div className="h-12 px-3.5 bg-brand border-r border-white/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="p-0.5 rounded bg-white/10 flex items-center justify-center">
              <img
                src="/images/logo_acam.png"
                alt="Logo ACAM"
                className="h-6 w-6 object-contain"
              />
            </div>
            <div>
              <span className="font-bold text-sm text-white tracking-tight leading-none block">
                ACAM
              </span>
              <span className="text-[9.5px] text-white/75 tracking-wider uppercase font-semibold">
                {isAdmin ? "Painel do Gestor" : "Painel do Sócio"}
              </span>
            </div>
          </Link>
        </div>

        {/* Itens de Navegação */}
        <nav className="flex-1 px-2.5 py-2.5 space-y-0.5 overflow-y-auto">
          <div className="px-2.5 mb-1.5">
            <p className="text-[10px] font-bold text-muted uppercase tracking-wider">
              Navegação
            </p>
          </div>

          {menuItemsVisiveis.map((item) => {
            const ativo = moduloSeguro === item.id;
            const Icone = item.icon;
            const itemLabel = isAdmin ? item.label : (item.socioLabel || item.label);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setModuloAtivo(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left text-xs font-medium transition-all cursor-pointer ${
                  ativo
                    ? "bg-brand text-white font-semibold shadow-xs"
                    : "text-muted hover:bg-brand-light hover:text-brand"
                }`}
              >
                <Icone
                  className={`w-3.5 h-3.5 shrink-0 ${ativo ? "text-white" : "text-brand"}`}
                />
                <div className="flex-1 min-w-0 flex items-center justify-between gap-1">
                  <span className="block truncate">{itemLabel}</span>
                  {item.id === "usuarios" && pendenciasContas > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold ${
                        ativo ? "bg-amber-300 text-gray-900" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {pendenciasContas}
                    </span>
                  )}
                </div>
                {ativo && (
                  <ChevronRight className="w-3 h-3 text-white/80" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar: Usuário logado e Atalhos */}
        <div className="p-2.5 border-t border-gray-100 bg-surface/40">
          <div className="flex items-center gap-2 px-2 py-1.5 mb-1.5 rounded-md bg-white border border-gray-200/70">
            <div className="w-7 h-7 rounded-full bg-brand-light flex items-center justify-center text-brand font-bold text-[11px] shrink-0">
              {(usuario?.nome_completo || usuario?.username || "U")[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-ink truncate leading-tight">
                {usuario?.nome_completo || usuario?.username}
              </p>
              <span className="inline-flex items-center gap-1 text-[10px] text-brand font-semibold truncate">
                {isAdmin ? (
                  <Shield className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <User className="w-2.5 h-2.5 shrink-0" />
                )}
                <span className="truncate">
                  {normalizarCargoAssociacao(usuario?.cargo_associacao)}
                </span>
              </span>
            </div>
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={logout}
            className="w-full h-7 px-2 text-[11px] text-white border-red-800 bg-red-600 hover:bg-red-700 hover:text-white"
            title="Encerrar sessão"
          >
            <LogOut className="w-3 h-3" />
            <span>Sair</span>
          </Button>
        </div>
      </aside>

      {/* SIDEBAR MOBILE OVERLAY */}
      {menuMobileAberto && (
        <div
          className="fixed inset-0 z-50 bg-black/40 md:hidden"
          onClick={() => setMenuMobileAberto(false)}
        >
          <div
            className="w-56 h-full bg-white flex flex-col p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <img
                  src="/images/logo_acam.png"
                  alt="Logo"
                  className="h-6 w-6 object-contain"
                />
                <span className="font-bold text-xs text-brand">
                  {isAdmin ? "ACAM Admin" : "ACAM Sócio"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuMobileAberto(false)}
                className="p-1 rounded text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 py-2.5 space-y-0.5">
              {menuItemsVisiveis.map((item) => {
                const ativo = moduloSeguro === item.id;
                const Icone = item.icon;
                const itemLabel = isAdmin ? item.label : (item.socioLabel || item.label);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setModuloAtivo(item.id);
                      setMenuMobileAberto(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left text-xs font-medium ${
                      ativo
                        ? "bg-brand text-white font-semibold"
                        : "text-muted hover:bg-brand-light"
                    }`}
                  >
                    <Icone className="w-3.5 h-3.5 shrink-0" />
                    <span>{itemLabel}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-2.5 border-t border-gray-100">
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="w-full text-red-600 border-gray-200 h-7 text-xs"
              >
                <LogOut className="w-3 h-3 mr-1" /> Sair da Conta
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ÁREA DE CONTEÚDO PRINCIPAL (OCUPA 100% DA LARGURA DISPONÍVEL) */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* HEADER SUPERIOR DO SISTEMA (NAVBAR COMPACTA) */}
        <header className="h-12 px-3.5 md:px-5 bg-brand text-white flex items-center justify-between shrink-0 shadow-xs border-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant={"ghost"}
              size="icon-sm"
              onClick={() => setMenuMobileAberto(true)}
              className="md:hidden text-white hover:bg-white/10 hover:text-white"
            >
              <Menu className="w-4 h-4" />
            </Button>
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="text-sm font-bold text-white leading-tight m-0 truncate">
                {isAdmin ? moduloAtual?.label : (moduloAtual?.socioLabel || moduloAtual?.label)}
              </h1>
              <span className="text-[11px] text-white/75 m-0 hidden sm:inline truncate">
                · {isAdmin ? moduloAtual?.descricao : (moduloAtual?.socioDescricao || moduloAtual?.descricao)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin ? (
              <>
                <NotificacoesAdmin
                  onIrParaUsuarios={() => setModuloAtivo("usuarios")}
                  onAbrirUsuario={(id) => {
                    setUsuarioParaAbrir(id);
                    setModuloAtivo("usuarios");
                  }}
                  onPendenciasChange={setPendenciasContas}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setModuloAtivo("configuracoes")}
                  className={`h-7 px-2.5 text-[11px] font-semibold transition-all border-0 ${
                    moduloSeguro === "configuracoes"
                      ? "bg-white text-brand shadow-xs hover:bg-white/90 hover:text-brand"
                      : "bg-white/15 text-white hover:bg-white/25 hover:text-white"
                  }`}
                  title="Configurações"
                >
                  <Settings className="w-3.5 h-3.5 sm:mr-1" />
                  <span className="hidden sm:inline">Configurações</span>
                </Button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 text-white text-[11px] font-medium">
                <Lock className="w-3 h-3" /> Somente Visualização
              </span>
            )}
          </div>
        </header>

        {/* CONTEÚDO DINÂMICO ROLÁVEL */}
        <main className="flex-1 p-3 md:p-5 overflow-y-auto w-full bg-back-main">
          {!isAdmin && <AvisoVinculoSocio />}
          {moduloSeguro === "dashboard" && <VisaoGeralAdmin />}
          {moduloSeguro === "perfil" && usuario && <MeuPerfil />}
          {moduloSeguro === "socios" && <ListaSocios />}
          {moduloSeguro === "mensalidades" && <GestaoMensalidades />}
          {moduloSeguro === "parceiros" && <GestaoParceiros />}
          {isAdmin && moduloSeguro === "usuarios" && (
            <ListaUsuarios
              usuarioIdParaAbrir={usuarioParaAbrir}
              onUsuarioAberto={() => setUsuarioParaAbrir(null)}
            />
          )}
          {isAdmin && moduloSeguro === "configuracoes" && <GestaoConfiguracoes />}
        </main>
      </div>
    </div>
  );
}
