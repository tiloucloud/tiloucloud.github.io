/* حقيبتي — لوحة صاحب التطبيق: أرقام الاستعمال لكل فئة، وملاحظات العائلات والأساتذة والمديرين.
   الأرقام يحسبها الخادم كل نصف ساعة (haqibati-push/stats.js) ويكتبها في بيانات عائلة صاحب التطبيق فقط. */
'use strict';
var DB='https://khatma-16d1b-default-rtdb.firebaseio.com'.replace(/\/+$/,''),root=document.getElementById('app');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
var CODE_RE=/^[A-Za-z0-9_-]{12,64}$/;
function isDev(c){var h=5381;for(var i=0;i<(c||'').length;i++)h=((h*33)^c.charCodeAt(i))>>>0;return h===1887904206}
/* رمز العائلة وهوية الجهاز: من تطبيق العائلة على هذا الجهاز، أو من رابط شخصي يلصقه صاحب التطبيق */
var code=ls('ow_code')||'',me=ls('ow_me')||'';
if(!isDev(code)){code='';['hq_code','kf_code','ad_code','tk_code'].some(function(k){var c=ls(k);if(c&&CODE_RE.test(c)&&isDev(c)){code=c;return true}})}
if(!me){['hq_me','kf_me','ad_me','tk_me'].some(function(k){var m=ls(k);if(m){me=m;return true}})}
var OWN='',ST=null,FB={},state='load',FIL='new',toast='';
function J(p,m,b){return fetch(DB+'/k/'+code+p+'.json',{method:m||'GET',body:b===undefined?undefined:JSON.stringify(b),cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return m&&m!=='GET'?null:r.json()})}
function flash(t){toast=t;draw();setTimeout(function(){if(toast===t){toast='';draw()}},3000)}
function n(v){return (+v||0).toLocaleString('ar-MA')}
function pct(a,b){return b?Math.round(100*a/b)+'%':'—'}
function ago(t){if(!t)return '—';var m=Math.round((Date.now()-t)/60000);if(m<2)return 'الآن';if(m<60)return 'منذ '+m+' د';var h=Math.round(m/60);if(h<24)return 'منذ '+h+' س';var d=Math.round(h/24);return d===1?'أمس':'منذ '+d+' يوماً'}
function hd(sub){return '<header class="top"><div class="brand"><img class="appic" src="icon-192.png" alt=""><div><h1>حقيبتي</h1><p>'+esc(sub)+'</p></div></div></header>'}

function vLock(why){return '<div class="wrap">'+hd('لوحة صاحب التطبيق')+
  '<section class="card stack"><h2 class="ctitle sm">🔒 هذه الصفحة لصاحب التطبيق فقط</h2><p class="sub">'+esc(why)+'</p>'+
  '<p class="sub">افتحها من الهاتف الذي فيه «حقيبتي» باسمك، أو الصق هنا رابطك الشخصي في العائلة (الرابط الذي فيه رمز العائلة واسمك).</p>'+
  '<form class="form" id="fLink"><input id="lnk" dir="ltr" autocomplete="off" placeholder="الصق رابطك الشخصي"><button class="btn" type="submit">افتح</button></form></section></div>'}

function tile(v,l){return '<div class="tile"><b>'+n(v)+'</b><small>'+esc(l)+'</small></div>'}
function kv(l,v){return '<div class="kv"><span>'+esc(l)+'</span><b>'+v+'</b></div>'}
function bars(title,idx,unit){var d=ST.d||{},ks=Object.keys(d).sort(),vals=ks.map(function(k){return idx.reduce(function(s,i){return s+(+d[k][i]||0)},0)}),mx=Math.max.apply(null,vals.concat([1])),tot=vals.reduce(function(a,b){return a+b},0);
  return '<section class="card stack"><h2 class="ctitle sm">'+esc(title)+'</h2><p class="sub">آخر 30 يوماً: '+n(tot)+' '+esc(unit)+'</p>'+
    '<div class="bars" role="img" aria-label="'+esc(title)+'">'+vals.map(function(v,i){var dt=new Date(ks[i]+'T12:00:00Z').toLocaleDateString('ar-MA',{day:'numeric',month:'short'});return '<i tabindex="0" title="'+esc(dt+': '+v)+'" style="height:'+(v?Math.max(4,Math.round(100*v/mx)):0)+'%"></i>'}).join('')+'</div>'+
    '<div class="axis"><span>'+esc(ks[0]||'')+'</span><span>'+esc(ks[ks.length-1]||'')+'</span></div>'+
    '<details class="more"><summary>الأرقام يوماً بيوم</summary><table class="tbl">'+ks.slice().reverse().map(function(k,i){return '<tr><td>'+esc(k)+'</td><td class="n">'+n(vals[ks.length-1-i])+'</td></tr>'}).join('')+'</table></details></section>'}

function vStats(){if(!ST)return '<section class="card stack"><h2 class="ctitle sm">📊 الأرقام</h2><p class="sub">لم تُحسب الأرقام بعد. يحسبها الخادم كل نصف ساعة، فعد بعد قليل.</p></section>';
  var f=ST.fam||{},c=ST.cls||{},s=ST.sch||{},w=ST.w||{},h='';
  h+='<section class="card stack"><h2 class="ctitle sm">👀 من استعمل التطبيق</h2><div class="tiles">'+
    tile(f.kidsAct1,'تلميذ نشِط اليوم')+tile(f.kidsAct7,'تلميذ نشِط هذا الأسبوع')+tile(f.adAct7,'وليّ أمر نشِط هذا الأسبوع')+tile(c.a7,'قسم أرسل أو فُتحت دروسه هذا الأسبوع')+'</div>'+
    '<p class="sub">«نشِط» يعني أنه فتح التطبيق، أو أرسل أو فتح أو أنهى درساً، أو سأل، أو كتب رسالة. فتح التطبيق يُحسب منذ الإصدار 19.</p></section>';
  h+='<section class="card stack"><h2 class="ctitle sm">📅 هذا الأسبوع</h2>'+
    kv('دروس وواجبات أرسلها الأساتذة',n(w.clsL))+kv('دروس وواجبات أرسلتها العائلات',n(w.famL))+kv('مرات فتح التلاميذ لدروس الأساتذة',n(w.seen))+
    kv('دروس أنهاها التلاميذ',n(w.done))+kv('أسئلة التلاميذ',n(w.q))+kv('رسائل العائلات',n(w.msg))+kv('إعلانات المديرين',n(w.ann))+'</section>';
  h+=bars('📚 الدروس والواجبات المرسلة',[0,1],'درساً وواجباً');
  h+=bars('🧒 ما فتحه التلاميذ أو أنهَوه',[2,3],'مرة');
  h+='<section class="card stack"><h2 class="ctitle sm">👨‍👩‍👧 العائلات</h2>'+kv('عائلات تستعمل حقيبتي',n(f.n))+kv('نشِطة اليوم',n(f.a1))+kv('نشِطة هذا الأسبوع',n(f.a7))+kv('نشِطة هذا الشهر',n(f.a30))+
    kv('تلاميذ مسجّلون في العائلات',n(f.kids))+kv('عائلات مرتبطة بقسم أستاذ',n(f.wcls))+kv('أجهزة مفعَّل فيها الإشعار',n(f.devs))+kv('أساتذة داخل العائلات',n(f.ftch))+'</section>';
  h+='<section class="card stack"><h2 class="ctitle sm">👩‍🏫 الأساتذة والأقسام</h2>'+kv('أقسام منشأة',n(c.n))+kv('أساتذة فتحوا صفحتهم هذا الأسبوع',n(c.t7))+kv('أقسام نشِطة هذا الأسبوع',n(c.a7))+kv('أقسام نشِطة هذا الشهر',n(c.a30))+
    kv('تلاميذ مرتبطون بالأقسام',n(c.pupils))+kv('زملاء يرسلون في أقسام غيرهم',n(c.co))+kv('أقسام تابعة لمدرسة',n(c.insch))+'</section>';
  var rc=ST.rc||[];
  h+='<section class="card stack"><h2 class="ctitle sm">الأقسام ('+n(rc.length)+')</h2>'+(rc.length?'<div class="scroll"><table class="tbl"><tr><th>القسم</th><th>التلاميذ</th><th>دروس 30 يوماً</th><th>فُتحت</th><th>أُنهيت</th><th>آخر نشاط</th></tr>'+
    rc.map(function(r){var all=r[4]*r[3];return '<tr><td><b>'+esc(r[0])+'</b><br><small class="sub">'+esc(r[1])+(r[2]?' · '+esc(r[2]):'')+'</small></td><td class="n">'+n(r[3])+'</td><td class="n">'+n(r[4])+'</td><td class="n">'+pct(r[5],all)+'</td><td class="n">'+pct(r[6],all)+'</td><td class="n">'+ago(r[7])+'</td></tr>'}).join('')+'</table></div>':'<p class="sub">لا أقسام بعد.</p>')+'</section>';
  var rs=ST.rs||[];
  h+='<section class="card stack"><h2 class="ctitle sm">🏫 المدارس ('+n(s.n)+')</h2>'+kv('مديرون فتحوا صفحتهم هذا الأسبوع',n(s.p7))+kv('مدارس نشرت إعلاناً هذا الشهر',n(s.a30))+kv('أقسام مرتبطة بالمدارس',n(s.cls))+
    (rs.length?'<div class="scroll"><table class="tbl"><tr><th>المدرسة</th><th>الأقسام</th><th>إعلانات 30 يوماً</th><th>آخر إعلان</th></tr>'+
    rs.map(function(r){return '<tr><td><b>'+esc(r[0])+'</b><br><small class="sub">'+esc(r[1])+'</small></td><td class="n">'+n(r[3])+'</td><td class="n">'+n(r[4])+'</td><td class="n">'+ago(r[5])+'</td></tr>'}).join('')+'</table></div>':'')+'</section>';
  return h}

var SRC={f:'عائلة',t:'أستاذ',s:'مدير'};
function vFb(){var all=Object.keys(FB).map(function(k){var x=FB[k]||{};x.id=k;return x}).filter(function(x){return x.t}).sort(function(a,b){return (b.c||0)-(a.c||0)});
  var src=function(x){return x.r==='t'||x.r==='s'?x.r:'f'},nw=all.filter(function(x){return !x.ok}).length;
  var list=all.filter(function(x){return FIL==='all'||(FIL==='new'?!x.ok:src(x)===FIL)});
  var chip=function(k,l){return '<button class="chip'+(FIL===k?' on':'')+'" data-a="fil" data-v="'+k+'">'+esc(l)+'</button>'};
  return '<section class="card stack"><h2 class="ctitle sm">📮 الملاحظات ('+n(nw)+' جديدة)</h2>'+
    '<div class="chips">'+chip('new','الجديدة')+chip('all','الكل')+chip('f','العائلات')+chip('t','الأساتذة')+chip('s','المديرون')+'</div>'+
    (list.length?list.map(function(x){return '<div class="fb'+(x.ok?' ok':'')+'"><small><span class="tag">'+SRC[src(x)]+'</span><b>'+esc(x.by||'مستخدم')+'</b>'+(x.fam?' · '+esc(x.fam):'')+' · '+ago(x.c)+(x.v?' · إصدار '+esc(x.v):'')+'</small><p>'+esc(x.t)+'</p>'+
      '<div class="row">'+(x.ok?'<button class="pill" data-a="undo" data-v="'+esc(x.id)+'">↩︎ أعدها جديدة</button>':'<button class="pill go" data-a="ok" data-v="'+esc(x.id)+'">✓ عالجتها</button>')+'<button class="pill" data-a="del" data-v="'+esc(x.id)+'">✕ احذف</button></div></div>'}).join(''):'<p class="sub">لا ملاحظات هنا.</p>')+'</section>'}

function draw(){var h;
  if(state==='load')h='<div class="wrap">'+hd('لوحة صاحب التطبيق')+'<section class="card"><p class="sub">جارٍ التحميل…</p></section></div>';
  else if(state==='nocode')h=vLock('لم أجد على هذا الجهاز عائلة صاحب التطبيق.');
  else if(state==='notme')h=vLock('هذا الجهاز مسجّل باسم فرد آخر من العائلة.');
  else if(state==='err')h='<div class="wrap">'+hd('لوحة صاحب التطبيق')+'<section class="card stack"><p>تعذّر التحميل، تحقّق من الاتصال.</p><button class="btn" data-a="re">أعد المحاولة</button></section></div>';
  else h='<div class="wrap">'+hd('لوحة صاحب التطبيق · '+(ST?'حُدّثت '+ago(ST.t):'بانتظار أول حساب'))+vFb()+vStats()+
    '<p class="sub" style="text-align:center">تتحدّث الأرقام كل نصف ساعة تقريباً. لا تظهر فيها أسماء التلاميذ.</p></div>';
  root.innerHTML=h+(toast?'<div class="toast" role="status">'+esc(toast)+'</div>':'')}

function load(){if(!code){state='nocode';draw();return}
  Promise.all([J('/hq/own'),J('/khatma/own')]).then(function(R){OWN=R[0]||R[1]||'mmwf6wd6v';
    if(me!==OWN){state='notme';draw();return}
    return Promise.all([J('/hqst'),J('/hq/fb')]).then(function(R){ST=R[0]&&typeof R[0]==='object'?R[0]:null;FB=R[1]&&typeof R[1]==='object'?R[1]:{};state='ok';draw()})}).catch(function(){state='err';draw()})}

root.addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t)return;var a=t.dataset.a,v=t.dataset.v;
  if(a==='fil'){FIL=v;draw();return}
  if(a==='re'){state='load';draw();load();return}
  if(!FB[v])return;
  if(a==='ok'||a==='undo'){var on=a==='ok';FB[v].ok=on?1:null;draw();J('/hq/fb/'+v+'/ok',on?'PUT':'DELETE',on?1:undefined).catch(function(){flash('تعذّر الحفظ، تحقّق من الاتصال')});return}
  if(a==='del'){if(!confirm('حذف هذه الملاحظة نهائياً؟'))return;delete FB[v];draw();J('/hq/fb/'+v,'DELETE').catch(function(){flash('تعذّر الحذف، تحقّق من الاتصال')});return}});
root.addEventListener('submit',function(e){e.preventDefault();if(e.target.id!=='fLink')return;var s=(document.getElementById('lnk')||{}).value||'';
  var c=(s.match(/[#&?]a=([A-Za-z0-9_-]{12,64})/)||[])[1],u=(s.match(/[#&?]u=([A-Za-z0-9_-]{1,40})/)||[])[1];
  if(!c||!isDev(c)){flash('هذا الرابط ليس لعائلة صاحب التطبيق');return}
  if(!u){flash('الرابط لا يحمل اسمك. انسخ رابطك الشخصي من تبويب العائلة');return}
  code=c;me=u;ls('ow_code',c);ls('ow_me',u);state='load';draw();load()});
setInterval(function(){if(!document.hidden&&state==='ok')Promise.all([J('/hqst'),J('/hq/fb')]).then(function(R){ST=R[0]&&typeof R[0]==='object'?R[0]:null;FB=R[1]&&typeof R[1]==='object'?R[1]:{};draw()}).catch(function(){})},120000);
draw();load();
