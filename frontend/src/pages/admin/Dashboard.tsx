import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "@/contexts/AuthContext";
import { VisaoGeralAdmin } from "@/components/VisaoGeralAdmin";
import { ListaSocios } from "@/components/ListaSocios";
import { GestaoMensalidades } from "@/components/GestaoMensalidades";
import { GestaoParceiros } from "@/components/GestaoParceiros";
import { ListaUsuarios } from "@/components/ListaUsuarios";
import { GestaoConfiguracoes } from "@/components/GestaoConfiguracoes";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Building2,
  UserCog,
  Settings,
  LogOut,
  ChevronRight,
  Shield,
  Home as HomeIcon,
  Menu,
  X,
} from "lucide-react";

type ModuloAdmin =
  | "dashboard"
  | "socios"
  | "mensalidades"
  | "parceiros"
  | "usuarios"
  | "configuracoes";

interface MenuItem {
  id: ModuloAdmin;
  label: string;
  descricao: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: "dashboard",
    label: "Visão Geral",
    descricao: "Métricas e resumo",
    icon: LayoutDashboard,
  },
  {
    id: "socios",
    label: "Sócios",
    descricao: "Cadastro e listagem",
    icon: Users,
  },
  {
    id: "mensalidades",
    label: "Mensalidades",
    descricao: "Controle financeiro",
    icon: CreditCard,
  },
  {
    id: "parceiros",
    label: "Parceiros & Convênios",
    descricao: "Benefícios aos sócios",
    icon: Building2,
  },
  {
    id: "usuarios",
    label: "Contas & Permissões",
    descricao: "Gestão de acessos",
    icon: UserCog,
  },
  {
    id: "configuracoes",
    label: "Configurações",
    descricao: "Temas e chave-valor",
    icon: Settings,
  },
];

export function Dashboard({
  moduloInicial = "dashboard",
}: {
  moduloInicial?: ModuloAdmin;
}) {
  const [moduloAtivo, setModuloAtivo] = useState<ModuloAdmin>(moduloInicial);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const { usuario, logout } = useAuth();

  const moduloAtual = MENU_ITEMS.find((m) => m.id === moduloAtivo);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex md:w-64 flex-col bg-white border-r border-gray-200/80 select-none shadow-xs">
        {/* Topo do Menu: Logo ACAM integrado com preenchimento da navbar */}
        <div className="h-16 px-5 bg-brand border-r border-white/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="p-1 rounded-md bg-white/10 flex items-center justify-center">
              <img
                src="/images/logo_acam.png"
                alt="Logo ACAM"
                className="h-7 w-7 object-contain"
              />
            </div>
            <div>
              <span className="font-bold text-base text-white tracking-tight leading-none block">
                ACAM
              </span>
              <span className="text-[10px] text-white/70 tracking-wider uppercase font-semibold">
                Painel do Gestor
              </span>
            </div>
          </Link>
        </div>

        {/* Itens de Navegação */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 mb-2">
            <p className="text-[10px] font-bold text-muted uppercase tracking-wider">
              Navegação
            </p>
          </div>

          {MENU_ITEMS.map((item) => {
            const ativo = moduloAtivo === item.id;
            const Icone = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setModuloAtivo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-xs font-semibold transition-all cursor-pointer ${
                  ativo
                    ? "bg-brand text-white shadow-xs"
                    : "text-muted hover:bg-brand-light hover:text-brand"
                }`}
              >
                <Icone
                  className={`w-4 h-4 shrink-0 ${ativo ? "text-white" : "text-brand"}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="block truncate">{item.label}</span>
                </div>
                {ativo && (
                  <ChevronRight className="w-3.5 h-3.5 text-white/80" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar: Usuário logado e Atalhos */}
        <div className="p-3 border-t border-gray-100 bg-surface/40">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-2 rounded-md bg-white border border-gray-200/70">
            <div className="w-8 h-8 rounded-full bg-brand-light flex items-center justify-center text-brand font-bold text-xs shrink-0">
              {usuario?.username ? usuario.username[0].toUpperCase() : "A"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-ink truncate leading-tight">
                {usuario?.username || usuario?.username}
              </p>
              <span className="inline-flex items-center gap-1 text-[10px] text-brand font-semibold">
                <Shield className="w-2.5 h-2.5" /> Administrador
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* <Link to="/" className="flex-1">
              <Button
                variant="outline"
                size="sm"
                className="w-full h-7 text-[11px] border-gray-200 text-muted hover:text-brand justify-center"
              >
                <HomeIcon className="w-3 h-3 mr-1" /> Ir ao Site
              </Button>
            </Link> */}
            <Button
              size="sm"
              variant="ghost"
              onClick={logout}
              className="w-full h-7 px-2 text-[11px] text-white border-red-800 bg-red-600 hover:opacity-90"
              title="Encerrar sessão"
            >
              <LogOut className="w-3 h-3" />
              <span className="">Sair</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* SIDEBAR MOBILE OVERLAY */}
      {menuMobileAberto && (
        <div
          className="fixed inset-0 z-50 bg-black/40 md:hidden"
          onClick={() => setMenuMobileAberto(false)}
        >
          <div
            className="w-64 h-full bg-white flex flex-col p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <img
                  src="/images/logo_acam.png"
                  alt="Logo"
                  className="h-8 w-8 object-contain"
                />
                <span className="font-bold text-brand">ACAM Admin</span>
              </div>
              <button
                type="button"
                onClick={() => setMenuMobileAberto(false)}
                className="p-1 rounded text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1">
              {MENU_ITEMS.map((item) => {
                const ativo = moduloAtivo === item.id;
                const Icone = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setModuloAtivo(item.id);
                      setMenuMobileAberto(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-xs font-semibold ${
                      ativo
                        ? "bg-brand text-white"
                        : "text-muted hover:bg-brand-light"
                    }`}
                  >
                    <Icone className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-gray-100">
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="w-full text-red-600 border-gray-200 h-8 text-xs"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" /> Sair da Conta
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ÁREA DE CONTEÚDO PRINCIPAL (OCUPA 100% DA LARGURA DISPONÍVEL) */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* HEADER SUPERIOR DO SISTEMA (NAVBAR COM FUNDO PREENCHIDO / FILL) */}
        <header className="h-16 px-4 md:px-8 bg-brand text-white flex items-center justify-between shrink-0 shadow-sm border-none">
          <div className="flex items-center gap-3">
            <Button
              variant={"ghost"}
              onClick={() => setMenuMobileAberto(true)}
              className="md:hidden text-white hover:bg-white/10 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-base font-bold text-white leading-tight m-0">
                {moduloAtual?.label}
              </h1>
              <p className="text-[11px] text-white/80 m-0 hidden sm:block">
                {moduloAtual?.descricao}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModuloAtivo("configuracoes")}
              className={`h-8 text-xs font-semibold transition-all border-0 ${
                moduloAtivo === "configuracoes"
                  ? "bg-white text-brand shadow-xs hover:bg-white/90"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
              title="Configurações"
            >
              <Settings className="w-3.5 h-3.5 mr-1.5" />
              <span className="hidden sm:inline">Configurações</span>
            </Button>
            <Link to="/portal">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold bg-white/15 text-white hover:bg-white/25 border-0"
              >
                Meu Portal
              </Button>
            </Link>
          </div>
        </header>

        {/* CONTEÚDO DINÂMICO ROLÁVEL (SEM LARGURA MÁXIMA RESTRITIVA) */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full bg-back-main">
          {moduloAtivo === "dashboard" && <VisaoGeralAdmin />}
          {moduloAtivo === "socios" && <ListaSocios />}
          {moduloAtivo === "mensalidades" && <GestaoMensalidades />}
          {moduloAtivo === "parceiros" && <GestaoParceiros />}
          {moduloAtivo === "usuarios" && <ListaUsuarios />}
          {moduloAtivo === "configuracoes" && <GestaoConfiguracoes />}
        </main>
      </div>
    </div>
  );
}
