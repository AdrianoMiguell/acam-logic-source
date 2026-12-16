import { Gift } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { HelpTip } from "./ui/help-tip";
import { useEffect, useState } from "react";
import type { Parceiro } from "@/types/socio";
import api from "@/services/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Field, FieldGroup } from "./ui/field";

interface NovoBeneficioParceiroProps {
  parceiro: Parceiro;
  onBeneficioCriado: () => Promise<void> | void;
  onFeedback: (tipo: "sucesso" | "erro", texto: string) => void;
}

export function DialogNovoBeneficio({
  parceiro,
  onBeneficioCriado,
  onFeedback,
}: NovoBeneficioParceiroProps) {
  const [open, setOpen] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [descricaoBeneficio, setDescricaoBeneficio] = useState("");
  const [regrasBeneficio, setRegrasBeneficio] = useState("");

  useEffect(() => {
    if (!open) {
      setDescricaoBeneficio("");
      setRegrasBeneficio("");
    }
  }, [open]);

  const cadastrarBeneficio = async () => {
    if (!parceiro.id) return;
    setSalvando(true);
    try {
      await api.post("beneficios/", {
        parceiro: parceiro.id,
        descricao: descricaoBeneficio,
        regras: regrasBeneficio || null,
      });
      onFeedback("sucesso", "Benefício vinculado com sucesso!");
      setOpen(false); // <- fecha ao salvar com sucesso
      await onBeneficioCriado();
    } catch (error) {
      onFeedback("erro", "Erro ao adicionar benefício");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="xs" className="h-6.5 px-2 text-[11px] border-brand-light">
            <Gift className="w-3 h-3 text-forest" /> Benefício
          </Button>
        }
      />

      <DialogContent className="sm:max-w-sm bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1.5 text-ink">
            <Gift className="w-4 h-4 text-forest" />
            <span>Benefício · {parceiro.nome_empresa}</span>
            <HelpTip content={`Cadastre um novo desconto, vantagem ou condição especial oferecida por ${parceiro.nome_empresa} aos sócios.`} />
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            cadastrarBeneficio();
          }}
          className="space-y-2.5"
        >
          <FieldGroup className="gap-2.5">
            <Field className="gap-1">
              <Label className="text-xs font-semibold text-ink">
                Descrição do Benefício *
              </Label>
              <Input
                required
                placeholder="Ex: 20% de desconto em consultas"
                value={descricaoBeneficio}
                onChange={(e) => setDescricaoBeneficio(e.target.value)}
                className="h-7.5 text-xs"
              />
            </Field>
            <Field className="gap-1">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-semibold text-ink">
                  Regras / Condições
                </Label>
                <HelpTip content="Opcional. Ex: Válido mediante apresentação da carteirinha ou documento com foto." />
              </div>
              <Input
                placeholder="Ex: Válido com apresentação da carteirinha"
                value={regrasBeneficio}
                onChange={(e) => setRegrasBeneficio(e.target.value)}
                className="h-7.5 text-xs"
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" size="sm" className="h-7.5 text-xs">Cancelar</Button>} />
            <Button
              type="submit"
              size="sm"
              disabled={salvando}
              className="bg-forest text-white hover:bg-forest/80 h-7.5 text-xs font-semibold"
            >
              {salvando ? "Salvando..." : "Salvar Benefício"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
