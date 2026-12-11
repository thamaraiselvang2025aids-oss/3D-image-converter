import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import Product from "./pages/Product";
import Features from "./pages/Features";
import Showcase from "./pages/Showcase";
import Studio from "./pages/Studio";
import Creations from "./pages/Creations";
import HowItWorks from "./pages/HowItWorks";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import InteractionLayer from "./components/ui/InteractionLayer";

function AppRoutes() {
  const { user } = useAuth();
  const sessionKey = user?.id ?? "guest";

  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/home" element={<Landing />} />
      <Route path="/product" element={<Product />} />
      <Route path="/features" element={<Features />} />
      <Route path="/showcase" element={<Showcase />} />
      <Route path="/studio" element={<Studio key={`studio-${sessionKey}`} />} />
      <Route path="/creations" element={<Creations key={`creations-${sessionKey}`} />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <InteractionLayer />
          <AppRoutes />
        </MotionConfig>
      </AuthProvider>
    </BrowserRouter>
  );
}
