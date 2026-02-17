import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Wallet, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { addMonths, addDays, format } from "date-fns";

export default function Recebiveis() {
  const [selectedImp, setSelectedImp] = useState("");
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
  const imp = importacoes.find(i => i.importacao_id === selectedImp);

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
      if (!imp || !imp.inicio_vendas_prev) throw new Error("Importação sem data de início de vendas");
      const custoBrl = imp.valor_pedido_moeda * 5; // Simplified; should use PTAX
      const vendaTotal = custoBrl * (1 + form.markup_percentual / 100);
      const inicioVendas = new Date(imp.inicio_vendas_prev);

      // Delete old recebiveis for this import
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
          const valor = vendaMes * rp.perc / 100;
          recebiveisNovos.push({
            importacao_id: selectedImp,
            competencia: format(competencia, "yyyy-MM-dd"),
            vencimento: format(addDays(competencia, rp.dias), "yyyy-MM-dd"),
            valor_brl: Math.round(valor * 100) / 100,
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

  const fmtDate = (d: string | null) => d ? format(new Date(d + "T12:00:00"), "dd/MM/yyyy") : "—";
  const fmtMoney = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  const totalRecebiveis = recebiveis.filter(r => r.importacao_id === selectedImp).reduce((s, r) => s + r.valor_brl, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recebíveis</h1>
        <p className="text-sm text-muted-foreground">Previsão de vendas e contas a receber</p>
      </div>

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
                <div className="space-y-1">
                  <Label className="text-xs">Markup %</Label>
                  <Input type="number" value={form.markup_percentual} onChange={(e) => setForm({ ...form, markup_percentual: +e.target.value })} />
                </div>
                {[0, 1, 2, 3, 4, 5].map(m => (
                  <div key={m} className="space-y-1">
                    <Label className="text-xs">M{m} %</Label>
                    <Input type="number" value={(form as any)[`distrib_m${m}`]} onChange={(e) => setForm({ ...form, [`distrib_m${m}`]: +e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-3">
                {[
                  { key: "perc_avista", label: "À Vista %" },
                  { key: "perc_30d", label: "30d %" },
                  { key: "perc_60d", label: "60d %" },
                  { key: "perc_90d", label: "90d %" },
                  { key: "perc_120d", label: "120d %" },
                ].map(item => (
                  <div key={item.key} className="space-y-1">
                    <Label className="text-xs">{item.label}</Label>
                    <Input type="number" value={(form as any)[item.key]} onChange={(e) => setForm({ ...form, [item.key]: +e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => savePrevisaoMutation.mutate()} disabled={savePrevisaoMutation.isPending}>
                  {savePrevisaoMutation.isPending ? "Salvando..." : "Salvar Previsão"}
                </Button>
                <Button variant="secondary" onClick={() => gerarRecebiveisMutation.mutate()} disabled={gerarRecebiveisMutation.isPending}>
                  <RefreshCw className="w-4 h-4 mr-1" /> Gerar Recebíveis
                </Button>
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
