import { money } from "@/lib/format";
import { priceReport } from "@/lib/prices";
import type { Game, StoreOffer } from "@/lib/types";

function Offers({ offers, mark }: { offers: StoreOffer[]; mark?: boolean }) {
  return (
    <table className="offers">
      <tbody>
        {offers.map((o, i) => (
          <tr key={`${o.shop}-${i}`} className={mark && i === 0 && offers.length > 1 ? "win" : undefined}>
            <td>{o.url ? <a href={o.url} target="_blank" rel="noopener noreferrer">{o.shop}</a> : o.shop}</td>
            <td>{o.pct > 0 && <span className="cut">-{o.pct}%</span>}{money(o.amount, o.currency)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Compara com a Steam. Só coloca lado a lado preços na mesma moeda. */
export default async function Prices({ game }: { game: Game }) {
  const report = await priceReport(game.appid);
  const steam = game.price ? game.price.final / 100 : null;
  const best = report.best;
  const cheaper = best?.amount != null && best.currency === "BRL" && steam !== null && best.amount < steam - 0.01;
  const lows = [best?.low != null ? { amount: best.low, currency: best.currency } : null, report.low].filter((l) => l?.currency === "BRL").map((l) => l!.amount);
  const low = lows.length ? Math.min(...lows) : null;
  const others = report.usd.filter((o) => o.shop !== "Steam");

  return (
    <>
      {best?.amount != null && (
        <div className="lowest">
          <b>{cheaper ? `Mais barato fora da Steam: ${money(best.amount, best.currency)}` : `Menor preço nas lojas oficiais: ${money(best.amount, best.currency)}`}</b>
          <a href={best.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)" }}>Ver lojas no GG.deals</a>
        </div>
      )}
      {low !== null && (
        <p className="small">
          Menor preço da história: <b>{money(low, "BRL")}</b>
          {steam !== null && (steam <= low + 0.01 ? ". Está nele agora!" : `. Hoje está ${money(steam - low, "BRL")} acima.`)}
        </p>
      )}
      {report.offers.length > 0 && (
        <div>
          <Offers offers={report.offers} mark />
          <p className="small muted">Preços de <a href="https://isthereanydeal.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)" }}>IsThereAnyDeal</a></p>
        </div>
      )}
      {others.length > 0 && report.offers.length === 0 && (
        <div>
          <p className="small muted">Outras lojas, em dólar. É o preço dos EUA, e no Brasil pode ser outro.</p>
          <Offers offers={others} />
          <p className="small muted">Preços de <a href="https://www.cheapshark.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)" }}>CheapShark</a></p>
        </div>
      )}
      {!best && !report.offers.length && !others.length && <p className="small muted">Não achamos este jogo em outras lojas agora.</p>}
    </>
  );
}
