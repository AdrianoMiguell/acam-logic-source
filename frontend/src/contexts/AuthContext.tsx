import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';
import type { DadosPessoais, StatusSolicitacao } from '../types/usuario';

export interface Usuario extends DadosPessoais {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  nome_completo: string;
  perfil: 'ADMIN' | 'SOCIO';
  cargo_associacao?: string;
  socio_id: number | null;
  socio_nome?: string | null;
  status_solicitacao?: StatusSolicitacao;
  recusas_count?: number;
  proxima_solicitacao_em?: string | null;
  segundos_para_reenvio?: number;
  date_joined?: string;
}

interface AuthContextData {
  usuario: Usuario | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  atualizarUsuario: (dados: Usuario) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('@acam:token');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      api.get('auth/me/')
        .then(res => setUsuario(res.data))
        .catch(() => {
          localStorage.removeItem('@acam:token');
          localStorage.removeItem('@acam:refresh');
          delete api.defaults.headers.common['Authorization'];
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post('auth/login/', { email, password });
    localStorage.setItem('@acam:token', data.access);
    localStorage.setItem('@acam:refresh', data.refresh);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.access}`;
    const me = await api.get('auth/me/');
    setUsuario(me.data);
  }

  function logout() {
    setUsuario(null);
    localStorage.removeItem('@acam:token');
    localStorage.removeItem('@acam:refresh');
    delete api.defaults.headers.common['Authorization'];
  }

  return (
    <AuthContext.Provider value={{ usuario, isLoading, login, logout, atualizarUsuario: setUsuario, isAuthenticated: !!usuario }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
