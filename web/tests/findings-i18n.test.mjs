import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from '../dist/audit.mjs';
import {localizeFinding} from '../dist/findings-i18n.mjs';
test('Arabic presentation covers all 12 finding IDs without changing the report',()=>{
  const reports=[audit('<!doctype html><html lang="ar"><head><title>مرحبا English</title><meta name="description" content="Example"></head><body><h1>A</h1><img alt=""></body></html>'),audit('<p id="a"><p id="a"><img src="x"><img alt=""><input><a target="_blank">A</a><script src="http://example.com/a.js"></script>')];
  for(const report of reports){
    const before=JSON.stringify(report);
    for(const check of report.checks){
      const ar=localizeFinding(check,'ar');
      for(const field of ['title','detail','fix','category'])assert.match(ar[field],/[\u0600-\u06ff]/u,check.id+' '+field);
      for(const field of ['id','weight','status'])assert.equal(ar[field],check[field]);
      assert.equal(localizeFinding(check,'en'),check);
    }
    assert.equal(JSON.stringify(report),before);
  }
});
test('numeric findings and page titles retain original values',()=>{
 const report=audit('<title>مرحبا English</title><img><img alt=""><input>');
 const find=id=>localizeFinding(report.checks.find(c=>c.id===id),'ar').detail;
 assert.match(find('alt'),/1 من 2/);
 assert.match(find('labels'),/1 عنصر/);
 assert.ok(find('title').includes('مرحبا English'));
});
test('unknown checks and unrecognized dynamic messages fall back safely',()=>{
 const unknown={id:'future',category:'SEO',title:'Future check',detail:'Example',fix:'Fix'};
 assert.equal(localizeFinding(unknown,'ar'),unknown);
 const base=audit('<input>').checks.find(c=>c.id==='labels');
 assert.equal(localizeFinding({...base,detail:'New message'},'ar').detail,'New message');
});

test('updated implicit label messages remain localized after the pending label fix',()=>{const base=audit('<input>').checks.find(c=>c.id==='labels');const ar=localizeFinding({...base,detail:'2 controls lack a detected label (explicit for/aria names or nesting in a complete label element).',fix:base.fix+'; malformed or indirect labels may still need manual review.'},'ar');assert.match(ar.detail,/2 عنصر تحكم/);assert.match(ar.fix,/مراجعة يدوية/);});
