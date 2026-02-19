import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImportacaoTimeline } from "@/components/ImportacaoTimeline";
import { fmtDate, fmtMoney } from "@/lib/formatters";
import { Package, Ship, Truck, Factory, FileCheck, MapPin, Anchor, CheckCircle2 } from "lucide-react";
import dashboardBg from "@/assets/importacao-dashboard.png";

function getEtapaAtual(imp: any): string {
  if (imp.recebido_real) return "RECEBIDA";
  if (imp.liberado_real) return "DESLOCAMENTO";
  if (imp.desembaraco_real) return "LIBERADO";
  if (imp.eta_real) return "DESEMBARACO";
  if (imp.embarque_real) return "VIAGEM";
  if (imp.desembaraco_saida_real) return "EMBARQUE";
  if (imp.preparacao_real) return "PRODUCAO";
  return "PLANEJAMENTO";
}

const etapaConfig: Record<string, { label: string; icon: typeof Package; position: string; color: string }> = {
  PLANEJAMENTO: { label: "Planejamento", icon: Package, position: "left-[2%] top-[60%]", color: "bg-muted" },
  PRODUCAO: { label: "Produção", icon: Factory, position: "left-[12%] top-[55%]", color: "bg-info" },
  EMBARQUE: { label: "Embarque", icon: Anchor, position: "left-[22%] top-[50%]", color: "bg-info" },
  VIAGEM: { label: "Em Viagem", icon: Ship, position: "left-[40%] top-[35%]", color: "bg-primary" },
  DESEMBARACO: { label: "Desembaraço", icon: FileCheck, position: "left-[58%] top-[45%]", color: "bg-warning" },
  LIBERADO: { label: "Liberado", icon: CheckCircle2, position: "left-[68%] top-[50%]", color: "bg-success" },
  DESLOCAMENTO: { label: "Deslocamento", icon: Truck, position: "left-[78%] top-[55%]", color: "bg-secondary" },
  RECEBIDA: { label: "Recebida", icon: MapPin, position: "left-[90%] top-[60%]", color: "bg-success" },
};

export default function Dashboard() {
  const { data: importacoes = [] } = useQuery({
    queryKey: ["importacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("importacoes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Group imports by current stage
  const grouped: Record<string, any[]> = {};
  for (const imp of importacoes) {
    const etapa = getEtapaAtual(imp);
    if (!grouped[etapa]) grouped[etapa] = [];
    grouped[etapa].push(imp);
  }

  const statusColors: Record<string, string> = {
    PEDIDO: "bg-info text-info-foreground",
    EMBARQUE: "bg-warning text-warning-foreground",
    TRANSITO: "bg-warning text-warning-foreground",
    DESEMBARACO: "bg-secondary text-secondary-foreground",
    CONCLUIDO: "bg-success text-success-foreground",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard Logístico</h1>
        <p className="text-sm text-muted-foreground">Visão geral das importações na cadeia logística</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total", value: importacoes.length, color: "text-foreground" },
          { label: "Em Trânsito", value: (grouped.VIAGEM || []).length + (grouped.EMBARQUE || []).length, color: "text-warning" },
          { label: "Desembaraço", value: (grouped.DESEMBARACO || []).length, color: "text-secondary" },
          { label: "Concluídas", value: (grouped.RECEBIDA || []).length, color: "text-success" },
        ].map((s, i) => (
          <Card key={i} className="glass-card">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Visual Dashboard with background image */}
      <Card className="glass-card overflow-hidden">
        <CardContent className="p-0">
          <div className="relative w-full" style={{ minHeight: 420 }}>
            <img src={dashboardBg} alt="Cadeia logística" className="w-full h-auto opacity-20 object-cover" style={{ minHeight: 420 }} />
            <div className="absolute inset-0">
              {/* Stage markers */}
              {Object.entries(etapaConfig).map(([key, cfg]) => {
                const imps = grouped[key] || [];
                const Icon = cfg.icon;
                return (
                  <div key={key} className={`absolute ${cfg.position} flex flex-col items-center gap-1 z-10`}>
                    <div className={`${cfg.color} text-white rounded-full w-10 h-10 flex items-center justify-center shadow-lg relative`}>
                      <Icon className="w-5 h-5" />
                      {imps.length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                          {imps.length}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-semibold text-foreground bg-background/80 px-1.5 py-0.5 rounded whitespace-nowrap">
                      {cfg.label}
                    </span>
                    {/* Import chips */}
                    <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto">
                      {imps.slice(0, 5).map((imp: any) => (
                        <div key={imp.id} className="bg-card/90 border border-border rounded px-2 py-0.5 text-[9px] font-mono whitespace-nowrap shadow-sm">
                          {imp.importacao_id}
                        </div>
                      ))}
                      {imps.length > 5 && (
                        <span className="text-[9px] text-muted-foreground text-center">+{imps.length - 5} mais</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed timeline per import */}
      {importacoes.length > 0 && (
        <Card className="glass-card">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-4">Cadeia Logística - Detalhada</h3>
            <div className="space-y-4">
              {importacoes.slice(0, 15).map((imp: any) => (
                <div key={imp.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium">{imp.importacao_id}</span>
                      <span className="text-xs text-muted-foreground">{imp.fornecedor_id || ""}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{fmtMoney(imp.valor_pedido_moeda, imp.moeda)}</span>
                      <Badge className={`${statusColors[imp.status] || "bg-muted text-muted-foreground"} text-xs`}>
                        {imp.status}
                      </Badge>
                    </div>
                  </div>
                  <ImportacaoTimeline importacao={imp} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
