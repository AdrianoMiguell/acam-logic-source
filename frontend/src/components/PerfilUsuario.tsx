import type { ReactNode } from "react";
import type { UsuarioSistema } from "@/types/usuario";
import {
  calcularIdade,
  diasParaAniversario,
  enderecoEmLinha,
  formatarDataBR,
  iniciais,
  urlGoogleMaps,
} from "@/lib/formatters";
import {
  Cake,
  CalendarCheck,
  ExternalLink,
  IdCard,
  Mail,
  MapPin,
  Shield,
  User,
  Home as HomeIcon,
  Navigation,
  PartyPopper,
  Hash,
  Map as MapIcon,
} from "lucide-react";

type PerfilDados = Pick<
  UsuarioSistema,
  | "nome_completo" | "email" | "perfil" | "cpf" | "data_nascimento" | "cep" | "estado"
  | "cidade" | "bairro" | "rua" | "numero" | "complemento" | "date_joined"
> & { is_active?: boolean };

function Tile({
  icone: Icone, titulo, valor, destaque, cor = "brand",
}: {
  icone: React.ComponentType<{ className?: string }>;
  titulo: string; valor: ReactNode; destaque?: ReactNode;
  cor?: "brand" | "forest" | "gold";
}) {
  const cores = {
    brand: "bg-brand-light text-brand",
    forest: "bg-emerald-50 text-forest",
    gold: "bg-amber-50 text-gold",
  }[cor];
  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand-light bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${cores}`}>
        <Icone className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{titulo}</p>
        <p className="text-sm font-bold text-ink truncate">{valor}</p>
        {destaque && <p className="text-[11px] text-muted mt-0.5">{destaque}</p>}
      </div>
    </div>
  );
}

export function PerfilUsuario({ dados, compacto = false }: { dados: PerfilDados; compacto?: boolean }) {
  const idade = calcularIdade(dados.data_nascimento);
  const dias = diasParaAniversario(dados.data_nascimento);
  const temEndereco = Boolean(dados.rua || dados.bairro || dados.cep);
  const mapsUrl = urlGoogleMaps(dados);
  const ehAdmin = dados.perfil === "ADMIN";

  let aniversario: ReactNode = null;
  if (dias === 0) {
    aniversario = <span className="inline-flex items-center gap-1 text-gold font-semibold"><PartyPopper className="w-3 h-3" /> É hoje! Parabéns! 🎂</span>;
  } else if (dias !== null) {
    aniversario = <>Faltam <strong>{dias}</strong> {dias === 1 ? "dia" : "dias"} para o aniversário 🎈</>;
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho com avatar */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand via-brand to-brand/75 p-6 text-white shadow-md">
        <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 right-24 w-44 h-44 rounded-full bg-white/5" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-white/20 border-2 border-white/40 backdrop-blur-sm flex items-center justify-center text-3xl font-bold shadow-lg shrink-0">
            {iniciais(dados.nome_completo)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-bold leading-tight text-white truncate">{dados.nome_completo}</h2>
            <p className="flex items-center gap-1.5 text-sm text-white/80 mt-0.5 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" /> {dados.email}
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                {ehAdmin ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                {ehAdmin ? "Administrador" : "Sócio"}
              </span>
              {dados.is_active !== undefined && (
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${dados.is_active ? "bg-emerald-400/30" : "bg-amber-300/40"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${dados.is_active ? "bg-emerald-300" : "bg-amber-300"}`} />
                  {dados.is_active ? "Conta validada" : "Aguardando validação"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dados pessoais */}
      <div className={`grid gap-3 ${compacto ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        <Tile icone={IdCard} titulo="CPF" valor={dados.cpf || "Não informado"} />
        <Tile
          icone={Cake}
          titulo="Nascimento"
          valor={formatarDataBR(dados.data_nascimento)}
          destaque={idade !== null ? <>{idade} anos · {aniversario}</> : undefined}
          cor="gold"
        />
        <Tile
          icone={CalendarCheck}
          titulo="Membro desde"
          valor={formatarDataBR(dados.date_joined)}
          cor="forest"
        />
      </div>

      {/* Localização */}
      <div className="rounded-2xl border border-brand-light bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-brand-light bg-surface/50 px-5 py-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <MapPin className="w-4 h-4 text-brand" /> Localização
          </h3>
          <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            {dados.cidade || "Petrolina"} - {dados.estado || "PE"}
          </span>
        </div>

        {temEndereco ? (
          <div className="p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Tile icone={Navigation} titulo="Rua" valor={dados.rua || "—"} />
              <Tile icone={Hash} titulo="Número" valor={dados.numero || "S/N"} />
              <Tile icone={HomeIcon} titulo="Bairro" valor={dados.bairro || "—"} />
              <Tile icone={MapPin} titulo="CEP" valor={dados.cep || "—"} />
            </div>
            {dados.complemento && (
              <p className="rounded-lg bg-surface/60 border border-brand-light px-3 py-2 text-xs text-muted">
                <strong className="text-ink">Complemento:</strong> {dados.complemento}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl bg-gradient-to-r from-brand-light to-surface border border-brand-light p-4">
              <div className="w-12 h-12 rounded-xl bg-white shadow-xs flex items-center justify-center text-brand shrink-0">
                <MapIcon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-ink">Ver localização no mapa</p>
                <p className="text-xs text-muted truncate">{enderecoEmLinha(dados)}</p>
              </div>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand/85"
              >
                Abrir no Google Maps <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <p className="p-6 text-center text-sm text-muted">Endereço ainda não informado.</p>
        )}
      </div>
    </div>
  );
}
