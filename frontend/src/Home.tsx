import { Link } from "react-router";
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

function HeroSection() {
  return (
    <section
      id="inicio"
      className="relative flex flex-col items-center justify-center gap-6 px-4 py-18 md:py-24 text-center"
    >
      {/* Fundo decorativo sutil */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-light to-transparent opacity-60" />

      {/* Logo da ACAM centralizada na hero */}
      <img
        src="/images/logo_acam.png"
        alt="Logo ACAM"
        className="w-28 h-28 object-contain drop-shadow-md"
      />

      <span className="inline-block rounded-full bg-brand-light px-4 py-1 text-xs font-semibold tracking-wide text-brand uppercase">
        Associação Comunitária da Agrovila Massangano
      </span>

      <h1 className="max-w-3xl leading-tight text-ink">
        Juntos construímos um <span className="text-brand">bairro melhor</span>
      </h1>

      <p className="max-w-xl text-muted">
        A ACAM une vizinhos, promove melhorias e dá voz à comunidade da agrovila
        Massangano. Faça parte dessa transformação — associe-se e participe das
        decisões que impactam o nosso bairro.
      </p>

      <div className="flex flex-wrap justify-center gap-3 mt-2">
        <Link to="/cadastro">
          <Button
            variant="default"
            size="lg"
            className="bg-brand text-white hover:bg-brand/80"
          >
            Quero me associar
          </Button>
        </Link>
        <a href="#sobre">
          <Button
            variant="outline"
            size="lg"
            className="border-brand text-brand hover:bg-brand-light"
          >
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
        <h2 className="text-ink">Sobre a ACAM</h2>
        <p className="mt-4 text-muted leading-relaxed">
          A <strong>Associação Comunitária de Moradores (ACAM)</strong> é uma
          entidade sem fins lucrativos fundada com o propósito de representar e
          defender os interesses dos moradores do bairro. Atuamos como ponte
          entre a comunidade e o poder público, promovendo cidadania,
          participação social e melhorias na infraestrutura, segurança e
          qualidade de vida de todos.
        </p>
        <p className="mt-4 text-muted leading-relaxed">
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
    <section id="servicos" className="px-4 py-20 md:py-24 bg-surface">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="text-ink">O que fazemos</h2>
        <p className="mt-2 mb-10 text-muted">
          Conheça as frentes de atuação da nossa associação.
        </p>

        <div className="grid gap-6 sm:grid-cols-2">
          {servicos.map((s) => (
            <Card key={s.titulo}>
              <CardHeader>
                <div className="mb-2 flex items-center gap-2">
                  <s.icon className="h-5 w-5 text-brand" />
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
        <h2 className="text-ink">Fale conosco</h2>
        <p className="my-1 text-muted">
          Dúvidas, sugestões ou quer se associar? Entre em contato pelos canais
          abaixo.
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 text-left">
          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <MapPin className="h-5 w-5 mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="font-medium text-ink">Endereço</p>
                <p className="text-sm text-muted">
                  Rua da Comunidade, 100 — Centro, Cidade/UF
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Phone className="h-5 w-5 mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="font-medium text-ink">Telefone</p>
                <p className="text-sm text-muted">(87) 98869-3841 </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Mail className="h-5 w-5 mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="font-medium text-ink">E-mail</p>
                <p className="text-sm text-muted">contato@acam.org.br</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 pt-4">
              <Clock className="h-5 w-5 mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="font-medium text-ink">Horário</p>
                <p className="text-sm text-muted">Seg–Sex, 08h–17h</p>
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
    <footer className="mt-auto border-t border-brand-light px-4 py-6 text-center text-sm text-muted bg-surface">
      <div className="flex flex-col items-center gap-3">
        <img
          src="/images/logo_acam.png"
          alt="Logo ACAM"
          className="h-10 w-10 object-contain opacity-80"
        />
        <div>
          ©{new Date().getFullYear()} ACAM — Associação Comunitária da Agrovila
          Massangano. Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
}

function Home() {
  return (
    <>
      <Navbar />
      <div className="w-full max-w-[1200px] mx-auto min-h-screen flex flex-col">
        <main className="flex-1">
          <HeroSection />
          <SobreSection />
          <ServicosSection />
          <ContatoSection />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default Home;
