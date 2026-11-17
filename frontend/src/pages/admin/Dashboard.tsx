import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { ListaSocios } from "@/components/ListaSocios";
import { ListaUsuarios } from "@/components/ListaUsuarios";
import { Users, UserCog } from "lucide-react";

export function Dashboard() {
  const [abaAtiva, setAbaAtiva] = useState<"socios" | "usuarios">("socios");

  return (
    <div className="min-h-screen bg-[#f4f5f2]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        {/* Navegação entre abas do Dashboard */}
        <div className="mb-6 flex items-center justify-between border-b border-gray-200 pb-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAbaAtiva("socios")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                abaAtiva === "socios"
                  ? "bg-[var(--accent)] text-white shadow-xs"
                  : "bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200"
              }`}
            >
              <Users className="h-4 w-4" />
              Gestão de Sócios
            </button>

            <button
              type="button"
              onClick={() => setAbaAtiva("usuarios")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                abaAtiva === "usuarios"
                  ? "bg-[var(--accent)] text-white shadow-xs"
                  : "bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200"
              }`}
            >
              <UserCog className="h-4 w-4" />
              Contas & Permissões (Usuários)
            </button>
          </div>
        </div>

        {/* Conteúdo da aba selecionada */}
        {abaAtiva === "socios" ? <ListaSocios /> : <ListaUsuarios />}
      </main>
    </div>
  );
}
