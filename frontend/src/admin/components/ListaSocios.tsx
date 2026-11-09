import React, { useEffect, useState } from "react";
import api from "../../services/api";
import type { Socio } from "../../types/socio";

export function ListaSocios() {
  const [socios, setSocios] = useState<Socio[]>([]);
  const [nome, setNome] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [cpf, setCpf] = useState<string>("");
  const [telefone, setTelefone] = useState<string>("");
  const [dataCadastro, setDataCadastro] = useState<string>("");
  const [status, setStatus] = useState<string>("ATIVO");

  useEffect(() => {
    carregarSocios();
  }, []);

  // 1. LISTAR (GET): Buscar dados do Django
  const carregarSocios = async () => {
    try {
      const response = await api.get("socios/");
      setSocios(response.data);
    } catch (error) {
      console.error("Erro ao buscar sócios: ", error);
    }
  };

  // 2. CRIAR (POST): Enviar novos dados para o Django
  const enviarSocio = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const novoSocio = {
        nome,
        email,
        cpf,
        telefone: telefone.trim() !== "" ? telefone : null,
        data_cadastro: dataCadastro ? dataCadastro : null,
        status,
      };

      await api.post("socios/", novoSocio);
      setNome("");
      setEmail("");
      setCpf("");
      setTelefone("");
      setDataCadastro("");
      setStatus("ATIVO");

      carregarSocios();
    } catch (error) {
      console.error("Erro ao cadastrar sócio:", error);
    }
  };

  // 3. EXCLUIR (DELETE): Deletar um registro pelo ID
  const deletarSocio = async (id: number) => {
    try {
      await api.delete(`socios/${id}/`);
      carregarSocios();
    } catch (error) {
      console.error("Erro ao deletar sócio:", error);
    }
  };

  // Função auxiliar opcional para formatar a data vinda do Django (YYYY-MM-DD -> DD/MM/YYYY)
  const formatarData = (dataStr?: string) => {
    if (!dataStr) return "-";
    // Se a data vier no formato "2026-11-08", convertemos para exibição amigável
    const partes = dataStr.split("T")[0].split("-");
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return dataStr;
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Gerenciamento de Sócios</h2>

      <form onSubmit={enviarSocio} style={{ marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="Nome do sócio"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          style={{ marginRight: "10px", padding: "5px" }}
        />

        <input
          type="email"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: "8px" }}
        />

        <input
          type="text"
          placeholder="CPF (ex: 000.000.000-00)"
          value={cpf}
          onChange={(e) => setCpf(e.target.value)}
          required
          style={{ padding: "8px" }}
        />

        <input
          type="text"
          placeholder="Telefone / WhatsApp"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          style={{ padding: "8px" }}
        />

        <div>
          <label
            style={{ fontSize: "12px", display: "block", marginBottom: "3px" }}
          >
            Data de Cadastro:
          </label>
          <input
            type="date"
            value={dataCadastro}
            onChange={(e) => setDataCadastro(e.target.value)}
            style={{ padding: "8px", width: "100%" }}
          />
        </div>

        <div>
          <label
            style={{ fontSize: "12px", display: "block", marginBottom: "3px" }}
          >
            Status:
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{ padding: "8px", width: "100%" }}
          >
            <option value="ATIVO">Ativo</option>
            <option value="INATIVO">Inativo</option>
            <option value="PENDENTE">Pendente</option>
          </select>
        </div>

        <button
          type="submit"
          style={{
            padding: "10px",
            background: "#007bff",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          Cadastrar Sócio
        </button>
      </form>

      <table
        border={1}
        cellPadding={8}
        style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}
      >
        <thead>
          <tr style={{ background: "#f2f2f2" }}>
            <th>ID</th>
            <th>Nome</th>
            <th>E-mail</th>
            <th>CPF</th>
            <th>Telefone</th>
            <th>Data Cadastro</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {socios.map((socio) => (
            <tr key={socio.id}>
              <td>{socio.id}</td>
              <td>{socio.nome}</td>
              <td>{socio.email}</td>
              <td>{socio.cpf}</td>
              <td>{socio.telefone || "-"}</td>
              <td>{formatarData(socio.dataCadastro)}</td>
              <td>{socio.status}</td>
              <td>
                {socio.id && (
                  <button
                    onClick={() => deletarSocio(socio.id!)}
                    style={{ color: "red", cursor: "pointer" }}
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
