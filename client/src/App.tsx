import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import MainMenu from "./pages/MainMenu.tsx";
import Room from "./pages/Room.tsx";

const router = createBrowserRouter([
  { path: "/", element: <MainMenu /> },
  { path: "/:roomId", element: <Room /> },
  { path: "*", element: <Navigate to="/" replace /> },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
