import { createBrowserRouter } from 'react-router';
import { Dashboard } from './pages/admin/Dashboard';
import { ConfiguracoesPage } from './pages/admin/ConfiguracoesPage';
import Home from './Home';
import { Login } from './pages/Login';
import { Cadastro } from './pages/Cadastro';
import { EsqueciSenha, RedefinirSenha } from './pages/RecuperarSenha';
import { RotaProtegida } from './components/RotaProtegida';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Home />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/cadastro',
    element: <Cadastro />,
  },
  {
    path: '/esqueci-senha',
    element: <EsqueciSenha />,
  },
  {
    path: '/redefinir-senha',
    element: <RedefinirSenha />,
  },
  {
    path: '/dashboard',
    element: (
      <RotaProtegida>
        <Dashboard />
      </RotaProtegida>
    ),
  },
  {
    path: '/configuracoes',
    element: (
      <RotaProtegida apenasAdmin={true}>
        <ConfiguracoesPage />
      </RotaProtegida>
    ),
  },
]);
