export interface UsuarioSistema {
  id: number;
  username: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  perfil: "ADMIN" | "SOCIO";
  is_active: boolean;
  is_staff?: boolean;
  socio?: number | null;
  date_joined?: string;
}
