import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react';
import api from '../services/api';
import type { ConfiguracaoItem, TemaOpcao } from '@/types/configuracao';

export const TEMAS_DISPONIVEIS: TemaOpcao[] = [
  {
    id: 'padrao',
    nome: 'Azul Institucional (Padrão ACAM)',
    descricao: 'Identidade visual clássica em azul marinho e tons neutros elegantes.',
    corPrimaria: '#1B4E8B',
    corSecundaria: '#2D6E3E',
    corDestaque: '#D4A017',
    printUrl: '', // Espaço para anexar print no futuro
  },
  {
    id: 'verde-esmeralda',
    nome: 'Verde Esmeralda (Agro & Natureza)',
    descricao: 'Inspirado na agricultura irrigada, sustentabilidade e campos da Agrovila Massangano.',
    corPrimaria: '#15803D',
    corSecundaria: '#166534',
    corDestaque: '#EAB308',
    printUrl: '',
  },
  {
    id: 'vinho-elegante',
    nome: 'Vinho Nobre & Terracota',
    descricao: 'Tons calorosos e nobres inspirados no entardecer e tradição comunitária.',
    corPrimaria: '#881337',
    corSecundaria: '#9F1239',
    corDestaque: '#F59E0B',
    printUrl: '',
  },
];

interface ConfigContextData {
  configuracoes: Record<string, string>;
  listaConfigs: ConfiguracaoItem[];
  temaAtual: string;
  temasDisponiveis: TemaOpcao[];
  carregando: boolean;
  mudarTema: (novoTema: string) => Promise<void>;
  salvarConfiguracao: (dados: {
    id?: number;
    chave: string;
    nome: string;
    valor: string;
    descricao?: string;
  }) => Promise<ConfiguracaoItem>;
  salvarConfiguracoesLote: (
    itens: { chave: string; nome: string; valor: string; descricao?: string }[]
  ) => Promise<ConfiguracaoItem[]>;
  removerConfiguracao: (id: number) => Promise<void>;
  recarregarConfigs: () => Promise<void>;
}

const ConfigContext = createContext<ConfigContextData>({} as ConfigContextData);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [listaConfigs, setListaConfigs] = useState<ConfiguracaoItem[]>([]);
  const [configuracoes, setConfiguracoes] = useState<Record<string, string>>({});
  const [temaAtual, setTemaAtual] = useState<string>(() => {
    return localStorage.getItem('@acam:tema') || 'padrao';
  });
  const [carregando, setCarregando] = useState<boolean>(true);

  // Aplica o tema diretamente nas tags HTML/Body para reatividade global instantânea
  const aplicarTemaNoDom = (tema: string) => {
    document.documentElement.setAttribute('data-theme', tema);
    document.body.setAttribute('data-theme', tema);
  };

  const recarregarConfigs = async () => {
    try {
      setCarregando(true);
      const [resLista, resMapa] = await Promise.all([
        api.get<ConfiguracaoItem[]>('configuracoes/'),
        api.get<Record<string, string>>('configuracoes/mapa/'),
      ]);

      setListaConfigs(resLista.data);
      setConfiguracoes(resMapa.data);

      if (resMapa.data.tema) {
        setTemaAtual(resMapa.data.tema);
        localStorage.setItem('@acam:tema', resMapa.data.tema);
        aplicarTemaNoDom(resMapa.data.tema);
      }
    } catch (err) {
      console.warn('Erro ao carregar configurações da API:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // Aplica tema inicial salvo em cache
    aplicarTemaNoDom(temaAtual);
    recarregarConfigs();
  }, []);

  const mudarTema = async (novoTema: string) => {
    setTemaAtual(novoTema);
    localStorage.setItem('@acam:tema', novoTema);
    aplicarTemaNoDom(novoTema);

    try {
      await api.post('configuracoes/chave/tema/', {
        valor: novoTema,
        nome: 'Tema do Sistema',
        descricao: 'Tema visual ativo da aplicação',
      });
      // Atualiza mapa local
      setConfiguracoes((prev) => ({ ...prev, tema: novoTema }));
    } catch (err) {
      console.warn('Não foi possível persistir tema na API (usuário pode não ser admin):', err);
    }
  };

  const salvarConfiguracao = async (dados: {
    id?: number;
    chave: string;
    nome: string;
    valor: string;
    descricao?: string;
  }): Promise<ConfiguracaoItem> => {
    let res;
    if (dados.id) {
      res = await api.put<ConfiguracaoItem>(`configuracoes/${dados.id}/`, dados);
    } else {
      res = await api.post<ConfiguracaoItem>(
        `configuracoes/chave/${encodeURIComponent(dados.chave)}/`,
        dados
      );
    }

    const itemSalvo = res.data;

    // Se mudou o tema por essa via genérica, aplica
    if (itemSalvo.chave === 'tema') {
      setTemaAtual(itemSalvo.valor);
      localStorage.setItem('@acam:tema', itemSalvo.valor);
      aplicarTemaNoDom(itemSalvo.valor);
    }

    await recarregarConfigs();
    return itemSalvo;
  };

  const salvarConfiguracoesLote = async (
    itens: { chave: string; nome: string; valor: string; descricao?: string }[]
  ): Promise<ConfiguracaoItem[]> => {
    const res = await api.post<ConfiguracaoItem[]>('configuracoes/lote/', { itens });
    await recarregarConfigs();
    return res.data;
  };

  const removerConfiguracao = async (id: number) => {
    await api.delete(`configuracoes/${id}/`);
    await recarregarConfigs();
  };

  return (
    <ConfigContext.Provider
      value={{
        configuracoes,
        listaConfigs,
        temaAtual,
        temasDisponiveis: TEMAS_DISPONIVEIS,
        carregando,
        mudarTema,
        salvarConfiguracao,
        salvarConfiguracoesLote,
        removerConfiguracao,
        recarregarConfigs,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}
