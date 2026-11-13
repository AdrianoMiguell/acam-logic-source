import { Navbar } from "@/components/Navbar";
import { ListaSocios } from "../../components/ListaSocios";

export function Dashboard() {
  return (
    <div>
      {/* <Navbar />
      <header
        style={{
          background: "#282c34",
          padding: "10px",
          color: "white",
          textAlign: "center",
        }}
      >
        <h1>Associação Comunitária - Painel Inicial</h1>
      </header> */}

      <Navbar/>

      <main>
        <ListaSocios />
      </main>
    </div>
  );
}
