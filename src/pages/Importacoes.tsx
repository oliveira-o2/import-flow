import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Package, Ship, Anchor, FileCheck, Truck, Trash2 } from "lucide-react";
import { calcularDatas } from "@/lib/date-engine";
import { fmtDate, fmtMoney, fmtNumber, fmtPercent } from "@/lib/formatters";
import { ImportacaoTimeline } from "@/components/ImportacaoTimeline";
import { toast } from "sonner";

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
  desembaraco_saida_dias: 5,
  ett_dias: 30,
  dias_desembaraco: 15,
  transporte_nacional_dias: 5,
  adiantamento_ativo: false,
  adiantamento_percentual: 0,
  adiantamento_regra_id: "",
  saldo_regra_id: "",
  frete_regra_id: "",
  frete_fornecedor_id: "",
  desembaraco_regra_id: "",
  desembaraco_fornecedor_id: "",
  transporte_regra_id: "",
  transporte_fornecedor_id: "",
  valor_frete_nac_brl: 0,
  valor_desembaraco_brl: 0,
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

  const { data: regras = [] } = useQuery({
    queryKey: ["regras_pagamento"],
    queryFn: async () => {
      const { data, error } = await supabase.from("regras_pagamento").select("*").order("regra_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: etapasModelo = [] } = useQuery({
    queryKey: ["etapas_modelo"],
    queryFn: async () => {
      const { data, error } = await supabase.from("etapas_modelo").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (formData: typeof form) => {
      const datas = calcularDatas({
        data_pedido: formData.data_pedido || null,
        dias_preparacao: formData.dias_preparacao,
        desembaraco_saida_dias: formData.desembaraco_saida_dias,
        ett_dias: formData.ett_dias,
        dias_desembaraco: formData.dias_desembaraco,
        transporte_nacional_dias: formData.transporte_nacional_dias,
      });

      const payload = {
        ...formData,
        data_pedido: formData.data_pedido || null,
        fornecedor_id: formData.fornecedor_id || null,
        adiantamento_regra_id: formData.adiantamento_regra_id || null,
        saldo_regra_id: formData.saldo_regra_id || null,
        frete_regra_id: formData.frete_regra_id || null,
        frete_fornecedor_id: formData.frete_fornecedor_id || null,
        desembaraco_regra_id: formData.desembaraco_regra_id || null,
        desembaraco_fornecedor_id: formData.desembaraco_fornecedor_id || null,
        transporte_regra_id: formData.transporte_regra_id || null,
        transporte_fornecedor_id: formData.transporte_fornecedor_id || null,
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

  const deleteMutation = useMutation({
    mutationFn: async (imp: any) => {
      // Delete dependent records first
      await supabase.from("eventos_financeiros").delete().eq("importacao_id", imp.importacao_id);
      await supabase.from("recebiveis").delete().eq("importacao_id", imp.importacao_id);
      await supabase.from("vendas_previsao").delete().eq("importacao_id", imp.importacao_id);
      const { error } = await supabase.from("importacoes").delete().eq("id", imp.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["importacoes"] });
      toast.success("Importação e registros relacionados excluídos!");
    },
    onError: (e) => toast.error("Erro ao excluir: " + e.message),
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
      desembaraco_saida_dias: imp.desembaraco_saida_dias ?? 5,
      ett_dias: imp.ett_dias,
      dias_desembaraco: imp.dias_desembaraco,
      transporte_nacional_dias: imp.transporte_nacional_dias,
      adiantamento_ativo: imp.adiantamento_ativo,
      adiantamento_percentual: imp.adiantamento_percentual,
      adiantamento_regra_id: imp.adiantamento_regra_id || "",
      saldo_regra_id: imp.saldo_regra_id || "",
      frete_regra_id: imp.frete_regra_id || "",
      frete_fornecedor_id: imp.frete_fornecedor_id || "",
      desembaraco_regra_id: imp.desembaraco_regra_id || "",
      desembaraco_fornecedor_id: imp.desembaraco_fornecedor_id || "",
      transporte_regra_id: imp.transporte_regra_id || "",
      transporte_fornecedor_id: imp.transporte_fornecedor_id || "",
      valor_frete_nac_brl: imp.valor_frete_nac_brl ?? 0,
      valor_desembaraco_brl: imp.valor_desembaraco_brl ?? 0,
      status: imp.status,
    });
    setEditingId(imp.id);
    setOpen(true);
  };

  const applyTemplate = (templateId: string) => {
    const t = etapasModelo.find((e: any) => e.id === templateId);
    if (t) {
      setForm({
        ...form,
        dias_preparacao: t.dias_preparacao,
        desembaraco_saida_dias: t.desembaraco_saida_dias,
        ett_dias: t.ett_dias,
        dias_desembaraco: t.dias_desembaraco,
        transporte_nacional_dias: t.transporte_nacional_dias,
      });
    }
  };

  const datasPreview = calcularDatas({
    data_pedido: form.data_pedido || null,
    dias_preparacao: form.dias_preparacao,
    desembaraco_saida_dias: form.desembaraco_saida_dias,
    ett_dias: form.ett_dias,
    dias_desembaraco: form.dias_desembaraco,
    transporte_nacional_dias: form.transporte_nacional_dias,
  });

  const RegraSelect = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Regra" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="CASH">CASH (à vista)</SelectItem>
          {regras.map((r: any) => (
            <SelectItem key={r.regra_id} value={r.regra_id}>{r.regra_id}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const FornecedorSelect = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Fornecedor" /></SelectTrigger>
        <SelectContent>
          {fornecedores.map((f: any) => (
            <SelectItem key={f.fornecedor_id} value={f.fornecedor_id}>{f.nome}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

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
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar" : "Nova"} Importação</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="geral" className="mt-2">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="geral">Geral</TabsTrigger>
                <TabsTrigger value="prazos">Prazos & Etapas</TabsTrigger>
                <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
              </TabsList>

              <TabsContent value="geral" className="space-y-4 mt-4">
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
                        {fornecedores.map((f: any) => (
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
                    <Label>Valor do Frete Int. ({form.moeda})</Label>
                    <Input type="number" value={form.valor_frete_moeda} onChange={(e) => setForm({ ...form, valor_frete_moeda: +e.target.value })} />
                  </div>
                  {form.tipo_frete === "CIF" && (
                    <div className="col-span-2 flex items-center gap-2">
                      <Switch checked={form.cif_pagamento_separado} onCheckedChange={(v) => setForm({ ...form, cif_pagamento_separado: v })} />
                      <Label>CIF com pagamento separado?</Label>
                    </div>
                  )}
                  <div className="col-span-2 space-y-2">
                    <Label>Detalhamento</Label>
                    <Input value={form.detalhamento || ""} onChange={(e) => setForm({ ...form, detalhamento: e.target.value })} placeholder="Observações" />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="prazos" className="space-y-4 mt-4">
                {etapasModelo.length > 0 && (
                  <div className="space-y-2">
                    <Label>Modelo de Etapas</Label>
                    <Select onValueChange={applyTemplate}>
                      <SelectTrigger><SelectValue placeholder="Aplicar modelo pré-definido..." /></SelectTrigger>
                      <SelectContent>
                        {etapasModelo.map((t: any) => (
                          <SelectItem key={t.id} value={t.id}>{t.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Preparação (dias)</Label>
                    <Input type="number" value={form.dias_preparacao} onChange={(e) => setForm({ ...form, dias_preparacao: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Desemb. Saída (dias)</Label>
                    <Input type="number" value={form.desembaraco_saida_dias} onChange={(e) => setForm({ ...form, desembaraco_saida_dias: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ETT (dias)</Label>
                    <Input type="number" value={form.ett_dias} onChange={(e) => setForm({ ...form, ett_dias: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Desemb. Chegada (dias)</Label>
                    <Input type="number" value={form.dias_desembaraco} onChange={(e) => setForm({ ...form, dias_desembaraco: +e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Transp. Nacional (dias)</Label>
                    <Input type="number" value={form.transporte_nacional_dias} onChange={(e) => setForm({ ...form, transporte_nacional_dias: +e.target.value })} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="pagamentos" className="space-y-4 mt-4">
                {/* Adiantamento */}
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-4">
                    <Switch checked={form.adiantamento_ativo} onCheckedChange={(v) => setForm({ ...form, adiantamento_ativo: v })} />
                    <Label className="font-semibold">Adiantamento</Label>
                    {form.adiantamento_ativo && (
                      <div className="flex items-center gap-2">
                        <Input type="number" className="w-24 h-8" value={form.adiantamento_percentual} onChange={(e) => setForm({ ...form, adiantamento_percentual: +e.target.value })} />
                        <span className="text-sm text-muted-foreground">%</span>
                      </div>
                    )}
                  </div>
                  {form.adiantamento_ativo && (
                    <div className="grid grid-cols-2 gap-3">
                      <RegraSelect label="Regra Adiantamento" value={form.adiantamento_regra_id} onChange={(v) => setForm({ ...form, adiantamento_regra_id: v })} />
                      <RegraSelect label="Regra Saldo" value={form.saldo_regra_id} onChange={(v) => setForm({ ...form, saldo_regra_id: v })} />
                    </div>
                  )}
                  {!form.adiantamento_ativo && (
                    <RegraSelect label="Regra Pagamento Produto" value={form.saldo_regra_id} onChange={(v) => setForm({ ...form, saldo_regra_id: v })} />
                  )}
                </div>

                {/* Frete */}
                <div className="border rounded-lg p-4 space-y-3">
                  <Label className="font-semibold">Frete Internacional</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <FornecedorSelect label="Fornecedor Frete" value={form.frete_fornecedor_id} onChange={(v) => setForm({ ...form, frete_fornecedor_id: v })} />
                    <RegraSelect label="Regra Frete" value={form.frete_regra_id} onChange={(v) => setForm({ ...form, frete_regra_id: v })} />
                  </div>
                </div>

                {/* Desembaraço */}
                <div className="border rounded-lg p-4 space-y-3">
                  <Label className="font-semibold">Desembaraço</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <FornecedorSelect label="Fornecedor" value={form.desembaraco_fornecedor_id} onChange={(v) => setForm({ ...form, desembaraco_fornecedor_id: v })} />
                    <RegraSelect label="Regra" value={form.desembaraco_regra_id} onChange={(v) => setForm({ ...form, desembaraco_regra_id: v })} />
                    <div className="space-y-1">
                      <Label className="text-xs">Valor Desemb. (BRL)</Label>
                      <Input type="number" className="h-8 text-xs" value={form.valor_desembaraco_brl} onChange={(e) => setForm({ ...form, valor_desembaraco_brl: +e.target.value })} />
                    </div>
                  </div>
                </div>

                {/* Transporte Nacional */}
                <div className="border rounded-lg p-4 space-y-3">
                  <Label className="font-semibold">Transporte Nacional</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <FornecedorSelect label="Fornecedor" value={form.transporte_fornecedor_id} onChange={(v) => setForm({ ...form, transporte_fornecedor_id: v })} />
                    <RegraSelect label="Regra" value={form.transporte_regra_id} onChange={(v) => setForm({ ...form, transporte_regra_id: v })} />
                    <div className="space-y-1">
                      <Label className="text-xs">Valor Frete Nac. (BRL)</Label>
                      <Input type="number" className="h-8 text-xs" value={form.valor_frete_nac_brl} onChange={(e) => setForm({ ...form, valor_frete_nac_brl: +e.target.value })} />
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="timeline" className="mt-4">
                {form.data_pedido ? (
                  <div className="bg-muted/50 rounded-lg p-6">
                    <h3 className="font-semibold mb-4 text-sm">Timeline Prevista</h3>
                    <ImportacaoTimeline importacao={{
                      data_pedido: form.data_pedido,
                      preparacao_prev: datasPreview.preparacao_prev,
                      desembaraco_saida_prev: datasPreview.desembaraco_saida_prev,
                      embarque_prev: datasPreview.embarque_prev,
                      eta_prev: datasPreview.eta_prev,
                      desembaraco_prev: datasPreview.desembaraco_prev,
                      liberado_prev: datasPreview.liberado_prev,
                      recebido_prev: datasPreview.recebido_prev,
                    }} />
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm text-center py-8">Informe a data do pedido para ver a timeline</p>
                )}
              </TabsContent>
            </Tabs>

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
          { label: "Em Trânsito", value: importacoes.filter((i: any) => i.status === "TRANSITO" || i.status === "EMBARQUE").length, color: "text-warning" },
          { label: "Desembaraço", value: importacoes.filter((i: any) => i.status === "DESEMBARACO").length, color: "text-secondary" },
          { label: "Concluídas", value: importacoes.filter((i: any) => i.status === "CONCLUIDO").length, color: "text-success" },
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
                <TableHead>ETA Prev.</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {importacoes.map((imp: any) => (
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
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); handleEdit(imp); }}>Editar</Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={(e) => e.stopPropagation()}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir importação?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Isso excluirá a importação {imp.importacao_id} e todos os registros associados (eventos, recebíveis, previsões de venda). Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteMutation.mutate(imp)} className="bg-destructive text-destructive-foreground">
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Dashboard Timeline - All imports */}
      {importacoes.length > 0 && (
        <Card className="glass-card">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-4">Cadeia Logística</h3>
            <div className="space-y-4">
              {importacoes.slice(0, 10).map((imp: any) => (
                <div key={imp.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-sm font-medium">{imp.importacao_id}</span>
                    <Badge className={`${statusColors[imp.status] || "bg-muted text-muted-foreground"} text-xs`}>
                      {imp.status}
                    </Badge>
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
