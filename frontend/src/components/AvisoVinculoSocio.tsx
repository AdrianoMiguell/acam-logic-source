import { useEffect, useState } from "react";
import api from "@/services/api";
import { useAuth, type Usuario } from "@/contexts/AuthContext";
import { formatarContagemRegressiva } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50/90 p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-rose-100 text-rose-700 shrink-0">
                <Link2Off className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-rose-900">
                  Conta sem vínculo ativo de sócio
                </p>
                <p className="text-xs text-rose-800 leading-relaxed">
                  Sua conta foi desvinculada ou teve a solicitação recusada pela administração.
                  {restante > 0
                    ? ` Devido a remoções anteriores, aguarde ${formatarContagemRegressiva(restante)} para solicitar novamente.`
                    : " Você pode enviar uma nova solicitação de vínculo agora."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                disabled={enviando || restante > 0}
                onClick={solicitarNovamente}
                className="bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-60 text-xs font-semibold"
              >
                {restante > 0 ? (
                  <>
                    <Clock className="w-3.5 h-3.5 mr-1.5" />
                    Aguarde {formatarContagemRegressiva(restante)}
                  </>
                ) : (
                  <>
                    <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${enviando ? "animate-spin" : ""}`} />
                    {enviando ? "Enviando..." : "Solicitar Vínculo Novamente"}
                  </>
                )}
              </Button>
            </div>
          </div>

          {feedback && (
            <p
              className={`mt-2.5 text-xs font-medium flex items-center gap-1.5 ${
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
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 flex items-center gap-3 text-xs text-amber-900">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold">Solicitação de vínculo em análise:</span>{" "}
            seu pedido está na fila da administração. Assim que um administrador vincular seu cadastro de sócio, seus dados e mensalidades aparecerão automaticamente.
          </div>
        </div>
      )}

      {/* Popup automático avisando que a conta foi desvinculada / recusada */}
      <Dialog open={popupAberto} onOpenChange={setPopupAberto}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-800">
              <Link2Off className="w-5 h-5 text-rose-600" />
              Conta Desvinculada / Solicitação Não Aprovada
            </DialogTitle>
            <DialogDescription className="text-xs text-muted leading-relaxed pt-1">
              Identificamos que o seu vínculo de sócio foi removido ou sua solicitação não foi aprovada pela administração da ACAM.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-gray-100 bg-surface/60 p-3.5 space-y-2 text-xs text-gray-700">
            <p>
              • Enquanto estiver sem vínculo, você ainda pode atualizar seus dados em{" "}
              <strong>Meu Perfil</strong>, mas os dados de associado ficam indisponíveis.
            </p>
            {(usuario.recusas_count ?? 0) > 1 && (
              <p className="text-amber-800 font-medium">
                • Atenção: a cada nova recusa/remoção ({usuario.recusas_count}x até o momento), o tempo de espera para reenviar aumenta progressivamente.
              </p>
            )}
            {restante > 0 && (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900 font-semibold">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Liberado para novo envio em: {formatarContagemRegressiva(restante)}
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
              onClick={() => setPopupAberto(false)}
            >
              Entendi
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={enviando || restante > 0}
              onClick={solicitarNovamente}
              className="bg-brand text-white hover:bg-brand/85"
            >
              {restante > 0 ? (
                <>
                  <Clock className="w-3.5 h-3.5 mr-1.5" />
                  Aguarde {formatarContagemRegressiva(restante)}
                </>
              ) : (
                <>
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${enviando ? "animate-spin" : ""}`} />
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
