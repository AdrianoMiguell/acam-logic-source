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
  Phone,
  Award,
} from "lucide-react";

type PerfilDados = Pick<
  UsuarioSistema,
  | "nome_completo" | "email" | "perfil" | "cargo_associacao" | "cpf" | "telefone" | "data_nascimento" | "cep" | "estado"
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
    <div className="flex items-center gap-2.5 rounded-lg border border-brand-light bg-white px-3 py-2 shadow-xs">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cores}`}>
        <Icone className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">{titulo}</p>
        <p className="text-xs font-bold text-ink truncate leading-snug">{valor}</p>
        {destaque && <p className="text-[10.5px] text-muted leading-tight">{destaque}</p>}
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
    aniversario = <span className="inline-flex items-center gap-1 text-gold font-semibold"><PartyPopper className="w-3 h-3" /> É hoje! 🎂</span>;
  } else if (dias !== null) {
    aniversario = <>Faltam <strong>{dias}</strong> {dias === 1 ? "dia" : "dias"} 🎈</>;
  }

  return (
    <div className="space-y-3">
      {/* Cabeçalho com avatar */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-brand via-brand to-brand/75 px-4 py-3.5 text-white shadow-xs">
        <div className="absolute -top-12 -right-8 w-36 h-36 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/20 border border-white/40 backdrop-blur-sm flex items-center justify-center text-lg font-bold shadow-sm shrink-0">
            {iniciais(dados.nome_completo)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-tight text-white truncate">{dados.nome_completo}</h2>
            <p className="flex items-center gap-1 text-xs text-white/80 mt-0.5 truncate">
              <Mail className="w-3 h-3 shrink-0" /> {dados.email}
            </p>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-semibold">
                {ehAdmin ? <Shield className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                {ehAdmin ? "Administrador" : "Sócio"}
              </span>
              {dados.cargo_associacao && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/25 border border-white/25 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  <Award className="w-2.5 h-2.5" />
                  {dados.cargo_associacao}
                </span>
              )}
              {dados.is_active !== undefined && (
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${dados.is_active ? "bg-emerald-400/30" : "bg-amber-300/40"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${dados.is_active ? "bg-emerald-300" : "bg-amber-300"}`} />
                  {dados.is_active ? "Conta validada" : "Aguardando validação"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dados pessoais */}
      <div className={`grid gap-2.5 ${compacto ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
        <Tile icone={IdCard} titulo="CPF" valor={dados.cpf || "Não informado"} />
        <Tile icone={Phone} titulo="Telefone / WhatsApp" valor={dados.telefone || "Não informado"} cor="forest" />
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
          cor="brand"
        />
      </div>

      {/* Localização */}
      <div className="rounded-xl border border-brand-light bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-brand-light bg-surface/50 px-3.5 py-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <MapPin className="w-3.5 h-3.5 text-brand" /> Localização
          </h3>
          <span className="rounded-full bg-brand-light px-2 py-0.5 text-[10.5px] font-semibold text-brand">
            {dados.cidade || "Petrolina"} - {dados.estado || "PE"}
          </span>
        </div>

        {temEndereco ? (
          <div className="p-3 space-y-2.5">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <Tile icone={Navigation} titulo="Rua" valor={dados.rua || "—"} />
              <Tile icone={Hash} titulo="Número" valor={dados.numero || "S/N"} />
              <Tile icone={HomeIcon} titulo="Bairro" valor={dados.bairro || "—"} />
              <Tile icone={MapPin} titulo="CEP" valor={dados.cep || "—"} />
            </div>
            {dados.complemento && (
              <p className="rounded-lg bg-surface/60 border border-brand-light px-2.5 py-1.5 text-xs text-muted">
                <strong className="text-ink">Complemento:</strong> {dados.complemento}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-lg bg-gradient-to-r from-brand-light to-surface border border-brand-light px-3 py-2">
              <div className="w-8 h-8 rounded-lg bg-white shadow-xs flex items-center justify-center text-brand shrink-0">
                <MapIcon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-ink">Ver localização no mapa</p>
                <p className="text-[11px] text-muted truncate">{enderecoEmLinha(dados)}</p>
              </div>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-md bg-brand px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:bg-brand/85 shrink-0"
              >
                Google Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ) : (
          <p className="p-4 text-center text-xs text-muted">Endereço ainda não informado.</p>
        )}
      </div>
    </div>
  );
}
