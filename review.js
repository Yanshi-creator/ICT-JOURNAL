// Weekly review: flashcards of the week's trades. You rate how well you traded each one
// BEFORE you see the result, so the grade is about your decisions, not your luck.
import { pnlOf, isoDate } from './stats.js';

export const GRADES = [
  { id: 'A', label: 'Textbook', hint: 'Followed my plan exactly' },
  { id: 'B', label: 'Good', hint: 'Small slips, right idea' },
  { id: 'C', label: 'Sloppy', hint: 'Broke some of my rules' },
  { id: 'D', label: 'Shouldn’t have taken it', hint: 'No setup, or emotional' },
];

/** Monday to Sunday containing `date`, offset by whole weeks. */
export function weekRange(offset = 0, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day + offset * 7);
  const end = new Date(d); end.setDate(d.getDate() + 6);
  return { start: isoDate(d), end: isoDate(end) };
}

export const inWeek = (t, w) => t.Date >= w.start && t.Date <= w.end;
export const gradeOf = (t) => t.Review?.grade || '';

/** Which week to open by default: this week if it has trades left to rate, otherwise last week. */
export function defaultWeekOffset(trades, now = new Date()) {
  const thisWeek = trades.filter((t) => inWeek(t, weekRange(0, now)));
  if (thisWeek.some((t) => !gradeOf(t))) return 0;
  const lastWeek = trades.filter((t) => inWeek(t, weekRange(-1, now)));
  if (lastWeek.some((t) => !gradeOf(t))) return -1;
  return thisWeek.length ? 0 : -1;
}

/** Totals for the summary screen. */
export function weekSummary(list) {
  const by = {};
  GRADES.forEach((g) => { by[g.id] = { n: 0, pnl: 0 }; });
  list.forEach((t) => { const g = gradeOf(t); if (by[g]) { by[g].n++; by[g].pnl += pnlOf(t); } });
  const rated = list.filter((t) => gradeOf(t));
  const total = list.reduce((s, t) => s + pnlOf(t), 0);
  const goodOnly = rated.filter((t) => ['A', 'B'].includes(gradeOf(t))).reduce((s, t) => s + pnlOf(t), 0);
  const lucky = rated.filter((t) => ['C', 'D'].includes(gradeOf(t)) && pnlOf(t) > 0);    // bad trades that paid: dangerous
  const goodLosses = rated.filter((t) => gradeOf(t) === 'A' && pnlOf(t) < 0);             // good trades that lost: fine
  const score = rated.length ? Math.round(rated.reduce((s, t) => s + ({ A: 4, B: 3, C: 2, D: 1 }[gradeOf(t)] || 0), 0) / rated.length * 25) : 0;
  const lessons = rated.filter((t) => t.Review?.lesson).map((t) => ({ t, lesson: t.Review.lesson }));
  return { by, rated: rated.length, total, goodOnly, lucky, goodLosses, score, lessons };
}
