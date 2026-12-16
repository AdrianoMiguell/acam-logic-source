export interface Socio {
  id?: number;
  nome: string;
  cpf: string;
  email?: string | null;
  telefone?: string | null;
  data_nascimento?: string | null;
  cep?: string;
  estado?: string;
  cidade?: string;
  bairro?: string;
  rua?: string;
  numero?: string;
  complemento?: string;
  data_cadastro?: string | null;
  status: "ATIVO" | "INATIVO" | "PENDENTE" | string;
  usuario_vinculado_id?: number | null;
  usuario_vinculado_nome?: string | null;
  usuario_vinculado_cargo?: string | null;
}

export interface Beneficio {
  id?: number;
  parceiro?: number;
  descricao: string;
  regras?: string | null;
}

export interface Parceiro {
  id?: number;
  nome_empresa: string;
  ramo_atividade: string;
  telefone: string;
  beneficios?: Beneficio[];
}

export interface Mensalidade {
  id?: number;
  socio: number;
  socio_nome?: string;
  mes_referencia: string;
  valor: string | number;
  status_pagamento: "PENDENTE" | "PAGO" | "ATRASADO";
  data_pagamento?: string | null;
}

export interface DashboardMetricas {
  socios_indicadores?: {
    total: number;
    ativos: number;
    inativos: number;
  };
  sobre?: {
    nome: string;
    missao?: string;
    localizacao: string;
    total_parceiros_medicos: number;
  };
  metricas_comunidade?: {
    novos_socios_este_mes: number;
    taxa_adesao_ativa_percentual: number;
  };
  meu_resumo?: {
    vinculado: boolean;
    socio_status: string | null;
    mensalidades_pagas: number;
    mensalidades_pendentes: number;
    total_beneficios: number;
    status_solicitacao?: "PENDENTE" | "APROVADO" | "RECUSADO";
    recusas_count?: number;
    segundos_para_reenvio?: number;
    proxima_solicitacao_em?: string | null;
  };
}
