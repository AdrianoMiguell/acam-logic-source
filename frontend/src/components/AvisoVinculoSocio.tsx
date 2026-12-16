import { useEffect, useState } from "react";
import api from "@/services/api";
import { useAuth, type Usuario } from "@/contexts/AuthContext";
import { formatarContagemRegressiva } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { HelpTip } from "@/components/ui/help-tip";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link2Off, RefreshCw, Clock, CheckCircle2, AlertTriangle } from "lucide-react";

function calcularRestante(proximaIso?: string | null, fallback = 0): number {
  if (proximaIso) {
    const diff = Math.ceil((new Date(proximaIso).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  }
  return Math.max(0, fallback);
}

export function AvisoVinculoSocio() {
  const { usuario, atualizarUsuario } = useAuth();
  const [popupAberto, setPopupAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [restante, setRestante] = useState(0);

  const ehSocioSemVinculo =
    usuario?.perfil === "SOCIO" && !usuario.socio_id;
  const recusado =
    ehSocioSemVinculo && usuario?.status_solicitacao === "RECUSADO";

  // Sincroniza contador regressivo e abre o popup quando recusado/desvinculado
  useEffect(() => {
    if (!recusado || !usuario) {
      setRestante(0);
      return;
    }

    const chavePopup = `@acam:popup_desvinculo_${usuario.id}_${usuario.recusas_count ?? 0}`;
    if (!sessionStorage.getItem(chavePopup)) {
      sessionStorage.setItem(chavePopup, "1");
      setPopupAberto(true);
    }

    const atualizarTimer = () => {
      setRestante(
        calcularRestante(
          usuario.proxima_solicitacao_em,
          usuario.segundos_para_reenvio ?? 0
        )
      );
    };
    atualizarTimer();
    const timer = window.setInterval(atualizarTimer, 1000);
    return () => window.clearInterval(timer);
  }, [
    recusado,
    usuario?.id,
    usuario?.recusas_count,
    usuario?.proxima_solicitacao_em,
    usuario?.segundos_para_reenvio,
  ]);

  if (!ehSocioSemVinculo || !usuario) return null;

  const solicitarNovamente = async () => {
    setEnviando(true);
    setFeedback(null);
    try {
      const res = await api.post<Usuario>("auth/solicitar-vinculo/");
      atualizarUsuario(res.data);
      setPopupAberto(false);
      setFeedback({
        tipo: "ok",
        texto: "Solicitação reenviada com sucesso! Aguarde a análise de um administrador.",
      });
    } catch (err: unknown) {
      const data = (
        err as {
          response?: {
            data?: {
              detail?: string;
              segundos_para_reenvio?: number;
              proxima_solicitacao_em?: string;
            };
          };
        }
      )?.response?.data;
      if (data?.segundos_para_reenvio) {
        setRestante(data.segundos_para_reenvio);
      }
      setFeedback({
        tipo: "erro",
        texto:
          data?.detail ||
          "Não foi possível reenviar a solicitação agora. Aguarde o tempo indicado.",
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      {/* Banner persistente no topo do Dashboard */}
      {recusado ? (
        <div className="mb-3.5 rounded-lg border border-rose-200 bg-rose-50/90 px-3 py-2.5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-md bg-rose-100 text-rose-700 shrink-0">
                <Link2Off className="w-4 h-4" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-bold text-rose-900">
                  Conta sem vínculo ativo de sócio
                </p>
                <HelpTip
                  content={
                    restante > 0
                      ? `Sua conta foi desvinculada ou recusada. Aguarde ${formatarContagemRegressiva(restante)} para solicitar novamente.`
                      : "Sua conta foi desvinculada ou recusada pela administração. Você já pode solicitar uma nova análise."
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                disabled={enviando || restante > 0}
                onClick={solicitarNovamente}
                className="h-7 px-2.5 bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-60 text-[11px] font-semibold"
              >
                {restante > 0 ? (
                  <>
                    <Clock className="w-3 h-3 mr-1" />
                    Aguarde {formatarContagemRegressiva(restante)}
                  </>
                ) : (
                  <>
                    <RefreshCw className={`w-3 h-3 mr-1 ${enviando ? "animate-spin" : ""}`} />
                    {enviando ? "Enviando..." : "Solicitar Vínculo"}
                  </>
                )}
              </Button>
            </div>
          </div>

          {feedback && (
            <p
              className={`mt-1.5 text-xs font-medium flex items-center gap-1.5 ${
                feedback.tipo === "ok" ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {feedback.tipo === "ok" ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              {feedback.texto}
            </p>
          )}
        </div>
      ) : (
        <div className="mb-3.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 flex items-center gap-2 text-xs text-amber-900">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="font-semibold">Solicitação de vínculo em análise</span>
          <HelpTip content="Seu pedido está na fila da administração. Assim que um administrador vincular seu cadastro de sócio, seus dados e mensalidades aparecerão automaticamente." />
        </div>
      )}

      {/* Popup automático avisando que a conta foi desvinculada / recusada */}
      <Dialog open={popupAberto} onOpenChange={setPopupAberto}>
        <DialogContent className="sm:max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5 text-rose-800">
              <Link2Off className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Conta Sem Vínculo Ativo</span>
              <HelpTip
                content={
                  <>
                    Enquanto estiver sem vínculo, você ainda pode atualizar seus dados em <strong>Meu Perfil</strong>, mas as informações de associado ficam indisponíveis. A cada nova recusa, o tempo de espera aumenta progressivamente.
                  </>
                }
              />
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-2 text-xs text-gray-700">
            <p className="leading-snug">
              Seu vínculo de sócio foi removido ou a solicitação não foi aprovada pela administração da ACAM.
            </p>
            {restante > 0 && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-900 font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  Novo envio em: {formatarContagemRegressiva(restante)}
                </span>
              </div>
            )}
          </div>

          {feedback && feedback.tipo === "erro" && (
            <p className="text-xs text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {feedback.texto}
            </p>
          )}

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7.5 text-xs"
              onClick={() => setPopupAberto(false)}
            >
              Entendi
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={enviando || restante > 0}
              onClick={solicitarNovamente}
              className="h-7.5 text-xs bg-brand text-white hover:bg-brand/85"
            >
              {restante > 0 ? (
                <>
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Aguarde {formatarContagemRegressiva(restante)}
                </>
              ) : (
                <>
                  <RefreshCw className={`w-3.5 h-3.5 mr-1 ${enviando ? "animate-spin" : ""}`} />
                  {enviando ? "Enviando..." : "Solicitar Novamente"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
