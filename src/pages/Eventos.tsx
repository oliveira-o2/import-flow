import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";
import { fmtDate, fmtMoney } from "@/lib/formatters";
import { format } from "date-fns";

export default function Eventos() {
  const [filtroImportacao, setFiltroImportacao] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroEtiqueta, setFiltroEtiqueta] = useState("");

  const { data: eventos = [] } = useQuery({
    queryKey: ["eventos_financeiros"],
    queryFn: async () => {
      const { data, error } = await supabase.from("eventos_financeiros").select("*").order("vencimento");
      if (error) throw error;
      return data;
    },
  });

  const { data: categorias = [] } = useQuery({
    queryKey: ["categorias"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categorias").select("*");
      if (error) throw error;
      return data;
    },
  });

  const categoriaMap = Object.fromEntries(categorias.map(c => [c.categoria_id, c]));

  const filtrados = eventos.filter(e => {
    if (filtroImportacao && !e.importacao_id.toLowerCase().includes(filtroImportacao.toLowerCase())) return false;
    if (filtroCategoria && !e.categoria_id?.toLowerCase().includes(filtroCategoria.toLowerCase())) return false;
    if (filtroEtiqueta && !e.etiqueta?.toLowerCase().includes(filtroEtiqueta.toLowerCase())) return false;
    return true;
  });

  const totalPendente = filtrados.filter(e => !e.pago).reduce((s, e) => s + e.valor_brl, 0);
  const totalPago = filtrados.filter(e => e.pago).reduce((s, e) => s + e.valor_brl, 0);

  const exportCSV = () => {
    const headers = ["Categoria", "CategoriaDePara", "Competencia", "DataLiquidacao", "Vencimento", "Descricao", "negotiatorId", "NumeroPedido", "ValorLancamento", "ValorParcela", "ImportacaoID"];
    const rows = filtrados.map(e => {
      const cat = categoriaMap[e.categoria_id || ""];
      return [
        e.categoria_id || "",
        cat?.depara_csv || e.categoria_id || "",
        e.competencia || "",
        e.data_liquidacao || "",
        e.vencimento || "",
        e.descricao || "",
        e.fornecedor_id || "",
        e.numero_pedido || "",
        e.valor_brl.toFixed(2).replace(".", ","),
        e.valor_brl.toFixed(2).replace(".", ","),
        e.importacao_id,
      ];
    });
    const csv = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eventos_financeiros_${format(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Eventos Financeiros</h1>
          <p className="text-sm text-muted-foreground">{filtrados.length} eventos</p>
        </div>
        <Button onClick={exportCSV} variant="outline"><Download className="w-4 h-4 mr-1" /> Exportar CSV</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="glass-card"><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Pendente</p><p className="text-xl font-bold text-warning">{fmtMoney(totalPendente)}</p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Pago</p><p className="text-xl font-bold text-success">{fmtMoney(totalPago)}</p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Geral</p><p className="text-xl font-bold">{fmtMoney(totalPendente + totalPago)}</p></CardContent></Card>
      </div>

      <div className="flex gap-4">
        <div className="space-y-1"><Label className="text-xs">Importação</Label><Input className="w-48" placeholder="Filtrar..." value={filtroImportacao} onChange={(e) => setFiltroImportacao(e.target.value)} /></div>
        <div className="space-y-1"><Label className="text-xs">Categoria</Label><Input className="w-48" placeholder="Filtrar..." value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} /></div>
        <div className="space-y-1"><Label className="text-xs">Etiqueta</Label><Input className="w-48" placeholder="Filtrar..." value={filtroEtiqueta} onChange={(e) => setFiltroEtiqueta(e.target.value)} /></div>
      </div>

      <Card className="glass-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Importação</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Etiqueta</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Competência</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Valor BRL</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Liquidação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Nenhum evento</TableCell></TableRow>
            ) : filtrados.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-mono text-xs">{e.importacao_id}</TableCell>
                <TableCell><Badge variant="outline" className="text-xs">{e.categoria_id || "—"}</Badge></TableCell>
                <TableCell><Badge variant="secondary" className="text-xs">{e.etiqueta || "—"}</Badge></TableCell>
                <TableCell className="text-sm max-w-[200px] truncate">{e.descricao || "—"}</TableCell>
                <TableCell className="text-sm">{fmtDate(e.competencia)}</TableCell>
                <TableCell className="text-sm">{fmtDate(e.vencimento)}</TableCell>
                <TableCell className="font-mono text-sm">{fmtMoney(e.valor_brl)}</TableCell>
                <TableCell>
                  <Badge className={`text-xs ${e.pago ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}`}>
                    {e.pago ? "Pago" : "Pendente"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">{fmtDate(e.data_liquidacao)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
