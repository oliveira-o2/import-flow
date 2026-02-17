import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Landmark } from "lucide-react";
import { toast } from "sonner";

const defaultGrupo = {
  grupo_id: "",
  descricao: "",
  base_calculo: "PRODUTO",
  aliquota_ii: 0, aliquota_ipi: 0, aliquota_pis: 0, aliquota_cofins: 0,
  aliquota_icms: 0, aliquota_afrmm: 0, valor_siscomex: 0,
  aliquota_armazenagem: 0, valor_capatazia: 0, valor_despachante: 0, valor_outros: 0,
};

export default function Desembaraco() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultGrupo);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [simImportacaoId, setSimImportacaoId] = useState("");
  const [simGrupoId, setSimGrupoId] = useState("");
  const queryClient = useQueryClient();

  const { data: grupos = [] } = useQuery({
    queryKey: ["grupo_desembaraco"],
    queryFn: async () => {
      const { data, error } = await supabase.from("grupo_desembaraco").select("*").order("grupo_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: importacoes = [] } = useQuery({
    queryKey: ["importacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("importacoes").select("*");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (formData: typeof form) => {
      if (editingId) {
        const { error } = await supabase.from("grupo_desembaraco").update(formData).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("grupo_desembaraco").insert(formData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grupo_desembaraco"] });
      setOpen(false);
      setForm(defaultGrupo);
      setEditingId(null);
      toast.success("Grupo salvo!");
    },
    onError: (e) => toast.error(e.message),
  });

  // Simulation
  const simImportacao = importacoes.find(i => i.importacao_id === simImportacaoId);
  const simGrupo = grupos.find(g => g.grupo_id === simGrupoId);

  const calcSimulacao = () => {
    if (!simImportacao || !simGrupo) return null;
    const base = simGrupo.base_calculo === "PRODUTO"
      ? simImportacao.valor_pedido_moeda
      : simImportacao.valor_pedido_moeda + simImportacao.valor_frete_moeda;
    // Simplified BRL = base (user should apply PTAX)
    return {
      ii: base * simGrupo.aliquota_ii / 100,
      ipi: base * simGrupo.aliquota_ipi / 100,
      pis: base * simGrupo.aliquota_pis / 100,
      cofins: base * simGrupo.aliquota_cofins / 100,
      icms: base * simGrupo.aliquota_icms / 100,
      afrmm: base * simGrupo.aliquota_afrmm / 100,
      siscomex: simGrupo.valor_siscomex,
      armazenagem: base * simGrupo.aliquota_armazenagem / 100,
      capatazia: simGrupo.valor_capatazia,
      despachante: simGrupo.valor_despachante,
      outros: simGrupo.valor_outros,
    };
  };
  const sim = calcSimulacao();
  const simTotal = sim ? Object.values(sim).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Desembaraço</h1>
          <p className="text-sm text-muted-foreground">Grupos de alíquotas e simulação de custos</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(defaultGrupo); setEditingId(null); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-1" /> Novo Grupo</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editingId ? "Editar" : "Novo"} Grupo</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ID Grupo *</Label>
                <Input value={form.grupo_id} onChange={(e) => setForm({ ...form, grupo_id: e.target.value })} disabled={!!editingId} />
              </div>
              <div className="space-y-2">
                <Label>Descrição *</Label>
                <Input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Base de Cálculo</Label>
                <Select value={form.base_calculo} onValueChange={(v) => setForm({ ...form, base_calculo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PRODUTO">Produto</SelectItem>
                    <SelectItem value="PRODUTO_FRETE">Produto + Frete</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 border-t pt-3">
                <h4 className="text-sm font-semibold mb-2">Alíquotas (%)</h4>
                <div className="grid grid-cols-4 gap-3">
                  {(["ii", "ipi", "pis", "cofins", "icms", "afrmm", "armazenagem"] as const).map((key) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-xs uppercase">{key}</Label>
                      <Input type="number" step="0.01" value={(form as any)[`aliquota_${key}`]} onChange={(e) => setForm({ ...form, [`aliquota_${key}`]: +e.target.value })} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-span-2 border-t pt-3">
                <h4 className="text-sm font-semibold mb-2">Valores Fixos (BRL)</h4>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { key: "valor_siscomex", label: "SISCOMEX" },
                    { key: "valor_capatazia", label: "Capatazia" },
                    { key: "valor_despachante", label: "Despachante" },
                    { key: "valor_outros", label: "Outros" },
                  ].map((item) => (
                    <div key={item.key} className="space-y-1">
                      <Label className="text-xs">{item.label}</Label>
                      <Input type="number" step="0.01" value={(form as any)[item.key]} onChange={(e) => setForm({ ...form, [item.key]: +e.target.value })} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate(form)} disabled={!form.grupo_id || !form.descricao}>{saveMutation.isPending ? "Salvando..." : "Salvar"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Groups table */}
      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg">Grupos Cadastrados</CardTitle></CardHeader>
        <CardContent>
          {grupos.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Nenhum grupo cadastrado</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Base</TableHead>
                  <TableHead>II</TableHead>
                  <TableHead>IPI</TableHead>
                  <TableHead>ICMS</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grupos.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="font-mono text-sm">{g.grupo_id}</TableCell>
                    <TableCell>{g.descricao}</TableCell>
                    <TableCell className="text-xs">{g.base_calculo}</TableCell>
                    <TableCell>{g.aliquota_ii}%</TableCell>
                    <TableCell>{g.aliquota_ipi}%</TableCell>
                    <TableCell>{g.aliquota_icms}%</TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={() => {
                        setForm({
                          grupo_id: g.grupo_id, descricao: g.descricao, base_calculo: g.base_calculo,
                          aliquota_ii: g.aliquota_ii, aliquota_ipi: g.aliquota_ipi, aliquota_pis: g.aliquota_pis,
                          aliquota_cofins: g.aliquota_cofins, aliquota_icms: g.aliquota_icms, aliquota_afrmm: g.aliquota_afrmm,
                          valor_siscomex: g.valor_siscomex, aliquota_armazenagem: g.aliquota_armazenagem,
                          valor_capatazia: g.valor_capatazia, valor_despachante: g.valor_despachante, valor_outros: g.valor_outros,
                        });
                        setEditingId(g.id);
                        setOpen(true);
                      }}>Editar</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Simulation */}
      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Landmark className="w-5 h-5" /> Simulação de Custos</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Importação</Label>
              <Select value={simImportacaoId} onValueChange={setSimImportacaoId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {importacoes.map((i) => (
                    <SelectItem key={i.importacao_id} value={i.importacao_id}>{i.importacao_id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Grupo de Desembaraço</Label>
              <Select value={simGrupoId} onValueChange={setSimGrupoId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {grupos.map((g) => (
                    <SelectItem key={g.grupo_id} value={g.grupo_id}>{g.grupo_id} - {g.descricao}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {sim && (
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-semibold text-sm mb-3">Resultado ({simImportacao?.moeda})</h4>
              <div className="grid grid-cols-4 gap-3 text-sm">
                {Object.entries(sim).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-muted-foreground uppercase text-xs">{k}</span>
                    <span className="font-mono">{v.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t mt-3 pt-3 flex justify-between font-semibold">
                <span>Total</span>
                <span className="font-mono">{simTotal.toFixed(2)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
