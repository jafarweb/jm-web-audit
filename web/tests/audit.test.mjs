import test from 'node:test';
import assert from 'node:assert/strict';
import {audit,tokenize,MAX_SOURCE} from '../dist/audit.mjs';
const clean='<!doctype html><html lang="en"><head><title>Good page</title><meta name="description" content="Page"><meta name="viewport" content="width=device-width"><link rel="canonical" href="https://example.com"></head><body><h1>Hello</h1><img src="a" alt=""><label for="search">Search</label><input id="search"><a href="https://example.com" target="_blank" rel="noopener">Link</a></body></html>';
const check=(source,id)=>audit(source).checks.find(c=>c.id===id).status;
test('all 12 checks sum to 100',()=>{let r=audit(clean);assert.equal(r.score,100);assert.equal(r.checks.length,12);assert.equal(r.summary.review,0)});
test('incomplete HTML produces review findings',()=>{assert.ok(audit('<p>Hi</p>').score<100);assert.equal(check('<img src=x>','alt'),'review')});
test('decorative alt is accepted',()=>assert.equal(check('<img alt="">','alt'),'pass'));
test('case-insensitive tags and attributes',()=>assert.equal(check('<HTML LANG=en>','lang'),'pass'));
test('duplicate IDs',()=>assert.equal(check('<p id=x><div id=x>','ids'),'review'));
test('valid explicit form label',()=>assert.equal(check('<label for=x>A</label><input id=x>','labels'),'pass'));
test('unlabeled form control',()=>assert.equal(check('<input type=text>','labels'),'review'));
test('aria and hidden controls accepted',()=>assert.equal(check('<input type=hidden><select aria-label="X">','labels'),'pass'));
test('nested label elements name their wrapped controls',()=>{
  assert.equal(check('<label>Search <input type=text></label>','labels'),'pass');
  assert.equal(check('<label title="a > b">Choose <select><option>A</option></select></label>','labels'),'pass');
  assert.equal(check('<label>Notes <textarea></textarea><input type=submit></label>','labels'),'pass');
});
test('controls outside a label remain unlabeled',()=>{
  assert.equal(check('<label>Search</label><input type=text>','labels'),'review');
  assert.equal(check('<input type=text><label>Search</label>','labels'),'review');
  assert.equal(check('<label>Search <input type=text></label><input type=text>','labels'),'review');
});
test('malformed or unclosed labels do not suppress review findings',()=>{
  assert.equal(check('<label>Search <input type=text>','labels'),'review');
  assert.equal(check('<label>Search <input type=text></label','labels'),'review');
  assert.equal(check('</label><input type=text>','labels'),'review');
  assert.equal(check('<label>Search<input type=hidden></label>','labels'),'pass');
  assert.doesNotThrow(()=>audit('<label>Search<input type=text'));
});
test('insecure resources flagged but HTTP navigation not',()=>{assert.equal(check('<script src=http://example.com/a.js></script>','http'),'review');assert.equal(check('<a href="http://example.com">hi</a>','http'),'pass')});
test('explicit tab isolation',()=>{assert.equal(check('<a target="_blank">x</a>','blank'),'review');assert.equal(check('<a target="_blank" rel="external noopener">x</a>','blank'),'pass')});
test('scripts and comments do not create phantom tags',()=>{assert.equal(check('<!-- <img> --><script>const a="<img>";</script>','alt'),'pass');assert.equal(tokenize('<style>.x{content:"<img>"}</style>').length,1)});
test('quoted > does not truncate attributes',()=>assert.equal(check('<img title="a > b" alt="description">','alt'),'pass'));
test('malformed input parsed without throwing',()=>assert.doesNotThrow(()=>audit('<p a="unfinished')));
test('source size limit and blank input',()=>{assert.throws(()=>audit('  '));assert.throws(()=>audit('x'.repeat(MAX_SOURCE+1)))});
test('attribute names cannot mutate prototypes',()=>{let t=tokenize('<p __proto__=evil constructor=x>')[0];assert.equal(Object.getPrototypeOf(t.attrs),null);assert.equal(t.attrs.__proto__,'evil')});
test('no raw source retained in report',()=>{assert.ok(!JSON.stringify(audit('<script>alert("secret")</script>')).includes('secret'))});
