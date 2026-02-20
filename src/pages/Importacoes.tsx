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

// ---- Itens da Importação (sub-component) ----
function ItensImportacao({ importacaoId }: { importacaoId: string }) {
  const queryClient = useQueryClient();
  const [itemForm, setItemForm] = useState({
    produto_id: "",
    quantidade: 1,
    preco_unitario_moeda: 0,
    margem_estimada_percentual: 0,
    preco_venda_estimado_brl: 0,
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("produtos" as any).select("*").order("codigo_item");
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: itens = [] } = useQuery({
    queryKey: ["importacao_itens", importacaoId],
    queryFn: async () => {
      if (!importacaoId) return [];
      const { data, error } = await supabase.from("importacao_itens" as any)
        .select("*, produtos(codigo_item, descricao)")
        .eq("importacao_id", importacaoId)
        .order("created_at");
      if (error) throw error;
      return data as any[];
    },
    enabled: !!importacaoId,
  });

  const addItem = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase.from("importacao_itens" as any) as any).insert({
        importacao_id: importacaoId,
        ...itemForm,
        produto_id: itemForm.produto_id || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["importacao_itens", importacaoId] });
      setItemForm({ produto_id: "", quantidade: 1, preco_unitario_moeda: 0, margem_estimada_percentual: 0, preco_venda_estimado_brl: 0 });
      toast.success("Item adicionado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from("importacao_itens" as any) as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["importacao_itens", importacaoId] }),
    onError: (e: any) => toast.error(e.message),
  });

  const totalMoeda = itens.reduce((s: number, i: any) => s + (i.quantidade * i.preco_unitario_moeda), 0);

  return (
    <div className="space-y-4">
      {!importacaoId && (
        <p className="text-sm text-muted-foreground text-center py-4">Salve a importação primeiro para adicionar itens.</p>
      )}
      {importacaoId && (
        <>
          <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
            <h4 className="text-sm font-semibold">Adicionar Item</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Produto</Label>
                <Select value={itemForm.produto_id} onValueChange={(v) => {
                  const prod = produtos.find((p: any) => p.id === v);
                  setItemForm({ ...itemForm, produto_id: v, preco_unitario_moeda: prod?.preco_compra_padrao ?? 0 });
                }}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {produtos.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>{p.codigo_item} — {p.descricao}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Qtd</Label>
                <Input type="number" className="h-8 text-xs" value={itemForm.quantidade} onChange={(e) => setItemForm({ ...itemForm, quantidade: +e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Preço Unit. (moeda)</Label>
                <Input type="number" step="0.0001" className="h-8 text-xs" value={itemForm.preco_unitario_moeda} onChange={(e) => setItemForm({ ...itemForm, preco_unitario_moeda: +e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Margem Est. (%)</Label>
                <Input type="number" step="0.01" className="h-8 text-xs" value={itemForm.margem_estimada_percentual} onChange={(e) => setItemForm({ ...itemForm, margem_estimada_percentual: +e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Preço Venda Est. (BRL)</Label>
                <Input type="number" step="0.01" className="h-8 text-xs" value={itemForm.preco_venda_estimado_brl} onChange={(e) => setItemForm({ ...itemForm, preco_venda_estimado_brl: +e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => addItem.mutate()} disabled={!itemForm.produto_id || addItem.isPending}>
                <Plus className="w-3 h-3 mr-1" /> Adicionar
              </Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Qtd</TableHead>
                <TableHead className="text-right">Preço Unit.</TableHead>
                <TableHead className="text-right">Total Moeda</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="text-right">Venda Est.</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground text-sm">Nenhum item adicionado</TableCell></TableRow>
              ) : itens.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs">{item.produtos?.codigo_item || "—"}</TableCell>
                  <TableCell className="text-xs">{item.produtos?.descricao || "—"}</TableCell>
                  <TableCell className="text-right text-xs">{fmtNumber(item.quantidade)}</TableCell>
                  <TableCell className="text-right text-xs font-mono">{fmtNumber(item.preco_unitario_moeda)}</TableCell>
                  <TableCell className="text-right text-xs font-mono">{fmtNumber(item.quantidade * item.preco_unitario_moeda)}</TableCell>
                  <TableCell className="text-right text-xs">{item.margem_estimada_percentual != null ? `${fmtNumber(item.margem_estimada_percentual)}%` : "—"}</TableCell>
                  <TableCell className="text-right text-xs font-mono">{item.preco_venda_estimado_brl ? fmtMoney(item.preco_venda_estimado_brl) : "—"}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" className="text-destructive h-6 w-6 p-0" onClick={() => removeItem.mutate(item.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {itens.length > 0 && (
            <div className="flex justify-end text-sm font-semibold border-t pt-2">
              Total: {fmtNumber(totalMoeda)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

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
  grupo_desembaraco_id: "",
  status: "PEDIDO",
};

// Inline creation dialog component
function InlineCreateDialog({
  title, trigger, children, open, onOpenChange,
}: {
  title: string; trigger: React.ReactNode; children: React.ReactNode;
  open: boolean; onOpenChange: (o: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export default function Importacoes() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Inline creation states
  const [newFornOpen, setNewFornOpen] = useState(false);
  const [newForn, setNewForn] = useState({ fornecedor_id: "", nome: "", ativo: true });
  const [newGrupoOpen, setNewGrupoOpen] = useState(false);
  const [newGrupo, setNewGrupo] = useState({
    grupo_id: "", descricao: "", base_calculo: "PRODUTO",
    aliquota_ii: 0, aliquota_ipi: 0, aliquota_pis: 0, aliquota_cofins: 0,
    aliquota_icms: 0, aliquota_afrmm: 0, valor_siscomex: 0,
    aliquota_armazenagem: 0, valor_capatazia: 0, valor_despachante: 0, valor_outros: 0,
  });
  const [newRegraOpen, setNewRegraOpen] = useState(false);
  const [newRegra, setNewRegra] = useState({ regra_id: "", forma_id: "", momento_base: "PEDIDO", observacao: "" });
  const [newParcelas, setNewParcelas] = useState<{ parcela_n: number; percentual: number; dias_apos: number }[]>([]);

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

  const { data: gruposDesembaraco = [] } = useQuery({
    queryKey: ["grupo_desembaraco"],
    queryFn: async () => {
      const { data, error } = await supabase.from("grupo_desembaraco").select("*").order("grupo_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: formasPgto = [] } = useQuery({
    queryKey: ["formas_pagamento"],
    queryFn: async () => {
      const { data, error } = await supabase.from("formas_pagamento").select("*").eq("ativo", true);
      if (error) throw error;
      return data;
    },
  });

  // Calculate desembaraço value from grupo
  const calcDesembaracoFromGrupo = (grupoId: string, valorPedido: number, valorFrete: number) => {
    const grupo = gruposDesembaraco.find((g: any) => g.grupo_id === grupoId);
    if (!grupo) return 0;
    const base = grupo.base_calculo === "PRODUTO" ? valorPedido : valorPedido + valorFrete;
    const total =
      base * (grupo.aliquota_ii / 100) +
      base * (grupo.aliquota_ipi / 100) +
      base * (grupo.aliquota_pis / 100) +
      base * (grupo.aliquota_cofins / 100) +
      base * (grupo.aliquota_icms / 100) +
      base * (grupo.aliquota_afrmm / 100) +
      base * (grupo.aliquota_armazenagem / 100) +
      grupo.valor_siscomex +
      grupo.valor_capatazia +
      grupo.valor_despachante +
      grupo.valor_outros;
    return Math.round(total * 100) / 100;
  };

  const handleGrupoChange = (grupoId: string) => {
    const valorDesembaraco = calcDesembaracoFromGrupo(grupoId, form.valor_pedido_moeda, form.valor_frete_moeda);
    setForm({ ...form, grupo_desembaraco_id: grupoId, valor_desembaraco_brl: valorDesembaraco });
  };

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
        grupo_desembaraco_id: formData.grupo_desembaraco_id || null,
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
      await supabase.from("eventos_financeiros").delete().eq("importacao_id", imp.importacao_id);
      await supabase.from("recebiveis").delete().eq("importacao_id", imp.importacao_id);
      await supabase.from("vendas_previsao").delete().eq("importacao_id", imp.importacao_id);
      await (supabase.from("importacao_itens" as any) as any).delete().eq("importacao_id", imp.importacao_id);
      const { error } = await supabase.from("importacoes").delete().eq("id", imp.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["importacoes"] });
      toast.success("Importação e registros relacionados excluídos!");
    },
    onError: (e) => toast.error("Erro ao excluir: " + e.message),
  });

  // Inline creation mutations
  const saveFornMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("fornecedores").insert(newForn);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fornecedores"] });
      setNewFornOpen(false);
      setForm({ ...form, fornecedor_id: newForn.fornecedor_id });
      setNewForn({ fornecedor_id: "", nome: "", ativo: true });
      toast.success("Fornecedor criado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveGrupoMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("grupo_desembaraco").insert(newGrupo);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grupo_desembaraco"] });
      setNewGrupoOpen(false);
      setForm({ ...form, grupo_desembaraco_id: newGrupo.grupo_id });
      setNewGrupo({
        grupo_id: "", descricao: "", base_calculo: "PRODUTO",
        aliquota_ii: 0, aliquota_ipi: 0, aliquota_pis: 0, aliquota_cofins: 0,
        aliquota_icms: 0, aliquota_afrmm: 0, valor_siscomex: 0,
        aliquota_armazenagem: 0, valor_capatazia: 0, valor_despachante: 0, valor_outros: 0,
      });
      toast.success("Grupo criado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveRegraMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("regras_pagamento").insert(newRegra);
      if (error) throw error;
      if (newParcelas.length > 0) {
        const { error: pe } = await supabase.from("regras_pagamento_parcelas").insert(
          newParcelas.map(p => ({ regra_id: newRegra.regra_id, ...p }))
        );
        if (pe) throw pe;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["regras_pagamento"] });
      setNewRegraOpen(false);
      setNewRegra({ regra_id: "", forma_id: "", momento_base: "PEDIDO", observacao: "" });
      setNewParcelas([]);
      toast.success("Regra criada!");
    },
    onError: (e: any) => toast.error(e.message),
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
      grupo_desembaraco_id: imp.grupo_desembaraco_id || "",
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
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        <Button type="button" variant="ghost" size="sm" className="h-5 px-1 text-[10px]" onClick={() => setNewRegraOpen(true)}>
          <Plus className="w-3 h-3" />
        </Button>
      </div>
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
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        <Button type="button" variant="ghost" size="sm" className="h-5 px-1 text-[10px]" onClick={() => setNewFornOpen(true)}>
          <Plus className="w-3 h-3" />
        </Button>
      </div>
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
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="geral">Geral</TabsTrigger>
                <TabsTrigger value="prazos">Prazos & Etapas</TabsTrigger>
                <TabsTrigger value="desembaraco">Desembaraço</TabsTrigger>
                <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
                <TabsTrigger value="itens">Itens</TabsTrigger>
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
                    <div className="flex items-center justify-between">
                      <Label>Fornecedor</Label>
                      <Button type="button" variant="ghost" size="sm" className="h-5 px-1 text-[10px]" onClick={() => setNewFornOpen(true)}>
                        <Plus className="w-3 h-3 mr-0.5" /> Novo
                      </Button>
                    </div>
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
                    <Input type="number" value={form.valor_pedido_moeda} onChange={(e) => {
                      const val = +e.target.value;
                      const newForm = { ...form, valor_pedido_moeda: val };
                      if (form.grupo_desembaraco_id) {
                        newForm.valor_desembaraco_brl = calcDesembaracoFromGrupo(form.grupo_desembaraco_id, val, form.valor_frete_moeda);
                      }
                      setForm(newForm);
                    }} />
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
                    <Input type="number" value={form.valor_frete_moeda} onChange={(e) => {
                      const val = +e.target.value;
                      const newForm = { ...form, valor_frete_moeda: val };
                      if (form.grupo_desembaraco_id) {
                        newForm.valor_desembaraco_brl = calcDesembaracoFromGrupo(form.grupo_desembaraco_id, form.valor_pedido_moeda, val);
                      }
                      setForm(newForm);
                    }} />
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

              {/* New Desembaraço tab */}
              <TabsContent value="desembaraco" className="space-y-4 mt-4">
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Grupo de Desembaraço</Label>
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewGrupoOpen(true)}>
                      <Plus className="w-3 h-3 mr-1" /> Novo Grupo
                    </Button>
                  </div>
                  <Select value={form.grupo_desembaraco_id} onValueChange={handleGrupoChange}>
                    <SelectTrigger><SelectValue placeholder="Selecione o grupo de desembaraço" /></SelectTrigger>
                    <SelectContent>
                      {gruposDesembaraco.map((g: any) => (
                        <SelectItem key={g.grupo_id} value={g.grupo_id}>{g.grupo_id} - {g.descricao}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {form.grupo_desembaraco_id && (() => {
                    const grupo = gruposDesembaraco.find((g: any) => g.grupo_id === form.grupo_desembaraco_id);
                    if (!grupo) return null;
                    const base = grupo.base_calculo === "PRODUTO" ? form.valor_pedido_moeda : form.valor_pedido_moeda + form.valor_frete_moeda;
                    return (
                      <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                        <h4 className="font-semibold text-sm">Detalhamento do Cálculo (base: {fmtNumber(base)} {form.moeda})</h4>
                        <div className="grid grid-cols-4 gap-3 text-sm">
                          {[
                            { label: "II", value: base * grupo.aliquota_ii / 100, pct: grupo.aliquota_ii },
                            { label: "IPI", value: base * grupo.aliquota_ipi / 100, pct: grupo.aliquota_ipi },
                            { label: "PIS", value: base * grupo.aliquota_pis / 100, pct: grupo.aliquota_pis },
                            { label: "COFINS", value: base * grupo.aliquota_cofins / 100, pct: grupo.aliquota_cofins },
                            { label: "ICMS", value: base * grupo.aliquota_icms / 100, pct: grupo.aliquota_icms },
                            { label: "AFRMM", value: base * grupo.aliquota_afrmm / 100, pct: grupo.aliquota_afrmm },
                            { label: "Armazenagem", value: base * grupo.aliquota_armazenagem / 100, pct: grupo.aliquota_armazenagem },
                            { label: "SISCOMEX", value: grupo.valor_siscomex, pct: null },
                            { label: "Capatazia", value: grupo.valor_capatazia, pct: null },
                            { label: "Despachante", value: grupo.valor_despachante, pct: null },
                            { label: "Outros", value: grupo.valor_outros, pct: null },
                          ].map(item => (
                            <div key={item.label} className="flex justify-between border-b border-border/50 pb-1">
                              <span className="text-muted-foreground text-xs">{item.label} {item.pct != null ? `(${fmtPercent(item.pct)})` : ""}</span>
                              <span className="font-mono text-xs">{fmtNumber(item.value)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="border-t pt-2 flex justify-between font-semibold">
                          <span>Total Desembaraço</span>
                          <span className="font-mono">{fmtNumber(form.valor_desembaraco_brl)}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="space-y-1">
                    <Label className="text-xs">Valor Desemb. Manual (BRL) - sobrescreve o cálculo</Label>
                    <Input type="number" value={form.valor_desembaraco_brl} onChange={(e) => setForm({ ...form, valor_desembaraco_brl: +e.target.value })} />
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
                  <div className="grid grid-cols-2 gap-3">
                    <FornecedorSelect label="Fornecedor" value={form.desembaraco_fornecedor_id} onChange={(v) => setForm({ ...form, desembaraco_fornecedor_id: v })} />
                    <RegraSelect label="Regra" value={form.desembaraco_regra_id} onChange={(v) => setForm({ ...form, desembaraco_regra_id: v })} />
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

              <TabsContent value="itens" className="mt-4">
                <ItensImportacao importacaoId={form.importacao_id} />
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

      {/* Inline: New Fornecedor */}
      <InlineCreateDialog title="Novo Fornecedor" trigger={<span />} open={newFornOpen} onOpenChange={setNewFornOpen}>
        <div className="space-y-4">
          <div className="space-y-2"><Label>ID *</Label><Input value={newForn.fornecedor_id} onChange={(e) => setNewForn({ ...newForn, fornecedor_id: e.target.value })} /></div>
          <div className="space-y-2"><Label>Nome *</Label><Input value={newForn.nome} onChange={(e) => setNewForn({ ...newForn, nome: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewFornOpen(false)}>Cancelar</Button>
            <Button onClick={() => saveFornMutation.mutate()} disabled={!newForn.fornecedor_id || !newForn.nome}>Salvar</Button>
          </div>
        </div>
      </InlineCreateDialog>

      {/* Inline: New Grupo Desembaraço */}
      <InlineCreateDialog title="Novo Grupo de Desembaraço" trigger={<span />} open={newGrupoOpen} onOpenChange={setNewGrupoOpen}>
        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>ID Grupo *</Label><Input value={newGrupo.grupo_id} onChange={(e) => setNewGrupo({ ...newGrupo, grupo_id: e.target.value })} /></div>
            <div className="space-y-2"><Label>Descrição *</Label><Input value={newGrupo.descricao} onChange={(e) => setNewGrupo({ ...newGrupo, descricao: e.target.value })} /></div>
          </div>
          <div className="space-y-2">
            <Label>Base de Cálculo</Label>
            <Select value={newGrupo.base_calculo} onValueChange={(v) => setNewGrupo({ ...newGrupo, base_calculo: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PRODUTO">Produto</SelectItem>
                <SelectItem value="PRODUTO_FRETE">Produto + Frete</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <h4 className="text-sm font-semibold">Alíquotas (%)</h4>
          <div className="grid grid-cols-4 gap-2">
            {(["ii", "ipi", "pis", "cofins", "icms", "afrmm", "armazenagem"] as const).map(key => (
              <div key={key} className="space-y-1">
                <Label className="text-xs uppercase">{key}</Label>
                <Input type="number" step="0.01" value={(newGrupo as any)[`aliquota_${key}`]} onChange={(e) => setNewGrupo({ ...newGrupo, [`aliquota_${key}`]: +e.target.value })} />
              </div>
            ))}
          </div>
          <h4 className="text-sm font-semibold">Valores Fixos (BRL)</h4>
          <div className="grid grid-cols-4 gap-2">
            {[
              { key: "valor_siscomex", label: "SISCOMEX" },
              { key: "valor_capatazia", label: "Capatazia" },
              { key: "valor_despachante", label: "Despachante" },
              { key: "valor_outros", label: "Outros" },
            ].map(item => (
              <div key={item.key} className="space-y-1">
                <Label className="text-xs">{item.label}</Label>
                <Input type="number" step="0.01" value={(newGrupo as any)[item.key]} onChange={(e) => setNewGrupo({ ...newGrupo, [item.key]: +e.target.value })} />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewGrupoOpen(false)}>Cancelar</Button>
            <Button onClick={() => saveGrupoMutation.mutate()} disabled={!newGrupo.grupo_id || !newGrupo.descricao}>Salvar</Button>
          </div>
        </div>
      </InlineCreateDialog>

      {/* Inline: New Regra Pagamento */}
      <InlineCreateDialog title="Nova Regra de Pagamento" trigger={<span />} open={newRegraOpen} onOpenChange={setNewRegraOpen}>
        <div className="space-y-4">
          <div className="space-y-2"><Label>ID Regra *</Label><Input value={newRegra.regra_id} onChange={(e) => setNewRegra({ ...newRegra, regra_id: e.target.value })} /></div>
          <div className="space-y-2">
            <Label>Forma de Pagamento *</Label>
            <Select value={newRegra.forma_id} onValueChange={(v) => setNewRegra({ ...newRegra, forma_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{formasPgto.map(f => <SelectItem key={f.forma_id} value={f.forma_id}>{f.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Momento Base</Label>
            <Select value={newRegra.momento_base} onValueChange={(v) => setNewRegra({ ...newRegra, momento_base: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["PEDIDO", "EMBARQUE", "ETA", "DESEMBARACO", "LIBERADO", "RECEBIDO"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="border-t pt-3">
            <div className="flex justify-between items-center mb-2">
              <Label>Parcelas</Label>
              <Button size="sm" variant="outline" onClick={() => setNewParcelas([...newParcelas, { parcela_n: newParcelas.length + 1, percentual: 100, dias_apos: 0 }])}>
                <Plus className="w-3 h-3 mr-1" /> Parcela
              </Button>
            </div>
            {newParcelas.map((p, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 mb-2">
                <Input type="number" placeholder="%" value={p.percentual} onChange={(e) => { const np = [...newParcelas]; np[i].percentual = +e.target.value; setNewParcelas(np); }} />
                <Input type="number" placeholder="Dias" value={p.dias_apos} onChange={(e) => { const np = [...newParcelas]; np[i].dias_apos = +e.target.value; setNewParcelas(np); }} />
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setNewParcelas(newParcelas.filter((_, j) => j !== i))}>Remover</Button>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewRegraOpen(false)}>Cancelar</Button>
            <Button onClick={() => saveRegraMutation.mutate()} disabled={!newRegra.regra_id || !newRegra.forma_id}>Salvar</Button>
          </div>
        </div>
      </InlineCreateDialog>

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
    </div>
  );
}
