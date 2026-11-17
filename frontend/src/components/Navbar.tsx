import { Link } from "react-router";
import { Users, LogIn, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NavLinkItem } from "@/components/SheetCustom";
import { useAuth } from "@/contexts/AuthContext";

export const navLinks: NavLinkItem[] = [
  { label: "Início", href: "#inicio" },
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#servicos" },
  { label: "Contato", href: "#contato" },
];

export function Navbar() {
  const { isAuthenticated, usuario } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 shadow-xs">
      <div className="container mx-auto flex h-16 items-center px-4 md:px-6 justify-between">

        {/* Lado Esquerdo: Logo e Links Desktop */}
        <div className="flex items-center gap-6 md:gap-10">
          <Link to="/" className="flex items-center space-x-2.5 font-bold text-lg text-gray-900">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-bg)] text-[var(--accent)]">
              <Users className="h-5 w-5" />
            </div>
            <span className="tracking-tight">ACAM</span>
          </Link>

          {/* <nav className="hidden md:flex gap-6 text-sm font-medium text-gray-600">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => scrollTo(e, link.href)}
                className="transition-colors hover:text-gray-900 cursor-pointer"
              >
                {link.label}
              </a>
            ))}
          </nav> */}
        </div>

        {/* Lado Direito: Ações Desktop e Menu Mobile via SheetCustom */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {usuario?.perfil === 'ADMIN' && (
                <Link to="/dashboard">
                  <Button variant="outline" size="sm" className="inline-flex border-gray-200">
                    <LayoutDashboard className="w-4 h-4 mr-1.5" /> Painel Admin
                  </Button>
                </Link>
              )}
              <Link to="/portal">
                <Button variant="default" size="sm" className="inline-flex">
                  Meu Portal
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="outline" size="sm" className="inline-flex border-gray-200">
                  <LogIn className="w-4 h-4 mr-1.5" /> Entrar
                </Button>
              </Link>
              <Link to="/cadastro">
                <Button variant="default" size="sm" className="inline-flex">
                  Associe-se
                </Button>
              </Link>
            </>
          )}

          {/* Comunicação direta com o SheetCustom para navegação mobile */}
          {/* <SheetCustom links={navLinks} /> */}
        </div>

      </div>
    </header>
  );
}
