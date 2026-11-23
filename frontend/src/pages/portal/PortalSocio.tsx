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
    <div className="min-h-screen bg-surface px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-ink">Portal do Sócio</h1>
          <Button variant="outline" size="sm" onClick={handleLogout} className="border-brand text-brand hover:bg-brand-light">
            <LogOut className="w-4 h-4 mr-2" /> Sair
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-ink">
              <User className="w-5 h-5 text-brand" /> Seus dados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted">
            <p><strong className="text-ink">Nome:</strong> {usuario?.first_name} {usuario?.last_name}</p>
            <p><strong className="text-ink">Usuário:</strong> {usuario?.username}</p>
            <p><strong className="text-ink">E-mail:</strong> {usuario?.email}</p>
            <p><strong className="text-ink">Perfil:</strong>{' '}
              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-brand-light text-brand">
                {usuario?.perfil === 'ADMIN' ? 'Administrador' : 'Sócio'}
              </span>
            </p>
          </CardContent>
        </Card>

        {usuario?.perfil === 'ADMIN' && (
          <Card>
            <CardContent className="pt-4">
              <Button onClick={() => navigate('/dashboard')} className="w-full bg-brand text-white hover:bg-brand/80">
                <IdCard className="w-4 h-4 mr-2" /> Ir para o Painel Administrativo
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
