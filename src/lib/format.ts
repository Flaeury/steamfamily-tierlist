export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function money(amount: number, currency: string) {
  try {
    return amount.toLocaleString("pt-BR", { style: "currency", currency });
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

const TZ = "America/Belem";

export const shortDate = (value: string | number) =>
  new Date(typeof value === "number" ? value * 1000 : value).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

export const dateTime = (value: string) =>
  new Date(value).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });

export const plural = (n: number, one: string, many: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;

export const chatTime = (value: string) => new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

const dayKey = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: TZ });

export function chatDay(value: string) {
  const date = new Date(value);
  const key = dayKey(date);
  if (key === dayKey(new Date())) return "Hoje";
  if (key === dayKey(new Date(Date.now() - 86_400_000))) return "Ontem";
  return date.toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: TZ });
}
