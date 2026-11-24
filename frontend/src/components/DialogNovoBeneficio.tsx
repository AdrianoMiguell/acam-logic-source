import { Gift } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Label } from "./ui/label";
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
          <Button variant="outline">
            <Gift className="w-4 h-4 text-forest" /> Benefício
          </Button>
        }
      />

      <DialogContent className="sm:max-w-sm bg-white p-6 gap-4">
        <DialogHeader>
          <DialogTitle>
            <span className="flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-forest" /> Adicionar Benefício
            </span>
          </DialogTitle>
          <DialogDescription>
            Vincular novo desconto ou benefício para {parceiro.nome_empresa}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            cadastrarBeneficio();
          }}
          className="space-y-3"
        >
          <FieldGroup>
            <Field>
              <Label className="text-xs font-semibold text-ink">
                Descrição do Benefício *
              </Label>
              <Input
                required
                placeholder="Ex: 20% de desconto em consultas"
                value={descricaoBeneficio}
                onChange={(e) => setDescricaoBeneficio(e.target.value)}
                className="h-8 text-sm"
              />
            </Field>
            <Field className="space-y-1">
              <Label className="text-xs font-semibold text-ink">
                Regras / Condições
              </Label>
              <Input
                placeholder="Ex: Válido mediante apresentação da carteirinha"
                value={regrasBeneficio}
                onChange={(e) => setRegrasBeneficio(e.target.value)}
                className="h-8 text-sm"
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancelar</Button>} />
            <Button
              type="submit"
              disabled={salvando}
              className="bg-forest text-white hover:bg-forest/80 h-8 text-xs font-semibold"
            >
              {salvando ? "Salvando..." : "Salvar Benefício"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
