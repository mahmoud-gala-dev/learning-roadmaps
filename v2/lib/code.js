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
