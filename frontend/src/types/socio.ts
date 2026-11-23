export interface Socio {
  id?: number;
  nome: string;
  cpf: string;
  email?: string | null;
  telefone?: string | null;
  data_cadastro?: string | null;
  status: "ATIVO" | "INATIVO" | "PENDENTE" | string;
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
}
