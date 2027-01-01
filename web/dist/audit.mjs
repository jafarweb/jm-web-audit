// JM Web Audit — static source checks. No DOM parsing, execution or network access.
export const MAX_SOURCE = 1_000_000;
export function tokenize(source) {
  const tags = [];
  let i = 0;
  while (i < source.length) {
    const start = source.indexOf('<', i);
    if (start < 0) break;
    if (source.startsWith('<!--', start)) {
      const end = source.indexOf('-->', start + 4);
      i = end < 0 ? source.length : end + 3; continue;
    }
    const match = /^<([a-z][\w:-]*)\b/i.exec(source.slice(start, start + 128));
    if (!match) { i = start + 1; continue; }
    let cursor = start + match[0].length, quote = '';
    for (; cursor < source.length; cursor++) {
      const ch = source[cursor];
      if (quote) { if (ch === quote) quote = ''; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '>') break;
    }
    if (cursor >= source.length) break;
    const name = match[1].toLowerCase();
    const attrs = Object.create(null);
    const raw = source.slice(start + match[0].length, cursor);
    const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    for (const a of raw.matchAll(re)) {
      const key = a[1].toLowerCase();
      if (!(key in attrs)) attrs[key] = a[2] ?? a[3] ?? a[4] ?? '';
    }
    const tag = { name, attrs, position: start, text: '' };
    tags.push(tag); i = cursor + 1;
    if (['script','style','textarea','title','xmp','iframe','noembed','noframes','noscript','plaintext'].includes(name)) {
      if(name === 'plaintext') break;
      const end = new RegExp('</' + name + '\\s*>','ig');
      end.lastIndex = i;
      const closing = end.exec(source);
      tag.text = source.slice(i, closing?.index ?? source.length);
      i = closing ? end.lastIndex : source.length;
    }
  }
  return tags;
}
const has = (a,k) => Object.hasOwn(a,k);
const nonempty = a => typeof a === 'string' && a.trim().length > 0;
const metaValue = (tags,key) => tags.find(t => t.name === 'meta' && t.attrs.name?.toLowerCase() === key)?.attrs.content;
// Heuristic: pair <label> open tags with </label> closes by an ordered scan and
// report the source positions of controls wrapped inside a paired label interval.
// No markup is executed or inserted into a live DOM; unpaired/malformed labels
// are left unmatched so their controls stay flagged conservatively.
function wrappedLabelPositions(source) {
  const opens = [];
  let om;
  const openRe = /<label\b/gi;
  while ((om = openRe.exec(source))) {
    let cursor = om.index + om[0].length, quote = '';
    for (; cursor < source.length; cursor++) {
      const ch = source[cursor];
      if (quote) { if (ch === quote) quote = ''; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '>') break;
    }
    opens.push({ start: om.index, openEnd: cursor });
  }
  const closes = [];
  let cm;
  const closeRe = /<\/label\b/gi;
  while ((cm = closeRe.exec(source))) closes.push(cm.index);
  const events = [
    ...opens.map(o => ({ pos: o.start, type: 'open', o })),
    ...closes.map(p => ({ pos: p, type: 'close' })),
  ].sort((a, b) => a.pos - b.pos);
  const intervals = [];
  const stack = [];
  for (const e of events) {
    if (e.type === 'open') stack.push(e.o);
    else { const o = stack.pop(); if (o) intervals.push([o.start, e.pos]); }
  }
  return intervals;
}
export function audit(source) {
  if (typeof source !== 'string' || !source.trim()) throw new Error('Paste or upload HTML first.');
  if (source.length > MAX_SOURCE) throw new Error('Source exceeds the 1 million character limit.');
  const tags = tokenize(source), issues = [];
  const add = (id,category,weight,ok,title,detail,fix) => issues.push({id,category,weight,status:ok?'pass':'review',title,detail,fix});
  const get = name => tags.filter(t=>t.name===name);
  const title = get('title')[0]?.text?.trim() ?? '';
  const html = get('html')[0];
  const description = metaValue(tags,'description');
  const viewport = metaValue(tags,'viewport');
  const images = get('img'), missingAlt = images.filter(t=>!has(t.attrs,'alt'));
  const headings = get('h1');
  const mixed = tags.flatMap(t=>['src','href','action','poster'].filter(k=>/^http:\/\//i.test(t.attrs[k]?.trim()??'') && (k !== 'href' || t.name === 'link')).map(k=>({tag:t.name,attribute:k})));
  const duplicateIds = new Set(), seen = new Set();
  for(const t of tags){const id=t.attrs.id;if(nonempty(id)){if(seen.has(id))duplicateIds.add(id);seen.add(id)}}
  const labelIds = new Set(get('label').map(t=>t.attrs.for).filter(nonempty));
  const labelRanges = wrappedLabelPositions(source);
  const wrapped = new Set(tags.filter(t=>['input','textarea','select'].includes(t.name) && labelRanges.some(([s,e])=>t.position>s && t.position<e)).map(t=>t.position));
  const unlabeled = tags.filter(t=>['input','textarea','select'].includes(t.name) && !['hidden','submit','reset','button','image'].includes(t.attrs.type?.toLowerCase()) && !nonempty(t.attrs['aria-label']) && !nonempty(t.attrs['aria-labelledby']) && !labelIds.has(t.attrs.id) && !wrapped.has(t.position));
  const remoteBlank = get('a').filter(t=>t.attrs.target?.toLowerCase()==='_blank' && !/(?:^|\s)(?:noopener|noreferrer)(?:\s|$)/i.test(t.attrs.rel??''));
  const canonical = get('link').some(t=>/(?:^|\s)canonical(?:\s|$)/i.test(t.attrs.rel??'')&&nonempty(t.attrs.href));
  add('doctype','Structure',5,/^\s*(?:<!--(?:[\s\S]*?)-->\s*)*<!doctype\s+html\s*>/i.test(source),'HTML doctype','A modern doctype enables standards mode.','Start the document with <!doctype html>.');
  add('lang','Accessibility',10,nonempty(html?.attrs.lang),'Document language','The root element should declare its language.','Add lang to the html element, e.g. lang="en".');
  add('title','SEO',12,nonempty(title),'Page title',title?'Found: '+title.slice(0,110):'No non-empty title found.','Add a descriptive title inside head.');
  add('description','SEO',8,nonempty(description),'Meta description',description?'A description is present.':'No non-empty description found.','Write a concise, page-specific meta description.');
  add('viewport','Mobile',10,nonempty(viewport)&&/width\s*=\s*device-width/i.test(viewport),'Responsive viewport','Checks for width=device-width.','Add <meta name="viewport" content="width=device-width, initial-scale=1">.');
  add('h1','Structure',8,headings.length===1,'Primary heading',headings.length+' H1 elements found.','Review the heading hierarchy; one clear primary heading is a useful convention, not a required standard.');
  add('alt','Accessibility',15,missingAlt.length===0,'Image alternative text',missingAlt.length+' of '+images.length+' images lack an alt attribute.','Add meaningful alternative text or alt="" for decorative images. Verify the text manually.');
  add('ids','Structure',10,duplicateIds.size===0,'Unique element IDs',duplicateIds.size+' repeated ID values found.','Use unique IDs and update their references.');
  add('http','Security',10,mixed.length===0,'Insecure resource URLs',mixed.length+' explicit HTTP resource/action references found.','Review these references; use HTTPS where supported.');
  add('blank','Security',4,remoteBlank.length===0,'External tab isolation',remoteBlank.length+' target="_blank" links lack an explicit noopener/noreferrer token.','Add rel="noopener" where appropriate. Modern browsers often default to noopener.');
  add('canonical','SEO',3,canonical,'Canonical URL','Checks whether a canonical link is present.','If this is a public indexable page, set its canonical URL; this can be optional.');
  add('labels','Accessibility',5,unlabeled.length===0,'Form label review',unlabeled.length+' controls lack a detected label (explicit for/id, aria-label, aria-labelledby, or a wrapping <label>).','Verify each control has an accessible name. Use a label, aria-label, or aria-labelledby as appropriate.');
  const score=issues.reduce((sum,c)=>sum+(c.status==='pass'?c.weight:0),0);
  return {schemaVersion:1,score,checks:issues,summary:{characters:source.length,elements:tags.length,images:images.length,links:get('a').length,review:issues.filter(x=>x.status==='review').length},limitations:'Static heuristics only. Does not execute JavaScript, resolve entities, verify live URLs, headers, TLS, speed, WCAG compliance, or legal/security compliance. Implicit labeling is recognized with a simple open/close tag pairing; nested or malformed labels are not fully resolved.'};
}
