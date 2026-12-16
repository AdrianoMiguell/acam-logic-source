export const CIDADE_PADRAO = "Petrolina";
export const ESTADO_PADRAO = "PE";

export function mascararCpf(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function mascararCep(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.replace(/^(\d{5})(\d)/, "$1-$2");
}

export function mascararTelefone(valor: string): string {
  let d = valor.replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) {
    d = d.slice(2);
  }
  d = d.slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Retorna apenas a parte "YYYY-MM-DD" -> Date local (sem deslocamento de fuso). */
function parseData(iso?: string | null): Date | null {
  if (!iso) return null;
  const [a, m, d] = iso.split("T")[0].split("-").map(Number);
  if (!a || !m || !d) return null;
  return new Date(a, m - 1, d);
}

export function formatarDataBR(iso?: string | null): string {
  const dt = parseData(iso);
  if (!dt) return "—";
  return dt.toLocaleDateString("pt-BR");
}

export function calcularIdade(iso?: string | null): number | null {
  const nasc = parseData(iso);
  if (!nasc) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const fezAniversario =
    hoje.getMonth() > nasc.getMonth() ||
    (hoje.getMonth() === nasc.getMonth() && hoje.getDate() >= nasc.getDate());
  if (!fezAniversario) idade--;
  return idade;
}

/** Dias até o próximo aniversário (0 = hoje). */
export function diasParaAniversario(iso?: string | null): number | null {
  const nasc = parseData(iso);
  if (!nasc) return null;
  const hoje = new Date();
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  let prox = new Date(hoje.getFullYear(), nasc.getMonth(), nasc.getDate());
  if (prox < base) prox = new Date(hoje.getFullYear() + 1, nasc.getMonth(), nasc.getDate());
  return Math.round((prox.getTime() - base.getTime()) / 86400000);
}

export function iniciais(nome?: string | null): string {
  const partes = (nome || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0][0].toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

export interface Endereco {
  rua?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
}

export function enderecoEmLinha(e: Endereco): string {
  const ruaNumero = [e.rua, e.numero].filter(Boolean).join(", ");
  const cidadeUf = [e.cidade, e.estado].filter(Boolean).join(" - ");
  return [ruaNumero, e.bairro, cidadeUf, e.cep].filter(Boolean).join(", ");
}

export function urlGoogleMaps(e: Endereco): string {
  const consulta = enderecoEmLinha({ ...e, complemento: undefined }) + ", Brasil";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

export function formatarContagemRegressiva(segundos: number): string {
  if (segundos <= 0) return "0s";
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = segundos % 60;
  if (h > 0) {
    return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }
  if (m > 0) {
    return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }
  return `${s}s`;
}
