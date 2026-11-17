import React, { useState } from "react";
import type { UsuarioSistema } from "@/types/usuario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Shield, UserCheck, AlertTriangle } from "lucide-react";

interface ModalEditarUsuarioProps {
  usuario: UsuarioSistema | null;
  isOpen: boolean;
  onClose: () => void;
  onSalvar: (id: number, dados: Partial<UsuarioSistema>) => Promise<void>;
}

export function ModalEditarUsuario({
  usuario,
  isOpen,
  onClose,
  onSalvar,
}: ModalEditarUsuarioProps) {
  if (!isOpen || !usuario) return null;

  const [perfil, setPerfil] = useState<"ADMIN" | "SOCIO">(usuario.perfil);
  const [isActive, setIsActive] = useState<boolean>(usuario.is_active);
  const [firstName, setFirstName] = useState(usuario.first_name);
  const [lastName, setLastName] = useState(usuario.last_name);
  const [email, setEmail] = useState(usuario.email);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      await onSalvar(usuario.id, {
        perfil,
        is_active: isActive,
        first_name: firstName,
        last_name: lastName,
        email,
      });
      onClose();
    } catch {
      setErro("Falha ao atualizar dados do usuário.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-gray-100">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors"
          type="button"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-lg bg-[var(--accent-bg)] text-[var(--accent)]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Gerenciar Usuário</h3>
            <p className="text-xs text-gray-500">@{usuario.username}</p>
          </div>
        </div>

        {erro && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-first-name">Nome</Label>
              <Input
                id="edit-first-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-last-name">Sobrenome</Label>
              <Input
                id="edit-last-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-email">E-mail</Label>
            <Input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-perfil">Nível de Permissão (Perfil)</Label>
            <select
              id="edit-perfil"
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as "ADMIN" | "SOCIO")}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="SOCIO">Sócio (Acesso ao Portal)</option>
              <option value="ADMIN">Administrador (Acesso Geral + Dashboard)</option>
            </select>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Status da Conta</p>
                <p className="text-xs text-gray-500">
                  {isActive
                    ? "Conta ativa e autorizada a fazer login."
                    : "Conta inativada. Usuário impedido de autenticar."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isActive ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isActive ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              <UserCheck className="h-4 w-4 mr-1.5" />
              {salvando ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
