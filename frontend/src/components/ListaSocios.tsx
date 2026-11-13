import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import type { Socio } from "../types/socio";

/* =====================================================================
   ESTILOS (quando for separar: mova para ListaSocios.css e importe)
   ===================================================================== */
const estilos = `
.socios {
  --bg: #f4f5f2; --superficie: #fff; --texto: #1d2a2c; --texto-suave: #5d6b6e;
  --borda: #dde2de; --primaria: #1f5f66; --primaria-hover: #174a50;
  --ativo: #2e7d4f; --pendente: #a86a00; --inativo: #6b7478; --perigo: #b3261e;
  min-height: 100vh; background: var(--bg); color: var(--texto);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  padding: 32px clamp(16px, 4vw, 48px) 64px; max-width: 1280px; margin: 0 auto;
}
.socios *, .socios *::before, .socios *::after { box-sizing: border-box; }
.socios__cabecalho h1 { margin: 0 0 4px; font-size: 1.75rem; line-height: 1.2; }
.socios__cabecalho p { margin: 0; color: var(--texto-suave); }

.resumo { display: grid; grid-template-columns: repeat(4, 1fr); margin: 24px 0;
  background: var(--superficie); border: 1px solid var(--borda); border-radius: 10px; }
.resumo__item { padding: 16px 20px; border-left: 1px solid var(--borda); }
.resumo__item:first-child { border-left: 0; }
.resumo dt { font-size: .85rem; color: var(--texto-suave); margin: 0 0 4px; }
.resumo dd { margin: 0; font-size: 1.75rem; font-weight: 650; }
.resumo .ativo { color: var(--ativo); }
.resumo .pendente { color: var(--pendente); }
.resumo .inativo { color: var(--inativo); }

.socios__layout { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: start; }
.painel { background: var(--superficie); border: 1px solid var(--borda); border-radius: 10px; padding: 20px; }
.painel--form { position: sticky; top: 16px; }
.painel h2 { margin: 0 0 16px; font-size: 1.05rem; }
.painel__topo { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between;
  align-items: center; margin-bottom: 16px; }
.painel__topo h2 { margin: 0; }

.form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.field label { font-size: .85rem; color: var(--texto-suave); }
.socios input, .socios select { font: inherit; padding: 9px 10px; width: 100%;
  border: 1px solid var(--borda); border-radius: 6px; background: #fff; color: var(--texto); }
.socios input:focus-visible, .socios select:focus-visible, .socios button:focus-visible {
  outline: 2px solid var(--primaria); outline-offset: 1px; }
.busca { max-width: 280px; }

.btn { font: inherit; cursor: pointer; border-radius: 6px; border: 1px solid transparent; padding: 10px 14px; }
.btn--primary { background: var(--primaria); color: #fff; font-weight: 600; }
.btn--primary:hover:not(:disabled) { background: var(--primaria-hover); }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn--perigo { background: transparent; color: var(--perigo); border-color: var(--borda);
  padding: 6px 10px; font-size: .85rem; }
.btn--perigo:hover { background: #fdeceb; border-color: var(--perigo); }

.tabela-wrap { overflow-x: auto; }
.tabela { width: 100%; border-collapse: collapse; text-align: left; font-size: .92rem; }
.tabela th { font-weight: 600; font-size: .82rem; color: var(--texto-suave);
  padding: 8px 12px; border-bottom: 1px solid var(--borda); white-space: nowrap; }
.tabela td { padding: 12px; border-bottom: 1px solid var(--borda); vertical-align: middle; }
.tabela tbody tr:last-child td { border-bottom: 0; }
.tabela tbody tr:hover { background: #f8f9f7; }
.tabela__sub { display: block; color: var(--texto-suave); font-size: .82rem; }
.tabela__acoes { text-align: right; white-space: nowrap; }
.vazio { color: var(--texto-suave); padding: 24px 0; margin: 0; }

.badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: .8rem;
  font-weight: 600; background: #eceeed; color: var(--inativo); }
.badge--ativo { background: #e3f3ea; color: var(--ativo); }
.badge--pendente { background: #fbefd9; color: var(--pendente); }
.badge--inativo { background: #eceeed; color: var(--inativo); }

@media (max-width: 960px) {
  .socios__layout { grid-template-columns: 1fr; }
  .painel--form { position: static; }
  .resumo { grid-template-columns: repeat(2, 1fr); }
  .resumo__item:nth-child(3) { border-left: 0; }
  .resumo__item:nth-child(n+3) { border-top: 1px solid var(--borda); }
}
`;

/* =====================================================================
   UTILITÁRIO (utils/formatarData.ts)
   ===================================================================== */
function formatarData(dataStr?: string | null) {
  if (!dataStr) return "-";
  const partes = dataStr.split("T")[0].split("-");
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return dataStr;
}

/* =====================================================================
   COMPONENTE: StatusBadge
   ===================================================================== */
const ROTULOS: Record<string, string> = {
  ATIVO: "Ativo",
  INATIVO: "Inativo",
  PENDENTE: "Pendente",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge badge--${status.toLowerCase()}`}>
      {ROTULOS[status] ?? status}
    </span>
  );
}

/* =====================================================================
   COMPONENTE: SociosResumo (faixa com os totais)
   ===================================================================== */
function SociosResumo({ socios }: { socios: Socio[] }) {
  const contar = (s: string) => socios.filter((x) => x.status === s).length;

  return (
    <dl className="resumo">
      <div className="resumo__item">
        <dt>Total de sócios</dt>
        <dd>{socios.length}</dd>
      </div>
      <div className="resumo__item">
        <dt>Ativos</dt>
        <dd className="ativo">{contar("ATIVO")}</dd>
      </div>
      <div className="resumo__item">
        <dt>Pendentes</dt>
        <dd className="pendente">{contar("PENDENTE")}</dd>
      </div>
      <div className="resumo__item">
        <dt>Inativos</dt>
        <dd className="inativo">{contar("INATIVO")}</dd>
      </div>
    </dl>
  );
}

/* =====================================================================
   COMPONENTE: SocioForm (formulário de cadastro)
   ===================================================================== */
interface NovoSocio {
  nome: string;
  email: string;
  cpf: string;
  telefone: string | null;
  data_cadastro: string | null;
  status: string;
}

function SocioForm({ onSubmit }: { onSubmit: (socio: NovoSocio) => Promise<void> }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataCadastro, setDataCadastro] = useState("");
  const [status, setStatus] = useState("ATIVO");
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await onSubmit({
        nome,
        email,
        cpf,
        telefone: telefone.trim() !== "" ? telefone : null,
        data_cadastro: dataCadastro || null,
        status,
      });
      // só limpa se o envio deu certo
      setNome("");
      setEmail("");
      setCpf("");
      setTelefone("");
      setDataCadastro("");
      setStatus("ATIVO");
    } catch {
      // erro já é logado em criarSocio
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="nome">Nome completo</label>
        <input id="nome" type="text" value={nome} required
          onChange={(e) => setNome(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input id="email" type="email" value={email} required
          onChange={(e) => setEmail(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="cpf">CPF</label>
          <input id="cpf" type="text" placeholder="000.000.000-00" value={cpf} required
            onChange={(e) => setCpf(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="telefone">Telefone / WhatsApp</label>
          <input id="telefone" type="text" value={telefone}
            onChange={(e) => setTelefone(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="data">Data de cadastro</label>
          <input id="data" type="date" value={dataCadastro}
            onChange={(e) => setDataCadastro(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ATIVO">Ativo</option>
            <option value="INATIVO">Inativo</option>
            <option value="PENDENTE">Pendente</option>
          </select>
        </div>
      </div>

      <button type="submit" className="btn btn--primary" disabled={enviando}>
        {enviando ? "Salvando..." : "Cadastrar sócio"}
      </button>
    </form>
  );
}

/* =====================================================================
   COMPONENTE: SociosTable (tabela de listagem)
   ===================================================================== */
function SociosTable({
  socios,
  onDeletar,
}: {
  socios: Socio[];
  onDeletar: (id: number) => void;
}) {
  if (socios.length === 0) {
    return <p className="vazio">Nenhum sócio encontrado.</p>;
  }

  return (
    <div className="tabela-wrap">
      <table className="tabela">
        <thead>
          <tr>
            <th>Sócio</th>
            <th>CPF</th>
            <th>Telefone</th>
            <th>Cadastro</th>
            <th>Status</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {socios.map((socio) => (
            <tr key={socio.id}>
              <td>
                <strong>{socio.nome}</strong>
                <span className="tabela__sub">{socio.email}</span>
              </td>
              <td>{socio.cpf}</td>
              <td>{socio.telefone || "-"}</td>
              <td>{formatarData(socio.dataCadastro)}</td>
              <td><StatusBadge status={socio.status} /></td>
              <td className="tabela__acoes">
                {socio.id && (
                  <button
                    className="btn btn--perigo"
                    onClick={() => {
                      if (window.confirm(`Excluir ${socio.nome}?`)) onDeletar(socio.id!);
                    }}
                  >
                    Excluir
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* =====================================================================
   COMPONENTE PRINCIPAL: ListaSocios (estado + chamadas à API)
   ===================================================================== */
export function ListaSocios() {
  const [socios, setSocios] = useState<Socio[]>([]);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    carregarSocios();
  }, []);

  // 1. LISTAR (GET)
  const carregarSocios = async () => {
    try {
      const response = await api.get("socios/");
      setSocios(response.data);
    } catch (error) {
      console.error("Erro ao buscar sócios: ", error);
    }
  };

  // 2. CRIAR (POST)
  const criarSocio = async (novo: NovoSocio) => {
    try {
      await api.post("socios/", novo);
      await carregarSocios();
    } catch (error) {
      console.error("Erro ao cadastrar sócio:", error);
      throw error; // faz o formulário não limpar os campos
    }
  };

  // 3. EXCLUIR (DELETE)
  const deletarSocio = async (id: number) => {
    try {
      await api.delete(`socios/${id}/`);
      await carregarSocios();
    } catch (error) {
      console.error("Erro ao deletar sócio:", error);
    }
  };

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return socios;
    return socios.filter(
      (s) =>
        s.nome.toLowerCase().includes(termo) ||
        s.email.toLowerCase().includes(termo) ||
        s.cpf.includes(termo)
    );
  }, [socios, busca]);

  return (
    <>
      <style>{estilos}</style>

      <div className="socios">
        <header className="socios__cabecalho">
          <h1>Sócios</h1>
          <p>Cadastre, consulte e acompanhe os sócios da associação.</p>
        </header>

        <SociosResumo socios={socios} />

        <div className="socios__layout">
          <section className="painel painel--form">
            <h2>Novo sócio</h2>
            <SocioForm onSubmit={criarSocio} />
          </section>

          <section className="painel">
            <div className="painel__topo">
              <h2>Sócios cadastrados</h2>
              <input
                type="search"
                className="busca"
                placeholder="Buscar por nome, e-mail ou CPF"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <SociosTable socios={filtrados} onDeletar={deletarSocio} />
          </section>
        </div>
      </div>
    </>
  );
}