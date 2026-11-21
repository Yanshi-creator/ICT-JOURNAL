// Stop coach: looks at where you put your stops, which ones got hit, and what you wrote about them,
// then suggests where stops should go. Placement rules follow ICT structure: the stop protects the
// level that proves the idea wrong (the order block or the sweep wick), plus a small buffer, never a
// fixed number of points picked because it "feels" right.
import { num, pnlOf, rOf, mistakesOf, sortTrades } from './stats.js';

const median = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const quantile = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * q)))]; };

// Stop distance in price, and as % of entry (so stocks and futures can be compared).
function stopDist(t) {
  const e = num(t.Entry), s = num(t.StopLoss);
  if (!Number.isFinite(e) || !Number.isFinite(s) || e === s) return null;
  return { pts: Math.abs(e - s), pct: Math.abs(e - s) / Math.abs(e) * 100 };
}
const stoppedOut = (t) => { const r = rOf(t); return pnlOf(t) < 0 && (!Number.isFinite(r) || r <= -0.85); };
const blewThrough = (t) => { const r = rOf(t); return Number.isFinite(r) && r < -1.2; };

// Things people write when a stop was too close or sat on obvious liquidity.
const HUNT = /\b(?:stop(?:ped)?[- ]?hunt\w*|swept my (?:stop|sl)|took my (?:stop|sl)|stopped (?:me )?out (?:and |then |right before |before )|(?:stop|sl) (?:was )?(?:too )?(?:tight|close)|tight (?:stop|sl)|wicked me out|wick(?:ed)? (?:took|hit) my|got wicked)/i;
const hunted = (t) => mistakesOf(t).includes('Stop too tight') || HUNT.test(String(t.Improvement || ''));

const fmt = (v, unit) => (unit === '%' ? `${v.toFixed(v < 1 ? 2 : 1)}%` : `${+v.toFixed(v < 1 ? 4 : v < 10 ? 2 : 1)} pts`);

export const STOP_RULES = [
  'Longs: stop goes below the order block (or below the wick of the candle that swept the lows). Shorts: above it.',
  'Add a small buffer past that level for spread and slippage. Don\'t sit exactly on the low.',
  'Don\'t put your stop on an obvious equal high or low. That is where liquidity rests, and price often runs it before moving.',
  'If the right stop is too far for your risk, take fewer contracts. Don\'t tighten the stop to fit the size.',
  'Set the stop before you enter. After that it only moves toward profit.',
];

/** Everything the coach knows about your stops. */
export function stopProfile(trades) {
  const withStop = sortTrades(trades).filter((t) => stopDist(t));
  const out = { n: withStop.length, byInstrument: [], advice: [] };
  const noStop = trades.filter((t) => !stopDist(t) && pnlOf(t) < 0).length;

  const groups = {};
  withStop.forEach((t) => { (groups[String(t.Instrument || 'Other').toUpperCase()] ||= []).push(t); });
  for (const [sym, list] of Object.entries(groups)) {
    if (list.length < 4) continue;
    const unit = list.some((t) => (t.Market || '') === 'Stocks' || (t.Market || '') === 'Crypto') ? '%' : 'pts';
    const d = (t) => (unit === '%' ? stopDist(t).pct : stopDist(t).pts);
    const winners = list.filter((t) => pnlOf(t) > 0).map(d);
    const stopped = list.filter(stoppedOut);
    const huntedList = list.filter((t) => stoppedOut(t) && hunted(t));
    const g = {
      sym, unit, n: list.length,
      median: median(list.map(d)),
      winMedian: median(winners), winLow: quantile(winners, 0.25), winHigh: quantile(winners, 0.75),
      stoppedMedian: median(stopped.map(d)),
      stopRate: stopped.length / list.length, stopped: stopped.length,
      hunted: huntedList.length, huntedCost: huntedList.reduce((s, t) => s + pnlOf(t), 0),
    };
    out.byInstrument.push(g);

    if (winners.length >= 3 && stopped.length >= 3 && g.stoppedMedian < g.winMedian * 0.75) {
      out.advice.push({
        kind: 'loss', n: list.length,
        title: `Your ${sym} stops are too tight on the trades that lose`,
        body: `Trades that hit your stop used a median stop of ${fmt(g.stoppedMedian, unit)}. Your winners used ${fmt(g.winMedian, unit)}. Tight stops are getting taken out before the move.`,
        action: `On ${sym}, place the stop past the order block or sweep wick. Your winners mostly sat ${fmt(g.winLow, unit)} to ${fmt(g.winHigh, unit)} away. If that's too much risk, drop a contract.`,
        impact: -stopped.reduce((s, t) => s + pnlOf(t), 0),
      });
    }
    if (huntedList.length >= 2) {
      out.advice.push({
        kind: 'loss', n: huntedList.length,
        title: `Your notes say ${sym} stops got taken out too easily (${huntedList.length} times)`,
        body: `That usually means the stop was sitting on obvious liquidity: right at a swing high or low, or equal highs or lows. Those trades cost $${Math.abs(Math.round(g.huntedCost)).toLocaleString('en-US')}.`,
        action: 'Put the stop beyond the candle that swept the liquidity, not at the swing everyone can see. Or wait for the sweep to happen first, then enter.',
        impact: -g.huntedCost,
      });
    }
    if (g.stopRate >= 0.6 && list.length >= 6 && !(winners.length >= 3 && stopped.length >= 3 && g.stoppedMedian < g.winMedian * 0.75)) {
      out.advice.push({
        kind: 'warn', n: list.length,
        title: `${Math.round(g.stopRate * 100)}% of your ${sym} trades end at the stop`,
        body: 'When most trades go the full stop, the entry is usually early, before the market structure shift or displacement confirms the idea.',
        action: 'Wait for the sweep, then a change of character on your entry timeframe, then enter on the order block or fair value gap it leaves behind.',
        impact: 0,
      });
    }
  }

  const blown = withStop.filter(blewThrough);
  const widened = trades.filter((t) => mistakesOf(t).includes('Moved / widened stop'));
  if (blown.length >= 2 || widened.length >= 2) {
    const list = [...new Set([...blown, ...widened])];
    const cost = list.filter((t) => pnlOf(t) < 0).reduce((s, t) => s + pnlOf(t), 0);
    out.advice.push({
      kind: 'loss', n: list.length,
      title: `You lost more than your stop ${list.length} times`,
      body: `On these trades the loss went past the stop you planned${widened.length ? `, and ${widened.length} times you moved or widened it` : ''}. Together they lost $${Math.abs(Math.round(cost)).toLocaleString('en-US')}.`,
      action: 'Use a hard stop order in the platform, set before you click buy or sell. It only ever moves toward profit.',
      impact: -cost,
    });
  }
  if (noStop >= 3) {
    out.advice.push({
      kind: 'warn', n: noStop,
      title: `${noStop} losing trades have no stop logged`,
      body: 'Without the stop, Windage can\'t tell whether the stop was in the wrong place or the entry was.',
      action: 'Fill in the stop loss on every trade, even the ugly ones.',
      impact: 0,
    });
  }
  out.byInstrument.sort((a, b) => b.n - a.n);
  out.advice.sort((a, b) => b.impact - a.impact);
  return out;
}

/** A one-line nudge for the trade form while someone types their stop. */
export function stopHint(draft, trades) {
  const d = stopDist(draft);
  if (!d || !draft.Instrument) return '';
  const sym = String(draft.Instrument).toUpperCase();
  const list = trades.filter((t) => String(t.Instrument || '').toUpperCase() === sym && stopDist(t) && String(t.id) !== String(draft.id || ''));
  const pctUnit = draft.Market === 'Stocks' || draft.Market === 'Crypto';
  const val = (t) => (pctUnit ? stopDist(t).pct : stopDist(t).pts);
  const mine = pctUnit ? d.pct : d.pts;
  const winners = list.filter((t) => pnlOf(t) > 0).map(val);
  const stopped = list.filter(stoppedOut).map(val);
  if (winners.length < 3) return '';
  const lo = quantile(winners, 0.25), hi = quantile(winners, 0.75), unit = pctUnit ? '%' : 'pts';
  if (mine < lo * 0.8 && stopped.length >= 2) return `This stop is tighter than most of your ${sym} winners (${fmt(lo, unit)} to ${fmt(hi, unit)}). Is it past the order block or sweep wick?`;
  if (mine > hi * 1.8) return `This stop is much wider than your usual ${sym} winners (${fmt(lo, unit)} to ${fmt(hi, unit)}). Check the size, so the dollar risk stays the same.`;
  return '';
}
