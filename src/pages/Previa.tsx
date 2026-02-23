import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Check } from "lucide-react";
import { toast } from "sonner";
import { gerarEventosImportacao, type EventoGerado } from "@/lib/evento-engine";
import { fmtDate, fmtMoney } from "@/lib/formatters";

export default function Previa() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [eventos, setEventos] = useState<(EventoGerado & { _pago: boolean; _data_liq: string; _juros: boolean; _juros_perc: string; _juros_valor: string })[]>([]);
  const queryClient = useQueryClient();

  const { data: importacoes = [] } = useQuery({
    queryKey: ["importacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("importacoes").select("*").order("importacao_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: regrasMap = {} } = useQuery({
    queryKey: ["regras_com_parcelas"],
    queryFn: async () => {
      const { data: regras } = await supabase.from("regras_pagamento").select("*");
      const { data: parcelas } = await supabase.from("regras_pagamento_parcelas").select("*").order("parcela_n");
      const map: Record<string, any> = {};
      for (const r of regras || []) {
        map[r.regra_id] = {
          ...r,
          parcelas: (parcelas || []).filter(p => p.regra_id === r.regra_id),
        };
      }
      return map;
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

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const gerarPrevia = () => {
    const selected = importacoes.filter(i => selectedIds.includes(i.importacao_id));
    const allEventos: typeof eventos = [];
    const categoriaIds = new Set(categorias.map(c => c.categoria_id));

    for (const imp of selected) {
      const evts = gerarEventosImportacao(imp as any, regrasMap as any, 5.0);
      for (const e of evts) {
        if (!categoriaIds.has(e.categoria_id)) {
          toast.error(`Categoria "${e.categoria_id}" não cadastrada. Cadastre antes de gerar.`);
          return;
        }
      }
      allEventos.push(...evts.map(e => ({ ...e, _pago: false, _data_liq: "", _juros: false, _juros_perc: "", _juros_valor: "" })));
    }
    setEventos(allEventos);
  };

  const confirmarMutation = useMutation({
    mutationFn: async () => {
      let count = 0;
      for (const e of eventos) {
        const jurosVal = e._juros
          ? (e._juros_valor ? parseFloat(e._juros_valor) : (e._juros_perc ? e.valor_brl * parseFloat(e._juros_perc) / 100 : 0))
          : 0;

        // 1. Evento do PRINCIPAL (valor original, sem juros)
        const payloadPrincipal = {
          importacao_id: e.importacao_id,
          evento_key: e.evento_key,
          categoria_id: e.categoria_id,
          fornecedor_id: e.fornecedor_id,
          competencia: e.competencia,
          vencimento: e.vencimento,
          valor_brl: Math.round(e.valor_brl * 100) / 100,
          pago: e._pago,
          data_liquidacao: e._data_liq || null,
          descricao: e.descricao,
          numero_pedido: e.numero_pedido,
          parcela_n: e.parcela_n,
        };
        const { data: existingPrincipal } = await supabase.from("eventos_financeiros").select("id").eq("evento_key", e.evento_key).maybeSingle();
        if (existingPrincipal) {
          await supabase.from("eventos_financeiros").update(payloadPrincipal).eq("id", existingPrincipal.id);
        } else {
          await supabase.from("eventos_financeiros").insert(payloadPrincipal);
        }
        count++;

        // 2. Evento de JUROS (separado, se houver)
        if (jurosVal > 0) {
          const jurosKey = `${e.evento_key}|JUROS`;
          const payloadJuros = {
            importacao_id: e.importacao_id,
            evento_key: jurosKey,
            categoria_id: "JUROS",
            fornecedor_id: e.fornecedor_id,
            competencia: e.competencia,
            vencimento: e.vencimento,
            valor_brl: Math.round(jurosVal * 100) / 100,
            pago: e._pago,
            data_liquidacao: e._data_liq || null,
            descricao: `Juros s/ ${e.categoria_id} ${e.parcela_n ? `P${e.parcela_n}` : ""} - ${e.importacao_id}`.trim(),
            numero_pedido: e.numero_pedido,
            parcela_n: e.parcela_n,
          };
          const { data: existingJuros } = await supabase.from("eventos_financeiros").select("id").eq("evento_key", jurosKey).maybeSingle();
          if (existingJuros) {
            await supabase.from("eventos_financeiros").update(payloadJuros).eq("id", existingJuros.id);
          } else {
            await supabase.from("eventos_financeiros").insert(payloadJuros);
          }
          count++;
        }
      }
      return count;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["eventos_financeiros"] });
      toast.success(`${count} eventos confirmados (principal + juros segregados)!`);
      setEventos([]);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Prévia de Pagamentos</h1>
        <p className="text-sm text-muted-foreground">Gere e revise eventos antes de confirmar</p>
      </div>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-lg">Selecione os Pedidos</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-4">
            {importacoes.map(imp => (
              <label key={imp.importacao_id} className="flex items-center gap-1.5 cursor-pointer border rounded-md px-3 py-1.5 text-sm hover:bg-muted/50 transition-colors">
                <Checkbox
                  checked={selectedIds.includes(imp.importacao_id)}
                  onCheckedChange={() => toggleSelect(imp.importacao_id)}
                />
                <span className="font-mono">{imp.importacao_id}</span>
              </label>
            ))}
          </div>
          <Button onClick={gerarPrevia} disabled={selectedIds.length === 0}>
            <ClipboardList className="w-4 h-4 mr-1" /> Gerar Prévia ({selectedIds.length} selecionados)
          </Button>
        </CardContent>
      </Card>

      {eventos.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">{eventos.length} Eventos Gerados</CardTitle>
              <Button onClick={() => confirmarMutation.mutate()} disabled={confirmarMutation.isPending}>
                <Check className="w-4 h-4 mr-1" /> {confirmarMutation.isPending ? "Confirmando..." : "Confirmar → Eventos"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Importação</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead className="text-right">Valor BRL</TableHead>
                  <TableHead className="text-center">Juros?</TableHead>
                  <TableHead>% Juros</TableHead>
                  <TableHead>Valor Juros</TableHead>
                  <TableHead className="text-right">Total c/ Juros</TableHead>
                  <TableHead className="text-center">Pago</TableHead>
                  <TableHead>Data Liquidação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eventos.map((e, i) => {
                  const jurosCalc = e._juros
                    ? (e._juros_valor ? parseFloat(e._juros_valor) || 0 : (e._juros_perc ? e.valor_brl * (parseFloat(e._juros_perc) || 0) / 100 : 0))
                    : 0;
                  const total = e.valor_brl + jurosCalc;
                  return (
                    <TableRow key={e.evento_key}>
                      <TableCell className="font-mono text-xs">{e.importacao_id}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{e.categoria_id}</Badge></TableCell>
                      <TableCell className="text-sm">{e.descricao}</TableCell>
                      <TableCell className="text-sm">{fmtDate(e.vencimento)}</TableCell>
                      <TableCell className="font-mono text-sm text-right">{fmtMoney(e.valor_brl)}</TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={e._juros}
                          onCheckedChange={(v) => {
                            const ne = [...eventos];
                            ne[i] = { ...ne[i], _juros: !!v, _juros_perc: "", _juros_valor: "" };
                            setEventos(ne);
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        {e._juros && (
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="% a.m."
                            className="w-20 h-8 text-xs"
                            value={e._juros_perc}
                            disabled={!!e._juros_valor}
                            onChange={(ev) => {
                              const ne = [...eventos];
                              ne[i] = { ...ne[i], _juros_perc: ev.target.value };
                              setEventos(ne);
                            }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {e._juros && (
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="R$ direto"
                            className="w-24 h-8 text-xs"
                            value={e._juros_valor}
                            disabled={!!e._juros_perc}
                            onChange={(ev) => {
                              const ne = [...eventos];
                              ne[i] = { ...ne[i], _juros_valor: ev.target.value };
                              setEventos(ne);
                            }}
                          />
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right font-semibold">
                        {jurosCalc > 0 ? fmtMoney(total) : "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <Checkbox
                          checked={e._pago}
                          onCheckedChange={(v) => {
                            const ne = [...eventos];
                            ne[i]._pago = !!v;
                            setEventos(ne);
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="date"
                          className="w-36 h-8 text-xs"
                          value={e._data_liq}
                          onChange={(ev) => {
                            const ne = [...eventos];
                            ne[i]._data_liq = ev.target.value;
                            setEventos(ne);
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
