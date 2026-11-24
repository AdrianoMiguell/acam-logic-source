import { createBrowserRouter } from 'react-router';
import { Dashboard } from './pages/admin/Dashboard';
import { ConfiguracoesPage } from './pages/admin/ConfiguracoesPage';
import Home from './Home';
import { Login } from './pages/Login';
import { Cadastro } from './pages/Cadastro';
import { PortalSocio } from './pages/portal/PortalSocio';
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
    path: '/portal',
    element: (
      <RotaProtegida>
        <PortalSocio />
      </RotaProtegida>
    ),
  },
  {
    path: '/dashboard',
    element: (
      <RotaProtegida apenasAdmin={true}>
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
