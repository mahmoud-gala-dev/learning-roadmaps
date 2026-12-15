// تلوين الأكواد وزر النسخ. مفيش أي مكتبة خارجية.
const KW = {
  php: 'abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield true false null self parent',
  js: 'const let var function return if else for while do class extends new await async import export from default try catch throw this super of in typeof instanceof delete void yield true false null undefined switch case break continue',
  jsx: 'const let var function return if else for class extends new await async import export from default this of in true false null',
  py: 'def class return import from if else elif for while in as with try except finally raise lambda yield global nonlocal pass assert del is not and or None True False self async await',
  bash: 'git cd npm node python php composer curl mkdir rm cp mv ls cat echo export sudo apt docker',
  sql: 'select from where insert into values update set delete create table join left right inner outer group by order limit offset as and or not null primary key foreign references',
  json: 'true false null'
};

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// عزل كل مقطع عربي جوه الكود في bdi بـRTL، عشان الحروف متتقلبش ولا تتحرك من مكانها.
const AR_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF](?:[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s\u060C\u061B\u061F\u0640.,:;!?\-()«»]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF])?/g;
export const arWrap = html => html.replace(AR_RUN, m => '<bdi dir="rtl">' + m + '</bdi>');

export function highlight(code, lang) {
  const l = (lang || 'js').toLowerCase();
  if (l === 'html') return esc(code);
  const words = new Set((KW[l] || KW.js).split(/\s+/));
  const re = /(\/\/[^\n]*|#[^\n]*|--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const tok = m[0];
    if (m[1]) out += '<span class="c">' + arWrap(esc(tok)) + '</span>';
    else if (m[2]) out += '<span class="s">' + arWrap(esc(tok)) + '</span>';
    else if (/^\d/.test(tok)) out += '<span class="n">' + esc(tok) + '</span>';
    else if (words.has(tok)) out += '<span class="k">' + esc(tok) + '</span>';
    else out += esc(tok);
    last = m.index + tok.length;
  }
  out += esc(code.slice(last));
  return out;
}

export function copyButton(getText) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.type = 'button';
  b.textContent = 'نسخ';
  b.addEventListener('click', async () => {
    const text = typeof getText === 'function' ? getText() : getText;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e2) {}
      ta.remove();
    }
    b.textContent = 'تم النسخ ✓';
    setTimeout(() => { b.textContent = 'نسخ'; }, 1400);
  });
  return b;
}

// عزل المقاطع اللاتينية والكود جوه النص العربي (اتجاه RTL بيعكس الأقواس والرموز لوحدها)
const AR_CH = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ISO_ALNUM = /[A-Za-z0-9]/, ISO_WORD = /[A-Za-z0-9_$]/;
const ISO_JOIN = /[=+\-*\/<>|&%#@^~:;,.!?\\'"()\[\]{}]/, ISO_OPEN = /[([{.'"$#@_\\]/;
function isoPlain(t) {
  let out = '', i = 0; const n = t.length;
  while (i < n) {
    let j = i;
    while (j < n && (t[j] === ' ' || t[j] === '\t')) j++;
    let k = j;
    while (k < n && ISO_OPEN.test(t[k])) k++;
    if (k < n && ISO_ALNUM.test(t[k])) {
      let e = k;
      while (e < n) {
        const c = t[e];
        if (ISO_WORD.test(c)) { e++; continue; }
        if (AR_CH.test(c)) break;
        if (c === ' ' || c === '\t') {
          let m = e; while (m < n && (t[m] === ' ' || t[m] === '\t')) m++;
          if (m < n && (ISO_WORD.test(t[m]) || ISO_JOIN.test(t[m]))) { e = m; continue; }
          break;
        }
        if (ISO_JOIN.test(c)) { e++; continue; }
        break;
      }
      while (e > k && (t[e - 1] === ' ' || t[e - 1] === '\t')) e--;
      let run = t.slice(j, e), tail = '';
      const mt = /[.,;:!?]+$/.exec(run);
      if (mt && !/[=+\-*\/<>|&%#@^~\\()\[\]{}]/.test(run.slice(0, mt.index))) { tail = mt[0]; run = run.slice(0, mt.index); }
      if (!run) { out += t[i]; i++; continue; }
      out += '<bdi dir="ltr">' + run + '</bdi>' + tail;
      i = e; continue;
    }
    out += t[i]; i++;
  }
  return out;
}
function isoText(t) {
  const bits = String(t == null ? '' : t).split(/(&[a-zA-Z#0-9]+;)/);
  let o = '';
  for (let i = 0; i < bits.length; i++) o += i % 2 ? bits[i] : isoPlain(bits[i]);
  return o;
}
export const isoRuns = html => {
  const parts = String(html == null ? '' : html).split(/(<[^>]+>)/);
  let d = 0, o = '';
  for (const p of parts) {
    if (p.charAt(0) === '<' && p.length > 1) {
      if (/^<(code|bdi|pre|textarea|svg|a)\b/i.test(p)) d++;
      else if (/^<\/(code|bdi|pre|textarea|svg|a)>/i.test(p)) d = Math.max(0, d - 1);
      o += p; continue;
    }
    o += d ? p : isoText(p);
  }
  return o;
};
