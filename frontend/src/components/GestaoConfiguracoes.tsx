import { useState, useMemo } from "react";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { useConfig } from "@/contexts/ConfigContext";
import type { ConfiguracaoItem } from "@/types/configuracao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
} from "lucide-react";

export function GestaoConfiguracoes() {
  const {
    configuracoes,
    listaConfigs,
    temaAtual,
    temasDisponiveis,
    mudarTema,
    salvarConfiguracao,
    removerConfiguracao,
    recarregarConfigs,
    carregando,
  } = useConfig();
  const { usuario } = useAuth();

  // Estados locais
  const [abaAtiva, setAbaAtiva] = useState<"temas" | "notificacoes" | "chaves">("temas");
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
    if (!formChave.trim()) {
      mostrarFeedback("erro", "A chave da configuração é obrigatória.");
      return;
    }
    if (formValor === undefined || formValor === null || formValor === "") {
      mostrarFeedback("erro", "O valor da configuração não pode estar vazio.");
      return;
    }

    setSalvando(true);
    try {
      await salvarConfiguracao({
        id: configEmEdicao?.id,
        chave: formChave.trim().toLowerCase().replace(/\s+/g, "_"),
        nome: formNome.trim() || formChave.trim(),
        valor: formValor,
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
    <div className="space-y-6">
      {/* Alerta de Feedback */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 p-3 rounded-lg text-xs font-semibold animate-in fade-in transition-all ${
            feedback.tipo === "sucesso"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.tipo === "sucesso" ? (
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Topo: Navegação por Abas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200/60">
        <div>
          <h2 className="text-xl font-bold text-ink">Painel de Configurações</h2>
          <p className="text-xs text-muted">
            Gerencie o tema visual da plataforma e parâmetros personalizados armazenados em chave-valor.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-surface/70 p-1 rounded-lg border border-gray-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAbaAtiva("temas")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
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
            onClick={() => setAbaAtiva("notificacoes")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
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
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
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

      {/* ABA: NOTIFICAÇÕES POR E-MAIL & TESTE */}
      {abaAtiva === "notificacoes" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100">
              <CardTitle className="text-base text-ink flex items-center gap-2">
                <Bell className="w-4 h-4 text-brand" />
                Disparos Automáticos de E-mail
              </CardTitle>
              <CardDescription className="text-xs">
                Escolha quando o sistema deve enviar avisos por e-mail sobre novas contas e validações.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-surface/40 p-3.5">
                <div>
                  <p className="text-xs font-bold text-ink">
                    Avisar administradores sobre novas contas
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Envia um e-mail imediato a todos os administradores quando alguém se cadastra e aguarda validação/vínculo.
                  </p>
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
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    configBoolAtiva("notificar_admin_novo_cadastro", true)
                      ? "bg-emerald-600"
                      : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                      configBoolAtiva("notificar_admin_novo_cadastro", true)
                        ? "translate-x-5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-surface/40 p-3.5">
                <div>
                  <p className="text-xs font-bold text-ink">
                    Avisar usuário no cadastro e na aprovação
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Confirma ao usuário que o cadastro foi recebido (em análise) e avisa assim que a conta for validada.
                  </p>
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
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    configBoolAtiva("notificar_usuario_cadastro", true)
                      ? "bg-emerald-600"
                      : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                      configBoolAtiva("notificar_usuario_cadastro", true)
                        ? "translate-x-5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100">
              <CardTitle className="text-base text-ink flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand" />
                Testar Envio de E-mail
              </CardTitle>
              <CardDescription className="text-xs">
                Dispare uma mensagem de teste agora para conferir se o serviço de e-mail está operacional.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={dispararEmailTeste} className="space-y-3">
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
                    className="h-9 text-xs"
                  />
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  Em ambiente local (modo console), o conteúdo do e-mail é impresso no terminal do servidor Django. Em produção com SMTP configurado, chega diretamente na caixa de entrada.
                </p>
                <Button
                  type="submit"
                  disabled={enviandoTeste}
                  className="bg-brand text-white hover:bg-brand/85 h-9 text-xs font-semibold"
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
        <div className="space-y-6">
          {/* Seletor Rápido e Status */}
          <Card className="border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base text-ink flex items-center gap-2">
                    <Palette className="w-4 h-4 text-brand" />
                    Seletor de Tema
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Escolha a identidade visual do sistema. A alteração é refletida em tempo real e guardada no banco de dados.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted font-medium">Tema atual:</span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-light text-brand border border-brand/20 capitalize">
                    {temasDisponiveis.find((t) => t.id === temaAtual)?.nome || temaAtual}
                  </span>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Cards dos 3 Temas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {temasDisponiveis.map((tema) => {
              const ativo = temaAtual === tema.id;

              return (
                <div
                  key={tema.id}
                  className={`group relative rounded-xl border bg-white overflow-hidden transition-all flex flex-col justify-between ${
                    ativo
                      ? "ring-2 ring-brand border-brand shadow-md"
                      : "border-gray-200/80 hover:border-brand/40 hover:shadow-xs"
                  }`}
                >
                  {/* Topo do Card com Cores da Paleta */}
                  <div className="p-5 pb-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corPrimaria }}
                          title={`Cor primária: ${tema.corPrimaria}`}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corSecundaria }}
                          title={`Cor secundária: ${tema.corSecundaria}`}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/10 shadow-xs"
                          style={{ backgroundColor: tema.corDestaque }}
                          title={`Cor destaque: ${tema.corDestaque}`}
                        />
                      </div>

                      {ativo ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-800">
                          <Check className="w-3 h-3" /> Ativo
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-muted">
                          Disponível
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-ink mb-1">{tema.nome}</h3>
                    <p className="text-xs text-muted leading-relaxed min-h-[36px]">
                      {tema.descricao}
                    </p>
                  </div>

                  {/* Espaço de Prévia / Print do Tema */}
                  <div className="px-5 pb-4">
                    <div className="relative rounded-lg border border-dashed border-gray-200 bg-surface/50 p-4 overflow-hidden flex flex-col items-center justify-center text-center min-h-[140px]">
                      {tema.printUrl ? (
                        <img
                          src={tema.printUrl}
                          alt={`Print do tema ${tema.nome}`}
                          className="w-full h-32 object-cover rounded"
                        />
                      ) : (
                        /* Mockup visual de interface nas cores do tema */
                        <div className="w-full space-y-2">
                          <div
                            className="h-6 rounded-md px-2 flex items-center justify-between text-white text-[10px] font-bold"
                            style={{ backgroundColor: tema.corPrimaria }}
                          >
                            <span>ACAM Painel</span>
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: tema.corDestaque }}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 pt-1">
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between"
                              style={{ borderColor: `${tema.corPrimaria}40` }}
                            >
                              <span className="text-muted">Sócios</span>
                              <span className="font-bold" style={{ color: tema.corPrimaria }}>
                                142
                              </span>
                            </div>
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between"
                              style={{ borderColor: `${tema.corSecundaria}40` }}
                            >
                              <span className="text-muted">Ativos</span>
                              <span className="font-bold" style={{ color: tema.corSecundaria }}>
                                98%
                              </span>
                            </div>
                            <div
                              className="rounded border p-1 text-[9px] flex flex-col justify-between"
                              style={{ borderColor: `${tema.corDestaque}60` }}
                            >
                              <span className="text-muted">Avisos</span>
                              <span className="font-bold" style={{ color: tema.corDestaque }}>
                                3
                              </span>
                            </div>
                          </div>

                          <div className="pt-2 flex items-center justify-center gap-1 text-[10px] text-muted">
                            <ImageIcon className="w-3 h-3 text-muted" />
                            <span>Espaço reservado para o print</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rodapé com botão de ação */}
                  <div className="p-4 pt-0 border-t border-gray-100 mt-auto">
                    <Button
                      type="button"
                      size="sm"
                      variant={ativo ? "outline" : "default"}
                      onClick={() => {
                        mudarTema(tema.id);
                        mostrarFeedback("sucesso", `Tema '${tema.nome}' aplicado com sucesso!`);
                      }}
                      disabled={ativo}
                      className={`w-full text-xs h-8 ${
                        ativo
                          ? "border-green-300 text-green-700 bg-green-50/50 cursor-default"
                          : "bg-brand text-white hover:bg-brand/90"
                      }`}
                    >
                      {ativo ? (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1 text-green-600" />
                          Tema Atual Aplicado
                        </>
                      ) : (
                        "Aplicar Este Tema"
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
        <div className="space-y-4">
          <Card className="border-gray-200/80 bg-white shadow-xs">
            <CardHeader className="pb-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base text-ink flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-brand" />
                    Parâmetros Chave-Valor
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Crie e altere configurações dinâmicas sem precisar alterar esquemas do banco.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={recarregarConfigs}
                    disabled={carregando}
                    className="h-8 text-xs border-gray-200 text-muted hover:text-brand"
                    title="Recarregar dados"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleAbrirCriar}
                    className="h-8 text-xs bg-brand text-white hover:bg-brand/90"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Nova Configuração
                  </Button>
                </div>
              </div>

              {/* Filtro de Busca */}
              <div className="pt-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <Input
                    placeholder="Buscar por chave, nome legível ou valor..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="pl-9 h-9 text-xs border-gray-200 bg-surface/30"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {configsFiltradas.length === 0 ? (
                <div className="py-12 text-center text-muted">
                  <Info className="w-8 h-8 mx-auto mb-2 text-muted/60" />
                  <p className="text-sm font-semibold">Nenhuma configuração encontrada</p>
                  <p className="text-xs">
                    {busca
                      ? "Nenhum parâmetro coincide com a pesquisa informada."
                      : "Clique em 'Nova Configuração' para adicionar o primeiro parâmetro."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {configsFiltradas.map((config) => {
                    const isTema = config.chave === "tema";

                    return (
                      <div
                        key={config.id}
                        className="p-4 hover:bg-surface/30 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs text-ink">{config.nome}</span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-brand-light text-brand border border-brand/20">
                              {config.chave}
                              <button
                                type="button"
                                onClick={() => handleCopiarChave(config.chave)}
                                className="hover:text-ink cursor-pointer ml-0.5"
                                title="Copiar chave"
                              >
                                {copiadoChave === config.chave ? (
                                  <Check className="w-3 h-3 text-green-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </span>
                            {isTema && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                                Sistema
                              </span>
                            )}
                          </div>

                          {config.descricao && (
                            <p className="text-xs text-muted">{config.descricao}</p>
                          )}

                          <div className="pt-1 flex items-center gap-2 text-xs">
                            <span className="text-muted font-medium">Valor:</span>
                            <code className="text-ink font-mono bg-white px-2 py-0.5 rounded border border-gray-200 text-[11px] max-w-xl truncate">
                              {config.valor}
                            </code>
                          </div>
                        </div>

                        {/* Ações */}
                        <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAbrirEditar(config)}
                            className="h-7 px-2.5 text-xs border-brand-light text-brand hover:bg-brand-light"
                            title="Editar valor ou detalhes"
                          >
                            <Edit2 className="w-3 h-3 mr-1" />
                            Editar
                          </Button>

                          {!isTema && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoverConfig(config)}
                              className="h-7 px-2 text-xs border-brand-light text-red-600 hover:bg-red-50 hover:border-red-200"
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
            <DialogTitle className="text-base font-bold text-ink flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand" />
              {configEmEdicao ? "Editar Configuração" : "Nova Configuração Chave-Valor"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted">
              {configEmEdicao
                ? "Atualize o valor ou a descrição desta configuração."
                : "Defina uma chave única e o seu respectivo valor para ser lido no front-end."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvarConfig} className="space-y-4 pt-2">
            {/* Campo Chave */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">
                Chave identificadora <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="ex: banner_aviso, cor_rodape, limite_socios"
                value={formChave}
                onChange={(e) => setFormChave(e.target.value)}
                disabled={!!configEmEdicao} // Não altera a chave de itens já salvos
                required
                className="h-8 text-xs font-mono border-brand-light"
              />
              <p className="text-[10px] text-muted">
                Identificador sem espaços usado pelo código frontend (ex: config.banner_aviso).
              </p>
            </div>

            {/* Campo Nome Amigável */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">Nome legível / Rótulo</Label>
              <Input
                placeholder="ex: Exibir Banner de Aviso, Limite Máximo"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                className="h-8 text-xs border-brand-light"
              />
            </div>

            {/* Campo Valor */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">
                Valor da Configuração <span className="text-red-500">*</span>
              </Label>
              <textarea
                placeholder="ex: verdadeiro, 150, padrao, ou texto formatado"
                value={formValor}
                onChange={(e) => setFormValor(e.target.value)}
                required
                rows={3}
                className="w-full text-xs font-mono p-2 rounded-md border border-brand-light focus:outline-none focus:ring-1 focus:ring-brand"
              />
              <p className="text-[10px] text-muted">
                Pode ser um texto simples, número, booleano ou até JSON.
              </p>
            </div>

            {/* Campo Descrição */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-ink">Descrição (Opcional)</Label>
              <Input
                placeholder="Explique para que serve esta configuração..."
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                className="h-8 text-xs border-brand-light"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalAberto(false)}
                className="text-xs h-8 border-brand-light"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={salvando}
                className="text-xs h-8 bg-brand text-white hover:bg-brand/90"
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
