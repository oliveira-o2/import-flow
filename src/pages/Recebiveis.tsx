import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Wallet, RefreshCw, Download } from "lucide-react";
import { toast } from "sonner";
import { addMonths, addDays, format } from "date-fns";
import { fmtDate, fmtMoney, fmtPercent } from "@/lib/formatters";

export default function Recebiveis() {
  const [selectedImp, setSelectedImp] = useState("");
  const [selectedCSV, setSelectedCSV] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const { data: importacoes = [] } = useQuery({
    queryKey: ["importacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("importacoes").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: previsoes = [] } = useQuery({
    queryKey: ["vendas_previsao"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vendas_previsao").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: recebiveis = [] } = useQuery({
    queryKey: ["recebiveis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("recebiveis").select("*").order("vencimento");
      if (error) throw error;
      return data;
    },
  });

  const previsao = previsoes.find(p => p.importacao_id === selectedImp);

  const [form, setForm] = useState({
    markup_percentual: 0, distrib_m0: 0, distrib_m1: 0, distrib_m2: 0,
    distrib_m3: 0, distrib_m4: 0, distrib_m5: 0,
    perc_avista: 0, perc_30d: 0, perc_60d: 0, perc_90d: 0, perc_120d: 0,
  });

  const loadPrevisao = (p: typeof previsoes[0]) => {
    setForm({
      markup_percentual: p.markup_percentual,
      distrib_m0: p.distrib_m0, distrib_m1: p.distrib_m1, distrib_m2: p.distrib_m2,
      distrib_m3: p.distrib_m3, distrib_m4: p.distrib_m4, distrib_m5: p.distrib_m5,
      perc_avista: p.perc_avista, perc_30d: p.perc_30d, perc_60d: p.perc_60d,
      perc_90d: p.perc_90d, perc_120d: p.perc_120d,
    });
  };

  const savePrevisaoMutation = useMutation({
    mutationFn: async () => {
      const payload = { importacao_id: selectedImp, ...form };
      if (previsao) {
        const { error } = await supabase.from("vendas_previsao").update(form).eq("id", previsao.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("vendas_previsao").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendas_previsao"] });
      toast.success("Previsão salva!");
    },
    onError: (e) => toast.error(e.message),
  });

  const gerarRecebiveisMutation = useMutation({
    mutationFn: async () => {
      if (!imp || !imp.recebido_prev) throw new Error("Importação sem data de recebimento prevista");
      const custoBrl = imp.valor_pedido_moeda * 5;
      const vendaTotal = custoBrl * (1 + form.markup_percentual / 100);
      const inicioVendas = new Date((imp.recebido_prev as string) + "T12:00:00");

      await supabase.from("recebiveis").delete().eq("importacao_id", selectedImp);

      const distribMeses = [form.distrib_m0, form.distrib_m1, form.distrib_m2, form.distrib_m3, form.distrib_m4, form.distrib_m5];
      const recebPrazos = [
        { perc: form.perc_avista, dias: 0 },
        { perc: form.perc_30d, dias: 30 },
        { perc: form.perc_60d, dias: 60 },
        { perc: form.perc_90d, dias: 90 },
        { perc: form.perc_120d, dias: 120 },
      ];

      const recebiveisNovos: any[] = [];
      for (let m = 0; m <= 5; m++) {
        if (distribMeses[m] <= 0) continue;
        const vendaMes = vendaTotal * distribMeses[m] / 100;
        const competencia = addMonths(inicioVendas, m);
        for (const rp of recebPrazos) {
          if (rp.perc <= 0) continue;
          recebiveisNovos.push({
            importacao_id: selectedImp,
            competencia: format(competencia, "yyyy-MM-dd"),
            vencimento: format(addDays(competencia, rp.dias), "yyyy-MM-dd"),
            valor_brl: Math.round(vendaMes * rp.perc / 100 * 100) / 100,
            descricao: `Recebível M${m} +${rp.dias}d - ${selectedImp}`,
          });
        }
      }

      if (recebiveisNovos.length > 0) {
        const { error } = await supabase.from("recebiveis").insert(recebiveisNovos);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recebiveis"] });
      toast.success("Recebíveis gerados!");
    },
    onError: (e) => toast.error(e.message),
  });

  const imp = importacoes.find(i => i.importacao_id === selectedImp);

  const toggleCSV = (id: string) => {
    setSelectedCSV(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const exportCSV = () => {
    const filtered = recebiveis.filter(r => selectedCSV.includes(r.importacao_id));
    if (filtered.length === 0) { toast.error("Selecione ao menos uma importação para exportar"); return; }
    const headers = ["ImportacaoID", "Competencia", "Vencimento", "ValorBRL", "Descricao"];
    const rows = filtered.map(r => [
      r.importacao_id,
      r.competencia || "",
      r.vencimento || "",
      r.valor_brl.toFixed(2).replace(".", ","),
      r.descricao || "",
    ]);
    const csv = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recebiveis_${format(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const impIdsComRecebiveis = [...new Set(recebiveis.map(r => r.importacao_id))];
  const totalRecebiveis = recebiveis.filter(r => r.importacao_id === selectedImp).reduce((s, r) => s + r.valor_brl, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recebíveis</h1>
        <p className="text-sm text-muted-foreground">Previsão de vendas e contas a receber</p>
      </div>

      {/* CSV Export section */}
      {impIdsComRecebiveis.length > 0 && (
        <Card className="glass-card">
          <CardContent className="p-4">
            <h3 className="font-semibold text-sm mb-3">Exportar CSV de Recebíveis</h3>
            <div className="flex flex-wrap gap-2 mb-3">
              {impIdsComRecebiveis.map(id => (
                <label key={id} className="flex items-center gap-1.5 cursor-pointer border rounded-md px-3 py-1.5 text-sm hover:bg-muted/50">
                  <Checkbox checked={selectedCSV.includes(id)} onCheckedChange={() => toggleCSV(id)} />
                  <span className="font-mono">{id}</span>
                </label>
              ))}
            </div>
            <Button variant="outline" onClick={exportCSV} disabled={selectedCSV.length === 0}>
              <Download className="w-4 h-4 mr-1" /> Exportar ({selectedCSV.length} selecionados)
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg">Configurar Previsão</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Importação</Label>
            <Select value={selectedImp} onValueChange={(v) => {
              setSelectedImp(v);
              const p = previsoes.find(p => p.importacao_id === v);
              if (p) loadPrevisao(p);
              else setForm({ markup_percentual: 0, distrib_m0: 0, distrib_m1: 0, distrib_m2: 0, distrib_m3: 0, distrib_m4: 0, distrib_m5: 0, perc_avista: 0, perc_30d: 0, perc_60d: 0, perc_90d: 0, perc_120d: 0 });
            }}>
              <SelectTrigger className="w-64"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {importacoes.map(i => <SelectItem key={i.importacao_id} value={i.importacao_id}>{i.importacao_id}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {selectedImp && (
            <>
              <div className="grid grid-cols-7 gap-3">
                <div className="space-y-1"><Label className="text-xs">Markup %</Label><Input type="number" value={form.markup_percentual} onChange={(e) => setForm({ ...form, markup_percentual: +e.target.value })} /></div>
                {[0, 1, 2, 3, 4, 5].map(m => (
                  <div key={m} className="space-y-1"><Label className="text-xs">M{m} %</Label><Input type="number" value={(form as any)[`distrib_m${m}`]} onChange={(e) => setForm({ ...form, [`distrib_m${m}`]: +e.target.value })} /></div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-3">
                {[
                  { key: "perc_avista", label: "À Vista %" }, { key: "perc_30d", label: "30d %" },
                  { key: "perc_60d", label: "60d %" }, { key: "perc_90d", label: "90d %" }, { key: "perc_120d", label: "120d %" },
                ].map(item => (
                  <div key={item.key} className="space-y-1"><Label className="text-xs">{item.label}</Label><Input type="number" value={(form as any)[item.key]} onChange={(e) => setForm({ ...form, [item.key]: +e.target.value })} /></div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => savePrevisaoMutation.mutate()} disabled={savePrevisaoMutation.isPending}>{savePrevisaoMutation.isPending ? "Salvando..." : "Salvar Previsão"}</Button>
                <Button variant="secondary" onClick={() => gerarRecebiveisMutation.mutate()} disabled={gerarRecebiveisMutation.isPending}><RefreshCw className="w-4 h-4 mr-1" /> Gerar Recebíveis</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {selectedImp && (
        <Card className="glass-card">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2"><Wallet className="w-5 h-5" /> Recebíveis - {selectedImp}</CardTitle>
              <Badge variant="outline" className="font-mono">{fmtMoney(totalRecebiveis)}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Competência</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Valor BRL</TableHead>
                  <TableHead>Descrição</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recebiveis.filter(r => r.importacao_id === selectedImp).length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Nenhum recebível</TableCell></TableRow>
                ) : recebiveis.filter(r => r.importacao_id === selectedImp).map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm">{fmtDate(r.competencia)}</TableCell>
                    <TableCell className="text-sm">{fmtDate(r.vencimento)}</TableCell>
                    <TableCell className="font-mono text-sm">{fmtMoney(r.valor_brl)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.descricao || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
