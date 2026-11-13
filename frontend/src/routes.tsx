import { createBrowserRouter } from "react-router";
import { Dashboard } from "./pages/admin/Dashboard";
import Home from "./Home";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/dashboard",
    element: <Dashboard />,
    loader: async () => {
      return null;
    },
  },
]);