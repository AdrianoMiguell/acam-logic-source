import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { LogOut, User, IdCard } from 'lucide-react';
import { useNavigate } from 'react-router';

export function PortalSocio() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-[var(--code-bg)] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[var(--text-h)]">Portal do Sócio</h1>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Sair
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-[var(--accent)]" /> Seus dados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[var(--text)]">
            <p><strong className="text-[var(--text-h)]">Nome:</strong> {usuario?.first_name} {usuario?.last_name}</p>
            <p><strong className="text-[var(--text-h)]">Usuário:</strong> {usuario?.username}</p>
            <p><strong className="text-[var(--text-h)]">E-mail:</strong> {usuario?.email}</p>
            <p><strong className="text-[var(--text-h)]">Perfil:</strong>{' '}
              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-[var(--accent-bg)] text-[var(--accent)]">
                {usuario?.perfil === 'ADMIN' ? 'Administrador' : 'Sócio'}
              </span>
            </p>
          </CardContent>
        </Card>

        {usuario?.perfil === 'ADMIN' && (
          <Card>
            <CardContent className="pt-4">
              <Button onClick={() => navigate('/dashboard')} className="w-full">
                <IdCard className="w-4 h-4 mr-2" /> Ir para o Painel Administrativo
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
