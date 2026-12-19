// Giveaway codes, affiliates and the Play Store app.
// Links: windagejournal.com/?ref=CODE (affiliate) and /?redeem=CODE (giveaway). They're remembered
// until the visitor signs up. ?source=play marks the Play Store app, which hides links to outside payments.

export function cleanCode(v) { return String(v || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24); }
export function readLocal(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
export function dropLocal(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };

export function rememberLinks(search = location.search) {
  const q = new URLSearchParams(search);
  if (q.get('ref')) keep('wRef', cleanCode(q.get('ref')));
  if (q.get('redeem')) keep('wRedeem', cleanCode(q.get('redeem')));
  if (q.get('source') === 'play') keep('wSource', 'play');
}
export const storeMode = () => readLocal('wSource') === 'play';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  // no 0/O or 1/I, so codes are easy to type
export function randomCode() {
  const r = crypto.getRandomValues(new Uint8Array(8));
  const s = [...r].map((x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
  return `WIN-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Works out what an affiliate is owed, from referrals already checked with Gumroad. */
export function affiliateNumbers(aff, refs, checked, plans) {
  const paying = refs.filter((r) => r.licenseKey && checked[r.uid] === true);
  const monthly = paying.filter((r) => r.planId === 'monthly').length;
  const twoYear = paying.filter((r) => r.planId === 'twoyear').length;
  const pct = (Number(aff.pct) || 10) / 100;
  const priceOf = (id) => Number(String(plans.find((p) => p.id === id)?.price || '0').replace(/[^0-9.]/g, ''));
  return {
    signups: refs.length, paying: paying.length, monthly, twoYear,
    perMonth: monthly * priceOf('monthly') * pct,
    oneOff: twoYear * priceOf('twoyear') * pct,
    unchecked: refs.some((r) => r.licenseKey && checked[r.uid] === undefined),
  };
}
