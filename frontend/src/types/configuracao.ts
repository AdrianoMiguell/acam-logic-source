export interface ConfiguracaoItem {
  id: number;
  chave: string;
  nome: string;
  valor: string;
  descricao?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TemaOpcao {
  id: string;
  nome: string;
  descricao: string;
  corPrimaria: string;
  corSecundaria: string;
  corDestaque: string;
  printUrl?: string;
}
