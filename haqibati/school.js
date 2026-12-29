/* حقيبتي — صفحة المدير: يرى الأقسام المرتبطة بمدرسته وإحصاءاتها، وينشر إعلانات إلى أولياء الأمور */
'use strict';
var DB='https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app'.replace(/\/+$/,''),root=document.getElementById('app');
var SITE=location.origin+'/haqibati/';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function rnd(n,a){var b=new Uint8Array(n),s='';crypto.getRandomValues(b);for(var i=0;i<n;i++)s+=a[b[i]%a.length];return s}
var A62='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',A32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function J(p,m,b){return HaqDevice.request(DB+p+'.json',{method:m||'GET',body:b===undefined?undefined:JSON.stringify(b),cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return m&&m!=='GET'?null:r.json()})}
var S=null,toast='',D={cls:{},ann:{},rm:{},rows:{}};
try{S=JSON.parse(ls('hqs'))}catch(e){}
var hs=(location.hash.match(/[#&]s=([A-Za-z0-9_-]{20,64})/)||[])[1];
if(location.hash)history.replaceState(null,'',location.pathname);
function flash(t){toast=t;redraw();setTimeout(function(){if(toast===t){toast='';redraw()}},3500)}
function hd(sub){return '<a class="return-home" href="./?entry=roles">تغيير الصفة</a><header class="top"><div class="brand"><img class="appic" src="icon-192.png" alt=""><div><h1>حقيبتي</h1><p>'+esc(sub)+'</p></div></div></header>'}
function vSetup(){return '<div class="wrap hq-entry">'+hd('إدارة المدرسة')+
    "<section class=\"card stack hero\"><h2 class=\"ctitle\">مرحباً بكم، السيد المدير</h2><p>بعد تسجيل المدرسة، يمكنكم مشاركة رمزها مع الأساتذة ومتابعة الأقسام ونشر الإعلانات للأسر.</p></section>" +
    "<section class=\"card stack\"><form class=\"stack\" id=\"fSet\"><label>اسم المدرسة<input id=\"sSn\" maxlength=\"50\" required placeholder=\"مثلاً: مدرسة ابن خلدون\"></label><label>الاسم المعروض<input id=\"sPn\" maxlength=\"30\" required placeholder=\"مثلاً: السيد المدير\"></label><button class=\"btn big\" type=\"submit\">تسجيل المدرسة</button></form></section>" +
    "<section class=\"card stack\"><h2 class=\"ctitle sm\">استرجاع حساب المدرسة</h2><form class=\"form\" id=\"fRec\"><input id=\"sRec\" dir=\"ltr\" autocomplete=\"off\" placeholder=\"الصق رابط الاسترجاع\"><button class=\"btn ghost\" type=\"submit\">استرجع</button></form></section></div>"}
function pct(a,b){return b?Math.round(100*a/b)+'%':'—'}
function vRow(cc){var c=D.cls[cc],r=D.rows[cc]||{};return '<div class="card stack" style="background:var(--bg)"><b>'+esc(c.cn)+'</b><small class="sub">'+esc(c.tn)+' · رمز القسم '+esc(cc)+'</small>'+
 '<p>تلاميذ مرتبطون: '+(r.k==null?'…':r.k)+' · دروس آخر 30 يوماً: '+(r.n==null?'…':r.n)+'</p><p>فُتحت: '+(r.o==null?'…':pct(r.o,r.n*r.k))+' · أُنهيت: '+(r.d==null?'…':pct(r.d,r.n*r.k))+'</p>'+
 '<button class="lnk dang" data-a="rm" data-v="'+cc+'">إخراج القسم من المدرسة</button></div>'}
function vFb(){return '<section class="card stack"><h2 class="ctitle sm">📮 ملاحظاتك تصل إلى صاحب التطبيق</h2><p class="sub">فكرة، أو مشكلة، أو شيء تحب إضافته؟ اكتبه هنا، ويصل مباشرة إلى من صمّم «حقيبتي».</p><form class="stack" id="fFb"><textarea id="fbIn" rows="3" maxlength="1500" placeholder="اكتب ملاحظتك…"></textarea><button class="btn" type="submit">📨 أرسل</button></form></section>'}
function vMain(){var ks=Object.keys(D.cls),h='<div class="wrap">'+hd(S.pn+' · '+S.sn);
 h+='<section class="card stack"><h2 class="ctitle sm">رمز المدرسة</h2><p style="font-size:42px;font-weight:800;letter-spacing:6px;text-align:center;direction:ltr;color:var(--brand)">'+S.sc+'</p><p class="sub">أعطِ هذا الرمز للأساتذة. يكتبونه عند إنشاء قسمهم في صفحة الأستاذ، فتظهر أقسامهم هنا خلال دقائق.</p><div class="two"><button class="btn" data-a="shr">📤 شارك مع الأساتذة</button><button class="btn ghost" data-a="rec">🔑 رابط الاسترجاع</button></div></section>';
 h+='<section class="card stack"><h2 class="ctitle sm">📢 إعلان لأولياء الأمور</h2><form class="stack" id="fAn"><input id="aT" maxlength="80" placeholder="العنوان، مثلاً: عطلة الاثنين"><textarea id="aX" rows="3" maxlength="1500" placeholder="نص الإعلان" required></textarea><button class="btn big" type="submit">انشر الإعلان</button><p class="sub">يصل بإشعار إلى أولياء أمور جميع الأقسام المرتبطة بمدرستك خلال دقائق.</p></form>'+
  Object.keys(D.ann).sort(function(a,b){return D.ann[b].c-D.ann[a].c}).map(function(id){var x=D.ann[id];return '<div class="card stack" style="background:var(--bg)"><b>'+esc(x.t||'إعلان')+'</b><small class="sub">'+new Date(x.c).toLocaleDateString('ar-MA')+'</small><p>'+esc(x.txt)+'</p><button class="lnk dang" data-a="dan" data-v="'+id+'">حذف</button></div>'}).join('')+'</section>';
 h+='<section class="card stack"><h2 class="ctitle sm">الأقسام ('+ks.length+')</h2>'+(ks.length?ks.map(vRow).join(''):'<p class="sub">لا أقسام بعد. اطلب من الأساتذة كتابة رمز المدرسة عند إنشاء أقسامهم.</p>')+
  (Object.keys(D.rm).length?'<p class="sub">أقسام أُخرجت: '+Object.keys(D.rm).map(function(c){return esc(c)+' <button class="lnk" data-a="back" data-v="'+c+'">إعادة</button>'}).join(' · ')+'</p>':'')+'</section>'+vFb()+'</div>';
 return h+(toast?'<div class="toast" role="status">'+esc(toast)+'</div>':'')}
function redraw(){var v={};['aT','aX','fbIn'].forEach(function(i){var e=document.getElementById(i);if(e)v[i]=e.value});root.innerHTML=S?vMain():vSetup();Object.keys(v).forEach(function(i){var e=document.getElementById(i);if(e)e.value=v[i]})}
function load(){if(!S)return Promise.resolve();
 return Promise.all([J('/sch/'+S.sc+'/cls').catch(function(){return null}),J('/sd/'+S.s+'/ann').catch(function(){return null}),J('/sd/'+S.s+'/rm').catch(function(){return null})]).then(function(r){
  D.cls=r[0]||{};D.ann=r[1]||{};D.rm=r[2]||{};redraw();
  Object.keys(D.cls).forEach(function(cc){Promise.all([J('/c/'+cc+'/mem').catch(function(){return null}),J('/c/'+cc+'/items').catch(function(){return null}),J('/c/'+cc+'/done').catch(function(){return null}),J('/c/'+cc+'/seen').catch(function(){return null})]).then(function(x){
   var k=Object.keys(x[0]||{}),lim=Date.now()-30*86400e3,ids=Object.keys(x[1]||{}).filter(function(i){return x[1][i].c>lim}),o=0,d=0;
   ids.forEach(function(i){k.forEach(function(m){var dn=x[2]&&x[2][i]&&x[2][i][m],sn=x[3]&&x[3][i]&&x[3][i][m];if(dn||sn)o++;if(dn)d++})});
   D.rows[cc]={k:k.length,n:ids.length,o:o,d:d};if(!document.activeElement||!/INPUT|TEXTAREA/.test(document.activeElement.tagName))redraw()})})})}
async function create(sn,pn){var s=ls('hq_new_sd')||rnd(32,A62),sc=rnd(6,A32);if(!await HaqDevice.check('sd',s,true))return;return J('/sch/'+sc+'/own').then(function(o){if(o)throw new Error('x');var m={sc:sc,sn:sn,pn:pn};
  return J('/sd/'+s+'/meta','PUT',m).then(function(){return J('/sidx/'+s,'PUT',true)}).then(function(){S=Object.assign({s:s},m);ls('hqs',JSON.stringify(S))})})}
async function recover(s){ls('pending_hqs',s);if(!await HaqDevice.check('sd',s))throw Error('pending');ls('pending_hqs',null);return J('/sd/'+s+'/meta').then(function(m){if(!m||!m.sc)throw new Error('none');S=Object.assign({s:s},m);ls('hqs',JSON.stringify(S))})}
document.addEventListener('submit',function(e){e.preventDefault();var id=e.target.id;
  if(id==='fFb'){var ft=document.getElementById('fbIn').value.trim().slice(0,1500);if(!ft)return;var fid='f'+Date.now().toString(36)+rnd(4,A62);
    J('/sd/'+S.s+'/fbo/'+fid,'PUT',{t:ft,by:S.pn,fam:S.sn||'',c:Date.now(),v:'27'}).then(function(){document.getElementById('fbIn').value='';flash('شكراً! وصلت ملاحظتك 💚')}).catch(function(){flash('تعذّر الإرسال، تحقّق من الاتصال')});return}
 if(id==='fSet'){var sn=document.getElementById('sSn').value.trim(),pn=document.getElementById('sPn').value.trim();if(!sn||!pn)return;create(sn,pn).then(function(){redraw();load()}).catch(function(){flash('تعذّر الإنشاء، تحقّق من الاتصال')})}
 if(id==='fRec'){var m=(document.getElementById('sRec').value.match(/[A-Za-z0-9_-]{20,64}/g)||[]).pop();if(!m){flash('الرابط غير صحيح');return}recover(m).then(function(){redraw();load()}).catch(function(){flash('لم نجد مدرسة بهذا الرابط')})}
 if(id==='fAn'){var x=document.getElementById('aX').value.trim(),t=document.getElementById('aT').value.trim();if(!x)return;var aid='a'+Date.now().toString(36)+rnd(3,A62).toLowerCase(),o={t:t.slice(0,80),txt:x.slice(0,1500),c:Date.now()};
  J('/sd/'+S.s+'/ann/'+aid,'PUT',o).then(function(){D.ann[aid]=o;document.getElementById('aT').value='';document.getElementById('aX').value='';flash('✅ نُشر. يصل إلى أولياء الأمور خلال دقائق');load()}).catch(function(){flash('تعذّر النشر')})}});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
 if(a==='shr'){var t='السلام عليكم، لإظهار قسمكم في لوحة المدرسة: عند إنشاء القسم في '+SITE+'teacher.html اكتبوا رمز المدرسة: '+S.sc;if(navigator.share)navigator.share({text:t}).catch(function(){});else{try{navigator.clipboard.writeText(t);flash('نُسخ النص')}catch(z){flash('تعذّر النسخ')}}}
 if(a==='rec'){try{navigator.clipboard.writeText(location.origin+location.pathname+'#s='+S.s);flash('نُسخ الرابط. احفظه في مكان آمن ولا تشاركه')}catch(z){flash('تعذّر النسخ')}}
 if(a==='dan'){if(!confirm('حذف هذا الإعلان؟'))return;J('/sd/'+S.s+'/ann/'+v,'DELETE').then(function(){delete D.ann[v];flash('حُذف');load()}).catch(function(){flash('تعذّر الحذف')})}
 if(a==='rm'){if(!confirm('إخراج هذا القسم؟ يختفي من لوحتك ولا تصله إعلاناتك.'))return;J('/sd/'+S.s+'/rm/'+v,'PUT',true).then(function(){delete D.cls[v];D.rm[v]=true;flash('أُخرج القسم');redraw()}).catch(function(){flash('تعذّر الإخراج')})}
 if(a==='back'){J('/sd/'+S.s+'/rm/'+v,'DELETE').then(function(){delete D.rm[v];flash('أُعيد، يظهر خلال دقائق');load()}).catch(function(){flash('تعذّر')})}});
async function startDevice(){var saved=hs||ls('pending_hqs')||(S&&S.s);if(saved){ls('pending_hqs',saved);if(!await HaqDevice.check('sd',saved))return;ls('pending_hqs',null);hs=saved;S=null;}
setInterval(function(){if(S)load()},60000);
if(hs&&!S)recover(hs).then(function(){redraw();load()}).catch(function(){redraw()});else{redraw();load()}
/* نبضة استعمال مرة في اليوم: وقت آخر فتح فقط، لتعرف لوحة صاحب التطبيق عدد المستعملين */
(function(){var d=new Date().toISOString().slice(0,10);if(S&&ls('hqs_la')!==d)J('/sd/'+S.s+'/la','PUT',Date.now()).then(function(){ls('hqs_la',d)}).catch(function(){})})();

}
startDevice()
