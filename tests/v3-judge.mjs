// Judge a dumped page for one lesson. Kept in its own module so the unit tests can import it
// without running the render sweep.

const SECKEYS = ['intro','prereq','obj','what','why','ana','terms','syn','ex','mis','dbg','best','cmp','exc','quiz','proj','sum','ref'];

/* Judge a dumped page for one lesson.
   `dom` is what chrome --dump-dom returns, and the page carries v3-render.js inline, so the
   renderer source and the V3T heading dictionary are in the dump. Grepping the raw dump therefore
   passes on a page that rendered nothing — that is exactly how 607 false positives were produced.
   Everything below looks only at the rendered card.

   The section ids must be derived the way the renderer derives them. v3Card() builds its anchor as
   'v3s-' + the WHOLE lesson key with every non-alphanumeric replaced by a dash + '-'. An earlier
   version of this file used only the last path segment ('v3s-php-history-intro'), which never
   matched a real page: it reported all 18 sections missing on pages that rendered all 18, and the
   unit test did not catch it because its fixture used the same wrong shape. Deriving the id from
   the full key also means a page showing a different lesson's card fails instead of passing. */
export function judge(dom, ek) {
  const body = dom.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const base = 'v3s-' + ek.replace(/[^a-z0-9]/gi, '-') + '-';
  const cardAt = body.indexOf('class="lcard c-long v3card"');
  if (cardAt < 0) return { ok: false, missing: ['card'], sections: 0, chars: 0, badValue: false };
  const cardEnd = body.indexOf('<div class="lnav"', cardAt);
  const card = cardEnd > cardAt ? body.slice(cardAt, cardEnd) : body.slice(cardAt);
  const ids = new Set();
  for (const m of card.matchAll(new RegExp('id="' + base + '([a-z]+)"', 'gi'))) ids.add(m[1].toLowerCase());
  const missing = SECKEYS.filter(k => !ids.has(k));
  const heads = [...card.matchAll(/<section class="lsec v3sec[^"]*"[^>]*>\s*<h4>([\s\S]*?)<\/h4>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  if (heads.some(h => !h)) missing.push('empty-h4');
  const text = card.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  // undefined/NaN inside code, pre or a table is legitimate lesson content (20 JavaScript lessons
  // talk about them), so only prose outside those containers counts.
  const prose = card.replace(/<pre[\s\S]*?<\/pre>/gi, ' ').replace(/<code[\s\S]*?<\/code>/gi, ' ').replace(/<table[\s\S]*?<\/table>/gi, ' ');
  const bad = /<(p|li|dd|span|div|h4)[^>]*>\s*(undefined|NaN)\s*<\//i.test(prose);
  const ok = !missing.length && !bad && text.length > 500;
  return { ok, missing, sections: ids.size, chars: text.length, badValue: bad };
}

