import { fmtDate } from "@/lib/formatters";
import { Ship, Truck, Package, Factory, Anchor, FileCheck, MapPin, CheckCircle2 } from "lucide-react";

interface TimelineStage {
  label: string;
  dataPrev: string | null;
  dataReal: string | null;
  icon: React.ReactNode;
  status: "pendente" | "atual" | "concluido";
}

interface Props {
  importacao: any;
}

function getStageStatus(dataReal: string | null, nextStageReal: string | null): "concluido" | "atual" | "pendente" {
  if (dataReal) return "concluido";
  return "pendente";
}

export function ImportacaoTimeline({ importacao: imp }: Props) {
  const stages: TimelineStage[] = [
    {
      label: "Planejamento",
      dataPrev: imp.data_pedido,
      dataReal: imp.data_pedido_real,
      icon: <Package className="w-4 h-4" />,
      status: getStageStatus(imp.data_pedido_real || imp.data_pedido, imp.preparacao_real),
    },
    {
      label: "Prod. & Carreg.",
      dataPrev: imp.preparacao_prev,
      dataReal: imp.preparacao_real,
      icon: <Factory className="w-4 h-4" />,
      status: getStageStatus(imp.preparacao_real, imp.embarque_real),
    },
    {
      label: "Embarque",
      dataPrev: imp.embarque_prev,
      dataReal: imp.embarque_real,
      icon: <Ship className="w-4 h-4" />,
      status: getStageStatus(imp.embarque_real, imp.eta_real),
    },
    {
      label: "Viagem",
      dataPrev: imp.eta_prev,
      dataReal: imp.eta_real,
      icon: <Ship className="w-4 h-4" />,
      status: getStageStatus(imp.eta_real, imp.desembaraco_real),
    },
    {
      label: "Desembaraço",
      dataPrev: imp.desembaraco_prev,
      dataReal: imp.desembaraco_real,
      icon: <FileCheck className="w-4 h-4" />,
      status: getStageStatus(imp.desembaraco_real, imp.liberado_real),
    },
    {
      label: "Liberado",
      dataPrev: imp.liberado_prev,
      dataReal: imp.liberado_real,
      icon: <CheckCircle2 className="w-4 h-4" />,
      status: getStageStatus(imp.liberado_real, imp.recebido_real),
    },
    {
      label: "Deslocamento",
      dataPrev: imp.recebido_prev,
      dataReal: imp.recebido_real,
      icon: <Truck className="w-4 h-4" />,
      status: getStageStatus(imp.recebido_real, null),
    },
    {
      label: "Recebida",
      dataPrev: imp.recebido_prev,
      dataReal: imp.recebido_real,
      icon: <MapPin className="w-4 h-4" />,
      status: imp.recebido_real ? "concluido" : "pendente",
    },
  ];

  // Determine current stage (first not concluded)
  const currentIdx = stages.findIndex(s => s.status === "pendente");
  if (currentIdx >= 0) stages[currentIdx].status = "atual";

  const statusColors = {
    concluido: "bg-success text-success-foreground",
    atual: "bg-primary text-primary-foreground animate-pulse",
    pendente: "bg-muted text-muted-foreground",
  };

  const lineColors = {
    concluido: "bg-success",
    atual: "bg-primary",
    pendente: "bg-border",
  };

  return (
    <div className="flex items-start gap-0 overflow-x-auto py-2">
      {stages.map((stage, i) => (
        <div key={i} className="flex items-start">
          {i > 0 && (
            <div className={`w-6 h-0.5 mt-4 ${lineColors[stages[i - 1].status]}`} />
          )}
          <div className="flex flex-col items-center gap-1 min-w-[72px]">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${statusColors[stage.status]} transition-all`}>
              {stage.icon}
            </div>
            <span className="text-[10px] font-medium text-center leading-tight">{stage.label}</span>
            <span className="text-[9px] text-muted-foreground">
              {stage.dataReal ? (
                <span className="text-success font-medium">{fmtDate(stage.dataReal)}</span>
              ) : (
                fmtDate(stage.dataPrev)
              )}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
