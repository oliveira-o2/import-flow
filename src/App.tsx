import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import Importacoes from "./pages/Importacoes";
import Dashboard from "./pages/Dashboard";
import Desembaraco from "./pages/Desembaraco";
import Cambio from "./pages/Cambio";
import Cadastros from "./pages/Cadastros";
import Previa from "./pages/Previa";
import Eventos from "./pages/Eventos";
import Recebiveis from "./pages/Recebiveis";
import FluxoCaixaCFO from "./pages/FluxoCaixaCFO";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Importacoes />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/desembaraco" element={<Desembaraco />} />
            <Route path="/cambio" element={<Cambio />} />
            <Route path="/cadastros" element={<Cadastros />} />
            <Route path="/previa" element={<Previa />} />
            <Route path="/eventos" element={<Eventos />} />
            <Route path="/recebiveis" element={<Recebiveis />} />
            <Route path="/fluxo-cfo" element={<FluxoCaixaCFO />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
