// Psychology clinic: the mental side of trading, measured from your own journal.
// Each "condition" is built from mistake tags, what you wrote, how you felt before entering,
// and what you did right after a loss. Nothing here is medical advice; it's trading habits.
import { pnlOf, mistakesOf, withContext, sortTrades, bucketStats, isoDate } from './stats.js';

const DAY = 86400000;

export const CONDITIONS = [
  {
    id: 'tilt', name: 'Tilt and revenge trading',
    tags: ['Revenge trade'], emotions: [],
    why: 'A loss feels like something taken from you, so the brain wants it back right now. The next trade isn\'t about the setup any more, it\'s about the money, and that\'s when size goes up and rules go out.',
    reset: ['Stand up and walk away from the screen for 30 minutes after any loss that stings.', 'Write one sentence: what was the loss, and was it a good trade? A good trade that lost is just a cost of business.', 'Come back only if your next setup is on your checklist. No setup, done for the day.'],
    rule: 'After a loss, wait 30 minutes before the next trade',
  },
  {
    id: 'fomo', name: 'FOMO and chasing',
    tags: ['FOMO entry', 'Entered too early'], emotions: ['FOMO / Rushed'],
    why: 'Seeing price move without you feels like losing. But a missed move costs nothing, and chasing it makes your stop wider and your target closer, so the trade starts out worse than your plan.',
    reset: ['Say out loud: "There\'s always another setup."', 'If price has already left your entry zone, the trade is gone. Mark where you would have entered and move on.', 'Only enter with a limit order at your level, never at market after a big candle.'],
    rule: 'No market orders after a big candle. Limit orders at my level only',
  },
  {
    id: 'overtrading', name: 'Overtrading',
    tags: ['Broke max trades rule', 'No valid setup'], emotions: ['Bored'],
    why: 'Sitting still feels unproductive, so you trade to feel busy. Most extra trades are lower quality than your first one, and they slowly give back what your good trades made.',
    reset: ['Set a hard daily limit (2 or 3 trades) and close the platform when you hit it.', 'On slow days, journal or backtest instead of trading.', 'Before each trade, name the model. If you can\'t, don\'t click.'],
    rule: 'Close the platform when I hit my trade limit',
  },
  {
    id: 'stops', name: 'Fear of being wrong (moving stops)',
    tags: ['Moved / widened stop', 'Held loser too long'], emotions: ['Anxious'],
    why: 'Taking the stop means admitting the idea was wrong, so you give it "a bit more room". One small loss becomes one big loss, and one big loss wipes out several wins.',
    reset: ['Put a hard stop in the platform before you enter, every time.', 'Decide your invalidation before the trade: "If price closes past X, I\'m wrong."', 'Treat a stopped trade that followed your plan as a win for discipline.'],
    rule: 'Hard stop in the platform before entry. It only moves toward profit',
  },
  {
    id: 'hesitation', name: 'Hesitation and cutting winners',
    tags: ['Hesitated / missed entry', 'Cut winner early'], emotions: ['Anxious'],
    why: 'After a few losses the next trade feels dangerous, so you freeze on entries or grab small profits to feel safe. Winners that are cut short can\'t pay for the losers.',
    reset: ['Go down to the smallest size for 10 trades. The goal is following the plan, not the money.', 'Set your take profit at the draw on liquidity before entering, then leave it alone.', 'If every checklist box is ticked, you enter. The checklist decides, not the feeling.'],
    rule: 'If every checklist box is ticked, I take the trade',
  },
  {
    id: 'overconfidence', name: 'Overconfidence after wins',
    tags: ['Oversized', 'Ignored my plan'], emotions: ['Overconfident'],
    why: 'A good streak makes you feel like you can\'t lose, so size creeps up and rules get looser. The market doesn\'t know about your streak.',
    reset: ['Keep the same size for 20 trades, win or lose.', 'After a big green day, your next day\'s target is just to follow the plan.', 'Re-read your rules before the open, especially on hot streaks.'],
    rule: 'Same size every trade. No sizing up after a win',
  },
  {
    id: 'fatigue', name: 'Tired or distracted trading',
    tags: ['Distracted / tired', 'Traded through news'], emotions: [],
    why: 'Focus is a limited resource. When you\'re tired, distracted or trading into news, you react instead of reading the chart.',
    reset: ['Check in before the open: slept badly or can\'t focus? One contract or no trading.', 'Phone in another room during your session.', 'Check the news calendar before the open and be flat around red-folder news.'],
    rule: 'Bad sleep or no focus means one contract or no trades',
  },
];

/** Builds the clinic for a set of closed trades. */
export function clinic(trades, now = new Date()) {
  const reviewed = trades.filter((t) => !(t.imported && !t.reviewed));
  const ctx = withContext(reviewed);
  const cut30 = isoDate(new Date(+now - 30 * DAY));
  const base = bucketStats(ctx);

  const conditions = CONDITIONS.map((c) => {
    const hits = ctx.filter((t) => mistakesOf(t).some((m) => c.tags.includes(m)) || (c.emotions.length && c.emotions.includes(t.EmotionBefore)));
    // Revenge: also count quick re-entries after a loss, even if untagged.
    const extra = c.id === 'tilt' ? ctx.filter((t) => t._quickReentry && !hits.includes(t)) : [];
    const all = [...hits, ...extra];
    const b = bucketStats(all);
    return {
      ...c, n: all.length, last30: all.filter((t) => t.Date >= cut30).length,
      cost: all.reduce((s, t) => s + pnlOf(t), 0), winRate: b.winRate,
      quickReentries: extra.length,
    };
  }).filter((c) => c.n > 0).sort((a, b) => a.cost - b.cost);

  // How each feeling before entry tends to go.
  const emo = {};
  ctx.forEach((t) => { if (t.EmotionBefore) (emo[t.EmotionBefore] ||= []).push(t); });
  const emotions = Object.entries(emo).map(([k, list]) => ({ key: k, ...bucketStats(list) })).sort((a, b) => b.expectancy - a.expectancy);

  // What happens after a loss vs after a win.
  const after = (label) => bucketStats(ctx.filter((t) => t._after === label));
  const afterLoss = after('Right after a loss'), afterWin = after('Right after a win');

  // Tilt days: 2 losses in a row on the same day, and still trading after.
  const days = {};
  sortTrades(ctx).forEach((t) => { (days[t.Date] ||= []).push(t); });
  let tiltDays = 0, tiltCost = 0;
  for (const list of Object.values(days)) {
    for (let i = 1; i < list.length - 1; i++) {
      if (pnlOf(list[i - 1]) < 0 && pnlOf(list[i]) < 0) {
        tiltDays++; tiltCost += list.slice(i + 1).reduce((s, t) => s + pnlOf(t), 0); break;
      }
    }
  }
  return { n: ctx.length, base, conditions, emotions, afterLoss, afterWin, tiltDays, tiltCost };
}
