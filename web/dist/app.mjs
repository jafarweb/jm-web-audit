import { audit, MAX_SOURCE } from './audit.mjs';
import { summaryMessage } from './summary.mjs';
import { localizeFinding } from './findings-i18n.mjs';
const $ = id => document.getElementById(id);
const source = $('source');
const sample = '<!doctype html>\n<html lang="en">\n<head>\n  <title>Example bakery</title>\n  <meta name="description" content="Fresh bread and pastries.">\n</head>\n<body>\n  <h1>Our bakery</h1>\n  <img src="bread.jpg">\n  <a href="https://example.com" target="_blank">Menu</a>\n  <input id="email" type="email">\n</body>\n</html>';
const ar = {
eyebrow:'مفتوح المصدر · أداة المتصفح',heading:'مواقع أفضل تبدأ من هنا.',intro:'افحص مصدر HTML بحثاً عن مشاكل شائعة في إمكانية الوصول وتهيئة محركات البحث والبنية والأمان، دون إرسال الكود إلى خادم.',privacy:'تحليل محلي · بدون تسجيل حساب',source:'مصدر HTML',sourceHint:'الصق مصدر الصفحة أو افتح ملف HTML.',sample:'جرّب المثال',upload:'فتح ملف HTML',run:'ابدأ الفحص',results:'نتائج الفحص',scoreHint:'درجة تقديرية للفحوصات الثابتة، وليست شهادة.',waiting:'جاهز للفحص',waitingDetail:'ابدأ الفحص حتى تظهر النتائج.',checks:'الفحوصات',passed:'ناجحة',review:'للمراجعة',export:'تصدير تقرير JSON',clear:'مسح',findings:'التفاصيل',findingHint:'راجع التحسينات المقترحة وتحقق منها في موقعك الحقيقي.',filter:'تصفية النتائج',all:'كل الفحوصات',reviewOnly:'تحتاج مراجعة',passedOnly:'ناجحة',limits:'ما الذي تفحصه الأداة؟',limitsDetail:'تحلل الأداة مصدر HTML المقدم فقط. لا تزور المواقع أو تشغل السكربتات أو تقيس سرعة التحميل أو تفحص ترويسات HTTP أو تثبت الامتثال الأمني أو إمكانية الوصول. قد تحتاج بعض الفحوصات إلى مراجعة بشرية.',feedback:'الإبلاغ عن مشكلة',complete:'اكتمل الفحص',completeDetail:'راجع الفحوصات المقترحة وتحقق من موقعك الفعلي.',loaded:'تم تحميل المثال التوضيحي.',fileLoaded:'تم تحميل الملف.',empty:'الصق أو افتح ملف HTML أولاً.',tooLarge:'حجم المصدر يتجاوز الحد المسموح.',readError:'تعذر قراءة الملف.',changed:'تم تعديل المصدر. أعد الفحص لتحديث النتائج.',pass:'ناجح',reviewStatus:'مراجعة',none:'لا توجد فحوصات مطابقة.'
};
const en = {waiting:'Ready to inspect',waitingDetail:'Run an audit to see your results.',complete:'Audit complete',completeDetail:'Review the flagged checks and inspect your live page.',loaded:'Example markup loaded.',fileLoaded:'File loaded.',empty:'Paste or upload HTML first.',tooLarge:'Source exceeds the size limit.',readError:'Unable to read the file.',changed:'Source changed. Run again to refresh results.',pass:'Pass',reviewStatus:'Review',none:'No matching checks.'};
const original = new Map([...document.querySelectorAll('[data-i18n]')].map(e=>[e,e.textContent]));
let language='en', result=null, noticeKey='', inputVersion=0;
const translate = key=> (language==='ar'?ar:en)[key]??key;
function notice(key){noticeKey=key;$('notice').textContent=key?translate(key):'';}
function announceSummary(){noticeKey='';$('notice').textContent=result?summaryMessage(result,language):'';}
function resetResults(){
 result=null;$('score').textContent='—';$('ring').style.setProperty('--score','0%');$('ring').setAttribute('aria-label','No score yet');
 for(const key of ['checks','passed','review']) $(''+key).textContent='—';
 $('state').textContent=translate('waiting');$('state-detail').textContent=translate('waitingDetail');$('export').disabled=true;$('findings').hidden=true;$('findings-list').replaceChildren();
}
function updateLength(){ $('length').textContent=source.value.length.toLocaleString('en-US')+' / 1,000,000'; }
function changed(){
 const had=!!result; inputVersion++; updateLength(); resetResults(); notice(had?'changed':'');
}
function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el;}
function renderFindings(){
 const list=$('findings-list');list.replaceChildren();if(!result)return;
 const filter=$('filter').value;
 const checks=result.checks.filter(c=>filter==='all'||c.status===filter).sort((a,b)=>(a.status==='review'?0:1)-(b.status==='review'?0:1));
 if(!checks.length){list.append(node('p','category',translate('none')));return;}
 for(const rawCheck of checks){
  const check=localizeFinding(rawCheck,language);
  const row=node('article','finding');const body=node('div');
  body.append(node('div','category',check.category+' · '+check.weight+(language==='ar'?' نقطة':' pts')),node('h3','',check.title),node('p','',check.detail));
  const badge=node('span','status '+check.status,translate(check.status==='pass'?'pass':'reviewStatus'));
  row.append(body,badge);if(check.status==='review')row.append(node('p','fix',check.fix));list.append(row);
 }
}
function renderResult(){
 $('score').textContent=String(result.score);$('ring').style.setProperty('--score',result.score+'%');$('ring').setAttribute('aria-label','Score: '+result.score+' out of 100');
 $('checks').textContent=String(result.checks.length);$('review').textContent=String(result.summary.review);$('passed').textContent=String(result.checks.length-result.summary.review);
 $('state').textContent=translate('complete');$('state-detail').textContent=translate('completeDetail');$('export').disabled=false;$('findings').hidden=false;renderFindings();
}
$('language').addEventListener('click',()=>{
 language=language==='en'?'ar':'en';document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';
 $('language').textContent=language==='en'?'العربية':'English';
 for(const [elem,txt] of original) elem.textContent=language==='ar'?(ar[elem.dataset.i18n]??txt):txt;
 notice(noticeKey);if(result){renderResult();if(!noticeKey)announceSummary();}else resetResults();
});
source.addEventListener('input',changed);
$('sample').addEventListener('click',()=>{source.value=sample;changed();notice('loaded');});
$('upload').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{
 const file=$('file').files?.[0];$('file').value='';if(!file)return;
 const current=++inputVersion;
 if(file.size>MAX_SOURCE*4){notice('tooLarge');return;}
 try{const content=await file.text();if(current!==inputVersion)return;if(content.length>MAX_SOURCE){notice('tooLarge');return;}source.value=content;changed();notice('fileLoaded');}
 catch{if(current===inputVersion)notice('readError');}
});
$('clear').addEventListener('click',()=>{source.value='';changed();notice('');source.focus()});
$('run').addEventListener('click',()=>{
 if(!source.value.trim()){resetResults();notice('empty');return;}
 if(source.value.length>MAX_SOURCE){resetResults();notice('tooLarge');return;}
 result=audit(source.value);$('filter').value='all';renderResult();announceSummary();
});
$('filter').addEventListener('change',renderFindings);
$('export').addEventListener('click',()=>{
 if(!result)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='jm-web-audit-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
updateLength();resetResults();
