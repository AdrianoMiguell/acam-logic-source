import { ListaSocios } from './admin/components/ListaSocios';

function App() {
  return (
    <div>
      <header style={{ background: '#282c34', padding: '10px', color: 'white', textAlign: 'center' }}>
        <h1>Associação Comunitária - Painel TS</h1>
      </header>
      <main>
        <ListaSocios />
      </main>
    </div>
  );
}

export default App;