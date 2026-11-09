import { createBrowserRouter } from "react-router";
import App from "./App";
import { Dashboard } from "./admin/pages/Dashboard";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
  },
  {
    path: "/dashboard",
    element: <Dashboard />,
    loader: async () => {
      // Seus dados ou lógica de carregamento aqui
      return null;
    },
  },
]);