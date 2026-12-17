import { useState, useMemo, useEffect } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { useConfig } from "@/contexts/ConfigContext";
import type { ConfiguracaoItem } from "@/types/configuracao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTip } from "@/components/ui/help-tip";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Palette,
  Sliders,
  Plus,
  Search,
  Check,
  Edit2,
  Trash2,
  RefreshCw,
  Copy,
  Info,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Mail,
  Send,
  Bell,
  Phone,
  MapPin,
  Save,
} from "lucide-react";

export function GestaoConfiguracoes() {
  const {
    configuracoes,
    listaConfigs,
    temaAtual,
    temasDisponiveis,
    mudarTema,
    salvarConfiguracao,
    salvarConfiguracoesLote,
    removerConfiguracao,
    recarregarConfigs,
    carregando,
  } = useConfig();
  const { usuario } = useAuth();

  // Estados locais
  const [abaAtiva, setAbaAtiva] = useState<"temas" | "contato" | "notificacoes" | "chaves">("temas");
  const [contatoEmail, setContatoEmail] = useState(configuracoes.contato_email ?? "");
  const [contatoTelefone, setContatoTelefone] = useState(configuracoes.contato_telefone ?? "");
  const [contatoEndereco, setContatoEndereco] = useState(configuracoes.contato_endereco ?? "");
  const [salvandoContato, setSalvandoContato] = useState(false);

  useEffect(() => {
    setContatoEmail(configuracoes.contato_email ?? "");
    setContatoTelefone(configuracoes.contato_telefone ?? "");
    setContatoEndereco(configuracoes.contato_endereco ?? "");
  }, [
    configuracoes.contato_email,
    configuracoes.contato_telefone,
    configuracoes.contato_endereco,
  ]);
  const [emailTeste, setEmailTeste] = useState(usuario?.email || "");
  const [enviandoTeste, setEnviandoTeste] = useState(false);
  const [busca, setBusca] = useState("");
  const [feedback, setFeedback] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);
  const [copiadoChave, setCopiadoChave] = useState<string | null>(null);

  // Modal de Adicionar / Editar Config
  const [modalAberto, setModalAberto] = useState(false);
  const [configEmEdicao, setConfigEmEdicao] = useState<ConfiguracaoItem | null>(null);
  const [formChave, setFormChave] = useState("");
  const [formNome, setFormNome] = useState("");
  const [formValor, setFormValor] = useState("");
  const [formDescricao, setFormDescricao] = useState("");
  const [salvando, setSalvando] = useState(false);

  const mostrarFeedback = (tipo: "sucesso" | "erro", texto: string) => {
    setFeedback({ tipo, texto });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleAbrirCriar = () => {
    setConfigEmEdicao(null);
    setFormChave("");
    setFormNome("");
    setFormValor("");
    setFormDescricao("");
    setModalAberto(true);
  };

  const handleAbrirEditar = (item: ConfiguracaoItem) => {
    setConfigEmEdicao(item);
    setFormChave(item.chave);
    setFormNome(item.nome || "");
    setFormValor(item.valor);
    setFormDescricao(item.descricao || "");
    setModalAberto(true);
  };

  const handleSalvarConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const chaveLimpa = formChave.trim().toLowerCase().replace(/\s+/g, "_");
    if (!chaveLimpa) {
      mostrarFeedback("erro", "A chave da configuração é obrigatória.");
      return;
    }
    const aceitaVazio = chaveLimpa.startsWith("contato_");
    if (!aceitaVazio && (formValor === undefined || formValor === null || formValor === "")) {
      mostrarFeedback("erro", "O valor da configuração não pode estar vazio.");
      return;
    }

    setSalvando(true);
    try {
      await salvarConfiguracao({
        id: configEmEdicao?.id,
        chave: chaveLimpa,
        nome: formNome.trim() || chaveLimpa,
        valor: formValor ?? "",
        descricao: formDescricao.trim(),
      });
      mostrarFeedback(
        "sucesso",
        configEmEdicao
          ? `Configuração '${formChave}' atualizada com sucesso!`
          : `Configuração '${formChave}' criada com sucesso!`
      );
      setModalAberto(false);
    } catch {
      mostrarFeedback("erro", "Erro ao salvar configuração no servidor.");
    } finally {
      setSalvando(false);
    }
  };

  const handleRemoverConfig = async (item: ConfiguracaoItem) => {
    if (item.chave === "tema") {
      alert("A configuração 'tema' é essencial para a interface e não pode ser apagada.");
      return;
    }

    const confirma = window.confirm(
      `Deseja realmente excluir a configuração '${item.chave}'?`
    );
    if (!confirma) return;

    try {
      await removerConfiguracao(item.id);
      mostrarFeedback("sucesso", `Configuração '${item.chave}' removida.`);
    } catch {
      mostrarFeedback("erro", "Erro ao excluir configuração.");
    }
  };

  const handleCopiarChave = (chave: string) => {
    navigator.clipboard.writeText(chave);
    setCopiadoChave(chave);
    setTimeout(() => setCopiadoChave(null), 2000);
  };

  const configBoolAtiva = (chave: string, padrao = true) => {
    const val = configuracoes[chave];
    if (val === undefined) return padrao;
    return ["true", "1", "sim", "yes", "ativo"].includes(val.trim().toLowerCase());
  };

  const alternarNotificacao = async (chave: string, nome: string, descricao: string) => {
    const novoValor = configBoolAtiva(chave, true) ? "false" : "true";
    try {
      await salvarConfiguracao({ chave, nome, valor: novoValor, descricao });
      mostrarFeedback(
        "sucesso",
        `${nome}: ${novoValor === "true" ? "ativado" : "desativado"}.`
      );
    } catch {
      mostrarFeedback("erro", "Não foi possível atualizar a configuração de notificação.");
    }
  };

  const salvarDadosContato = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoContato(true);
    try {
      await salvarConfiguracoesLote([
        {
          chave: "contato_email",
          valor: contatoEmail.trim(),
          nome: "E-mail de Contato (Home)",
          descricao: "E-mail institucional exibido na seção de contato da página inicial.",
        },
        {
          chave: "contato_telefone",
          valor: contatoTelefone.trim(),
          nome: "Telefone / WhatsApp de Contato (Home)",
          descricao: "Telefone ou WhatsApp institucional exibido na página inicial.",
        },
        {
          chave: "contato_endereco",
          valor: contatoEndereco.trim(),
          nome: "Endereço de Contato (Home)",
          descricao: "Endereço físico da associação exibido na página inicial.",
        },
      ]);
      mostrarFeedback("sucesso", "Dados de contato da página inicial salvos com sucesso!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Não foi possível salvar os dados de contato.";
      mostrarFeedback("erro", msg);
    } finally {
      setSalvandoContato(false);
    }
  };

  const dispararEmailTeste = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviandoTeste(true);
    try {
      const { data } = await api.post<{ detail: string }>("auth/email/testar/", {
        email: emailTeste,
      });
      mostrarFeedback("sucesso", data.detail || "E-mail de teste enviado!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Falha ao disparar e-mail de teste.";
      mostrarFeedback("erro", msg);
    } finally {
      setEnviandoTeste(false);
    }
  };

  const configsFiltradas = useMemo(() => {
    if (!busca.trim()) return listaConfigs;
    const termo = busca.toLowerCase();
    return listaConfigs.filter(
      (c) =>
        c.chave.toLowerCase().includes(termo) ||
        c.nome.toLowerCase().includes(termo) ||
        c.valor.toLowerCase().includes(termo) ||
        (c.descricao && c.descricao.toLowerCase().includes(termo))
    );
  }, [listaConfigs, busca]);

  return (
    <div className="space-y-3.5">
      {/* Alerta de Feedback */}
      {feedback && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold animate-in fade-in transition-all ${
            feedback.tipo === "sucesso"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.tipo === "sucesso" ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Topo: Navegação por Abas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-gray-200/60">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-bold text-ink">Painel de Configurações</h2>
          <HelpTip content="Gerencie o tema visual da plataforma, alertas por e-mail e parâmetros personalizados em chave-valor." />
        </div>

        <div className="flex items-center gap-1 bg-surface/70 p-0.5 rounded-lg border border-gray-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAbaAtiva("temas")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              abaAtiva === "temas"
                ? "bg-white text-brand shadow-xs"
                : "text-muted hover:text-ink hover:bg-white/50"
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Temas Visuais</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("contato")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              abaAtiva === "contato"
                ? "bg-white text-brand shadow-xs"
                : "text-muted hover:text-ink hover:bg-white/50"
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Contato (Home)</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("notificacoes")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              abaAtiva === "notificacoes"
                ? "bg-white text-brand shadow-xs"
                : "text-muted hover:text-ink hover:bg-white/50"
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>E-mails & Alertas</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("chaves")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              abaAtiva === "chaves"
                ? "bg-white text-brand shadow-xs"
                : "text-muted hover:text-ink hover:bg-white/50"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Chave-Valor ({listaConfigs.length})</span>
          </button>
        </div>
      </div>

      {/* ABA: CONTATO PÚBLICO DA HOME */}
      {abaAtiva === "contato" && (
        <Card className="py-0 gap-0 border-gray-200/80 bg-white shadow-xs max-w-2xl">
          <CardHeader className="px-4 py-2.5 border-b border-gray-100">
            <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-brand" />
              <span>Canais de Contato da Página Inicial</span>
              <HelpTip content="Estes dados aparecem publicamente na seção 'Fale Conosco' da Home. Deixe em branco qualquer campo que não deseje exibir." />
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 py-3">
            <form onSubmit={salvarDadosContato} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="cfg-contato-email" className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-brand" /> E-mail Institucional
                  </Label>
                  <Input
                    id="cfg-contato-email"
                    type="email"
                    placeholder="Ex: contato@acam.org.br"
                    value={contatoEmail}
                    onChange={(e) => setContatoEmail(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cfg-contato-tel" className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-forest" /> Telefone / WhatsApp
                  </Label>
                  <Input
                    id="cfg-contato-tel"
                    type="tel"
                    placeholder="Ex: (87) 98888-0000"
                    value={contatoTelefone}
                    onChange={(e) => setContatoTelefone(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="cfg-contato-end" className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand" /> Endereço Físico
                </Label>
                <Input
                  id="cfg-contato-end"
                  placeholder="Ex: Rua Principal, S/N — Agrovila Massangano, Petrolina - PE"
                  value={contatoEndereco}
                  onChange={(e) => setContatoEndereco(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  size="sm"
                  disabled={salvandoContato}
                  className="h-8 text-xs font-semibold bg-brand text-white hover:bg-brand/85"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {salvandoContato ? "Salvando..." : "Salvar Contato da Home"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ABA: NOTIFICAÇÕES POR E-MAIL & TESTE */}
      {abaAtiva === "notificacoes" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <Card className="py-0 gap-0 border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="px-4 py-2.5 border-b border-gray-100">
              <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-brand" />
                <span>Disparos Automáticos de E-mail</span>
                <HelpTip content="Escolha quando o sistema deve enviar avisos automáticos por e-mail sobre novas contas e validações." />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-surface/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-xs font-semibold text-ink">
                    Avisar administradores sobre novas contas
                  </p>
                  <HelpTip content="Envia um e-mail imediato a todos os administradores quando alguém se cadastra e aguarda validação ou vínculo." />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    alternarNotificacao(
                      "notificar_admin_novo_cadastro",
                      "Notificar Admins por E-mail em Novos Cadastros",
                      "Envia um e-mail automático para os administradores sempre que uma nova conta se cadastra."
                    )
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    configBoolAtiva("notificar_admin_novo_cadastro", true)
                      ? "bg-emerald-600"
                      : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                      configBoolAtiva("notificar_admin_novo_cadastro", true)
                        ? "translate-x-4"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-surface/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-xs font-semibold text-ink">
                    Avisar usuário no cadastro e na aprovação
                  </p>
                  <HelpTip content="Confirma ao usuário que o cadastro foi recebido (em análise) e avisa assim que a conta for validada." />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    alternarNotificacao(
                      "notificar_usuario_cadastro",
                      "Notificar Usuário por E-mail (Cadastro e Validação)",
                      "Envia e-mail ao usuário confirmando o cadastro e avisando quando a conta é aprovada."
                    )
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    configBoolAtiva("notificar_usuario_cadastro", true)
                      ? "bg-emerald-600"
                      : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                      configBoolAtiva("notificar_usuario_cadastro", true)
                        ? "translate-x-4"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="py-0 gap-0 border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="px-4 py-2.5 border-b border-gray-100">
              <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-brand" />
                <span>Testar Envio de E-mail</span>
                <HelpTip content="Em ambiente local (console), o conteúdo aparece no terminal do servidor Django. Em produção com SMTP configurado, chega na caixa de entrada." />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 py-3">
              <form onSubmit={dispararEmailTeste} className="space-y-2.5">
                <div className="space-y-1">
                  <Label htmlFor="email-teste" className="text-xs font-semibold text-ink">
                    E-mail de destino
                  </Label>
                  <Input
                    id="email-teste"
                    type="email"
                    required
                    placeholder="admin@acam.org"
                    value={emailTeste}
                    onChange={(e) => setEmailTeste(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={enviandoTeste}
                  className="bg-brand text-white hover:bg-brand/85 h-8 text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {enviandoTeste ? "Enviando..." : "Disparar E-mail de Teste"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 1: GERENCIADOR DE TEMAS VISUAIS */}
      {abaAtiva === "temas" && (
        <div className="space-y-3.5">
          {/* Seletor Rápido e Status */}
          <Card className="py-0 gap-0 border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="px-4 py-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-brand" />
                  <span>Seletor de Tema</span>
                  <HelpTip content="Escolha a identidade visual do sistema. A alteração é aplicada em tempo real e salva no banco de dados." />
                </CardTitle>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted font-medium">Tema atual:</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-light text-brand border border-brand/20 capitalize">
                    {temasDisponiveis.find((t) => t.id === temaAtual)?.nome || temaAtual}
                  </span>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Cards dos 3 Temas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {temasDisponiveis.map((tema) => {
              const ativo = temaAtual === tema.id;

              return (
                <div
                  key={tema.id}
                  className={`group relative rounded-xl border bg-white overflow-hidden transition-all flex flex-col justify-between ${
                    ativo
                      ? "ring-2 ring-brand border-brand shadow-sm"
                      : "border-gray-200/80 hover:border-brand/40 hover:shadow-xs"
                  }`}
                >
                  {/* Topo do Card com Cores da Paleta */}
                  <div className="p-3.5 pb-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corPrimaria }}
                          title={`Cor primária: ${tema.corPrimaria}`}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corSecundaria }}
                          title={`Cor secundária: ${tema.corSecundaria}`}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corDestaque }}
                          title={`Cor destaque: ${tema.corDestaque}`}
                        />
                      </div>

                      {ativo ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-green-100 text-green-800">
                          <Check className="w-2.5 h-2.5" /> Ativo
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-medium text-muted">
                          Disponível
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-xs text-ink">{tema.nome}</h3>
                      <HelpTip content={tema.descricao} />
                    </div>
                  </div>

                  {/* Espaço de Prévia / Print do Tema */}
                  <div className="px-3.5 pb-3">
                    <div className="relative rounded-lg border border-dashed border-gray-200 bg-surface/50 p-2.5 overflow-hidden flex flex-col items-center justify-center text-center min-h-[100px]">
                      {tema.printUrl ? (
                        <img
                          src={tema.printUrl}
                          alt={`Print do tema ${tema.nome}`}
                          className="w-full h-24 object-cover rounded"
                        />
                      ) : (
                        /* Mockup visual de interface nas cores do tema */
                        <div className="w-full space-y-1.5">
                          <div
                            className="h-5 rounded px-2 flex items-center justify-between text-white text-[9.5px] font-bold"
                            style={{ backgroundColor: tema.corPrimaria }}
                          >
                            <span>ACAM Painel</span>
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: tema.corDestaque }}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between bg-white"
                              style={{ borderColor: `${tema.corPrimaria}40` }}
                            >
                              <span className="text-muted">Sócios</span>
                              <span className="font-bold" style={{ color: tema.corPrimaria }}>
                                142
                              </span>
                            </div>
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between bg-white"
                              style={{ borderColor: `${tema.corSecundaria}40` }}
                            >
                              <span className="text-muted">Ativos</span>
                              <span className="font-bold" style={{ color: tema.corSecundaria }}>
                                98%
                              </span>
                            </div>
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between bg-white"
                              style={{ borderColor: `${tema.corDestaque}60` }}
                            >
                              <span className="text-muted">Avisos</span>
                              <span className="font-bold" style={{ color: tema.corDestaque }}>
                                3
                              </span>
                            </div>
                          </div>

                          <div className="pt-0.5 flex items-center justify-center gap-1 text-[9.5px] text-muted">
                            <ImageIcon className="w-2.5 h-2.5 text-muted" />
                            <span>Prévia do tema</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rodapé com botão de ação */}
                  <div className="p-3 pt-2.5 border-t border-gray-100 mt-auto">
                    <Button
                      type="button"
                      size="sm"
                      variant={ativo ? "outline" : "default"}
                      onClick={() => {
                        mudarTema(tema.id);
                        mostrarFeedback("sucesso", `Tema '${tema.nome}' aplicado com sucesso!`);
                      }}
                      disabled={ativo}
                      className={`w-full text-xs h-7.5 ${
                        ativo
                          ? "border-green-300 text-green-700 bg-green-50/50 cursor-default"
                          : "bg-brand text-white hover:bg-brand/90"
                      }`}
                    >
                      {ativo ? (
                        <>
                          <Check className="w-3 h-3 mr-1 text-green-600" />
                          Tema Aplicado
                        </>
                      ) : (
                        "Aplicar Tema"
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 2: GERENCIADOR CHAVE-VALOR DINÂMICO */}
      {abaAtiva === "chaves" && (
        <div className="space-y-3">
          <Card className="py-0 gap-0 border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="px-4 py-2.5 border-b border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <CardTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-brand" />
                  <span>Parâmetros Chave-Valor</span>
                  <HelpTip content="Crie e altere configurações dinâmicas do sistema sem precisar alterar esquemas do banco de dados." />
                </CardTitle>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                    <Input
                      placeholder="Buscar chave, nome ou valor..."
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      className="pl-7 h-7.5 w-48 sm:w-56 text-xs border-gray-200 bg-surface/30"
                    />
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={recarregarConfigs}
                    disabled={carregando}
                    className="h-7.5 px-2 text-xs border-gray-200 text-muted hover:text-brand"
                    title="Recarregar dados"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleAbrirCriar}
                    className="h-7.5 px-2.5 text-xs bg-brand text-white hover:bg-brand/90"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Nova Configuração
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {configsFiltradas.length === 0 ? (
                <div className="py-8 text-center text-muted">
                  <Info className="w-6 h-6 mx-auto mb-1.5 text-muted/60" />
                  <p className="text-xs font-semibold">Nenhuma configuração encontrada</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {configsFiltradas.map((config) => {
                    const isTema = config.chave === "tema";

                    return (
                      <div
                        key={config.id}
                        className="px-4 py-2.5 hover:bg-surface/30 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-ink">{config.nome}</span>
                            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-brand-light text-brand border border-brand/20">
                              {config.chave}
                              <button
                                type="button"
                                onClick={() => handleCopiarChave(config.chave)}
                                className="hover:text-ink cursor-pointer ml-0.5"
                                title="Copiar chave"
                              >
                                {copiadoChave === config.chave ? (
                                  <Check className="w-2.5 h-2.5 text-green-600" />
                                ) : (
                                  <Copy className="w-2.5 h-2.5" />
                                )}
                              </button>
                            </span>
                            {isTema && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-blue-100 text-blue-800">
                                Sistema
                              </span>
                            )}
                            {config.descricao && <HelpTip content={config.descricao} />}
                          </div>

                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-muted text-[11px] font-medium">Valor:</span>
                            <code className="text-ink font-mono bg-white px-1.5 py-0.5 rounded border border-gray-200 text-[11px] max-w-xl truncate">
                              {config.valor}
                            </code>
                          </div>
                        </div>

                        {/* Ações */}
                        <div className="flex items-center gap-1 shrink-0 self-end md:self-center">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleAbrirEditar(config)}
                            className="h-6.5 px-2 text-[11px] border-brand-light text-brand hover:bg-brand-light"
                            title="Editar valor ou detalhes"
                          >
                            <Edit2 className="w-3 h-3 mr-1" />
                            Editar
                          </Button>

                          {!isTema && (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleRemoverConfig(config)}
                              className="h-6.5 px-1.5 text-[11px] border-brand-light text-red-600 hover:bg-red-50 hover:border-red-200"
                              title="Excluir configuração"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* MODAL CRIAR / EDITAR CONFIGURAÇÃO */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-md bg-white border border-brand-light">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-ink flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-brand" />
              <span>{configEmEdicao ? "Editar Configuração" : "Nova Configuração Chave-Valor"}</span>
              <HelpTip
                content={
                  configEmEdicao
                    ? "Atualize o valor ou a descrição desta configuração."
                    : "Defina uma chave única e o respectivo valor para uso dinâmico no sistema."
                }
              />
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSalvarConfig} className="space-y-2.5">
            {/* Campo Chave */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-semibold text-ink">
                  Chave identificadora <span className="text-red-500">*</span>
                </Label>
                <HelpTip content="Identificador sem espaços usado pelo sistema (ex: banner_aviso, limite_socios)." />
              </div>
              <Input
                placeholder="ex: banner_aviso, cor_rodape, limite_socios"
                value={formChave}
                onChange={(e) => setFormChave(e.target.value)}
                disabled={!!configEmEdicao}
                required
                className="h-7.5 text-xs font-mono border-brand-light"
              />
            </div>

            {/* Campo Nome Amigável */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">Nome legível / Rótulo</Label>
              <Input
                placeholder="ex: Exibir Banner de Aviso"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                className="h-7.5 text-xs border-brand-light"
              />
            </div>

            {/* Campo Valor */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-semibold text-ink">
                  Valor da Configuração <span className="text-red-500">*</span>
                </Label>
                <HelpTip content="Aceita texto simples, número, booleano (true/false) ou JSON." />
              </div>
                <textarea
                placeholder="ex: true, 150, padrao ou texto"
                value={formValor}
                onChange={(e) => setFormValor(e.target.value)}
                required={!formChave.trim().toLowerCase().startsWith("contato_")}
                rows={2}
                className="w-full text-xs font-mono p-2 rounded-md border border-brand-light focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            {/* Campo Descrição */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">Descrição (opcional)</Label>
              <Input
                placeholder="Para que serve esta configuração..."
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                className="h-7.5 text-xs border-brand-light"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalAberto(false)}
                className="text-xs h-7.5 border-brand-light"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={salvando}
                className="text-xs h-7.5 bg-brand text-white hover:bg-brand/90"
              >
                {salvando ? "Salvando..." : configEmEdicao ? "Salvar Alterações" : "Criar Configuração"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
