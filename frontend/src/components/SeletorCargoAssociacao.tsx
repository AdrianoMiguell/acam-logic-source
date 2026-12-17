import { useState } from "react";
import {
  OPCOES_CARGO_ASSOCIACAO,
  VALOR_CARGO_OUTROS,
  normalizarCargoAssociacao,
} from "@/types/usuario";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HelpTip } from "@/components/ui/help-tip";

interface SeletorCargoAssociacaoProps {
  id?: string;
  valor: string;
  onChange: (novoCargo: string) => void;
  disabled?: boolean;
  label?: string;
  ajuda?: string;
}

function ehCargoPadrao(cargo: string): boolean {
  return (OPCOES_CARGO_ASSOCIACAO as readonly string[]).includes(cargo);
}

export function SeletorCargoAssociacao({
  id = "cargo-associacao",
  valor,
  onChange,
  disabled = false,
  label = "Status / Função na Associação",
  ajuda,
}: SeletorCargoAssociacaoProps) {
  const valorNormalizado = valor ? normalizarCargoAssociacao(valor) : "Membro";
  const inicialOutros = Boolean(valor && !ehCargoPadrao(valorNormalizado));
  const [modoOutros, setModoOutros] = useState<boolean>(inicialOutros);
  const [textoOutros, setTextoOutros] = useState<string>(inicialOutros ? valorNormalizado : "");

  const usarOutros = modoOutros || Boolean(valor && !ehCargoPadrao(valorNormalizado));
  const valorSelect = usarOutros
    ? VALOR_CARGO_OUTROS
    : ehCargoPadrao(valorNormalizado)
      ? valorNormalizado
      : "Membro";

  const handleSelectChange = (selecionado: string) => {
    if (selecionado === VALOR_CARGO_OUTROS) {
      setModoOutros(true);
      onChange(textoOutros);
    } else {
      setModoOutros(false);
      onChange(selecionado);
    }
  };

  const handleTextoChange = (texto: string) => {
    setTextoOutros(texto);
    setModoOutros(true);
    onChange(texto);
  };

  return (
    <div className="space-y-1.5">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <Label htmlFor={id} className="text-xs font-semibold text-ink">
            {label}
          </Label>
          {ajuda && <HelpTip content={ajuda} label={`Ajuda sobre ${label}`} />}
        </div>
        <select
          id={id}
          name="cargo_associacao_opcao"
          value={valorSelect}
          disabled={disabled}
          onChange={(e) => handleSelectChange(e.target.value)}
          className="w-full h-8 rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-60"
        >
          {OPCOES_CARGO_ASSOCIACAO.map((opcao) => (
            <option key={opcao} value={opcao}>
              {opcao}
            </option>
          ))}
          <option value={VALOR_CARGO_OUTROS}>Outros (informar função...)</option>
        </select>
      </div>

      {usarOutros && (
        <div className="space-y-1 rounded-lg border border-brand-light bg-surface/60 p-2">
          <Label htmlFor={`${id}-outros`} className="text-xs font-semibold text-ink">
            Papel ou responsabilidade na associação *
          </Label>
          <Input
            id={`${id}-outros`}
            name="cargo_associacao_personalizado"
            placeholder="Ex: Responsável por eventos, Coordenador de esportes..."
            value={usarOutros && !modoOutros ? valorNormalizado : textoOutros}
            disabled={disabled}
            required
            maxLength={120}
            onChange={(e) => handleTextoChange(e.target.value)}
            className="h-7.5 bg-white text-xs"
          />
        </div>
      )}
    </div>
  );
}
