import React, { useState } from "react";
import { Link } from "react-router";
import { Menu, Users, Home, Info, Wrench, PhoneCall, ArrowRight, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface NavLinkItem {
  label: string;
  href: string;
}

interface SheetCustomProps {
  links?: NavLinkItem[];
  onNavigate?: (href: string) => void;
}

const defaultLinks: NavLinkItem[] = [
  { label: "Início", href: "#inicio" },
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#servicos" },
  { label: "Contato", href: "#contato" },
];

const linkIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  "#inicio": Home,
  "#sobre": Info,
  "#servicos": Wrench,
  "#contato": PhoneCall,
};

export function SheetCustom({ links = defaultLinks, onNavigate }: SheetCustomProps) {
  const [open, setOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);

    if (onNavigate) {
      onNavigate(href);
    } else {
      const id = href.replace("#", "");
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="md:hidden border-0 bg-white/15 text-white hover:bg-white/25 hover:text-white"
          />
        }
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Abrir Menu</span>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="bg-white text-gray-900 border-r border-gray-200 p-6 flex flex-col justify-between"
      >
        <div>
          {/* Cabeçalho padrão do Sheet */}
          <SheetHeader className="p-0 border-b border-gray-100 pb-5 text-left">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="flex items-center space-x-2.5 font-bold text-lg text-gray-900"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-bg)] text-[var(--accent)]">
                <Users className="h-5 w-5" />
              </div>
              <SheetTitle className="text-xl font-bold tracking-tight text-gray-900">
                ACAM
              </SheetTitle>
            </Link>
            <SheetDescription className="text-xs text-gray-500 mt-1">
              Associação Comunitária de Moradores
            </SheetDescription>
          </SheetHeader>

          {/* Links de navegação principais */}
          <nav className="mt-6 flex flex-col gap-1.5">
            {links.map((link) => {
              const IconComponent = linkIcons[link.href] || ArrowRight;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-[var(--accent)] cursor-pointer"
                >
                  <IconComponent className="h-4 w-4 text-gray-500" />
                  <span>{link.label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        {/* Rodapé padrão do Sheet com botões de ação */}
        <SheetFooter className="p-0 pt-4 border-t border-gray-100 flex flex-col gap-2 mt-auto">
          <Link
            to="/configuracoes"
            onClick={() => setOpen(false)}
            className="w-full"
          >
            <Button variant="outline" className="w-full justify-center border-gray-200 text-gray-700">
              <Settings className="w-4 h-4 mr-2 text-gray-500" />
              Configurações
            </Button>
          </Link>

          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="w-full"
          >
            <Button variant="outline" className="w-full justify-center border-gray-200">
              Painel Admin
            </Button>
          </Link>

          <Button
            variant="default"
            className="w-full justify-center"
            onClick={() => {
              setOpen(false);
              const el = document.getElementById("contato");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Associe-se
          </Button>

          <SheetClose
            render={
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-gray-500 hover:text-gray-700 mt-1"
              />
            }
          >
            Fechar Menu
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
