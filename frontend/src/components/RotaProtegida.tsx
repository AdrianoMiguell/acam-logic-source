import { Navigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  children: React.ReactNode;
  apenasAdmin?: boolean;
}

export function RotaProtegida({ children, apenasAdmin = false }: Props) {
  const { isAuthenticated, isLoading, usuario } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[var(--accent)] border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (apenasAdmin && usuario?.perfil !== 'ADMIN') return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}
