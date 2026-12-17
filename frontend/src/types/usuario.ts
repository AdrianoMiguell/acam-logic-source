export type StatusSolicitacao = "PENDENTE" | "APROVADO" | "RECUSADO";

export const OPCOES_CARGO_ASSOCIACAO = [
  "Membro",
  "Presidente",
  "Vice-Presidente",
  "Diretor(a)",
  "Vice-Diretor(a)",
  "Secretário(a)",
  "Tesoureiro(a)",
  "Conselheiro(a)",
  "Coordenador(a)",
] as const;

export const VALOR_CARGO_OUTROS = "__OUTROS__";

const CARGOS_LEGADOS_GENERICOS = new Set([
  "",
  "Apenas Administrador",
  "Apenas Admin",
  "Administrador",
  "Sócio",
]);

/**
 * Unifica rótulos genéricos antigos ("Sócio", "Apenas Administrador", "Administrador")
 * para "Membro", preservando cargos específicos (Presidente, Diretor, Outros, etc.).
 */
export function normalizarCargoAssociacao(cargo?: string | null): string {
  const limpo = (cargo || "").trim();
  if (CARGOS_LEGADOS_GENERICOS.has(limpo)) {
    return "Membro";
  }
  return limpo;
}

export interface DadosPessoais {
  cpf?: string | null;
  telefone?: string;
  data_nascimento?: string | null;
  cep?: string;
  estado?: string;
  cidade?: string;
  bairro?: string;
  rua?: string;
  numero?: string;
  complemento?: string;
}

export interface UsuarioSistema extends DadosPessoais {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  nome_completo: string;
  perfil: "ADMIN" | "SOCIO";
  cargo_associacao?: string;
  is_active: boolean;
  is_staff?: boolean;
  socio?: number | null;
  socio_nome?: string | null;
  status_solicitacao?: StatusSolicitacao;
  recusas_count?: number;
  proxima_solicitacao_em?: string | null;
  segundos_para_reenvio?: number;
  date_joined?: string;
}

export interface UsuarioGerenciamentoUpdate {
  perfil?: "ADMIN" | "SOCIO";
  cargo_associacao?: string;
  is_active?: boolean;
  socio?: number | null;
  criar_socio_automatico?: boolean;
  cpf_socio?: string;
  telefone_socio?: string;
}
