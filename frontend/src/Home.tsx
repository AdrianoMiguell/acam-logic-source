import { Navbar } from "./components/Navbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Users,
  Shield,
  Megaphone,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  Clock,
} from "lucide-react";

/* ───────────────────────────── Dados estáticos ───────────────────────────── */

const servicos = [
  {
    icon: Shield,
    titulo: "Segurança Comunitária",
    descricao:
      "Projetos de vigilância compartilhada e parcerias com a segurança pública para um bairro mais seguro.",
  },
  {
    icon: Megaphone,
    titulo: "Representação",
    descricao:
      "Levamos as demandas dos moradores à prefeitura, câmara e órgãos competentes.",
  },
  {
    icon: HeartHandshake,
    titulo: "Eventos e Ações Sociais",
    descricao:
      "Organização de mutirões, festas comunitárias, bazares e campanhas solidárias.",
  },
  {
    icon: Users,
    titulo: "Cadastro de Moradores",
    descricao:
      "Mantenha seu cadastro atualizado para participar das decisões e receber informações do bairro.",
  },
];

/* ───────────────────────────── Componentes de seção ──────────────────────── */

function HeroSection() {
  return (
    <section
      id="inicio"
      className="relative flex flex-col items-center justify-center gap-6 px-4 py-24 md:py-32 text-center"
    >
      {/* Fundo decorativo sutil */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[var(--accent-bg)] to-transparent" />

      <span className="inline-block rounded-full bg-[var(--accent-bg)] px-4 py-1 text-xs font-semibold tracking-wide text-[var(--accent)] uppercase">
        Associação Comunitária da Agrovila Massangano
      </span>

      <h1 className="max-w-3xl leading-tight">
        Juntos construímos um{" "}
        <span className="text-[var(--accent)]">bairro melhor</span>
      </h1>

      <p className="max-w-xl text-[var(--text)]">
        A ACAM une vizinhos, promove melhorias e dá voz à comunidade da agrovila Massangano. Faça parte
        dessa transformação — associe-se e participe das decisões que impactam o
        nosso bairro.
      </p>

      <div className="flex flex-wrap justify-center gap-3 mt-2">
        <Button variant="default" size="lg">
          Quero me associar
        </Button>
        <a href="#sobre">
          <Button variant="outline" size="lg">
            Saiba mais
          </Button>
        </a>
      </div>
    </section>
  );
}

function SobreSection() {
  return (
    <section id="sobre" className="px-4 py-20 md:py-24">
      <div className="mx-auto max-w-3xl text-center">
        <h2>Sobre a ACAM</h2>
        <p className="mt-4 text-[var(--text)] leading-relaxed">
          A <strong>Associação Comunitária de Moradores (ACAM)</strong> é uma
          entidade sem fins lucrativos fundada com o propósito de representar e
          defender os interesses dos moradores do bairro. Atuamos como ponte
          entre a comunidade e o poder público, promovendo cidadania,
          participação social e melhorias na infraestrutura, segurança e
          qualidade de vida de todos.
        </p>
        <p className="mt-4 text-[var(--text)] leading-relaxed">
          Nossa missão é fortalecer o senso de comunidade, incentivar a
          participação democrática nas decisões do bairro e promover ações que
          beneficiem a coletividade. Acreditamos que a união dos moradores é o
          caminho para um bairro mais justo, seguro e acolhedor.
        </p>
      </div>
    </section>
  );
}

function ServicosSection() {
  return (
    <section id="servicos" className="px-4 py-20 md:py-24 bg-[var(--code-bg)]">
      <div className="mx-auto max-w-4xl text-center">
        <h2>O que fazemos</h2>
        <p className="mt-2 mb-10 text-[var(--text)]">
          Conheça as frentes de atuação da nossa associação.
        </p>

        <div className="grid gap-6 sm:grid-cols-2">
          {servicos.map((s) => (
            <Card key={s.titulo}>
              <CardHeader>
                <div className="mb-2 flex items-center gap-2">
                  <s.icon className="h-5 w-5 text-[var(--accent)]" />
                  <CardTitle>{s.titulo}</CardTitle>
                </div>
                <CardDescription>{s.descricao}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContatoSection() {
  return (
    <section id="contato" className="px-4 py-20 md:py-24">
      <div className="mx-auto max-w-4xl text-center">
        <h2>Fale conosco</h2>
        <p className="mt-2 mb-10 text-[var(--text)]">
          Dúvidas, sugestões ou quer se associar? Entre em contato pelos canais
          abaixo.
        </p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 text-left">
          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <MapPin className="h-5 w-5 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="font-medium text-[var(--text-h)]">Endereço</p>
                <p className="text-sm text-[var(--text)]">
                  Rua da Comunidade, 100 — Centro, Cidade/UF
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Phone className="h-5 w-5 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="font-medium text-[var(--text-h)]">Telefone</p>
                <p className="text-sm text-[var(--text)]">(00) 0000-0000</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Mail className="h-5 w-5 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="font-medium text-[var(--text-h)]">E-mail</p>
                <p className="text-sm text-[var(--text)]">
                  contato@acam.org.br
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Clock className="h-5 w-5 mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="font-medium text-[var(--text-h)]">Horário</p>
                <p className="text-sm text-[var(--text)]">Seg–Sex, 08h–17h</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-auto border-t px-4 py-4 text-center text-sm text-[var(--text)]">
      <div className="row">
        <div className="col-8 mb-2">
          ©{new Date().getFullYear()} ACAM — Associação Comunitária da Agrovila
          Massangano.
        </div>
        <div className="col-3">Todos os direitos reservados.</div>
      </div>
    </footer>
  );
}

/* ───────────────────────────── Página principal ──────────────────────────── */

function Home() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        {/* <SobreSection /> */}
        {/* <ServicosSection /> */}
        {/* <ContatoSection /> */}
      </main>
      <Footer />
    </>
  );
}

export default Home;
