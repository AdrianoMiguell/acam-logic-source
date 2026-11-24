import { Link } from "react-router";
import { LogIn, LayoutDashboard, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { SheetCustom, type NavLinkItem } from "@/components/SheetCustom";

export const navLinks: NavLinkItem[] = [
  { label: "Início", href: "#inicio" },
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#servicos" },
  { label: "Contato", href: "#contato" },
];

export function Navbar() {
  const { isAuthenticated, usuario } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full bg-brand text-white shadow-md border-none">
      <div className="container mx-auto flex h-16 items-center px-4 md:px-6 justify-between">

        {/* Lado Esquerdo: Logo */}
        <div className="flex items-center gap-6 md:gap-10">
          <Link to="/" className="flex items-center space-x-2.5">
            <div className="p-1 rounded-md bg-white/10 flex items-center justify-center">
              <img
                src="/images/logo_acam.png"
                alt="Logo ACAM"
                className="h-8 w-8 object-contain"
              />
            </div>
            <span className="font-bold text-lg text-white tracking-tight">ACAM</span>
          </Link>
        </div>

        {/* Lado Direito: Ações */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <>
              {usuario?.perfil === 'ADMIN' && (
                <>
                  <Link to="/configuracoes">
                    <Button
                      variant="outline"
                      size="sm"
                      className="hidden sm:inline-flex bg-white/15 text-white hover:bg-white/25 border-0 font-medium"
                      title="Configurações do Sistema"
                    >
                      <Settings className="w-4 h-4 mr-1.5" /> Configurações
                    </Button>
                  </Link>
                  <Link to="/dashboard">
                    <Button
                      variant="outline"
                      size="sm"
                      className="inline-flex bg-white/15 text-white hover:bg-white/25 border-0 font-medium"
                    >
                      <LayoutDashboard className="w-4 h-4 mr-1.5" /> Painel Admin
                    </Button>
                  </Link>
                </>
              )}
              <Link to="/portal">
                <Button variant="default" size="sm" className="inline-flex bg-white text-brand hover:bg-white/90 font-semibold shadow-xs border-0">
                  Meu Portal
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="outline" size="sm" className="inline-flex bg-white/15 text-white hover:bg-white/25 border-0 font-medium">
                  <LogIn className="w-4 h-4 mr-1.5" /> Entrar
                </Button>
              </Link>
              <Link to="/cadastro">
                <Button variant="default" size="sm" className="inline-flex bg-white text-brand hover:bg-white/90 font-semibold shadow-xs border-0">
                  Associe-se
                </Button>
              </Link>
            </>
          )}

          {/* Menu Sheet no Mobile */}
          <SheetCustom />
        </div>

      </div>
    </header>
  );
}
