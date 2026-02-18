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
import { Plus, ArrowLeftRight, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { fmtDate, fmtNumber } from "@/lib/formatters";
import { addDays, format } from "date-fns";

const BCB_URL_USD = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarDia(dataCotacao=@dataCotacao)?@dataCotacao='MM-DD-YYYY'&$top=1&$format=json";
const BCB_URL_EUR = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaDia(moeda=@moeda,dataCotacao=@dataCotacao)?@moeda='EUR'&@dataCotacao='MM-DD-YYYY'&$top=1&$format=json";

export default function Cambio() {
  const [open, setOpen] = useState(false);
  const [moedaFiltro, setMoedaFiltro] = useState("USD");
  const [form, setForm] = useState({ data: "", moeda: "USD", ptax_realizada: "", ptax_estimada: "", fonte: "", observacao: "" });
  const [fetchDate, setFetchDate] = useState("");
  const [fetchMoeda, setFetchMoeda] = useState("USD");
  const [fetching, setFetching] = useState(false);
  const queryClient = useQueryClient();

  const { data: cambios = [] } = useQuery({
    queryKey: ["cambio", moedaFiltro],
    queryFn: async () => {
      const { data, error } = await supabase.from("cambio").select("*").eq("moeda", moedaFiltro).order("data", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const fetchPtaxBCB = async () => {
    if (!fetchDate) { toast.error("Informe a data inicial"); return; }
    setFetching(true);
    try {
      const dt = new Date(fetchDate + "T12:00:00");
      const formatted = format(dt, "MM-dd-yyyy");
      
      let url: string;
      if (fetchMoeda === "USD") {
        url = BCB_URL_USD.replace("MM-DD-YYYY", formatted);
      } else {
        url = BCB_URL_EUR.replace("MM-DD-YYYY", formatted);
      }

      const res = await fetch(url);
      const json = await res.json();
      const cotacoes = json.value;
      
      if (!cotacoes || cotacoes.length === 0) {
        toast.warning("Nenhuma cotação encontrada para esta data. Tente um dia útil.");
        return;
      }

      const cotacao = cotacoes[0];
      const ptaxVenda = fetchMoeda === "USD" ? cotacao.cotacaoVenda : cotacao.cotacaoVenda;
      
      // Upsert into cambio table
      const { data: existing } = await supabase.from("cambio")
        .select("id").eq("data", fetchDate).eq("moeda", fetchMoeda).maybeSingle();

      const payload = {
        data: fetchDate,
        moeda: fetchMoeda,
        ptax_realizada: ptaxVenda,
        fonte: "Banco Central (PTAX)",
      };

      if (existing) {
        await supabase.from("cambio").update(payload).eq("id", existing.id);
      } else {
        await supabase.from("cambio").insert(payload);
      }

      queryClient.invalidateQueries({ queryKey: ["cambio"] });
      toast.success(`PTAX ${fetchMoeda} de ${fmtDate(fetchDate)}: ${fmtNumber(ptaxVenda, 4)}`);
    } catch (e: any) {
      toast.error("Erro ao buscar PTAX: " + e.message);
    } finally {
      setFetching(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        data: form.data,
        moeda: form.moeda,
        ptax_realizada: form.ptax_realizada ? +form.ptax_realizada : null,
        ptax_estimada: form.ptax_estimada ? +form.ptax_estimada : null,
        fonte: form.fonte || null,
        observacao: form.observacao || null,
      };

      const existing = cambios.find(c => c.data === form.data);
      if (existing) {
        const { error } = await supabase.from("cambio").update(payload).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("cambio").insert(payload);
        if (error) throw error;
      }

      // Propagate estimada forward
      if (form.ptax_estimada) {
        const { data: futuros } = await supabase.from("cambio")
          .select("*").eq("moeda", form.moeda).gt("data", form.data)
          .is("ptax_realizada", null).order("data");
        
        if (futuros) {
          for (const f of futuros) {
            if (f.ptax_estimada && f.ptax_estimada !== +form.ptax_estimada) break;
            await supabase.from("cambio").update({ ptax_estimada: +form.ptax_estimada }).eq("id", f.id);
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cambio"] });
      setOpen(false);
      setForm({ data: "", moeda: moedaFiltro, ptax_realizada: "", ptax_estimada: "", fonte: "", observacao: "" });
      toast.success("PTAX salva!");
    },
    onError: (e) => toast.error(e.message),
  });

  const getPtaxAtiva = (c: typeof cambios[0]) => {
    if (c.ptax_realizada) return { valor: c.ptax_realizada, tipo: "Realizada" };
    if (c.ptax_estimada) return { valor: c.ptax_estimada, tipo: "Estimada" };
    return { valor: null, tipo: "—" };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Câmbio (PTAX)</h1>
          <p className="text-sm text-muted-foreground">Cotações por data e moeda</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={moedaFiltro} onValueChange={setMoedaFiltro}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-1" /> Nova PTAX</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Informar PTAX</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Data *</Label>
                    <Input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Moeda</Label>
                    <Select value={form.moeda} onValueChange={(v) => setForm({ ...form, moeda: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>PTAX Realizada</Label>
                    <Input type="number" step="0.0001" value={form.ptax_realizada} onChange={(e) => setForm({ ...form, ptax_realizada: e.target.value })} placeholder="5,1234" />
                  </div>
                  <div className="space-y-2">
                    <Label>PTAX Estimada</Label>
                    <Input type="number" step="0.0001" value={form.ptax_estimada} onChange={(e) => setForm({ ...form, ptax_estimada: e.target.value })} placeholder="5,2000" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Fonte / Observação</Label>
                  <Input value={form.fonte} onChange={(e) => setForm({ ...form, fonte: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button onClick={() => saveMutation.mutate()} disabled={!form.data || saveMutation.isPending}>Salvar</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* BCB Fetch */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3">Buscar PTAX do Banco Central</h3>
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <Input type="date" className="w-44" value={fetchDate} onChange={(e) => setFetchDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Moeda</Label>
              <Select value={fetchMoeda} onValueChange={setFetchMoeda}>
                <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={fetchPtaxBCB} disabled={fetching}>
              <Search className="w-4 h-4 mr-1" /> {fetching ? "Buscando..." : "Buscar"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>PTAX Realizada</TableHead>
              <TableHead>PTAX Estimada</TableHead>
              <TableHead>Ativa</TableHead>
              <TableHead>Fonte</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cambios.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum registro</TableCell></TableRow>
            ) : cambios.map((c) => {
              const ativa = getPtaxAtiva(c);
              return (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-sm">{fmtDate(c.data)}</TableCell>
                  <TableCell className={c.ptax_realizada ? "font-semibold text-success" : "text-muted-foreground"}>
                    {c.ptax_realizada ? fmtNumber(c.ptax_realizada, 4) : "—"}
                  </TableCell>
                  <TableCell className={c.ptax_estimada ? "text-info" : "text-muted-foreground"}>
                    {c.ptax_estimada ? fmtNumber(c.ptax_estimada, 4) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={ativa.tipo === "Realizada" ? "default" : "secondary"} className="text-xs">
                      {ativa.tipo}: {ativa.valor ? fmtNumber(ativa.valor, 4) : "—"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{c.fonte || "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
