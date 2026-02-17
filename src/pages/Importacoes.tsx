import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Package, Ship, Anchor, FileCheck, Truck, Calendar } from "lucide-react";
import { calcularDatas } from "@/lib/date-engine";
import { toast } from "sonner";
import { format } from "date-fns";

const statusColors: Record<string, string> = {
  PEDIDO: "bg-info text-info-foreground",
  EMBARQUE: "bg-warning text-warning-foreground",
  TRANSITO: "bg-warning text-warning-foreground",
  DESEMBARACO: "bg-secondary text-secondary-foreground",
  CONCLUIDO: "bg-success text-success-foreground",
};

const statusIcons: Record<string, React.ReactNode> = {
  PEDIDO: <Package className="w-3 h-3" />,
  EMBARQUE: <Ship className="w-3 h-3" />,
  TRANSITO: <Anchor className="w-3 h-3" />,
  DESEMBARACO: <FileCheck className="w-3 h-3" />,
  CONCLUIDO: <Truck className="w-3 h-3" />,
};

const defaultForm = {
  importacao_id: "",
  numero_pedido: "",
  data_pedido: "",
  fornecedor_id: "",
  detalhamento: "",
  moeda: "USD",
  valor_pedido_moeda: 0,
  valor_frete_moeda: 0,
  tipo_frete: "FOB",
  cif_pagamento_separado: false,
  dias_preparacao: 30,
  ett_dias: 30,
  bl_pre_pos: "POS",
  dias_desembaraco: 15,
  transporte_nacional_dias: 5,
  adiantamento_ativo: false,
  adiantamento_percentual: 0,
  status: "PEDIDO",
};

export default function Importacoes() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: importacoes = [], isLoading } = useQuery({
    queryKey: ["importacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("importacoes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fornecedores").select("*").eq("ativo", true);
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (formData: typeof form) => {
      const datas = calcularDatas({
        data_pedido: formData.data_pedido || null,
        dias_preparacao: formData.dias_preparacao,
        ett_dias: formData.ett_dias,
        bl_pre_pos: formData.bl_pre_pos,
        dias_desembaraco: formData.dias_desembaraco,
        transporte_nacional_dias: formData.transporte_nacional_dias,
      });

      const payload = {
        ...formData,
        data_pedido: formData.data_pedido || null,
        fornecedor_id: formData.fornecedor_id || null,
        ...datas,
      };

      if (editingId) {
        const { error } = await supabase.from("importacoes").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("importacoes").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["importacoes"] });
      setOpen(false);
      setForm(defaultForm);
      setEditingId(null);
      toast.success(editingId ? "Importação atualizada!" : "Importação criada!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });

  const handleEdit = (imp: any) => {
    setForm({
      importacao_id: imp.importacao_id,
      numero_pedido: imp.numero_pedido || "",
      data_pedido: imp.data_pedido || "",
      fornecedor_id: imp.fornecedor_id || "",
      detalhamento: imp.detalhamento || "",
      moeda: imp.moeda,
      valor_pedido_moeda: imp.valor_pedido_moeda,
      valor_frete_moeda: imp.valor_frete_moeda,
      tipo_frete: imp.tipo_frete,
      cif_pagamento_separado: imp.cif_pagamento_separado,
      dias_preparacao: imp.dias_preparacao,
      ett_dias: imp.ett_dias,
      bl_pre_pos: imp.bl_pre_pos,
      dias_desembaraco: imp.dias_desembaraco,
      transporte_nacional_dias: imp.transporte_nacional_dias,
      adiantamento_ativo: imp.adiantamento_ativo,
      adiantamento_percentual: imp.adiantamento_percentual,
      status: imp.status,
    });
    setEditingId(imp.id);
    setOpen(true);
  };

  const datasPreview = calcularDatas({
    data_pedido: form.data_pedido || null,
    dias_preparacao: form.dias_preparacao,
    ett_dias: form.ett_dias,
    bl_pre_pos: form.bl_pre_pos,
    dias_desembaraco: form.dias_desembaraco,
    transporte_nacional_dias: form.transporte_nacional_dias,
  });

  const fmtDate = (d: string | null) => d ? format(new Date(d + "T12:00:00"), "dd/MM/yyyy") : "—";
  const fmtMoney = (v: number, moeda: string) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: moeda === "EUR" ? "EUR" : "USD" }).format(v);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Importações</h1>
          <p className="text-sm text-muted-foreground">Gerencie todas as importações e acompanhe o fluxo</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(defaultForm); setEditingId(null); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-1" /> Nova Importação</Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar" : "Nova"} Importação</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ID Importação *</Label>
                <Input value={form.importacao_id} onChange={(e) => setForm({ ...form, importacao_id: e.target.value })} placeholder="IMP-2026-0001" disabled={!!editingId} />
              </div>
              <div className="space-y-2">
                <Label>Nº Pedido</Label>
                <Input value={form.numero_pedido} onChange={(e) => setForm({ ...form, numero_pedido: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Data do Pedido</Label>
                <Input type="date" value={form.data_pedido} onChange={(e) => setForm({ ...form, data_pedido: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Fornecedor</Label>
                <Select value={form.fornecedor_id} onValueChange={(v) => setForm({ ...form, fornecedor_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {fornecedores.map((f) => (
                      <SelectItem key={f.fornecedor_id} value={f.fornecedor_id}>{f.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              <div className="space-y-2">
                <Label>Valor do Pedido ({form.moeda})</Label>
                <Input type="number" value={form.valor_pedido_moeda} onChange={(e) => setForm({ ...form, valor_pedido_moeda: +e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Tipo de Frete</Label>
                <Select value={form.tipo_frete} onValueChange={(v) => setForm({ ...form, tipo_frete: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FOB">FOB</SelectItem>
                    <SelectItem value="CIF">CIF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Valor do Frete ({form.moeda})</Label>
                <Input type="number" value={form.valor_frete_moeda} onChange={(e) => setForm({ ...form, valor_frete_moeda: +e.target.value })} />
              </div>
              {form.tipo_frete === "CIF" && (
                <div className="col-span-2 flex items-center gap-2">
                  <Switch checked={form.cif_pagamento_separado} onCheckedChange={(v) => setForm({ ...form, cif_pagamento_separado: v })} />
                  <Label>CIF com pagamento separado?</Label>
                </div>
              )}

              <div className="col-span-2 border-t pt-4 mt-2">
                <h3 className="font-semibold mb-3 text-sm">Prazos (dias)</h3>
                <div className="grid grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Preparação</Label>
                    <Input type="number" value={form.dias_preparacao} onChange={(e) => setForm({ ...form, dias_preparacao: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ETT</Label>
                    <Input type="number" value={form.ett_dias} onChange={(e) => setForm({ ...form, ett_dias: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">BL</Label>
                    <Select value={form.bl_pre_pos} onValueChange={(v) => setForm({ ...form, bl_pre_pos: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PRE">Pré</SelectItem>
                        <SelectItem value="POS">Pós</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Desembaraço</Label>
                    <Input type="number" value={form.dias_desembaraco} onChange={(e) => setForm({ ...form, dias_desembaraco: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Transp. Nac.</Label>
                    <Input type="number" value={form.transporte_nacional_dias} onChange={(e) => setForm({ ...form, transporte_nacional_dias: +e.target.value })} />
                  </div>
                </div>
              </div>

              {form.data_pedido && (
                <div className="col-span-2 bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold mb-3 text-sm flex items-center gap-1"><Calendar className="w-4 h-4" /> Timeline Prevista</h3>
                  <div className="flex items-center gap-2 text-xs">
                    {[
                      { label: "Pedido", date: form.data_pedido, icon: <Package className="w-3 h-3" /> },
                      { label: "Embarque", date: datasPreview.embarque_prev, icon: <Ship className="w-3 h-3" /> },
                      { label: "ETA", date: datasPreview.eta_prev, icon: <Anchor className="w-3 h-3" /> },
                      { label: "BL", date: datasPreview.bl_prev, icon: <FileCheck className="w-3 h-3" /> },
                      { label: "Desemb.", date: datasPreview.desembaraco_prev, icon: <FileCheck className="w-3 h-3" /> },
                      { label: "Vendas", date: datasPreview.inicio_vendas_prev, icon: <Truck className="w-3 h-3" /> },
                    ].map((step, i) => (
                      <div key={i} className="flex items-center gap-1">
                        {i > 0 && <div className="w-6 h-px bg-primary/30" />}
                        <div className="flex flex-col items-center gap-0.5 min-w-[60px]">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary">{step.icon}</div>
                          <span className="font-medium">{step.label}</span>
                          <span className="text-muted-foreground">{fmtDate(step.date)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="col-span-2 border-t pt-4 mt-2">
                <h3 className="font-semibold mb-3 text-sm">Adiantamento</h3>
                <div className="flex items-center gap-4">
                  <Switch checked={form.adiantamento_ativo} onCheckedChange={(v) => setForm({ ...form, adiantamento_ativo: v })} />
                  <Label>Tem adiantamento?</Label>
                  {form.adiantamento_ativo && (
                    <div className="flex items-center gap-2">
                      <Input type="number" className="w-24" value={form.adiantamento_percentual} onChange={(e) => setForm({ ...form, adiantamento_percentual: +e.target.value })} />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="col-span-2 space-y-2">
                <Label>Detalhamento</Label>
                <Input value={form.detalhamento || ""} onChange={(e) => setForm({ ...form, detalhamento: e.target.value })} placeholder="Observações sobre a importação" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || !form.importacao_id}>
                {saveMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total", value: importacoes.length, color: "text-foreground" },
          { label: "Em Trânsito", value: importacoes.filter(i => i.status === "TRANSITO" || i.status === "EMBARQUE").length, color: "text-warning" },
          { label: "Desembaraço", value: importacoes.filter(i => i.status === "DESEMBARACO").length, color: "text-secondary" },
          { label: "Concluídas", value: importacoes.filter(i => i.status === "CONCLUIDO").length, color: "text-success" },
        ].map((s, i) => (
          <Card key={i} className="glass-card">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : importacoes.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">Nenhuma importação cadastrada</p>
            <Button className="mt-4" onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1" /> Criar primeira importação</Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Pedido</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Frete</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>ETA</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {importacoes.map((imp) => (
                <TableRow key={imp.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleEdit(imp)}>
                  <TableCell className="font-mono text-sm font-medium">{imp.importacao_id}</TableCell>
                  <TableCell>{imp.numero_pedido || "—"}</TableCell>
                  <TableCell>{imp.fornecedor_id || "—"}</TableCell>
                  <TableCell>{fmtMoney(imp.valor_pedido_moeda, imp.moeda)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{imp.tipo_frete}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${statusColors[imp.status] || "bg-muted text-muted-foreground"} text-xs gap-1`}>
                      {statusIcons[imp.status]}
                      {imp.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{fmtDate(imp.eta_prev)}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); handleEdit(imp); }}>Editar</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
