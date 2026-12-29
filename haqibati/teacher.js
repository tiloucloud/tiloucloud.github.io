/* حقيبتي — صفحة الأستاذ: يكتب في «درجه» السرّي، والخادم ينقل الدروس إلى قسمه خلال دقائق */
'use strict';
var DB='https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app'.replace(/\/+$/,''),root=document.getElementById('app');
var SITE=location.origin+'/haqibati/';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function rnd(n,a){var b=new Uint8Array(n),s='';crypto.getRandomValues(b);for(var i=0;i<n;i++)s+=a[b[i]%a.length];return s}
var A62='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',A32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// كل طلب له مهلة، فلا تبقى الصفحة على «جارٍ الإرسال…» إلى الأبد إن انقطع الاتصال
function J(p,m,b,tmo,q){var ctl=window.AbortController?new AbortController():null,tm=ctl?setTimeout(function(){ctl.abort()},tmo||20000):0;
  return HaqDevice.request(DB+p+'.json'+(q||''),{method:m||'GET',body:b===undefined?undefined:JSON.stringify(b),cache:'no-store',signal:ctl?ctl.signal:undefined}).then(function(r){clearTimeout(tm);if(!r.ok)throw new Error('http '+r.status);return m&&m!=='GET'?null:r.json()},function(e){clearTimeout(tm);throw new Error(e&&e.name==='AbortError'?'timeout':'net')})}
// الكتابة (PUT) آمنة التكرار، فنعيدها مرتين قبل أن نستسلم
function JR(p,m,b,tmo,n){n=n||0;return J(p,m,b,tmo).catch(function(e){if(n>=2||/^http 4/.test(e.message))throw e;return new Promise(function(ok){setTimeout(ok,2000*(n+1))}).then(function(){return JR(p,m,b,tmo,n+1)})})}
function errTxt(e){var m=e&&e.message||'';return m==='timeout'?'الاتصال بطيء جداً':m==='net'?'لا يوجد اتصال بالإنترنت':/^http 413/.test(m)?'الملف كبير جداً':/^http 4/.test(m)?'رفض الخادم الطلب ('+m.slice(5)+')':/^http 5/.test(m)?'الخادم مشغول ('+m.slice(5)+')':'خطأ غير متوقع'}
// صندوق الصادر: درس رُفعت ملفاته ولم يُحفظ نصه بعد، يُعاد إرساله تلقائياً
var OUT={};try{OUT=JSON.parse(ls('hqt_out'))||{}}catch(e){}
function saveOut(){ls('hqt_out',Object.keys(OUT).length?JSON.stringify(OUT):null)}
var flushing=false;
function flushOut(){if(!T||flushing)return Promise.resolve();var ids=Object.keys(OUT).filter(function(id){return OUT[id].s===T.s});if(!ids.length)return Promise.resolve();flushing=true;
  return ids.reduce(function(p,id){return p.then(function(){return JR('/t/'+T.s+'/items/'+id,'PUT',OUT[id].o).then(function(){STAT.items[id]=OUT[id].o;delete OUT[id];saveOut()})})},Promise.resolve())
  .then(function(){flushing=false;flash('✅ أُرسل الدرس الذي كان ينتظر');load()},function(){flushing=false;redraw()})}
function pad(n){return(n<10?'0':'')+n}
var T=null,toast='',busy=false,STAT={mem:{},items:{},done:{},seen:{},cls:null},files=[],SUBS=['العربية','الفرنسية','الرياضيات','أخرى'];
try{T=JSON.parse(ls('hqt'))}catch(e){}
var hs=(location.hash.match(/[#&]s=([A-Za-z0-9_-]{20,64})/)||[])[1];
if(location.hash)history.replaceState(null,'',location.pathname);

function flash(t){toast=t;draw();setTimeout(function(){if(toast===t){toast='';draw()}},3500)}
function hd(sub){return '<a class="return-home" href="./?entry=roles">تغيير الصفة</a><header class="top"><div class="brand"><img class="appic" src="icon-192.png" alt=""><div><h1>حقيبتي</h1><p>'+esc(sub)+'</p></div></div></header>'}
function shareText(){return 'السلام عليكم، أولياء أمور تلاميذ قسم «'+T.cn+'»: ستصلكم دروس '+T.tn+' وواجباته في تطبيق «حقيبتي» دون واتساب.\n1) افتحوا الرابط: '+SITE+'#cls='+T.cc+'\n2) من تبويب العائلة أضيفوا قسم الأستاذ برمز: '+T.cc}

function vSetup(){return '<div class="wrap hq-entry">'+hd('فضاء التدريس')+
    "<section class=\"card stack hero\"><h2 class=\"ctitle\">مرحباً بكم، الأستاذ الفاضل</h2><p>يمكنكم إضافة قسم جديد أو الانضمام إلى قسم قائم لإرسال الدروس والواجبات إلى الأسر.</p></section>" +
    "<section class=\"card stack\"><form class=\"stack\" id=\"fSet\"><label>الاسم المعروض للتلاميذ<input id=\"sTn\" maxlength=\"30\" required placeholder=\"مثلاً: الأستاذ أحمد\"></label><label>اسم القسم<input id=\"sCn\" maxlength=\"30\" required placeholder=\"مثلاً: السادس ب\"></label><label>رمز المدرسة (اختياري، من السيد المدير)<input id=\"sSc\" maxlength=\"6\" dir=\"ltr\" autocapitalize=\"characters\" autocomplete=\"off\" placeholder=\"مثلاً: K7M2QP\"></label><button class=\"btn big\" type=\"submit\">إضافة قسم جديد</button></form></section>" +
    "<section class=\"card stack\"><h2 class=\"ctitle sm\">أنا زميل في قسم قائم</h2><p class=\"sub\">اطلب من صاحب القسم رمز القسم ورمز دعوة الزملاء. تُرسل دروس مادتك إلى القسم نفسه، ويظهر اسمك عليها.</p><form class=\"stack\" id=\"fCo\"><input id=\"coC\" maxlength=\"6\" dir=\"ltr\" autocapitalize=\"characters\" autocomplete=\"off\" placeholder=\"رمز القسم\"><input id=\"coI\" maxlength=\"6\" dir=\"ltr\" autocapitalize=\"characters\" autocomplete=\"off\" placeholder=\"رمز دعوة الزملاء\"><input id=\"coN\" maxlength=\"30\" placeholder=\"اسمك كما يظهر، مثلاً: الأستاذة فاطمة\"><button class=\"btn ghost\" type=\"submit\">انضم إلى القسم</button></form></section>" +
    "<section class=\"card stack\"><h2 class=\"ctitle sm\">استرجاع قسم سابق</h2><form class=\"form\" id=\"fRec\"><input id=\"sRec\" dir=\"ltr\" autocomplete=\"off\" placeholder=\"الصق رابط الاسترجاع\"><button class=\"btn ghost\" type=\"submit\">استرجع</button></form></section></div>"}
function stat(){var its=Object.assign({},STAT.items||{});Object.keys(OUT).forEach(function(id){if(T&&OUT[id].s===T.s&&!its[id])its[id]=OUT[id].o});STAT.all=its;var ids=Object.keys(its).sort(function(a,b){return its[b].c-its[a].c}),kids=Object.keys(STAT.mem||{});
  return {ids:ids,kids:kids}}
function vFb(){return '<section class="card stack"><h2 class="ctitle sm">📮 ملاحظاتك تصل إلى صاحب التطبيق</h2><p class="sub">فكرة، أو مشكلة، أو شيء تحب إضافته؟ اكتبه هنا، ويصل مباشرة إلى من صمّم «حقيبتي».</p><form class="stack" id="fFb"><textarea id="fbIn" rows="3" maxlength="1500" placeholder="اكتب ملاحظتك…"></textarea><button class="btn" type="submit">📨 أرسل</button></form></section>'}
function vMain(){var st=stat(),M=STAT.mem||{},link=SITE+'#cls='+T.cc;
  var h='<div class="wrap">'+hd(T.tn+' · '+(T.cn||'')+(T.co?' (زميل)':''));
  h+='<section class="card stack"><h2 class="ctitle sm">رمز القسم</h2><p style="font-size:42px;font-weight:800;letter-spacing:6px;text-align:center;direction:ltr;color:var(--brand)">'+T.cc+'</p>'+
    '<p class="sub">أرسل هذا الرمز مرة واحدة لأولياء الأمور (ورقة في الدفتر أو رسالة). يضيفونه من تبويب العائلة، ثم تصلهم دروسك مباشرة.</p>'+
    '<div class="two"><button class="btn" data-a="shr">📤 شارك الدعوة</button><button class="btn ghost" data-a="cpy">📋 انسخ النص</button></div></section>';
  if(!T.co)h+='<section class="card stack"><h2 class="ctitle sm">👩‍🏫 زملاؤك في القسم</h2><p class="sub">أعطِ زميلك رمز القسم مع رمز الدعوة أدناه، فيرسل دروس مادته إلى القسم نفسه. الدعوة سرّية، فلا تشاركها مع أولياء الأمور.</p><p style="font-size:30px;font-weight:800;letter-spacing:5px;text-align:center;direction:ltr">'+esc(T.inv||'—')+'</p><div class="two"><button class="btn" data-a="shi">📤 شارك الدعوة</button><button class="btn ghost" data-a="newinv">🔄 رمز جديد</button></div></section>'+
    '<section class="card stack"><h2 class="ctitle sm">🏫 المدرسة</h2><form class="form" id="fSc"><input id="scIn" maxlength="6" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="رمز المدرسة (من السيد المدير)" value="'+esc(T.sc||'')+'"><button class="btn ghost" type="submit">احفظ</button></form><p class="sub">'+(T.sc?'قسمك مرتبط بالمدرسة، ويرى المدير اسمه وإحصاءاته، وتصل إعلانات الإدارة إلى أولياء أمرك.':'اتركه فارغاً إن لم تكن مدرستك قد أنشأت حساباً.')+'</p></section>';
  h+='<section class="card stack"><h2 class="ctitle sm">📚 درس أو واجب جديد</h2>'+vForm()+'</section>';
  h+='<section class="card stack"><h2 class="ctitle sm">🧒 التلاميذ المرتبطون ('+st.kids.length+')</h2>'+(st.kids.length?'<p>'+st.kids.map(function(k){return esc(M[k].n)}).join(' · ')+'</p>':'<p class="sub">لم يرتبط أحد بعد. شارك الرمز مع الأولياء.</p>')+'</section>';
  h+='<section class="card stack"><h2 class="ctitle sm">دروسك</h2>'+(st.ids.length?st.ids.map(function(id){return vItem(id,st)}).join(''):'<p class="sub">لا دروس بعد.</p>')+'</section>';
  h+=vFb();
  h+='<section class="card stack"><h2 class="ctitle sm">🔑 احتفظ برابط الاسترجاع</h2><p class="sub">إن غيّرت هاتفك أو مسحت المتصفح، يعيدك هذا الرابط إلى قسمك. لا تشاركه مع أحد.</p><button class="btn ghost" data-a="rec">انسخ رابط الاسترجاع</button></section></div>';
  return h+(toast?'<div class="toast" role="status">'+esc(toast)+'</div>':'')}
function vForm(){return '<form class="stack" id="fLs"><div class="two"><select id="lS">'+SUBS.map(function(s){return '<option>'+s+'</option>'}).join('')+'</select><select id="lY"><option value="l">درس</option><option value="h">واجب</option></select></div>'+
  '<input id="lT" maxlength="80" placeholder="عنوان قصير (اختياري)"><textarea id="lX" rows="3" maxlength="2000" placeholder="نص الدرس أو الواجب (اختياري)"></textarea>'+
  '<label class="sub">آخر أجل للواجب (اختياري)<input id="lD" type="date"></label>'+
  '<div class="two"><label class="btn ghost fileb">📎 ملف أو صورة<input type="file" id="lF" multiple accept="image/*,application/pdf,audio/*"></label><label class="btn ghost fileb">📷 صوّر الصفحة<input type="file" id="lC" accept="image/*" capture="environment"></label></div>'+
  '<div id="lFl">'+files.map(function(f,i){return '<p class="sub">📎 '+esc(f.name)+' <button type="button" class="lnk" data-a="rmf" data-v="'+i+'">✕</button></p>'}).join('')+'</div>'+
  '<button class="btn big" type="submit"'+(busy?' disabled':'')+'>'+(busy?'جارٍ الإرسال…':'أرسل إلى القسم')+'</button><p class="sub">يصل إلى التلاميذ خلال 5 دقائق تقريباً.</p></form>'}
function vState(id,x){if(OUT[id])return '<p style="color:var(--dang,#b3261e)">⚠️ لم يُحفظ بعد بسبب الاتصال. سأعيد المحاولة تلقائياً، فلا تغلق الصفحة. <button class="lnk" data-a="retry">أعد الآن</button></p>';
  if(!STAT.cls)return '';if(STAT.cls[id])return '<p class="sub">✓ وصل إلى القسم</p>';
  return Date.now()-x.c>20*60000?'<p style="color:var(--dang,#b3261e)">⚠️ لم يصل إلى القسم بعد. إن بقي هكذا فأخبر صاحب التطبيق.</p>':'<p class="sub">⏳ في الطريق إلى القسم، يصل خلال 5 دقائق تقريباً</p>'}
function vItem(id,st){var x=STAT.all[id],kids=st.kids,dn=STAT.done[id]||{},sn=STAT.seen[id]||{};
  var nd=kids.filter(function(k){return dn[k]}).length,ns=kids.filter(function(k){return sn[k]||dn[k]}).length,no=kids.filter(function(k){return !sn[k]&&!dn[k]});
  return '<div class="card stack" style="background:var(--bg)"><b>'+(x.ty==='h'?'📝 ':'📚 ')+esc(x.t||x.txt&&String(x.txt).slice(0,50)||(x.ty==='h'?'واجب':'درس'))+'</b><small class="sub">'+esc(x.s||'')+' · '+new Date(x.c).toLocaleDateString('ar-MA')+(x.due?' · الأجل '+esc(x.due):'')+'</small>'+
    vState(id,x)+'<p>👁️ فتحه '+ns+' من '+kids.length+' · ✅ أنهاه '+nd+'</p>'+(no.length&&kids.length?'<p class="sub">لم يفتحه: '+no.map(function(k){return esc(STAT.mem[k].n)}).join('، ')+'</p>':'')+
    '<button class="lnk dang" data-a="del" data-v="'+id+'">حذف</button></div>'}
function draw(){var f=document.activeElement,keep=f&&f.tagName&&/INPUT|TEXTAREA|SELECT/.test(f.tagName);if(keep&&document.getElementById('app').contains(f)&&!toast&&!busy&&arguments[0]!=='force')return;root.innerHTML=T?vMain():vSetup()}
function redraw(){var vals={};['lS','lY','lT','lX','lD','fbIn'].forEach(function(i){var e=document.getElementById(i);if(e)vals[i]=e.value});root.innerHTML=T?vMain():vSetup();Object.keys(vals).forEach(function(i){var e=document.getElementById(i);if(e)e.value=vals[i]})}
draw=redraw;

function load(){if(!T)return Promise.resolve();if(!T.co&&T.inv)J('/hqInvite/'+T.cc,'PUT',T.inv).catch(function(){});return Promise.all([J('/t/'+T.s+'/items').catch(function(){return undefined}),J('/c/'+T.cc+'/mem').catch(function(){return null}),J('/c/'+T.cc+'/done').catch(function(){return null}),J('/c/'+T.cc+'/seen').catch(function(){return null}),J('/c/'+T.cc+'/items','GET',undefined,20000,'?shallow=true').catch(function(){return undefined})]).then(function(r){
  STAT={items:r[0]===undefined?STAT.items:(r[0]||{}),mem:r[1]||{},done:r[2]||{},seen:r[3]||{},cls:r[4]===undefined?STAT.cls:(r[4]||{})};if(!document.activeElement||!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))redraw()})}
async function create(tn,cn,sc){var s=ls('hq_new_t')||rnd(32,A62);if(!await HaqDevice.check('t',s,true))return;function pick(n){var cc=rnd(6,A32);return J('/c/'+cc+'/meta').then(function(m){return m?(n>8?Promise.reject(new Error('x')):pick(n+1)):cc})}
  return pick(0).then(function(cc){var meta={cc:cc,cn:cn,tn:tn,inv:rnd(6,A32)};if(/^[A-Z0-9]{6}$/.test(sc||''))meta.sc=sc;return J('/t/'+s+'/meta','PUT',meta).then(function(){return J('/tidx/'+s,'PUT',true)}).then(function(){J('/c/'+cc+'/meta','PUT',{cn:cn,tn:tn}).catch(function(){});T=Object.assign({s:s},meta);ls('hqt',JSON.stringify(T))})})}
async function joinCo(cc,inv,tn){var s=ls('hq_new_t')||rnd(32,A62);if(!await HaqDevice.check('t',s,true))return;return J('/c/'+cc+'/meta').then(function(m){if(!m)throw new Error('nocls');var meta={cc:cc,tn:tn,co:1,inv:inv};
  return J('/t/'+s+'/meta','PUT',meta).then(function(){return J('/tidx/'+s,'PUT',true)}).then(function(){T=Object.assign({s:s,cn:m.cn||''},meta);ls('hqt',JSON.stringify(T))})})}
function saveMeta(){var m={cc:T.cc,cn:T.cn,tn:T.tn,inv:T.inv};if(T.sc)m.sc=T.sc;return J('/t/'+T.s+'/meta','PUT',m).then(function(){ls('hqt',JSON.stringify(T));return J('/hqInvite/'+T.cc,'PUT',T.inv)})}
async function recover(s){ls('pending_hqt',s);if(!await HaqDevice.check('t',s))throw Error('pending');ls('pending_hqt',null);return J('/t/'+s+'/meta').then(function(m){if(!m||!m.cc)throw new Error('none');T=Object.assign({s:s},m);if(m.co)return J('/c/'+m.cc+'/meta').then(function(c){T.cn=(c&&c.cn)||'';ls('hqt',JSON.stringify(T))});ls('hqt',JSON.stringify(T))})}

function shrink(file){
  if(!/^image\/(jpeg|png|webp|heic|heif)/.test(file.type)||file.size<350*1024)return Promise.resolve(file);
  return new Promise(function(ok){var u=URL.createObjectURL(file),im=new Image();
    im.onload=function(){var s=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      c.toBlob(function(b){ok(b&&b.size<file.size?new File([b],(file.name||'image').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file)},'image/jpeg',.82)};
    im.onerror=function(){URL.revokeObjectURL(u);ok(file)};im.src=u})}
function readURL(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsDataURL(b)})}
function addFiles(list){Array.prototype.forEach.call(list,function(f){if(f.size>7*1024*1024){flash('«'+f.name+'» أكبر من 7 م.ب');return}files.push(f)});redraw()}

function send(){if(busy)return;var g=function(i){var e=document.getElementById(i);return (e&&e.value||'').trim()},
  o={s:g('lS'),ty:g('lY')==='h'?'h':'l',t:g('lT').slice(0,80),txt:g('lX').slice(0,2000),c:Date.now()};if(g('lD'))o.due=g('lD');
  if(!o.t&&!o.txt&&!files.length){flash('اكتب نصاً أو أرفق ملفاً');return}
  busy=true;redraw();var metas=[],id='i'+Date.now().toString(36)+rnd(4,A62).toLowerCase(),stage='f';
  files.reduce(function(p,f){return p.then(function(){return shrink(f)}).then(function(b){return readURL(b).then(function(du){var fid='f'+Date.now().toString(36)+rnd(5,A62).toLowerCase();
    return JR('/t/'+T.s+'/hqf/'+fid,'PUT',du,Math.min(240000,30000+du.length/15)).then(function(){metas.push({id:fid,nm:(b.name||'ملف').slice(0,80),mt:b.type||'application/octet-stream',sz:b.size})})})})},Promise.resolve())
  .then(function(){if(metas.length)o.f=metas;stage='i';OUT[id]={s:T.s,o:o};saveOut();
    files=[];['lT','lX','lD'].forEach(function(i){var e=document.getElementById(i);if(e)e.value=''});
    return JR('/t/'+T.s+'/items/'+id,'PUT',o)})
  .then(function(){delete OUT[id];saveOut();busy=false;STAT.items[id]=o;flash('✅ حُفظ الدرس. ينقله الخادم إلى التلاميذ خلال 5 دقائق');load()})
  .catch(function(e){busy=false;
    if(stage==='i')flash('⚠️ لم يكتمل الإرسال ('+errTxt(e)+'). الدرس محفوظ في هاتفك وسأعيد إرساله تلقائياً');
    else flash('تعذّر رفع الملف: '+errTxt(e)+'. لم يُرسل شيء، أعد المحاولة');
    redraw()})}
window.addEventListener('beforeunload',function(e){if(busy){e.preventDefault();e.returnValue=''}});
window.addEventListener('online',function(){flushOut()});

document.addEventListener('submit',function(e){e.preventDefault();var id=e.target.id;
  if(id==='fFb'){var ft=document.getElementById('fbIn').value.trim().slice(0,1500);if(!ft)return;var fid='f'+Date.now().toString(36)+rnd(4,A62);
    J('/t/'+T.s+'/fbo/'+fid,'PUT',{t:ft,by:T.tn,fam:T.cn||'',c:Date.now(),v:'27'}).then(function(){document.getElementById('fbIn').value='';flash('شكراً! وصلت ملاحظتك 💚')}).catch(function(){flash('تعذّر الإرسال، تحقّق من الاتصال')});return}
  if(id==='fCo'){var cC=document.getElementById('coC').value.trim().toUpperCase(),cI=document.getElementById('coI').value.trim().toUpperCase(),cN=document.getElementById('coN').value.trim();if(!/^[A-Z0-9]{6}$/.test(cC)||!/^[A-Z0-9]{6}$/.test(cI)||!cN){flash('أكمل الخانات الثلاث');return}
    joinCo(cC,cI,cN).then(function(){flash('انضممت إلى القسم. سيقبلك الخادم خلال دقائق عند أول درس.');redraw();load()}).catch(function(){flash('رمز القسم غير صحيح')})}
  if(id==='fSc'){var v=document.getElementById('scIn').value.trim().toUpperCase();if(v&&!/^[A-Z0-9]{6}$/.test(v)){flash('رمز المدرسة 6 خانات');return}if(v)T.sc=v;else delete T.sc;saveMeta().then(function(){flash('حُفظ');redraw()}).catch(function(){flash('تعذّر الحفظ')})}
  if(id==='fSet'){var tn=document.getElementById('sTn').value.trim(),cn=document.getElementById('sCn').value.trim(),sc0=document.getElementById('sSc').value.trim().toUpperCase();if(!tn||!cn)return;create(tn,cn,sc0).then(function(){redraw();load()}).catch(function(){flash('تعذّر الإنشاء، تحقّق من الاتصال')})}
  if(id==='fRec'){var m=(document.getElementById('sRec').value.match(/[A-Za-z0-9_-]{20,64}/g)||[]).pop();if(!m){flash('الرابط غير صحيح');return}recover(m).then(function(){redraw();load()}).catch(function(){flash('لم نجد قسماً بهذا الرابط')})}
  if(id==='fLs')send()});
document.addEventListener('change',function(e){if(e.target.id==='lF'||e.target.id==='lC'){addFiles(e.target.files);e.target.value=''}});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
  if(a==='shr'){var t=shareText();if(navigator.share)navigator.share({text:t}).catch(function(){});else{navigator.clipboard&&navigator.clipboard.writeText(t);flash('نُسخ النص')}}
  if(a==='shi'){var t2='دعوة للانضمام إلى قسم «'+T.cn+'» في تطبيق حقيبتي:\n1) افتح '+SITE+'teacher.html\n2) اختر «أنا زميل في قسم قائم»\nرمز القسم: '+T.cc+'\nرمز الدعوة: '+T.inv;if(navigator.share)navigator.share({text:t2}).catch(function(){});else{try{navigator.clipboard.writeText(t2);flash('نُسخ النص')}catch(z){flash('تعذّر النسخ')}}}
  if(a==='newinv'){if(!confirm('إنشاء رمز دعوة جديد؟ يبطل الرمز القديم.'))return;T.inv=rnd(6,A32);saveMeta().then(function(){flash('رمز جديد');redraw()}).catch(function(){flash('تعذّر الحفظ')})}
  if(a==='cpy'){try{navigator.clipboard.writeText(shareText());flash('نُسخ النص، الصقه حيث تشاء')}catch(z){flash('تعذّر النسخ')}}
  if(a==='rec'){var u=location.origin+location.pathname+'#s='+T.s;try{navigator.clipboard.writeText(u);flash('نُسخ الرابط. احفظه في مكان آمن')}catch(z){flash('تعذّر النسخ')}}
  if(a==='rmf'){files.splice(+v,1);redraw()}
  if(a==='retry')flushOut();
  if(a==='del'){if(!confirm('حذف هذا الدرس من القسم؟'))return;var x=STAT.all&&STAT.all[v]||STAT.items[v];var fl=(x&&x.f)||[];delete STAT.items[v];if(OUT[v]){delete OUT[v];saveOut()}
    Promise.all([J('/t/'+T.s+'/items/'+v,'DELETE')].concat(fl.map(function(f){return J('/t/'+T.s+'/hqf/'+f.id,'DELETE')}))).then(function(){flash('حُذف. يختفي عند التلاميذ خلال دقائق');load()}).catch(function(){flash('تعذّر الحذف')})}});
async function startDevice(){var saved=hs||ls('pending_hqt')||(T&&T.s);if(saved){ls('pending_hqt',saved);if(!await HaqDevice.check('t',saved))return;ls('pending_hqt',null);hs=saved;T=null;}
setInterval(function(){if(T&&!busy){flushOut();load()}},60000);
if(hs&&!T)recover(hs).then(function(){redraw();load()}).catch(function(){redraw()});else{redraw();load();flushOut()}
/* نبضة استعمال مرة في اليوم: وقت آخر فتح فقط، لتعرف لوحة صاحب التطبيق عدد المستعملين */
(function(){var d=new Date().toISOString().slice(0,10);if(T&&ls('hqt_la')!==d)J('/t/'+T.s+'/la','PUT',Date.now()).then(function(){ls('hqt_la',d)}).catch(function(){})})();

}
startDevice()
