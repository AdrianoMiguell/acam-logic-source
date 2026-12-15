export type StatusSolicitacao = "PENDENTE" | "APROVADO" | "RECUSADO";

export interface DadosPessoais {
  cpf?: string | null;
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
  is_active?: boolean;
  socio?: number | null;
  criar_socio_automatico?: boolean;
  cpf_socio?: string;
  telefone_socio?: string;
}
