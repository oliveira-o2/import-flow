import { format } from "date-fns";

/** Formata data ISO para dd/MM/yyyy */
export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d + "T12:00:00"), "dd/MM/yyyy");
}

/** Formata valor monetário no padrão brasileiro (1.234,56) */
export function fmtMoney(v: number, moeda: string = "BRL"): string {
  const currency = moeda === "EUR" ? "EUR" : moeda === "USD" ? "USD" : "BRL";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(v);
}

/** Formata número com separador de milhares (ponto) e decimais (vírgula) */
export function fmtNumber(v: number, decimals: number = 2): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(v);
}

/** Formata percentual com duas casas decimais */
export function fmtPercent(v: number): string {
  return fmtNumber(v, 2) + "%";
}
