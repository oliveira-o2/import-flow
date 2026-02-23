import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { fmtMoney } from "@/lib/formatters";
import { format, addMonths, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

const MONTHS_AHEAD = 24;

export default function FluxoCaixaCFO() {
  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores"],
    queryFn: async () => {
      const { data, error } = await (supabase.from("fornecedores" as any) as any).select("*").eq("ativo", true);
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: eventos = [] } = useQuery({
    queryKey: ["eventos_financeiros_fluxo"],
    queryFn: async () => {
      const hoje = new Date();
      const fim = endOfMonth(addMonths(hoje, MONTHS_AHEAD));
      const { data, error } = await supabase
        .from("eventos_financeiros")
        .select("*")
        .gte("vencimento", format(hoje, "yyyy-MM-dd"))
        .lte("vencimento", format(fim, "yyyy-MM-dd"))
        .eq("pago", false);
      if (error) throw error;
      return data;
    },
  });

  const limiteTotal = fornecedores.reduce((s: number, f: any) => s + (f.limite_credito || 0), 0);

  // Build monthly data
  const hoje = new Date();
  const chartData = Array.from({ length: MONTHS_AHEAD }, (_, i) => {
    const mesDate = startOfMonth(addMonths(hoje, i));
    const mesKey = format(mesDate, "yyyy-MM");
    const label = format(mesDate, "MMM/yy", { locale: ptBR });

    const comprometido = eventos
      .filter((e) => e.vencimento && e.vencimento.startsWith(mesKey))
      .reduce((s, e) => s + e.valor_brl, 0);

    return {
      mes: label,
      limite: limiteTotal,
      comprometido,
      disponivel: limiteTotal - comprometido,
    };
  });

  // Per-supplier summary
  const fornecedorResumo = fornecedores.map((f: any) => {
    const totalComprometido = eventos
      .filter((e) => e.fornecedor_id === f.fornecedor_id)
      .reduce((s, e) => s + e.valor_brl, 0);
    const ordens = new Set(
      eventos.filter((e) => e.fornecedor_id === f.fornecedor_id).map((e) => e.importacao_id)
    ).size;
    return {
      id: f.fornecedor_id,
      nome: f.nome,
      tipo: f.tipo || "Fornecedor",
      limite: f.limite_credito || 0,
      comprometido: totalComprometido,
      disponivel: (f.limite_credito || 0) - totalComprometido,
      ordens,
    };
  });

  const chartConfig = {
    limite: { label: "Limite Total", color: "hsl(var(--primary))" },
    comprometido: { label: "Comprometido", color: "hsl(var(--destructive))" },
    disponivel: { label: "Disponível", color: "hsl(142 71% 45%)" },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Relatório de Crédito e Fluxo</h1>
        <p className="text-sm text-muted-foreground">Projeção dos próximos 24 meses — Limites vs Comprometido</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Limite Total</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{fmtMoney(limiteTotal)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Comprometido</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-destructive">{fmtMoney(eventos.reduce((s, e) => s + e.valor_brl, 0))}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Saldo Disponível</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold" style={{ color: "hsl(142 71% 45%)" }}>{fmtMoney(limiteTotal - eventos.reduce((s, e) => s + e.valor_brl, 0))}</p></CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader><CardTitle>Projeção Mensal (24 meses)</CardTitle></CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
              <XAxis dataKey="mes" className="text-xs" tick={{ fontSize: 10 }} interval={1} />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} className="text-xs" />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => fmtMoney(Number(value))} />} />
              <Legend />
              <Bar dataKey="comprometido" name="Comprometido" fill="hsl(var(--destructive))" stackId="a" radius={[0, 0, 0, 0]} />
              <Bar dataKey="disponivel" name="Disponível" fill="hsl(142 71% 45%)" stackId="a" radius={[4, 4, 0, 0]} />
              <Line dataKey="limite" name="Limite Total" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader><CardTitle>Detalhe por Fornecedor</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Limite Inicial</TableHead>
                <TableHead className="text-right">Importações</TableHead>
                <TableHead className="text-right">Comprometido</TableHead>
                <TableHead className="text-right">Saldo Disponível</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fornecedorResumo.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhum fornecedor ativo</TableCell></TableRow>
              ) : fornecedorResumo.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.nome}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{f.tipo}</TableCell>
                  <TableCell className="text-right font-mono">{fmtMoney(f.limite)}</TableCell>
                  <TableCell className="text-right">{f.ordens}</TableCell>
                  <TableCell className="text-right font-mono text-destructive">{fmtMoney(f.comprometido)}</TableCell>
                  <TableCell className={`text-right font-mono ${f.disponivel < 0 ? "text-destructive font-bold" : ""}`}>{fmtMoney(f.disponivel)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
