import { Link } from "react-router";
import { LogIn, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import type { NavLinkItem } from "@/components/SheetCustom";

export const navLinks: NavLinkItem[] = [
  { label: "Início", href: "#inicio" },
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#servicos" },
  { label: "Contato", href: "#contato" },
];

export function Navbar() {
  const { isAuthenticated, usuario } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-brand-light bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 shadow-sm">
      <div className="container mx-auto flex h-16 items-center px-4 md:px-6 justify-between">

        {/* Lado Esquerdo: Logo */}
        <div className="flex items-center gap-6 md:gap-10">
          <Link to="/" className="flex items-center space-x-2.5">
            <img
              src="/images/logo_acam.png"
              alt="Logo ACAM"
              className="h-10 w-10 object-contain"
            />
            <span className="font-bold text-lg text-brand tracking-tight">ACAM</span>
          </Link>
        </div>

        {/* Lado Direito: Ações */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {usuario?.perfil === 'ADMIN' && (
                <Link to="/dashboard">
                  <Button variant="outline" size="sm" className="inline-flex border-brand text-brand hover:bg-brand-light">
                    <LayoutDashboard className="w-4 h-4 mr-1.5" /> Painel Admin
                  </Button>
                </Link>
              )}
              <Link to="/portal">
                <Button variant="default" size="sm" className="inline-flex bg-brand text-white hover:bg-brand/80">
                  Meu Portal
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="outline" size="sm" className="inline-flex border-brand text-brand hover:bg-brand-light">
                  <LogIn className="w-4 h-4 mr-1.5" /> Entrar
                </Button>
              </Link>
              <Link to="/cadastro">
                <Button variant="default" size="sm" className="inline-flex bg-brand text-white hover:bg-brand/80">
                  Associe-se
                </Button>
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
