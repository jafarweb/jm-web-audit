// Presentation-only localization; never mutate the structured report.
const isolate = value => '\u2068' + value + '\u2069';
const category = {Structure:'البنية',Accessibility:'إمكانية الوصول',SEO:'تهيئة محركات البحث',Mobile:'الجوال',Security:'الأمان'};
const translations = {
  doctype:['تعريف نوع مستند HTML','تعريف نوع المستند الحديث يفعّل وضع المعايير.','ابدأ المستند بـ '+isolate('<!doctype html>')+'.'],
  lang:['لغة المستند','ينبغي أن يحدد العنصر الجذري لغة المستند.','أضف سمة '+isolate('lang')+' إلى عنصر '+isolate('html')+'، مثل '+isolate('lang="en"')+'.'],
  title:['عنوان الصفحة',d=>d.startsWith('Found: ')?'العنوان الموجود: '+isolate(d.slice(7)):d==='No non-empty title found.'?'لم يُعثر على عنوان غير فارغ.':d,'أضف عنواناً وصفياً داخل '+isolate('head')+'.'],
  description:['الوصف التعريفي',d=>d==='A description is present.'?'يوجد وصف تعريفي.':d==='No non-empty description found.'?'لم يُعثر على وصف غير فارغ.':d,'اكتب وصفاً موجزاً يخص الصفحة.'],
  viewport:['إعداد عرض متجاوب','يتحقق من '+isolate('width=device-width')+'.','أضف '+isolate('<meta name="viewport" content="width=device-width, initial-scale=1">')+'.'],
  h1:['العنوان الرئيسي',d=>count(d,/^(\d+) H1 elements found\.$/,n=>'عدد عناصر '+isolate('H1')+': '+n+'.'),'راجع تسلسل العناوين؛ وجود عنوان رئيسي واضح واحد ممارسة مفيدة وليس معياراً إلزامياً.'],
  alt:['النص البديل للصور',d=>count(d,/^(\d+) of (\d+) images lack an alt attribute\.$/,(n,total)=>n+' من '+total+' صورة تفتقر إلى سمة '+isolate('alt')+'.'),'أضف نصاً بديلاً ذا معنى أو '+isolate('alt=""')+' للصور الزخرفية. تحقق من النص يدوياً.'],
  ids:['معرّفات العناصر الفريدة',d=>count(d,/^(\d+) repeated ID values found\.$/,n=>'عدد قيم المعرّفات المكررة: '+n+'.'),'استخدم معرّفات فريدة وحدّث مراجعها.'],
  http:['عناوين الموارد غير الآمنة',d=>count(d,/^(\d+) explicit HTTP resource\/action references found\.$/,n=>'عدد مراجع الموارد أو الإجراءات الصريحة عبر '+isolate('HTTP')+': '+n+'.'),'راجع هذه المراجع واستخدم '+isolate('HTTPS')+' عند دعمه.'],
  blank:['عزل علامات التبويب الخارجية',d=>count(d,/^(\d+) target="_blank" links lack an explicit noopener\/noreferrer token\.$/,n=>n+' رابطاً يستخدم '+isolate('target="_blank"')+' دون رمز '+isolate('noopener/noreferrer')+' صريح.'),'أضف '+isolate('rel="noopener"')+' عند الحاجة. تستخدم المتصفحات الحديثة هذا السلوك غالباً بصورة افتراضية.'],
  canonical:['العنوان الأساسي للصفحة','يتحقق من وجود رابط أساسي للصفحة.','إذا كانت الصفحة عامة وقابلة للفهرسة، حدد عنوانها الأساسي؛ قد يكون اختيارياً.'],
  labels:['تسميات عناصر النماذج',d=>{const improved=/^(\d+) controls lack a detected label \(explicit for\/aria names or nesting in a complete label element\)\.$/.exec(d);return improved?improved[1]+' عنصر تحكم دون تسمية مكتشفة (صريحة أو ضمن عنصر تسمية مكتمل).':count(d,/^(\d+) controls lack a detected explicit label\. Implicit wrapping labels are not recognized\.$/,n=>n+' عنصر تحكم دون تسمية صريحة مكتشفة. لا تُكتشف التسميات الضمنية المحيطة بالعناصر.');},f=>'تحقق من وجود اسم قابل للوصول لكل عنصر تحكم. استخدم '+isolate('label')+' أو '+isolate('aria-label')+' أو '+isolate('aria-labelledby')+' حسب الحاجة.'+(f.includes('malformed or indirect labels')?' قد تتطلب التسميات المشوّهة أو غير المباشرة مراجعة يدوية.':'')]
};
function count(detail, pattern, render) {
  const match=pattern.exec(detail);
  return match?render(...match.slice(1)):detail;
}
export function localizeFinding(check, language) {
  if(language!=='ar'||!Object.hasOwn(translations,check.id))return check;
  const [title,detail,fix]=translations[check.id];
  return {...check,category:category[check.category]??check.category,title,detail:typeof detail==='function'?detail(check.detail):detail,fix:typeof fix==='function'?fix(check.fix):fix};
}
