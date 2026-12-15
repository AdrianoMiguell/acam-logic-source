import { useCallback, useEffect, useState } from "react";
import api from "@/services/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Bell, UserCheck, Link2, ArrowRight, CheckCircle2, XCircle } from "lucide-react";

export interface ResumoPendencias {
  aguardando_validacao_count: number;
  sem_vinculo_socio_count: number;
  total_pendencias: number;
  recentes_aguardando: {
    id: number;
    nome_completo: string;
    email: string;
    cpf?: string | null;
    bairro?: string;
    date_joined?: string;
  }[];
  recentes_sem_vinculo: {
    id: number;
    nome_completo: string;
    email: string;
    cpf?: string | null;
  }[];
}

const SESSION_POPUP_KEY = "@acam:popup_pendencias_exibido";
export const EVENTO_USUARIOS_ATUALIZADOS = "acam:usuarios-atualizados";

export function dispararAtualizacaoUsuarios() {
  window.dispatchEvent(new Event(EVENTO_USUARIOS_ATUALIZADOS));
}

export function NotificacoesAdmin({
  onIrParaUsuarios,
  onAbrirUsuario,
  onPendenciasChange,
}: {
  onIrParaUsuarios: () => void;
  onAbrirUsuario?: (usuarioId: number) => void;
  onPendenciasChange?: (total: number) => void;
}) {
  const [resumo, setResumo] = useState<ResumoPendencias | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [recusandoId, setRecusandoId] = useState<number | null>(null);

  const carregar = useCallback(
    async (exibirAutoPopup = false) => {
      try {
        const { data } = await api.get<ResumoPendencias>("usuarios/pendencias/");
        setResumo(data);
        onPendenciasChange?.(data.total_pendencias);

        if (
          exibirAutoPopup &&
          data.total_pendencias > 0 &&
          !sessionStorage.getItem(SESSION_POPUP_KEY)
        ) {
          sessionStorage.setItem(SESSION_POPUP_KEY, "1");
          setModalAberto(true);
        }
      } catch {
        /* silencioso caso falhe */
      }
    },
    [onPendenciasChange]
  );

  useEffect(() => {
    carregar(true);
    const timer = window.setInterval(() => carregar(false), 30000);
    const aoAtualizar = () => carregar(false);
    window.addEventListener(EVENTO_USUARIOS_ATUALIZADOS, aoAtualizar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(EVENTO_USUARIOS_ATUALIZADOS, aoAtualizar);
    };
  }, [carregar]);

  const handleRecusarDireto = async (id: number, nome: string) => {
    if (
      !window.confirm(
        `Deseja recusar e remover "${nome}" da lista de solicitações pendentes?\nA conta não será apagada e o usuário poderá solicitar nova análise depois.`
      )
    ) {
      return;
    }
    setRecusandoId(id);
    try {
      await api.post(`usuarios/${id}/recusar/`);
      await carregar(false);
      dispararAtualizacaoUsuarios();
    } catch {
      alert("Não foi possível recusar a solicitação no momento.");
    } finally {
      setRecusandoId(null);
    }
  };

  const handleSelecionar = (id: number) => {
    setModalAberto(false);
    if (onAbrirUsuario) {
      onAbrirUsuario(id);
    } else {
      onIrParaUsuarios();
    }
  };

  const total = resumo?.total_pendencias ?? 0;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          carregar(false);
          setModalAberto(true);
        }}
        className="relative h-8 px-2.5 text-xs font-semibold border-0 bg-white/15 text-white hover:bg-white/25"
        title="Notificações e solicitações pendentes"
      >
        <Bell className="w-3.5 h-3.5" />
        <span className="hidden sm:inline ml-1.5">Solicitações</span>
        {total > 0 && (
          <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-amber-400 text-gray-900 text-[10px] font-extrabold shadow-xs animate-pulse">
            {total}
          </span>
        )}
      </Button>

      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-ink">
              <Bell className="w-5 h-5 text-brand" />
              Solicitações & Pendências de Contas
            </DialogTitle>
            <DialogDescription className="text-xs text-muted">
              Clique em <strong>Vincular / Validar</strong> para configurar a conta ou em <strong>Recusar</strong> para retirar da fila sem excluir a conta.
            </DialogDescription>
          </DialogHeader>

          {total === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-forest mx-auto" />
              <p className="text-sm font-semibold text-ink">Tudo em dia!</p>
              <p className="text-xs text-muted">
                Não há novas solicitações de cadastro nem contas aguardando vínculo no momento.
              </p>
            </div>
          ) : (
            <div className="space-y-4 py-1 max-h-[60vh] overflow-y-auto">
              {/* Novas solicitações aguardando aprovação */}
              {(resumo?.aguardando_validacao_count ?? 0) > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <UserCheck className="w-4 h-4 text-amber-600" />
                      Novas contas aguardando validação
                    </span>
                    <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      {resumo?.aguardando_validacao_count}
                    </span>
                  </div>
                  <ul className="divide-y divide-amber-200/60 text-xs">
                    {resumo?.recentes_aguardando.map((u) => (
                      <li key={u.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{u.nome_completo}</p>
                          <p className="text-[11px] text-gray-600 truncate">
                            {u.email} {u.bairro ? `· ${u.bairro}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelecionar(u.id)}
                            className="cursor-pointer text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-300 transition-colors"
                          >
                            Validar & Vincular
                          </button>
                          <button
                            type="button"
                            disabled={recusandoId === u.id}
                            onClick={() => handleRecusarDireto(u.id, u.nome_completo)}
                            title="Recusar solicitação (remove da fila sem apagar a conta)"
                            className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 bg-white hover:bg-rose-50 px-2 py-1 rounded-md border border-rose-200 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3" /> Recusar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Contas ativas aguardando vínculo com Socio */}
              {(resumo?.sem_vinculo_socio_count ?? 0) > 0 && (
                <div className="rounded-xl border border-brand-light bg-surface/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                      <Link2 className="w-4 h-4 text-brand" />
                      Contas ativas aguardando vínculo com sócio
                    </span>
                    <span className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand">
                      {resumo?.sem_vinculo_socio_count}
                    </span>
                  </div>
                  <ul className="divide-y divide-gray-200/70 text-xs">
                    {resumo?.recentes_sem_vinculo.map((u) => (
                      <li key={u.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate">{u.nome_completo}</p>
                          <p className="text-[11px] text-muted truncate">{u.email}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelecionar(u.id)}
                            className="cursor-pointer text-[11px] font-semibold text-brand bg-white hover:bg-brand-light px-2.5 py-1 rounded-md border border-brand/30 transition-colors"
                          >
                            Vincular
                          </button>
                          <button
                            type="button"
                            disabled={recusandoId === u.id}
                            onClick={() => handleRecusarDireto(u.id, u.nome_completo)}
                            title="Retirar da fila de pendências"
                            className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 bg-white hover:bg-rose-50 px-2 py-1 rounded-md border border-rose-200 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3" /> Recusar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalAberto(false)}
            >
              Fechar
            </Button>
            {total > 0 && (
              <Button
                type="button"
                size="sm"
                className="bg-brand text-white hover:bg-brand/85"
                onClick={() => {
                  setModalAberto(false);
                  onIrParaUsuarios();
                }}
              >
                Ver Todas as Contas <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
