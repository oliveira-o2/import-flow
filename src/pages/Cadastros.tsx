import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Upload, Download, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/formatters";
import * as XLSX from "xlsx";

function CrudTab<T extends Record<string, any>>({
  title, queryKey, tableName, columns, defaultForm, idField, renderForm,
}: {
  title: string; queryKey: string; tableName: string;
  columns: { key: string; label: string; money?: boolean }[];
  defaultForm: T; idField: string;
  renderForm: (form: T, setForm: (f: T) => void, editing: boolean) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<T>(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      const { data, error } = await supabase.from(tableName as any).select("*").order("created_at" as any);
      if (error) throw error;
      return data as any[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (formData: T) => {
      if (editingId) {
        const { error } = await (supabase.from(tableName as any) as any).update(formData).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from(tableName as any) as any).insert(formData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setOpen(false); setForm(defaultForm); setEditingId(null);
      toast.success("Salvo!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from(tableName as any) as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast.success("Excluído!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(defaultForm); setEditingId(null); } }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Novo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? "Editar" : "Novo"} {title}</DialogTitle></DialogHeader>
            <div className="space-y-4">{renderForm(form, setForm, !!editingId)}</div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate(form)}>{saveMutation.isPending ? "Salvando..." : "Salvar"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map(c => <TableHead key={c.key}>{c.label}</TableHead>)}
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow><TableCell colSpan={columns.length + 1} className="text-center py-8 text-muted-foreground">Nenhum registro</TableCell></TableRow>
          ) : items.map((item) => (
            <TableRow key={item.id}>
              {columns.map(c => (
                <TableCell key={c.key}>
                  {typeof item[c.key] === "boolean"
                    ? (item[c.key] ? "Sim" : "Não")
                    : (c.money ? fmtMoney(item[c.key]) : String(item[c.key] ?? "—"))}
                </TableCell>
              ))}
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => {
                    const f = { ...defaultForm };
                    Object.keys(f).forEach(k => { (f as any)[k] = item[k] ?? (f as any)[k]; });
                    setForm(f); setEditingId(item.id); setOpen(true);
                  }}>Editar</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteMutation.mutate(item.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function Cadastros() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cadastros e Regras</h1>
        <p className="text-sm text-muted-foreground">Fornecedores, categorias, formas, regras e modelos de etapas</p>
      </div>

      <Tabs defaultValue="fornecedores">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="formas">Formas Pgto</TabsTrigger>
          <TabsTrigger value="regras">Regras Pgto</TabsTrigger>
          <TabsTrigger value="etapas">Modelos Etapas</TabsTrigger>
        </TabsList>

        <TabsContent value="fornecedores">
          <Card className="glass-card"><CardContent className="pt-6">
            <CrudTab
              title="Fornecedor" queryKey="fornecedores" tableName="fornecedores"
              columns={[
                { key: "fornecedor_id", label: "ID" },
                { key: "nome", label: "Nome" },
                { key: "tipo", label: "Tipo" },
                { key: "limite_credito", label: "Limite Crédito", money: true },
                { key: "ativo", label: "Ativo" },
              ]}
              defaultForm={{ fornecedor_id: "", nome: "", ativo: true, tipo: "Fornecedor", limite_credito: 0 }} idField="fornecedor_id"
              renderForm={(form, setForm, editing) => (
                <>
                  <div className="space-y-2"><Label>ID *</Label><Input value={form.fornecedor_id} onChange={(e) => setForm({ ...form, fornecedor_id: e.target.value })} disabled={editing} /></div>
                  <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fornecedor">Fornecedor</SelectItem>
                        <SelectItem value="Banco">Banco</SelectItem>
                        <SelectItem value="Governo">Governo</SelectItem>
                        <SelectItem value="Transporte">Transporte</SelectItem>
                        <SelectItem value="Outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Limite de Crédito (BRL)</Label>
                    <Input type="number" step="0.01" value={form.limite_credito} onChange={(e) => setForm({ ...form, limite_credito: +e.target.value })} />
                  </div>
                  <div className="flex items-center gap-2"><Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} /><Label>Ativo</Label></div>
                </>
              )}
            />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="produtos">
          <Card className="glass-card"><CardContent className="pt-6">
            <ProdutosTab />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="categorias">
          <Card className="glass-card"><CardContent className="pt-6">
            <CrudTab
              title="Categoria" queryKey="categorias" tableName="categorias"
              columns={[{ key: "categoria_id", label: "ID" }, { key: "nome", label: "Nome" }, { key: "tipo_evento", label: "Tipo" }, { key: "depara_csv", label: "De/Para CSV" }]}
              defaultForm={{ categoria_id: "", nome: "", tipo_evento: "PAGAMENTO", depara_csv: "" }} idField="categoria_id"
              renderForm={(form, setForm, editing) => (
                <>
                  <div className="space-y-2"><Label>ID Categoria *</Label><Input value={form.categoria_id} onChange={(e) => setForm({ ...form, categoria_id: e.target.value })} disabled={editing} /></div>
                  <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                  <div className="space-y-2"><Label>Tipo Evento</Label>
                    <Select value={form.tipo_evento} onValueChange={(v) => setForm({ ...form, tipo_evento: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="PAGAMENTO">Pagamento</SelectItem><SelectItem value="RECEBIMENTO">Recebimento</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>De/Para CSV</Label><Input value={form.depara_csv} onChange={(e) => setForm({ ...form, depara_csv: e.target.value })} /></div>
                </>
              )}
            />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="formas">
          <Card className="glass-card"><CardContent className="pt-6">
            <CrudTab
              title="Forma de Pagamento" queryKey="formas_pagamento" tableName="formas_pagamento"
              columns={[{ key: "forma_id", label: "ID" }, { key: "nome", label: "Nome" }, { key: "ativo", label: "Ativo" }]}
              defaultForm={{ forma_id: "", nome: "", ativo: true, descricao: "" }} idField="forma_id"
              renderForm={(form, setForm, editing) => (
                <>
                  <div className="space-y-2"><Label>ID Forma *</Label><Input value={form.forma_id} onChange={(e) => setForm({ ...form, forma_id: e.target.value })} disabled={editing} /></div>
                  <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                  <div className="space-y-2"><Label>Descrição</Label><Input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
                  <div className="flex items-center gap-2"><Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} /><Label>Ativo</Label></div>
                </>
              )}
            />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="regras">
          <Card className="glass-card"><CardContent className="pt-6"><RegrasTab /></CardContent></Card>
        </TabsContent>

        <TabsContent value="etapas">
          <Card className="glass-card"><CardContent className="pt-6">
            <CrudTab
              title="Modelo de Etapas" queryKey="etapas_modelo" tableName="etapas_modelo"
              columns={[
                { key: "nome", label: "Nome" },
                { key: "dias_preparacao", label: "Preparação" },
                { key: "desembaraco_saida_dias", label: "Desemb. Saída" },
                { key: "ett_dias", label: "ETT" },
                { key: "dias_desembaraco", label: "Desemb. Chegada" },
                { key: "transporte_nacional_dias", label: "Transp. Nac." },
              ]}
              defaultForm={{ nome: "", dias_preparacao: 30, desembaraco_saida_dias: 5, ett_dias: 30, dias_desembaraco: 15, transporte_nacional_dias: 5 }}
              idField="nome"
              renderForm={(form, setForm) => (
                <>
                  <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">Preparação (dias)</Label><Input type="number" value={form.dias_preparacao} onChange={(e) => setForm({ ...form, dias_preparacao: +e.target.value })} /></div>
                    <div className="space-y-1"><Label className="text-xs">Desemb. Saída (dias)</Label><Input type="number" value={form.desembaraco_saida_dias} onChange={(e) => setForm({ ...form, desembaraco_saida_dias: +e.target.value })} /></div>
                    <div className="space-y-1"><Label className="text-xs">ETT (dias)</Label><Input type="number" value={form.ett_dias} onChange={(e) => setForm({ ...form, ett_dias: +e.target.value })} /></div>
                    <div className="space-y-1"><Label className="text-xs">Desemb. Chegada (dias)</Label><Input type="number" value={form.dias_desembaraco} onChange={(e) => setForm({ ...form, dias_desembaraco: +e.target.value })} /></div>
                    <div className="space-y-1"><Label className="text-xs">Transp. Nacional (dias)</Label><Input type="number" value={form.transporte_nacional_dias} onChange={(e) => setForm({ ...form, transporte_nacional_dias: +e.target.value })} /></div>
                  </div>
                </>
              )}
            />
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- ProdutosTab ----------
type ProdutoRow = { codigo_item: string; descricao: string; ncm: string; preco_compra_padrao: number; moeda: string };
const defaultProduto: ProdutoRow = { codigo_item: "", descricao: "", ncm: "", preco_compra_padrao: 0, moeda: "USD" };

function ProdutosTab() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProdutoRow>(defaultProduto);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ProdutoRow[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos"],
    queryFn: async () => {
      const { data, error } = await (supabase.from("produtos" as any) as any).select("*").order("codigo_item");
      if (error) throw error;
      return data as any[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (f: ProdutoRow) => {
      if (editingId) {
        const { error } = await (supabase.from("produtos" as any) as any).update(f).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from("produtos" as any) as any).insert(f);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["produtos"] }); setOpen(false); setForm(defaultProduto); setEditingId(null); toast.success("Salvo!"); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from("produtos" as any) as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["produtos"] }); toast.success("Excluído!"); },
    onError: (e: any) => toast.error(e.message),
  });

  const bulkMutation = useMutation({
    mutationFn: async (rows: ProdutoRow[]) => {
      const { error } = await (supabase.from("produtos" as any) as any).upsert(rows, { onConflict: "codigo_item" });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["produtos"] }); setImportOpen(false); setImportRows([]); toast.success(`${importRows.length} produtos importados!`); },
    onError: (e: any) => toast.error(e.message),
  });

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
        const errors: string[] = [];
        const rows: ProdutoRow[] = raw.map((r, i) => {
          const codigo = String(r["codigo_item"] || r["Código"] || r["CODIGO"] || r["codigo"] || "").trim();
          const descricao = String(r["descricao"] || r["Descrição"] || r["DESCRICAO"] || "").trim();
          if (!codigo) errors.push(`Linha ${i + 2}: codigo_item vazio`);
          if (!descricao) errors.push(`Linha ${i + 2}: descricao vazia`);
          return {
            codigo_item: codigo,
            descricao,
            ncm: String(r["ncm"] || r["NCM"] || "").trim(),
            preco_compra_padrao: parseFloat(String(r["preco_compra_padrao"] || r["Preço"] || r["preco"] || 0).replace(",", ".")) || 0,
            moeda: String(r["moeda"] || r["Moeda"] || "USD").trim().toUpperCase(),
          };
        });
        setImportErrors(errors);
        setImportRows(rows);
        setImportOpen(true);
      } catch (e: any) {
        toast.error("Erro ao ler arquivo: " + e.message);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { codigo_item: "ITEM-001", descricao: "Produto Exemplo", ncm: "0000.00.00", preco_compra_padrao: 10.50, moeda: "USD" },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Produtos");
    XLSX.writeFile(wb, "modelo_produtos.xlsx");
  };

  return (
    <div className="space-y-4">
      {/* Actions bar */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={downloadTemplate}>
            <Download className="w-4 h-4 mr-1" /> Baixar Modelo
          </Button>
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="w-4 h-4 mr-1" /> Importar Planilha
          </Button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { handleFile(f); e.target.value = ""; } }} />
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(defaultProduto); setEditingId(null); } }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Novo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? "Editar" : "Novo"} Produto</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2"><Label>Código Item *</Label><Input value={form.codigo_item} onChange={(e) => setForm({ ...form, codigo_item: e.target.value })} disabled={!!editingId} /></div>
              <div className="space-y-2"><Label>Descrição *</Label><Input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>NCM</Label><Input value={form.ncm || ""} onChange={(e) => setForm({ ...form, ncm: e.target.value })} placeholder="0000.00.00" /></div>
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
              <div className="space-y-2">
                <Label>Preço Compra Padrão ({form.moeda})</Label>
                <Input type="number" step="0.0001" value={form.preco_compra_padrao} onChange={(e) => setForm({ ...form, preco_compra_padrao: +e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate(form)} disabled={!form.codigo_item || !form.descricao}>{saveMutation.isPending ? "Salvando..." : "Salvar"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Import preview dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Prévia da Importação — {importRows.length} item(s)</DialogTitle></DialogHeader>
          {importErrors.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 space-y-1">
              <p className="text-sm font-semibold text-destructive flex items-center gap-1"><AlertCircle className="w-4 h-4" /> Erros encontrados (itens com erro serão ignorados):</p>
              {importErrors.map((e, i) => <p key={i} className="text-xs text-destructive">{e}</p>)}
            </div>
          )}
          <p className="text-xs text-muted-foreground">Os itens existentes (mesmo código) serão atualizados automaticamente (upsert).</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead><TableHead>Descrição</TableHead><TableHead>NCM</TableHead><TableHead>Moeda</TableHead><TableHead className="text-right">Preço</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {importRows.filter(r => r.codigo_item && r.descricao).slice(0, 50).map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono text-xs">{r.codigo_item}</TableCell>
                  <TableCell className="text-xs">{r.descricao}</TableCell>
                  <TableCell className="text-xs">{r.ncm || "—"}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{r.moeda}</Badge></TableCell>
                  <TableCell className="text-right text-xs font-mono">{r.preco_compra_padrao.toFixed(4)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {importRows.length > 50 && <p className="text-xs text-muted-foreground text-center">... e mais {importRows.length - 50} itens</p>}
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => { setImportOpen(false); setImportRows([]); }}>Cancelar</Button>
            <Button onClick={() => bulkMutation.mutate(importRows.filter(r => r.codigo_item && r.descricao))} disabled={bulkMutation.isPending || importRows.filter(r => r.codigo_item && r.descricao).length === 0}>
              <CheckCircle2 className="w-4 h-4 mr-1" />{bulkMutation.isPending ? "Importando..." : `Importar ${importRows.filter(r => r.codigo_item && r.descricao).length} itens`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead><TableHead>Descrição</TableHead><TableHead>NCM</TableHead><TableHead>Moeda</TableHead><TableHead className="text-right">Preço Compra</TableHead><TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {produtos.length === 0 ? (
            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhum produto cadastrado</TableCell></TableRow>
          ) : produtos.map((p: any) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-sm">{p.codigo_item}</TableCell>
              <TableCell>{p.descricao}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{p.ncm || "—"}</TableCell>
              <TableCell><Badge variant="outline" className="text-xs">{p.moeda || "USD"}</Badge></TableCell>
              <TableCell className="text-right font-mono text-sm">{p.preco_compra_padrao?.toFixed(4)} {p.moeda || "USD"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => { setForm({ codigo_item: p.codigo_item, descricao: p.descricao, ncm: p.ncm || "", preco_compra_padrao: p.preco_compra_padrao, moeda: p.moeda || "USD" }); setEditingId(p.id); setOpen(true); }}>Editar</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteMutation.mutate(p.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function RegrasTab() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ regra_id: "", forma_id: "", momento_base: "PEDIDO", observacao: "" });
  const [parcelas, setParcelas] = useState<{ parcela_n: number; percentual: number; dias_apos: number }[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: regras = [] } = useQuery({
    queryKey: ["regras_pagamento"],
    queryFn: async () => {
      const { data, error } = await supabase.from("regras_pagamento").select("*").order("regra_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: formas = [] } = useQuery({
    queryKey: ["formas_pagamento"],
    queryFn: async () => {
      const { data, error } = await supabase.from("formas_pagamento").select("*").eq("ativo", true);
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingId) {
        const { error } = await supabase.from("regras_pagamento").update({
          forma_id: form.forma_id, momento_base: form.momento_base, observacao: form.observacao || null,
        }).eq("id", editingId);
        if (error) throw error;
        await supabase.from("regras_pagamento_parcelas").delete().eq("regra_id", form.regra_id);
      } else {
        const { error } = await supabase.from("regras_pagamento").insert(form);
        if (error) throw error;
      }
      if (parcelas.length > 0) {
        const { error } = await supabase.from("regras_pagamento_parcelas").insert(
          parcelas.map(p => ({ regra_id: form.regra_id, ...p }))
        );
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["regras_pagamento"] });
      setOpen(false); setForm({ regra_id: "", forma_id: "", momento_base: "PEDIDO", observacao: "" });
      setParcelas([]); setEditingId(null);
      toast.success("Regra salva!");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm({ regra_id: "", forma_id: "", momento_base: "PEDIDO", observacao: "" }); setParcelas([]); setEditingId(null); } }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Nova Regra</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{editingId ? "Editar" : "Nova"} Regra</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2"><Label>ID Regra *</Label><Input value={form.regra_id} onChange={(e) => setForm({ ...form, regra_id: e.target.value })} disabled={!!editingId} /></div>
              <div className="space-y-2">
                <Label>Forma de Pagamento *</Label>
                <Select value={form.forma_id} onValueChange={(v) => setForm({ ...form, forma_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{formas.map(f => <SelectItem key={f.forma_id} value={f.forma_id}>{f.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Momento Base</Label>
                <Select value={form.momento_base} onValueChange={(v) => setForm({ ...form, momento_base: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["PEDIDO", "EMBARQUE", "ETA", "DESEMBARACO", "LIBERADO", "RECEBIDO"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between items-center mb-2">
                  <Label>Parcelas</Label>
                  <Button size="sm" variant="outline" onClick={() => setParcelas([...parcelas, { parcela_n: parcelas.length + 1, percentual: 100, dias_apos: 0 }])}>
                    <Plus className="w-3 h-3 mr-1" /> Parcela
                  </Button>
                </div>
                {parcelas.map((p, i) => (
                  <div key={i} className="grid grid-cols-3 gap-2 mb-2">
                    <Input type="number" placeholder="%" value={p.percentual} onChange={(e) => { const np = [...parcelas]; np[i].percentual = +e.target.value; setParcelas(np); }} />
                    <Input type="number" placeholder="Dias" value={p.dias_apos} onChange={(e) => { const np = [...parcelas]; np[i].dias_apos = +e.target.value; setParcelas(np); }} />
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setParcelas(parcelas.filter((_, j) => j !== i))}>Remover</Button>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.regra_id || !form.forma_id}>{saveMutation.isPending ? "Salvando..." : "Salvar"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID Regra</TableHead>
            <TableHead>Forma</TableHead>
            <TableHead>Momento Base</TableHead>
            <TableHead>Obs</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {regras.length === 0 ? (
            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhuma regra</TableCell></TableRow>
          ) : regras.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-sm">{r.regra_id}</TableCell>
              <TableCell>{r.forma_id}</TableCell>
              <TableCell>{r.momento_base}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{r.observacao || "—"}</TableCell>
              <TableCell>
                <Button size="sm" variant="ghost" onClick={async () => {
                  setForm({ regra_id: r.regra_id, forma_id: r.forma_id, momento_base: r.momento_base, observacao: r.observacao || "" });
                  const { data: parcs } = await supabase.from("regras_pagamento_parcelas").select("*").eq("regra_id", r.regra_id).order("parcela_n");
                  setParcelas((parcs || []).map(p => ({ parcela_n: p.parcela_n, percentual: p.percentual ?? 0, dias_apos: p.dias_apos })));
                  setEditingId(r.id); setOpen(true);
                }}>Editar</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
