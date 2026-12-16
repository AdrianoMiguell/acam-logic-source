export type StatusSolicitacao = "PENDENTE" | "APROVADO" | "RECUSADO";

export const OPCOES_CARGO_ASSOCIACAO = [
  "Sócio",
  "Administrador",
  "Diretor(a)",
  "Vice-Diretor(a)",
  "Presidente",
  "Vice-Presidente",
  "Secretário(a)",
  "Tesoureiro(a)",
  "Conselheiro(a)",
  "Coordenador(a)",
] as const;

export const VALOR_CARGO_OUTROS = "__OUTROS__";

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
