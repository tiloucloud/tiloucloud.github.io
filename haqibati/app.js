/* حقيبتي — دروس الأستاذ تصل إلى التلميذ عبر العائلة فقط */
'use strict';
function ls0(k){try{return localStorage.getItem(k)}catch(e){return null}}
var DB='https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app'.replace(/\/+$/,''),root=document.getElementById('app');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function jget(k,d){try{var v=JSON.parse(ls(k));return v==null?d:v}catch(e){return d}}
function pad(n){return(n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function rid(p){return (p||'i')+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function rcode(){var a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',b=new Uint8Array(20),s='';crypto.getRandomValues(b);for(var i=0;i<20;i++)s+=a[b[i]%62];return s}
var CODE_RE=/^[A-Za-z0-9_-]{12,64}$/;
var PAL=[['#005A2F','#DCEFE3'],['#2F4F8A','#DEE7F5'],['#B4500F','#FDEBD9'],['#6B3FA0','#EDE4F7'],['#3F6B1F','#E6F0DC'],['#A3344F','#F8E1E7'],['#4A5560','#E7EAEC']];
var DEF_SUBS=['العربية','الفرنسية','الرياضيات','أخرى'];
var MAXF=7*1024*1024;

/* ---------- state ---------- */
var entry=new URLSearchParams(location.search).get('entry');
var choosingRole=entry==='roles'&&!location.hash;
var code=choosingRole?'':(location.hash.match(/[#&]a=([A-Za-z0-9_-]{12,64})/)||[])[1]||ls('hq_code')||'';
(function(){var o=ls('hq_code');if(code&&o&&o!==code){ls('hq_home',null);ls('hq_mine',null);ls('hq_me',null)}})();
var HU=(location.hash.match(/[#&]u=([A-Za-z0-9_-]{1,40})/)||[])[1]||'';
var SHARE=/[#&]share\b/.test(location.hash);
var OPEN0=(location.hash.match(/[#&]o=([A-Za-z0-9_~-]{1,70})/)||[])[1]||null;
var PCLS=(location.hash.match(/[#&]cls=([A-Za-z0-9]{6})/)||[])[1]||ls0('hq_pc')||'';PCLS=PCLS.toUpperCase();if(PCLS)ls('hq_pc',PCLS);
if(code)ls('hq_code',code);if(code&&HU)ls('hq_me',HU);
if(location.hash)history.replaceState(null,'',location.pathname);
var M=[],H={},FN='',OWN='',loaded=false;
var me=ls('hq_me')||null,home=ls('hq_home')||'',mine=jget('hq_mine',[]),unlocked=null,hidAt=0;
var seen=jget('hq_seen',{});
var pinBuf='',pinFirst='',pinErr='',pinFails=0,pinWait=0,pinChange=false;
var TAB=ls('hq_tab')||'home',SUBF='',OPEN=OPEN0,sheet=null,draft=null,dirty=false,pending=0,toast='',sending=false,qrFor=null;
var FSZ=[1,1.15,1.3,1.5,1.7,1.9,2.15],FL=parseInt(ls('hq_fs'),10);if(!(FL>=0&&FL<FSZ.length))FL=0;
function applyFs(){var z=FSZ[FL];document.documentElement.style.zoom=z===1?'':String(z)}applyFs();

function mem(id){for(var i=0;i<M.length;i++)if(M[i].id===id)return M[i];return null}
function nm(id){var m=mem(id);return m?m.name:'—'}
/* أفراد الحساب المدرسي المستقل */
function authors(){var A={};arr(H.items).forEach(function(x){if(x.by)A[x.by]=1;arr(x.rp).forEach(function(r){if(r.by)A[r.by]=1})});arr(H.msgs).forEach(function(x){if(x.by)A[x.by]=1});Object.keys(H.subs||{}).forEach(function(k){var x=H.subs[k];if(x&&typeof x==='object'&&x.m)A[x.m]=1});return A}
function inHq(m,A){var u=H.use&&H.use[m.id];if(m.id===OWN||m.id===me||isKid(m.id))return true;if(u===0)return false;return !!(m.l||u||A[m.id]||(!OWN&&!isKid(m.id)))}
function vis(){var A=authors();return M.filter(function(m){return !m.x&&inHq(m,A)})}
function others(){var A=authors();return M.filter(function(m){return !m.x&&!inHq(m,A)})}
function kids(){return vis().filter(function(m){return H.kids&&H.kids[m.id]})}
function isKid(id){return !!(H.kids&&H.kids[id])}
/* الأستاذ دور داخل العائلة: يرسل الدروس ويرى ما أرسله وأسئلة التلاميذ عليه فقط */
function isTch(id){return !!(H.tch&&H.tch[id])}
function tname(id){var n=nm(id);return /^(ال)?أستاذ/.test(n)?n:'الأستاذ '+n}
function adults(){return vis().filter(function(m){return !isKid(m.id)})}
/* المواد في hq/sb. (كانت في hq/subs مع اشتراكات الإشعارات، فكان حفظ المواد يمحو الاشتراكات) */
function subs(){var s=H.sb;if(Array.isArray(s)&&s.length)return s.filter(Boolean);s=H.subs;if(Array.isArray(s))s=s.filter(function(x){return typeof x==='string'});
  else if(s&&typeof s==='object')s=Object.keys(s).filter(function(k){return /^\d+$/.test(k)&&typeof s[k]==='string'}).sort(function(a,b){return a-b}).map(function(k){return s[k]});else s=null;
  return s&&s.length?s:DEF_SUBS}
function subCol(s){var i=subs().indexOf(s);return PAL[(i<0?PAL.length-1:i)%PAL.length]}
function cache(){ls('hq_M_'+code,JSON.stringify(M));ls('hq_fn_'+code,FN);ls('hq_H_'+code,JSON.stringify(H))}
function arr(o){return Object.keys(o||{}).map(function(k){var x=o[k]||{};x.id=k;return x})}
function items(){return arr(H.items).filter(fresh).sort(function(a,b){return b.c-a.c})}

/* ---------- sync (same Firebase REST scheme as the other family apps) ---------- */
function url(p){return DB+'/k/'+code+p+'.json'}
function gj(p){return HaqDevice.request(url(p),{cache:'no-store'}).then(function(r){if(!r.ok)throw r.status;return r.json()})}
function famVid(){var h=5381;for(var i=0;i<(code||'').length;i++)h=((h*33)^code.charCodeAt(i))>>>0;return h===1887904206}
function wr(p,method,body){pending++;return HaqDevice.request(url(p),{method:method,body:body==null?undefined:JSON.stringify(body)}).then(function(r){if(!r.ok)throw r.status}).catch(function(e){flash('تعذّر الحفظ، تحقّق من الاتصال');throw e}).then(function(){pending--},function(e){pending--;throw e})}
function wq(p,m,b){wr(p,m,b).catch(function(){})}
function pull(){if(!code||!DB||!HaqDevice.active('k',code))return;
  Promise.all([gj('/members'),null,null,gj('/hq')]).then(function(R){
    if(pending)return;
    var h=R[3]||{},ms=[],km=R[0]||{},lm=h.mem||{},id,x;
    for(id in km){x=km[id];if(x&&x.name)ms.push({id:id,name:String(x.name),i:+x.i||0,k:x.k||'',h:x.h?'1':'',x:x.x?'1':''})}
    for(id in lm){x=lm[id];if(x&&x.name&&!km[id])ms.push({id:id,name:String(x.name),i:1000+(+x.i||0),k:x.k||'',h:x.h?'1':'',x:x.x?'1':'',l:1})}
    ms.sort(function(a,b){return a.i-b.i});
    var known=loaded&&H.items?Object.keys(H.items):null;M=ms;H=h;if(known&&isKid(me)&&Object.keys(h.items||{}).some(function(i){return known.indexOf(i)<0})){bigSound(1);setTimeout(function(){flash('📚 وصل درس جديد!')},50)}OWN=h.own||'';FN=h.name||'';loaded=true;beat();pullCls().then(pullAnn).then(function(){cache();soft()})}).catch(function(){})}
/* نبضة استعمال مرة في اليوم لكل فرد: وقت آخر فتح فقط، لتعرف لوحة صاحب التطبيق عدد التلاميذ وأولياء الأمور المستعملين */
function beat(){var d=iso(new Date());if(!code||!me||!mem(me)||ls('hq_la')===d+me)return;HaqDevice.request(url('/hq/la/'+me),{method:'PUT',body:String(Date.now())}).then(function(r){if(r.ok)ls('hq_la',d+me)}).catch(function(){})}
function busy(){var a=document.activeElement;return sheet||(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT'))}
function soft(){if(busy()){dirty=true;return}render()}
document.addEventListener('focusout',function(){setTimeout(function(){if(dirty&&!busy()){dirty=false;render()}},50)});
setInterval(function(){if(!document.hidden)pull()},20000);
function flash(t){toast=t;render();setTimeout(function(){if(toast===t){toast='';soft()}},3500)}
function mPath(m){return m.l?'/hq/mem/'+m.id:'/members/'+m.id}
function putMember(x){HaqDevice.request(url(mPath(x)),{method:'PATCH',body:JSON.stringify({k:x.k||'',h:x.h||''})}).catch(function(){})}


/* ---------- قسم الأستاذ: دروسه تُقرأ من c/<رمز> وتُعرض مع دروس العائلة ---------- */
var CKN=null,ANN={},SCS={};
function pullAnn(){var ks=Object.keys(SCS);if(!ks.length)return Promise.resolve();
  return Promise.all(ks.map(function(sc){return HaqDevice.ann(sc,Object.keys(H.cls||{}))})).then(function(R){
    R.forEach(function(r,i){if(!r)return;var a=r.ann||{};Object.keys(a).forEach(function(id){if(a[id]&&a[id].c)ANN[ks[i]+id]={t:a[id].t||'',txt:a[id].txt||'',c:a[id].c,sn:(r.meta&&r.meta.sn)||''}})})})}
function annBox(){var lim=Date.now()-14*86400e3,A=Object.keys(ANN).map(function(k){return ANN[k]}).filter(function(x){return x.c>lim}).sort(function(a,b){return b.c-a.c}).slice(0,3);
  return A.map(function(x){return '<section class="card stack note"><b>📢 '+esc(x.sn?'من إدارة '+x.sn:'إعلان من إدارة المدرسة')+(x.t?' · '+esc(x.t):'')+'</b><p>'+esc(x.txt).replace(/\n/g,'<br>')+'</p><small class="sub">'+ago(x.c)+'</small></section>'}).join('')}
function gc(c,p){return HaqDevice.request(DB+'/c/'+c+p+'.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})}
function shortN(n){var p=String(n||'').trim().split(/\s+/);return p[0]+(p[1]?' '+p[1].slice(0,1)+'.':'')}
function pullCls(){var C=H.cls||{},ks=Object.keys(C).filter(function(c){return /^[A-Z0-9]{6}$/.test(c)});if(!ks.length){CKN={};return Promise.resolve()}
  return Promise.all(ks.map(function(c){return Promise.all([gc(c,'/meta'),gc(c,'/items')]).then(async function(pair){var it=pair[1];var d={},kid=C[c].kid;await Promise.all(Object.keys(it||{}).map(async function(i){var t=await gc(c,'/done/'+i+'/'+kid);if(t)d[i]={[kid]:t}}));return [pair[0],it,d]})})).then(function(R){
    var nk={},fresh=false;H.items=H.items||{};ANN={};
    ks.forEach(function(c,i){var meta=R[i][0],it=R[i][1]||{},dn=R[i][2]||{},kd=C[c].kid;if(!meta)return;C[c].cn=meta.cn||'';C[c].tn=meta.tn||'';if(meta.sc&&/^[A-Z0-9]{6}$/.test(meta.sc))SCS[meta.sc]=1;
      Object.keys(it).forEach(function(id){var x=it[id];if(!x||!x.c)return;var key='c~'+c+'~'+id,o={},k;for(k in x)o[k]=x[k];
        o.cc=c;o.cn=meta.tn||'الأستاذ';o.by='';o.src='c';o.to={};o.to[kd]=true;
        o.f=(x.f||[]).map(function(f){var g={},k2;for(k2 in f)g[k2]=f[k2];g.id='c~'+c+'~'+f.id;return g});if(!o.f.length)o.f=null;
        o.dn=null;if(dn[id]&&dn[id][kd]){o.dn={};o.dn[kd]=dn[id][kd]}
        o.rp=H.crp&&H.crp[key]?H.crp[key]:null;H.items[key]=o;nk[key]=1;if(CKN&&!CKN[key]&&kd===me)fresh=true})});
    if(fresh&&isKid(me)){bigSound(1);setTimeout(function(){flash('📚 وصل درس جديد من الأستاذ!')},50)}CKN=nk})}
function markSeen(key){if(String(key).indexOf('~')<0||!isKid(me))return;var p=key.split('~'),S=jget('hq_cs',{});if(S[key])return;S[key]=1;ls('hq_cs',JSON.stringify(S));
  HaqDevice.request(DB+'/c/'+p[1]+'/seen/'+p[2]+'/'+me+'.json',{method:'PUT',body:String(Date.now())}).catch(function(){})}
function dnW(v,m,val){if(String(v).indexOf('~')>0){var p=v.split('~');HaqDevice.request(DB+'/c/'+p[1]+'/done/'+p[2]+'/'+me+'.json',{method:m,body:val==null?undefined:String(val)}).catch(function(){})}else wq('/hq/items/'+v+'/dn/'+me,m,val)}
function rpBase(id){return String(id).indexOf('~')>0?'/hq/crp/'+id:'/hq/items/'+id+'/rp'}
function clsBox(m){var C=H.cls||{},mine=Object.keys(C).filter(function(c){return C[c].kid===m.id});
  return mine.map(function(c){return '<div class="mrow"><span>🏫 '+esc(C[c].cn||c)+(C[c].tn?' · '+esc(C[c].tn):'')+'<br><small class="sub">يراك الأستاذ باسم «'+esc(C[c].n)+'»</small></span><button class="pill" data-act="clsdel" data-v="'+c+'" data-k="'+m.id+'">فصل</button></div>'}).join('')+
  '<form class="form col" data-form="cls" data-k="'+m.id+'"><input id="clsC_'+m.id+'" maxlength="6" autocapitalize="characters" autocomplete="off" dir="ltr" placeholder="رمز القسم من الأستاذ" value="'+esc(PCLS&&!mine.length?PCLS:'')+'"><input id="clsN_'+m.id+'" maxlength="24" autocomplete="off" placeholder="الاسم الذي يراه الأستاذ" value="'+esc(shortN(m.name))+'"><button class="btn" type="submit">أضف قسم الأستاذ</button></form>'+
  '<p class="sub">يصل درس الأستاذ إلى '+esc(m.name)+' بإشعار. يرى الأستاذ اسماً مختصراً فقط، ولا يراسل أحداً منكم، ولا تراسلونه من التطبيق.</p>'}

/* رمز الجهاز */
function setHome(id){if(!home){home=id;ls('hq_home',id)}if(mine.indexOf(id)<0){mine.push(id);ls('hq_mine',JSON.stringify(mine))}}
function pinHash(id,pin){var t=code+':'+id+':'+pin;
  if(window.crypto&&crypto.subtle&&window.TextEncoder)return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b).slice(0,12),function(x){return(x<16?'0':'')+x.toString(16)}).join('')});
  var h=5381;for(var i=0;i<t.length;i++)h=((h*33)^t.charCodeAt(i))>>>0;return Promise.resolve('d'+h.toString(16))}
function kidDevice(){return home&&isKid(home)}
function gate(){var m=mem(me);if(!(code&&m))return 'open';
  if(home&&!mem(home)){home='';ls('hq_home',null)}
  if(pinChange)return 'set';
  if(!home&&isKid(me)&&!m.k){setHome(me);return 'open'}
  if(kidDevice()&&me!==home){if(isKid(me))return 'open';return m.k?(unlocked===me?'open':'enter'):'nopin'}
  if(OWN&&me===OWN&&(!m.k||!home||mine.indexOf(me)>=0)){setHome(me);return 'open'}
  if(me===home)return 'open';
  if(isKid(me)&&!m.k)return 'open';
  if(m.k)return unlocked===me?'open':'enter';
  if(m.h)return 'blocked';
  if(!home){setHome(me);m.h='1';putMember(m);return 'open'}
  return unlocked===me?'open':'set'}
function vLock(){
  var m=mem(me),g=gate(),set=g==='set',dots='';
  var back='<button class="gbtn" data-act="me" data-v="'+(kidDevice()?esc(home):'')+'">'+(kidDevice()?'رجوع':'اختر اسماً آخر')+'</button>';
  if(g==='nopin')return '<div class="lock"><div class="lk-in"><img class="appic" src="icon-192.png" alt=""><h2>'+esc(m.name)+' لم يختر رمزاً سرياً بعد</h2><p class="lk-sub">هذا جهاز التلميذ. ليدخل وليّ الأمر منه، يختار أولاً رمزه السري من هاتفه هو: الإعدادات ← اختر رمزي السري.</p>'+back+'</div></div>';
  if(g==='blocked')return '<div class="lock"><div class="lk-in"><img class="appic" src="icon-192.png" alt=""><p class="lk-hi">اسم <b>'+esc(m.name)+'</b> سبق اختياره من هاتف آخر</p><h2>لم يُنشأ رمزه بعد</h2><p class="lk-sub">إن كان هذا هاتفك أنت، فاختر رمزاً سرياً من 4 أرقام.</p><button class="gbtn" data-act="claim">هذا هاتفي: اختر رمزي السري</button>'+back+'</div></div>';
  for(var i=0;i<4;i++)dots+='<i class="'+(i<pinBuf.length?'on':'')+'"></i>';
  var keys=[1,2,3,4,5,6,7,8,9,'',0,'del'].map(function(k){return k===''?'<span></span>':'<button class="pk" data-act="pk" data-v="'+k+'"'+(k==='del'?' aria-label="امسح"':'')+'>'+(k==='del'?'⌫':k)+'</button>'}).join('');
  var wait=pinWait>Date.now();
  return '<div class="lock"><div class="lk-in"><img class="appic" src="icon-192.png" alt=""><p class="lk-hi">السلام عليكم يا <b>'+esc(m.name)+'</b></p>'+
    '<h2>'+(set?(pinFirst?'أعد كتابة الرمز للتأكيد':(pinChange?'اختر رمزك الجديد':'اختر رمزك السري')):'اكتب رمزك السري')+'</h2>'+
    '<p class="lk-sub">هو نفسه في كل تطبيقات العائلة</p>'+
    '<div class="lk-dots'+(pinErr?' bad':'')+'">'+dots+'</div><p class="lk-err" role="alert">'+esc(wait?'انتظر قليلاً ثم حاول من جديد':pinErr)+'</p>'+
    '<div class="lk-pad">'+keys+'</div>'+
    (pinChange?'<button class="lnk lk-sw" data-act="pinx">إلغاء</button>':back.replace('gbtn','lnk lk-sw'))+
    '</div></div>'}
function pinKey(k){
  if(pinWait>Date.now())return;
  if(k==='del'){pinBuf=pinBuf.slice(0,-1);pinErr='';render();return}
  if(pinBuf.length>=4)return;pinBuf+=k;pinErr='';render();
  if(pinBuf.length<4)return;
  var m=mem(me),id=me,p=pinBuf;
  setTimeout(function(){
    if(!m.k||pinChange){
      if(!pinFirst){pinFirst=p;pinBuf='';render();return}
      if(pinFirst!==p){pinFirst='';pinBuf='';pinErr='الرمزان مختلفان، اختر رمزك من جديد';render();return}
      pinHash(id,p).then(function(h){m.k=h;m.h='1';unlocked=id;pinFirst='';pinBuf='';pinChange=false;if(mine.indexOf(id)<0){mine.push(id);ls('hq_mine',JSON.stringify(mine))}putMember(m);cache();render()});return}
    pinHash(id,p).then(function(h){
      if(h===m.k){unlocked=id;pinFails=0;pinBuf='';if(!home&&isKid(id))setHome(id);render()}
      else{pinFails++;pinBuf='';pinErr='الرمز غير صحيح';if(pinFails>=5){pinFails=0;pinWait=Date.now()+30000;setTimeout(render,30100)}render()}})},120)}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){hidAt=Date.now();if(Date.now()-extAt<4000){extAway=true;return}if(TM&&TM.ph==='s'&&TM.k===me){TM.out=(TM.out||0)+1;saveTM()}return}
  if(extAway){extAway=false;pull();tick();return}
  pull();tick();if(TM&&TM.ph==='s'&&TM.k===me&&Date.now()-hidAt>3000){render();flash(G('أهلاً بعودتكِ، أكملي حصتكِ 💪','أهلاً بعودتك، أكمل حصتك 💪'))}if(hidAt&&Date.now()-hidAt>10*60000&&unlocked){unlocked=null;pinBuf='';if(kidDevice()&&me!==home){me=home;ls('hq_me',me)}render()}});

/* ---------- files ---------- */
var FC='hq-files-27';
function fkey(fid){return location.origin+'/haqibati/__f/'+code+'/'+fid}
function furl(fid){var m=/^c~([A-Z0-9]{6})~(.+)$/.exec(fid);return m?DB+'/c/'+m[1]+'/f/'+m[2]+'.json':url('/hqf/'+fid)}
function getFile(fid){
  var c=window.caches?caches.open(FC):Promise.reject();
  return c.then(function(cc){return cc.match(fkey(fid)).then(function(r){if(r)return r.blob();throw 0})})
  .catch(function(){return HaqDevice.request(furl(fid),{cache:'no-store'}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(d){
    if(!d||typeof d!=='string')throw 'nf';var i=d.indexOf(','),mt=d.slice(5,d.indexOf(';')),bin=atob(d.slice(i+1)),u=new Uint8Array(bin.length);
    for(var j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);var b=new Blob([u],{type:mt});
    if(window.caches)caches.open(FC).then(function(cc){cc.put(fkey(fid),new Response(b,{headers:{'content-type':mt}}))}).catch(function(){});
    return b})})}
function readURL(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsDataURL(b)})}
function shrink(file){
  if(!/^image\/(jpeg|png|webp|heic|heif)/.test(file.type)||file.size<350*1024)return Promise.resolve(file);
  return new Promise(function(ok){var u=URL.createObjectURL(file),im=new Image();
    im.onload=function(){var s=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      c.toBlob(function(b){ok(b&&b.size<file.size?new File([b],(file.name||'image').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file)},'image/jpeg',.82)};
    im.onerror=function(){URL.revokeObjectURL(u);ok(file)};im.src=u})}
function kind(mt){return /^image\//.test(mt)?'img':mt==='application/pdf'?'pdf':/^audio\//.test(mt)?'aud':/^video\//.test(mt)?'vid':'doc'}
var KIC={img:'🖼️',pdf:'📄',aud:'🎧',vid:'🎬',doc:'📎'},KLB={img:'صورة',pdf:'PDF',aud:'تسجيل صوتي',vid:'فيديو',doc:'ملف'};
function kb(n){return n>1048576?(n/1048576).toFixed(1)+' م.ب':Math.max(1,Math.round(n/1024))+' ك.ب'}

/* ---------- share target (from WhatsApp via the Android share menu) ---------- */
function takeShare(){if(!window.caches)return Promise.resolve(false);
  return caches.open('hq-share').then(function(c){return c.match('__share/meta').then(function(r){if(!r)return false;
    return r.json().then(function(meta){var ps=[];for(var i=0;i<(meta.n||0);i++)ps.push(c.match('__share/'+i).then(function(x){if(!x)return null;
        return x.blob().then(function(b){return new File([b],decodeURIComponent(x.headers.get('x-name')||'file'),{type:b.type||x.headers.get('content-type')||''})})}));
      return Promise.all(ps).then(function(fs){
        return caches.delete('hq-share').then(function(){
          if(Date.now()-(meta.t||0)>36e5)return false;
          var txt=[meta.title,meta.text,meta.url].filter(Boolean).join('\n').trim();
          newDraft({files:fs.filter(Boolean),txt:txt});return true})})})})}).catch(function(){return false})}

/* ---------- helpers for views ---------- */
function ago(ms){var s=(Date.now()-ms)/1000;if(s<90)return 'الآن';if(s<3600)return 'منذ '+Math.round(s/60)+' د';if(s<86400)return 'منذ '+Math.round(s/3600)+' س';var n=Math.round(s/86400);return n===1?'أمس':'منذ '+n+' أيام'}
function dLab(d){if(!d)return '';var p=d.split('-');return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString('ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})}
function forKid(x,k){return !x.to||!Object.keys(x.to).length||!!x.to[k]}
function isDone(x,k){return !!(x.dn&&x.dn[k])}
function ttl(x){if(x.t)return x.t;var l=(x.txt||'').split('\n')[0].trim();if(l)return l.slice(0,70);var f=x.f&&x.f[0],w=x.ty==='h'?'الواجب':'الدرس';if(!f)return w.slice(2);
  var n=f.nm.replace(/\.\w+$/,'');if(/^(IMG|VID|PTT|AUD|DOC|Screenshot|WhatsApp|image|photo|file)[-_ ]|^\d+$|^[A-F0-9-]{16,}$/i.test(n)||n.length<2){var k=kind(f.mt);return k==='img'?'صورة '+w:k==='aud'?'تسجيل صوتي':k==='vid'?'فيديو '+w:'ملف '+w}return n.replace(/[_-]+/g,' ').slice(0,70)}
function from(x){if(x.cc)return '🏫 من '+esc(x.tn||x.cn||'الأستاذ');return (isTch(x.by)?'🎓 من '+esc(tname(x.by)):(x.src==='t'?'من الأستاذ، أرسله ':'من ')+esc(nm(x.by)))}
function tag(s){var c=subCol(s);return '<span class="tag" style="color:'+c[0]+';background:'+c[1]+'">'+esc(s||'أخرى')+'</span>'}
function ico(x){var k=x.f&&x.f.length?kind(x.f[0].mt):'txt',c=subCol(x.s);return '<span class="ic" style="background:'+c[1]+'" aria-hidden="true">'+(k==='txt'?'📝':KIC[k])+'</span>'}
function hdr(sub){return '<header class="top"><div class="brand"><img class="appic" src="icon-192.png" alt=""><div><h1>حقيبتي</h1><p>'+esc(sub)+'</p></div></div>'+
  (!code?'':'<div class="tb"><button class="ib" data-act="big" aria-label="تكبير الخط"><b>أ</b><small>'+(FL+1)+'</small></button>'+
  '<button class="ib" data-act="set" aria-label="الإعدادات">⚙️</button></div>')+'</header>'}
function chips(){var S=subs();return '<nav class="chips sc" aria-label="المواد"><button class="chip'+(!SUBF?' on':'')+'" data-act="subf" data-v="">الكل</button>'+S.map(function(s){return '<button class="chip'+(SUBF===s?' on':'')+'" data-act="subf" data-v="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+'</nav>'}

/* ---------- views: join / who ---------- */
function vRoles(){return "<main class=\"front\">" +
    "<header class=\"hq-cover\"><h1><img width=\"1774\" height=\"887\" src=\"cover.png\" alt=\"حقيبتي، دروس وواجبات\"></h1></header>" +
    "<div class=\"choices\"><div class=\"welcome\"><h2>أهلاً وسهلاً بكم</h2><p>اختاروا صفتكم للدخول إلى الفضاء المناسب</p></div>" +
    "<nav aria-label=\"اختيار الصفة\">" +
    "<a class=\"entry e0\" href=\"school.html\"><span class=\"glyph\"><svg aria-hidden=\"true\" viewBox=\"0 0 42 40\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M4 35h32M8 35V17l12-9 12 9v18M20 8V3l9 1-9 3M16 35v-8h8v8M4 18 20 6l16 12\"/><circle cx=\"20\" cy=\"18\" r=\"4\"/><path d=\"M20 16v2h2\"/></svg></span><span class=\"detail\"><strong>السيد المدير</strong><span>إدارة المدرسة ومتابعة الأقسام</span></span><svg class=\"go\" aria-hidden=\"true\" viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 4-6 6 6 6\"/></svg></a>" +
    "<a class=\"entry e1\" href=\"teacher.html\"><span class=\"glyph\"><svg aria-hidden=\"true\" viewBox=\"0 0 42 40\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M20 14C16 10 10 9 4 10v21c6-1 12 0 16 4 4-4 10-5 16-4V18M20 14v21M9 17l6 2M9 22l6 2M25 23l1-6L36 5l4 4-10 12-5 2ZM33 9l4 4\"/></svg></span><span class=\"detail\"><strong>الأستاذ الفاضل</strong><span>إرسال الدروس والواجبات</span></span><svg class=\"go\" aria-hidden=\"true\" viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 4-6 6 6 6\"/></svg></a>" +
    "<a class=\"entry e2\" href=\"./?entry=family\"><span class=\"glyph\"><svg aria-hidden=\"true\" viewBox=\"0 0 42 40\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"29\" cy=\"12\" r=\"5\"/><circle cx=\"20.5\" cy=\"23\" r=\"4\"/><path d=\"M14 21C8 18 3 22 3 28v4h7M27 21c6-3 11 1 11 7v4h-7M13 35a7.5 7.5 0 0 1 15 0\"/></svg></span><span class=\"detail\"><strong>وليّ الأمر الكريم</strong><span>متابعة دروس الأبناء وواجباتهم</span></span><svg class=\"go\" aria-hidden=\"true\" viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 4-6 6 6 6\"/></svg></a>" +
    "</nav><a class=\"join-link\" href=\"./?entry=family\">لديكم رمز عائلي؟ <b>الانضمام إلى العائلة</b></a>" +
    "</div></main>"}
function vJoin(){
  if(choosingRole||(entry!=='family'&&!PCLS&&!SHARE))return vRoles();
  return '<div class="wrap hq-entry"><a class="return-home" href="./?entry=roles">تغيير الصفة</a>'+hdr('فضاء الأسرة')+
    "<section class=\"card stack hero\"><h2 class=\"ctitle\">مرحباً بكم، وليّ الأمر الكريم</h2><p>لمتابعة الدروس والواجبات، يمكنكم الانضمام إلى عائلتكم برمز الدعوة أو تسجيل عائلة جديدة.</p></section>"+
    (PCLS?'<section class="card stack note"><b>دعوة للانضمام إلى القسم</b><p>رمز القسم <b dir="ltr">'+esc(PCLS)+'</b>. بعد تسجيل العائلة أو الانضمام إليها، يمكنكم إضافة الرمز من تبويب «العائلة» بجانب اسم الطفل.</p></section>':'')+
    "<section class=\"card stack\"><h2 class=\"ctitle sm\">هل لديكم رابط العائلة أو رمزها؟</h2><form class=\"form\" data-form=\"join\"><input id=\"joinIn\" dir=\"ltr\" autocomplete=\"off\" placeholder=\"الصق الرابط أو الرمز\" aria-label=\"رابط العائلة أو رمزها\"><button class=\"btn\" type=\"submit\">انضم</button></form><p class=\"err\" id=\"joinErr\" role=\"alert\"></p><p class=\"sub\">يمكن للتلميذ مسح رمز QR من هاتف وليّ الأمر بكاميرا جهازه.</p></section>" +
    "<section class=\"card stack\"><h2 class=\"ctitle sm\">أول مرة في حقيبتي؟</h2><form class=\"stack\" data-form=\"create\"><label>اسم العائلة<input id=\"cF\" maxlength=\"40\" required placeholder=\"مثلاً: عائلة الأمين\"></label><label>اسمك<input id=\"cM\" maxlength=\"30\" required placeholder=\"مثلاً: بابا، ماما\"></label><button class=\"btn\" type=\"submit\">تسجيل عائلة جديدة</button></form></section></div>";
}
function vWho(){
  if(!loaded)return '<section class="card"><p class="sub">جارٍ التحميل…</p></section>';
  if(!M.length)return '<section class="card stack"><h2 class="ctitle">لم نجد أفراد العائلة</h2><p class="sub">تأكّد من الرابط، أو اطلب من وليّ الأمر إضافتك.</p><button class="btn ghost" data-act="leave">استعمل رابطاً آخر</button></section>';
  return '<section class="card stack"><h2 class="ctitle">من أنت؟</h2><p class="sub">اختر اسمك مرة واحدة، ويتذكّرك جهازك بعدها.</p><div class="chips">'+vis().map(function(m){return '<button class="chip big" data-act="me" data-v="'+m.id+'">'+esc(m.name)+'</button>'}).join('')+'</div></section>'}

/* ---------- kid views ---------- */
function kRow(x,k){var nw=!seen[x.id]&&!isDone(x,k),dn=isDone(x,k);
  return '<li><button class="row" data-act="open" data-v="'+x.id+'">'+ico(x)+'<span class="rx"><small style="color:'+subCol(x.s)[0]+'">'+esc(x.s||'أخرى')+' · '+(x.ty==='h'?'واجب':'درس')+(x.f&&x.f.length?' · '+KLB[kind(x.f[0].mt)]:'')+'</small><b>'+esc(ttl(x))+'</b><small>'+from(x)+' · '+ago(x.c)+(x.ty==='h'&&x.due&&!dn?' · <em class="due">قبل '+esc(dLab(x.due))+'</em>':'')+'</small></span>'+
    (newRp(x)?'<span class="rpb" aria-label="شرح جديد">💬</span>':'')+(dn?'<span class="ok" aria-label="أنهيته">✓</span>':nw?'<span class="dot" aria-label="جديد"></span>':'')+'</button></li>'}
function kidHome(){var k=me,L=items().filter(function(x){return forKid(x,k)}),F=SUBF?L.filter(function(x){return x.s===SUBF}):L;
  var hw=L.filter(function(x){return x.ty==='h'&&!isDone(x,k)}),nw=F.filter(function(x){return !seen[x.id]&&!isDone(x,k)}),old=F.filter(function(x){return seen[x.id]||isDone(x,k)});
  var ms=arr(H.msgs).filter(function(x){return fresh(x)&&forKid(x,k)}).sort(function(a,b){return b.c-a.c}).slice(0,20);
  var hr=new Date().getHours();
  return '<section class="hello"><small>'+(hr<12?'صباح الخير':hr<18?'مساء الخير':'مساء النور')+'</small><h2>مرحباً يا '+esc(nm(k))+'</h2></section>'+
    (TAB==='home'?annBox():'')+(TAB==='home'?vTimer():(TM&&TM.k===me&&TM.ph==='s'?vTimer():''))+(TAB==='home'&&cfgFor(k).tt?'<a class="card ttb" href="'+esc(cfgFor(k).tt)+'" target="_blank" rel="noopener" data-ext="1"><span class="ic" aria-hidden="true">📺</span><span class="rx"><b>دروس الدعم الرسمية</b><small>منصة TelmidTICE للوزارة · '+G('ادخلي','ادخل')+' برمز مسار</small></span><span aria-hidden="true">←</span></a>':'')+(TAB==='home'?vNotif(true):'')+
    (TAB==='home'&&!ls('hq_th')?'<section class="card stack"><b>🎨 '+G('اختاري','اختر')+' خلفية '+G('تحبينها','تحبها')+'</b>'+vThemes()+'</section>':'')+
    (TAB==='home'&&hw.length?'<button class="card hw" data-act="tab" data-v="hw"><span class="ic o" aria-hidden="true">✅</span><span class="rx"><b>'+(hw.length===1?'عندك واجب واحد':hw.length===2?'عندك واجبان':'عندك '+hw.length+(hw.length<=10?' واجبات':' واجباً'))+'</b><small>اضغط لتراها</small></span></button>':'')+
    chips()+
    (TAB==='hw'?'<h3 class="gh">الواجبات</h3>'+(F.filter(function(x){return x.ty==='h'}).length?'<ul class="ls">'+F.filter(function(x){return x.ty==='h'}).sort(function(a,b){return isDone(a,k)-isDone(b,k)}).map(function(x){return kRow(x,k)}).join('')+'</ul>':'<p class="empty">لا واجبات هنا، بارك الله فيك</p>'):
    (nw.length?'<h3 class="gh">الجديد</h3><ul class="ls">'+nw.map(function(x){return kRow(x,k)}).join('')+'</ul>':'')+
    (old.length?'<h3 class="gh">'+(nw.length?'السابق':'دروسي')+'</h3><ul class="ls">'+old.slice(0,60).map(function(x){return kRow(x,k)}).join('')+'</ul>':'')+
    (!F.length?'<p class="empty">لا شيء هنا بعد. ستظهر الدروس عندما ترسلها لك عائلتك.</p>':''))+
    (TAB==='home'?chWrap('home','رسائل العائلة',ms,lim('home',ms.map(function(x){return vMsg(x,k)}),true)+'<button class="btn ghost" data-act="comp" data-v="">💬 '+G('اكتبي أو سجّلي','اكتب أو سجّل')+' لأهلك</button>'):'')}
function vMsg(x,k){var lv=x.r&&x.r[k];
  return '<div class="msg"><span class="av">'+esc(nm(x.by).slice(0,1))+'</span><div class="rx"><small><b>'+esc(nm(x.by))+'</b> · '+ago(x.c)+(x.e?' · مُعدّلة':'')+'</small>'+mctl('g|'+x.id,x)+(x.t?'<p>'+esc(x.t)+'</p>':'')+vFiles(x.f,'rpa')+
    (k&&isKid(me)&&x.by!==me?'<button class="pill'+(lv?' on':'')+'" data-act="love" data-v="'+x.id+'">'+(lv?'❤️ أرسلتِ شكراً':'🤍 شكراً')+'</button>':(x.r?'<small>'+Object.keys(x.r).map(function(i){return '❤️ '+esc(nm(i))}).join(' ')+'</small>':''))+'</div></div>'}

/* كل محادثة مطويّة خلف زر 💬 واحد يُظهرها ويُخفيها، مع عدد الرسائل الجديدة */
var CH=jget('hq_ch',{});
/* ما دام المستخدم يعمل داخل قسم مفتوح لا نطويه عليه */
function pinOpen(n){var cw=n&&n.closest&&n.closest('.chat.open'),ct=cw&&cw.querySelector('.chtog');if(!ct)return;var k=ct.dataset.act==='sectog'?'s_'+ct.dataset.v:ct.dataset.v;if(CH[k]==null)CH[k]=1}
/* قسم قابل للطيّ بنفس شكل المحادثات */
function secOpen(key,ic,title,cnt,def){var open=CH['s_'+key]!=null?!!CH['s_'+key]:def;
  return '<section class="card chat'+(open?' open':'')+'"><button class="chtog" data-act="sectog" data-v="'+key+'" aria-expanded="'+open+'"><span class="chi" aria-hidden="true">'+ic+'</span><b>'+title+'</b>'+(cnt!==''?'<span class="cnt">'+cnt+'</span>':'')+'<span class="chv" aria-hidden="true">'+(open?'▴':'▾')+'</span></button><div class="chb stack"'+(open?'':' hidden')+'>'}
function chWrap(key,title,L,inner,since){var open=CH[key]!=null?!!CH[key]:L.length<=3,s0=since!=null?since:(+seen.__m||0),nw=L.filter(function(r){return r.by!==me&&r.c>s0}).length;
  return '<section class="card chat'+(open?' open':'')+(key==='it'?' talk':'')+'"><button class="chtog" data-act="chtog" data-v="'+key+'" aria-expanded="'+open+'"><span class="chi" aria-hidden="true">💬</span><b>'+title+'</b>'+
    (L.length?'<span class="cnt">'+L.length+'</span>':'')+(nw?'<span class="nwb">'+nw+' '+(nw===1?'جديدة':'جديدة')+'</span>':'')+'<span class="chv" aria-hidden="true">'+(open?'▴':'▾')+'</span></button>'+
    (open?'<div class="chb stack">'+inner+'</div>':'')+'</section>'}
/* أكثر من 3 رسائل: تظهر آخر 3، والأقدم خلف زر «عرض الكل» */
var CHM={};
function lim(key,H3,newestFirst){if(H3.length<=3||CHM[key])return H3.join('')+(H3.length>3?'<button class="lnk more3" data-act="chmore" data-v="'+key+'">إخفاء الأقدم ▴</button>':'');
  var n=H3.length-3;return newestFirst?H3.slice(0,3).join('')+'<button class="lnk more3" data-act="chmore" data-v="'+key+'">عرض '+n+' '+(n<=10&&n>2?'رسائل':'رسالة')+' أقدم ▾</button>':'<button class="lnk more3" data-act="chmore" data-v="'+key+'">عرض '+n+' '+(n<=10&&n>2?'رسائل':'رسالة')+' أقدم ▴</button>'+H3.slice(-3).join('')}
/* تعديل الرسائل وحذفها: صاحب الرسالة يعدّل نصّها ويحذفها، ووليّ الأمر يحذف أي رسالة */
var DELQ=null,MED=null;
function mctl(key,o){if(!o||!mem(me))return '';var del=o.by===me||!isKid(me),ed=o.by===me&&!!o.t;if(!del&&!ed)return '';
  return '<span class="mx">'+(ed?'<button class="ib xs" data-act="medit" data-v="'+esc(key)+'" aria-label="عدّل الرسالة">✏️</button>':'')+
    (del?'<button class="ib xs'+(DELQ===key?' red':'')+'" data-act="mdel" data-v="'+esc(key)+'" aria-label="احذف الرسالة">'+(DELQ===key?'احذف؟':'🗑️')+'</button>':'')+'</span>'}
function mref(key){var p=String(key).split('|');
  if(p[0]==='g')return {o:H.msgs&&H.msgs[p[1]],path:'/hq/msgs/'+p[1],drop:function(){delete H.msgs[p[1]]}};
  var it=H.items&&H.items[p[1]];return {o:it&&it.rp&&it.rp[p[2]],path:rpBase(p[1])+'/'+p[2],drop:function(){delete it.rp[p[2]]}}}
function vMedit(){return '<div class="ov" data-act="ovx"><div class="sht stack" role="dialog" aria-label="تعديل الرسالة"><h2 class="ctitle sm">✏️ عدّل الرسالة</h2>'+
  '<textarea id="medT" rows="4" maxlength="1000">'+esc(MED.t)+'</textarea><div class="two"><button class="btn ghost" data-act="medx">إلغاء</button><button class="btn" data-act="medsave">احفظ</button></div></div></div>'}

/* ---------- item detail ---------- */
function vItem(x){var kid=isKid(me),K=kids().filter(function(m){return forKid(x,m.id)});
  return '<div class="wrap'+(isKid(me)&&TM&&TM.k===me&&TM.ph==='s'?' wtb':'')+'"><header class="top"><button class="ib" data-act="back" aria-label="رجوع">→</button>'+tag(x.s)+'<span class="tag n">'+(x.ty==='h'?'واجب':'درس')+'</span><span class="sp"></span><button class="ib" data-act="big" aria-label="تكبير الخط"><b>أ</b><small>'+(FL+1)+'</small></button></header>'+
    '<section class="stack"><h2 class="title">'+esc(ttl(x))+'</h2><p class="sub">'+from(x)+' · '+ago(x.c)+(x.due?' · للتسليم '+esc(dLab(x.due)):'')+'</p></section>'+
    (x.n?'<div class="note"><small>ملاحظة من '+esc(nm(x.by))+'</small><p>'+esc(x.n)+'</p></div>':'')+
    (x.txt?'<section class="card"><p class="txt">'+esc(x.txt)+'</p></section>':'')+
    (x.f||[]).map(function(f,i){return '<section class="card att" id="att'+i+'" data-fid="'+esc(f.id)+'" data-mt="'+esc(f.mt)+'" data-it="'+x.id+'"><p class="sub">'+KIC[kind(f.mt)]+' '+esc(f.nm)+' · '+kb(f.sz||0)+'</p><div class="aw"><p class="sub">جارٍ التحميل…</p></div></section>'}).join('')+
    vReplies(x)+
    (kid?'<button class="btn big'+(isDone(x,me)?' done':' ghost2')+'" data-act="done" data-v="'+x.id+'">'+(isDone(x,me)?'✓ أنهيته الحمد لله':(x.ty==='h'?'أنهيت الواجب':'أنهيت الدرس'))+'</button>'+(isDone(x,me)?'':'<p class="sub c">سيرى أهلك أنك أنهيته</p>'):
      '<section class="card stack"><h3 class="ctitle sm">من أنهاه؟</h3>'+(K.length?K.map(function(m){var d=isDone(x,m.id);return '<p>'+(d?'✅ ':'⏳ ')+esc(m.name)+(d?' <small class="sub">'+ago(x.dn[m.id])+'</small>':'')+(seen[x.id]===undefined?'':'')+'</p>'}).join(''):'<p class="sub">لم تحدّد تلميذاً بعد. أضفه من تبويب العائلة.</p>')+
      (x.cc?'':'<button class="lnk dang" data-act="idel" data-v="'+x.id+'">حذف</button>')+'</section>')+'</div>'}
var pdfLib=null;
function loadPdf(){if(pdfLib)return pdfLib;pdfLib=import('./pdf/pdf.min.mjs?v=4').then(function(p){p.GlobalWorkerOptions.workerSrc='pdf/pdf.worker.min.mjs?v=4';return p});pdfLib.catch(function(){pdfLib=null});return pdfLib}
function fillAtt(){document.querySelectorAll('.att').forEach(function(el){var fid=el.dataset.fid,mt=el.dataset.mt,w=el.querySelector('.aw');
  getFile(fid).then(function(b){if(!document.body.contains(el))return;var u=URL.createObjectURL(b),k=kind(mt);
    var it=el.dataset.it,dr=it?'<button class="pill go" data-act="inkbg" data-v="'+it+'">✏️ '+(isKid(me)?G('وضّحي','وضّح'):'اشرح')+' بالكتابة على '+(k==='pdf'?'هذه الصفحة':'هذه الصورة')+'</button>':'';
    if(k==='img'){w.innerHTML='<img class="pic" src="'+u+'" alt="صورة">'+(el.classList.contains('rpa')?'':'<button class="pill zm" data-act="zoom">🔍 تكبير</button>')+(it?dr:'');return}
    if(k==='aud'){w.innerHTML='<audio controls preload="metadata" src="'+u+'"></audio>';return}
    if(k==='vid'){w.innerHTML='<video controls playsinline preload="metadata" src="'+u+'"></video>';return}
    if(k==='pdf'){w.innerHTML='<p class="sub">جارٍ فتح الصفحات…</p>';
      return loadPdf().then(function(p){return b.arrayBuffer().then(function(ab){return p.getDocument({data:ab}).promise})}).then(function(doc){
        w.innerHTML='<div class="pdf"></div><button class="pill zm" data-act="zoom">🔍 تكبير</button>';var box=w.querySelector('.pdf'),W=Math.min(box.clientWidth||340,900),dpr=Math.min(2.5,(window.devicePixelRatio||1)*1.4),ch=Promise.resolve();
        for(var n=1;n<=Math.min(doc.numPages,40);n++)(function(n){ch=ch.then(function(){return doc.getPage(n).then(function(pg){var v=pg.getViewport({scale:1}),s=W/v.width*dpr,vp=pg.getViewport({scale:s}),c=document.createElement('canvas');
          c.width=vp.width;c.height=vp.height;c.setAttribute('aria-label','صفحة '+n);box.appendChild(c);if(it){var b2=document.createElement('div');b2.innerHTML=dr.replace('data-act="inkbg"','data-act="inkpg" data-n="'+n+'"').replace('هذه الصفحة','الصفحة '+n);box.appendChild(b2.firstChild)}return pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise})})})(n)})
      .catch(function(){w.innerHTML='<a class="btn ghost" href="'+u+'" download="'+esc(el.querySelector('p').textContent)+'">افتح الملف</a>'})}
    w.innerHTML='<a class="btn ghost" href="'+u+'" download>افتح الملف</a>'})
  .catch(function(){w.innerHTML='<p class="err">تعذّر تحميل الملف. تحقّق من الاتصال ثم أعد المحاولة.</p><button class="pill" data-act="retry">أعد المحاولة</button>'})})}

/* ---------- parent views ---------- */
function pRow(x){var K=kids().filter(function(m){return forKid(x,m.id)}),d=K.filter(function(m){return isDone(x,m.id)}).length;
  return '<li><button class="row" data-act="open" data-v="'+x.id+'">'+ico(x)+'<span class="rx"><small style="color:'+subCol(x.s)[0]+'">'+esc(x.s||'أخرى')+' · '+(x.ty==='h'?'واجب':'درس')+'</small><b>'+esc(ttl(x))+'</b><small>'+from(x)+' · '+ago(x.c)+'</small></span>'+
    (newRp(x)?'<span class="rpb" aria-label="سؤال جديد">💬</span>':'')+(K.length?'<span class="cnt'+(d===K.length?' all':'')+'">'+(d===K.length?'✓':d+'/'+K.length)+'</span>':'')+'</button></li>'}
/* ملاحظات المستخدمين: تُكتب في بيانات العائلة نفسها، ومهمة الخادم تنقلها إلى صاحب التطبيق */
function vFeedback(){var box=famVid()&&H.fb?arr(H.fb).sort(function(a,b){return b.c-a.c}):null;
  return '<section class="card stack"><h2 class="ctitle sm">📮 ملاحظاتكم تصل إلى صاحب التطبيق</h2><p class="sub">فكرة، أو مشكلة، أو شيء تحبون إضافته؟ اكتبوه هنا، ويصل مباشرة إلى من صمّم «حقيبتي».</p>'+
    (famVid()&&me&&me===OWN?'<a class="btn ghost" href="https://haqibati-786c5.web.app/admin/">📊 لوحة صاحب التطبيق</a>':'')+'<form class="form col" data-form="fb"><textarea id="fbIn" rows="3" maxlength="1500" placeholder="اكتب ملاحظتك…"></textarea><button class="btn" type="submit">📨 أرسل</button></form>'+
    (box?'<details class="more" open><summary>📥 ملاحظات المستخدمين ('+box.length+')</summary>'+(box.length?box.map(function(x){return '<div class="fbi"><small><b>'+esc(x.by||'مستخدم')+'</b>'+(x.fam?' · '+esc(x.fam):'')+' · '+ago(x.c)+'</small><p>'+esc(x.t)+'</p><button class="pill" data-act="fbdel" data-v="'+x.id+'" aria-label="احذف الملاحظة">✕</button></div>'}).join(''):'<p class="sub">لا ملاحظات بعد.</p>')+'</details>':'')+'</section>'}
/* وليّ الأمر دخل من جهاز التلميذ وهو مقفل: زر يفتحه له */
function vLockNote(){if(!(TM&&TM.k&&TM.k!==me&&isKid(TM.k)&&/[bfx]/.test(TM.ph||'')))return '';
  return '<section class="card stack unl"><p>🔒 تطبيق <b>'+esc(nm(TM.k))+'</b> مقفل الآن ('+(TM.ph==='b'?'استراحة':'انتهت حصة اليوم')+').</p><button class="btn" data-act="tunlock">🔓 افتحه لـ'+esc(nm(TM.k))+' الآن</button></section>'}
function parentHome(){var L=items();if(isTch(me))L=L.filter(function(x){return x.by===me});var F=SUBF?L.filter(function(x){return x.s===SUBF}):L;
  var k=kids();
  return (isTch(me)?'':annBox())+(k.length?(isTch(me)?'<section class="card stack how"><b>🎓 أهلاً بك أيها الأستاذ</b><p class="sub">اضغط ＋ لإرسال درس أو واجب إلى '+(k.length===1?esc(k[0].name):'التلاميذ')+'. ترى هنا ما أرسلتَه، ومن أنجز الواجب، وأسئلة التلاميذ عليه.</p></section>':''):isTch(me)?'<p class="empty">لم يُضَف تلاميذ بعد. اطلب من وليّ الأمر إضافتهم.</p>':'<section class="card stack warn"><h2 class="ctitle sm">خطوة أولى: أضف التلميذ</h2><p>أضف اسم ابنك أو ابنتك، ثم جهّز جهازه ليرى الدروس.</p><button class="btn" data-act="tab" data-v="fam">إلى تبويب العائلة</button></section>')+
    '<section class="card stack how"><b>لإرسال درس من واتساب</b><p class="sub">اضغط مطوّلاً على الدرس في قناة الأستاذ ← مشاركة ← حقيبتي. أو اضغط زر ＋ واختر الملف من جهازك.</p></section>'+
    chips()+(F.length?'<ul class="ls">'+F.slice(0,80).map(pRow).join('')+'</ul>':'<p class="empty">لم تُرسل دروس بعد.</p>')}
function vFam(){var me0=mem(me),K=kids(),A=adults();
  var ms=arr(H.msgs).filter(function(x){return x.c}).sort(function(a,b){return b.c-a.c}).slice(0,20);
  return chWrap('fam','رسائل إلى '+(K.length===1?esc(K[0].name):'التلاميذ'),ms,'<form class="form" data-form="msg"><input id="msgIn" maxlength="200" autocomplete="off" placeholder="مثلاً: أحسنتِ في واجب الأمس"><button class="btn" type="submit">أرسل</button></form><button class="btn ghost" data-act="comp" data-v="">🎤 ✏️ رسالة بالصوت أو بخط اليد</button>'+
    (ms.length?lim('fam',ms.map(function(x){return vMsg(x,null)}),true):''))+
    vNotif(false)+''+secOpen('kids','🎒','التلاميذ',K.length?K.length:'',!K.length)+''+(K.length?K.map(function(m){var c=cfgFor(m.id),o=function(L,v,u){return L.map(function(n){return '<option value="'+n+'"'+(n===v?' selected':'')+'>'+(n?n+' '+u:'بلا استراحة')+'</option>'}).join('')};
      return '<div class="kbox"><div class="mrow"><span class="av k">'+esc(m.name.slice(0,1))+'</span><b>'+esc(m.name)+'</b><button class="pill go" data-act="qr" data-v="'+m.id+'">📲 جهّز جهازه</button><button class="pill" data-act="unkid" data-v="'+m.id+'" aria-label="ليس تلميذاً">✕</button></div>'+
      '<div class="seg"><button type="button" class="'+(c.g==='f'?'on':'')+'" data-act="kg" data-k="'+m.id+'" data-v="f">بنت</button><button type="button" class="'+(c.g==='m'?'on':'')+'" data-act="kg" data-k="'+m.id+'" data-v="m">ولد</button></div>'+
      '<div class="two"><label><span>مدة الحصة</span><select data-kc="st" data-k="'+m.id+'">'+o([15,20,25,30,40,45,60],c.st,'دقيقة')+'</select></label><label><span>الاستراحة بعدها</span><select data-kc="br" data-k="'+m.id+'">'+o([0,5,10,15,20,30],c.br,'دقائق')+'</select></label></div>'+
      '<label><span>عدد الأجزاء في الحصة</span><select data-kc="rn" data-k="'+m.id+'">'+[1,2,3].map(function(n){return '<option value="'+n+'"'+(n===c.rn?' selected':'')+'>'+(n===1?'جزء واحد':n===2?'جزءان':'3 أجزاء')+'</option>'}).join('')+'</select></label>'+
      '<label class="chk"><input type="checkbox" data-kc="lk" data-k="'+m.id+'"'+(c.lk?' checked':'')+'> اقفل التطبيق أثناء الاستراحة وبعد آخر جزء</label>'+
      '<div class="acts"><b>🏡 نشاطات في البيت بعد المذاكرة</b>'+(acts(m.id).length?'<ul>'+acts(m.id).map(function(x){return '<li><span>'+esc(x.t)+'</span><button class="pill" data-act="actdel" data-k="'+m.id+'" data-v="'+x.id+'" aria-label="احذف النشاط">✕</button></li>'}).join('')+'</ul>':'<p class="sub">لم تُضف نشاطات بعد، فتظهر له نشاطات عامة مقترحة.</p>')+
      '<form class="form" data-form="act" data-k="'+m.id+'"><input id="actIn_'+m.id+'" maxlength="80" autocomplete="off" placeholder="مثلاً: ساعد في سقي النباتات 🌱"><button class="btn" type="submit">أضف</button></form></div>'+
      '<div class="acts"><b>🏫 قسم الأستاذ</b>'+clsBox(m)+'</div>'+
      '<label><span>📺 رابط دروس الدعم (TelmidTICE) <small>(اختياري)</small></span><input type="url" dir="ltr" data-kc="tt" data-k="'+m.id+'" value="'+esc(c.tt)+'" placeholder="https://telmidtice.men.gov.ma/..."></label>'+
      '<p class="sub">افتح telmidtice.men.gov.ma، واختر «السادس ابتدائي» أو مستوى '+esc(m.name)+'، ثم انسخ رابط الصفحة والصقه هنا. يظهر له زر يفتحها، وهو الموقع الخارجي الوحيد المسموح له.</p></div>'}).join(''):'<p class="sub">لا تلاميذ بعد.</p>')+
    '<form class="form" data-form="kid"><input id="kidIn" maxlength="30" autocomplete="off" placeholder="اسم التلميذ"><button class="btn" type="submit">أضف</button></form>'+
    (A.filter(function(m){return m.id!==me&&!isTch(m.id)}).length?'<p class="sub">أو اختر من أفراد العائلة:</p><div class="chips">'+A.filter(function(m){return m.id!==me&&!isTch(m.id)}).map(function(m){return '<button class="chip" data-act="mkkid" data-v="'+m.id+'">+ '+esc(m.name)+'</button>'}).join('')+'</div>':'')+'</div></section>'+
    (qrFor?vQR():'')+
    '<section class="card stack"><h2 class="ctitle sm">من يرسل الدروس</h2>'+A.map(function(m){var rm=m.id!==me&&m.id!==OWN;return '<div class="mrow"><span>'+(m.k?'🔒 ':'')+(isTch(m.id)?'🎓 ':'')+esc(m.name)+(m.id===me?' <small class="sub">(أنت)</small>':'')+'</span>'+(m.id!==me?'<button class="pill'+(isTch(m.id)?' go':'')+'" data-act="tchtog" data-v="'+m.id+'" aria-pressed="'+isTch(m.id)+'">'+(isTch(m.id)?'🎓 أستاذ':'اجعله أستاذاً')+'</button>':'')+(rm?'<button class="pill" data-act="usedel" data-v="'+m.id+'" aria-label="أزل '+esc(m.name)+' من حقيبتي">✕</button>':'')+'</div>'}).join('')+
    '<form class="form" data-form="adult"><input id="adIn" maxlength="30" autocomplete="off" placeholder="مثلاً: الجدة"><button class="btn" type="submit">أضف</button></form><button class="btn ghost" type="button" data-act="addtch">🎓 أضف أستاذاً أو أستاذة</button><p class="sub">الأستاذ يُرسل الدروس والواجبات فقط، ولا يظهر له تبويب العائلة ولا رسائلها. يدخل بنفس رابط الدعوة، ويرى ما أرسله وأسئلة التلاميذ عليه.</p>'+
    '<button class="btn ghost" data-act="invite">🔗 أرسل رابط حقيبتي لأحد الأهل</button>'+
    (me0&&!me0.k?'<div class="note"><b>احمِ حسابك برمز سري</b><p>حتى لا يستطيع أحد من جهاز التلميذ الدخول باسمك.</p><button class="pill go" data-act="pinchg">🔑 اختر رمزي السري</button></div>':'')+'</section>'+
    '<section class="card stack"><h2 class="ctitle sm">المواد</h2><div class="chips">'+subs().map(function(s){return tag(s)}).join('')+'</div><form class="form" data-form="subs"><input id="subIn" maxlength="200" autocomplete="off" value="'+esc(subs().join('، '))+'" aria-label="المواد مفصولة بفاصلة"><button class="btn" type="submit">احفظ</button></form><p class="sub">اكتب المواد مفصولة بفاصلة.</p></section>'+
    vPrayCfg()+vFeedback()+'<section class="card stack"><h2 class="ctitle sm">اسم العائلة</h2><form class="form" data-form="fname"><input id="fnIn" maxlength="40" autocomplete="off" value="'+esc(FN)+'" placeholder="مثلاً: عائلة هالة"><button class="btn" type="submit">احفظ</button></form><p class="sub">يظهر تحت اسم التطبيق في أعلى الشاشة.</p></section>'}
function vQR(){var m=mem(qrFor);if(!m)return '';var link=location.origin+'/haqibati/#a='+code+'&u='+m.id;
  return '<section class="card stack qr" id="qrbox"><h2 class="ctitle sm">جهّز جهاز '+esc(m.name)+'</h2>'+
    '<ol class="steps"><li>ثبّت «حقيبتي» على جهازه من Google Play.</li><li>افتح كاميرا جهازه (أو Google Lens) ووجّهها إلى هذا الرمز، ثم اضغط الرابط.</li><li>سيفتح التطبيق باسمه مباشرة، ولا يرى إلا دروسه.</li></ol>'+
    '<div class="qrc" id="qrc" aria-label="رمز QR لربط جهاز '+esc(m.name)+'"></div>'+
    '<details><summary>لا توجد كاميرا؟</summary><p class="sub">اكتب هذا الرمز في خانة «انضم» على جهازه، ثم اختر اسمه:</p><p class="code" dir="ltr">'+esc(code)+'</p></details>'+
    '<button class="lnk" data-act="qr" data-v="">إغلاق</button><input type="hidden" id="qrlink" value="'+esc(link)+'"></section>'}
function drawQR(){var el=document.getElementById('qrc'),l=document.getElementById('qrlink');if(!el||!l)return;
  function go(){var q=qrcode(0,'M');q.addData(l.value);q.make();el.innerHTML=q.createSvgTag({cellSize:6,margin:3,scalable:true})}
  if(window.qrcode)go();else{var s=document.createElement('script');s.src='qr.js?v=1';s.onload=go;document.head.appendChild(s)}}

/* ---------- new item sheet ---------- */
function newDraft(o){var K=kids();draft={files:(o&&o.files)||[],txt:(o&&o.txt)||'',s:SUBF||'',ty:'l',t:'',n:'',src:(o&&(o.files||o.txt))?'t':'t',to:{},due:''};
  if(K.length===1)draft.to[K[0].id]=1;
  if(!draft.s){var hay=(draft.txt+' '+draft.files.map(function(f){return f.name||''}).join(' ')).toLowerCase(),AL={'الفرنسية':['فرنس','franç','franc'],'الرياضيات':['رياضي','math'],'العربية':['عربي','arabe'],'الإنجليزية':['إنجليز','انجليز','anglais','english'],'التربية الإسلامية':['إسلامي','اسلامي'],'النشاط العلمي':['علمي','science']};
    subs().some(function(s){var keys=(AL[s]||[]).concat([s.replace(/^ال/,'')]);return keys.some(function(k){if(k&&hay.indexOf(k.toLowerCase())>=0){draft.s=s;return true}})})}
  sheet='new'}
function vNew(){var d=draft,S=subs(),K=kids();
  return '<div class="ov" data-act="ovx"><form class="sht stack" data-form="send" role="dialog" aria-label="إرسال درس"><div class="sh2"><h2 class="ctitle">إرسال إلى '+(K.length===1?esc(K[0].name):'التلاميذ')+'</h2><button type="button" class="ib" data-act="close" aria-label="إغلاق">✕</button></div>'+
    (d.files.length?'<ul class="fl">'+d.files.map(function(f,i){return '<li>'+KIC[kind(f.type)]+' <span>'+esc(f.name||'ملف')+'</span><small>'+kb(f.size)+'</small><button type="button" class="ib s" data-act="frm" data-v="'+i+'" aria-label="احذف الملف">✕</button></li>'}).join('')+'</ul>':'')+
    '<div class="two"><label class="btn ghost fileb">📎 ملف أو صورة<input type="file" id="fIn" multiple accept="image/*,application/pdf,audio/*,video/*"></label><label class="btn ghost fileb">📷 صوّر الصفحة<input type="file" id="cIn" accept="image/*" capture="environment"></label></div>'+
    '<label><span>النص <small>(اختياري)</small></span><textarea id="dTx" rows="3" maxlength="4000" placeholder="انسخ هنا نص رسالة الأستاذ إن وُجد">'+esc(d.txt)+'</textarea></label>'+
    '<div class="lb">المادة</div><div class="chips">'+S.map(function(s){return '<button type="button" class="chip'+(d.s===s?' on':'')+'" data-act="dsub" data-v="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+'</div>'+
    '<div class="seg"><button type="button" class="'+(d.ty==='l'?'on':'')+'" data-act="dty" data-v="l">درس</button><button type="button" class="'+(d.ty==='h'?'on':'')+'" data-act="dty" data-v="h">واجب</button></div>'+
    (d.ty==='h'?'<label><span>آخر أجل <small>(اختياري)</small></span><input type="date" id="dDu" value="'+esc(d.due)+'"></label>':'')+
    '<label><span>العنوان <small>(اختياري)</small></span><input id="dT" maxlength="80" autocomplete="off" value="'+esc(d.t)+'" placeholder="مثلاً: الجملة الفعلية"></label>'+
    '<label class="chk"><input type="checkbox" id="dSrc"'+(d.src==='t'?' checked':'')+'> من الأستاذ</label>'+
    (K.length>1?'<div class="lb">إلى <small>(بلا اختيار = الجميع)</small></div><div class="chips">'+K.map(function(m){return '<button type="button" class="chip'+(d.to[m.id]?' on':'')+'" data-act="dto" data-v="'+m.id+'">'+esc(m.name)+'</button>'}).join('')+'</div>':'')+
    '<label><span>ملاحظة منك <small>(اختياري)</small></span><input id="dN" maxlength="200" autocomplete="off" value="'+esc(d.n)+'" placeholder="مثلاً: اقرئي الدرس مرتين"></label>'+
    '<p class="err" id="dErr" role="alert"></p><button class="btn big" type="submit"'+(sending?' disabled':'')+'>'+(sending?'جارٍ الإرسال…':'أرسل')+'</button></form></div>'}
function readDraft(){if(!draft||sheet!=='new')return;var g=function(i){return document.getElementById(i)};
  if(g('dTx'))draft.txt=g('dTx').value;if(g('dT'))draft.t=g('dT').value;if(g('dN'))draft.n=g('dN').value;if(g('dDu'))draft.due=g('dDu').value;if(g('dSrc'))draft.src=g('dSrc').checked?'t':'f'}
function send(){readDraft();var d=draft,e=document.getElementById('dErr');
  if(!d.files.length&&!d.txt.trim()){e.textContent='أضف ملفاً أو صورة أو نصاً';return}
  if(!d.s){e.textContent='اختر المادة';return}
  sending=true;render();
  var id=rid('i'),metas=[];
  var ch=Promise.resolve();
  d.files.forEach(function(f0){ch=ch.then(function(){return shrink(f0)}).then(function(f){if(f.size>MAXF)throw new Error('الملف «'+(f.name||'')+'» أكبر من 7 ميغابايت');
    return readURL(f).then(function(du){var fid=rid('f'),mt=f.type||'application/octet-stream';if(du.indexOf('data:;')===0)du='data:'+mt+du.slice(5);
      return wr('/hqf/'+fid,'PUT',du).then(function(){metas.push({id:fid,nm:(f.name||'ملف').slice(0,80),mt:mt,sz:f.size});
        if(window.caches)caches.open(FC).then(function(c){c.put(fkey(fid),new Response(f,{headers:{'content-type':mt}}))}).catch(function(){})})})})});
  ch.then(function(){var o={s:d.s,ty:d.ty,t:d.t.trim().slice(0,80),n:d.n.trim().slice(0,200),txt:d.txt.trim().slice(0,4000),src:d.src,by:me,c:Date.now(),f:metas.length?metas:null,to:Object.keys(d.to).length?d.to:null,due:d.ty==='h'&&d.due?d.due:null};
    H.items=H.items||{};H.items[id]=o;cache();return wr('/hq/items/'+id,'PUT',o)})
  .then(function(){sending=false;sheet=null;draft=null;flash('وصل الدرس إلى '+(kids().length===1?kids()[0].name:'التلاميذ'))})
  .catch(function(err){sending=false;render();var x=document.getElementById('dErr');if(x)x.textContent=(err&&err.message&&/[؀-ۿ]/.test(err.message))?err.message:'تعذّر الإرسال، تحقّق من الاتصال وأعد المحاولة'})}
function addFiles(list){readDraft();for(var i=0;i<list.length;i++)draft.files.push(list[i]);render()}

/* ---------- settings ---------- */
function vSet(){var m=mem(me),kid=isKid(me);
  return '<div class="ov" data-act="ovx"><div class="sht stack" role="dialog" aria-label="الإعدادات"><div class="sh2"><h2 class="ctitle">⚙️ الإعدادات</h2><button class="ib" data-act="set" aria-label="إغلاق">✕</button></div>'+
    (kid?'<p class="sub">هذا جهاز '+esc(m.name)+'. لا يرى إلا الدروس والرسائل التي ترسلها له عائلته.</p>'+
      '<button class="btn ghost" data-act="adm">🔒 دخول وليّ الأمر</button>':
      (m?'<button class="btn ghost" data-act="me" data-v="">👤 لستُ '+esc(m.name)+'؟ بدّل الاسم</button>':'')+
      (m&&(me===home||unlocked===me||mine.indexOf(me)>=0)?'<button class="btn ghost" data-act="pinchg">🔑 '+(m.k?'تغيير رمزي السري':'اختر رمزي السري')+'</button>':'')+
      (kidDevice()&&me!==home?'<button class="btn ghost" data-act="me" data-v="'+esc(home)+'">↩ رجوع إلى حساب '+esc(nm(home))+'</button>'+(TM?'<button class="btn ghost" data-act="tclear">⏹ أوقف حصة '+esc(nm(home))+' أو استراحته</button>':''):''))+
    (kid?'':'<a class="btn ghost" href="./?entry=roles">تغيير الصفة</a>')+
    '<h3 class="ctitle sm">🎨 الخلفية</h3>'+vThemes()+(pushOK()&&!nOn?'<button class="btn ghost" data-act="notif">🔔 فعّل الإشعارات</button>':'')+
    '<p class="sub">تُحذف الدروس تلقائياً بعد 40 يوماً لتوفير المساحة.</p><p class="sub">مجاني، بلا إعلانات وبلا غرباء. <a href="privacy.html">الخصوصية</a> · الإصدار '+ver()+'</p></div></div>'}
function vAdm(){return '<div class="ov" data-act="ovx"><div class="sht stack" role="dialog" aria-label="دخول وليّ الأمر"><div class="sh2"><h2 class="ctitle">دخول وليّ الأمر</h2><button class="ib" data-act="close" aria-label="إغلاق">✕</button></div><p class="sub">اختر اسمك، ثم اكتب رمزك السري.</p><div class="chips">'+
  adults().map(function(m){return '<button class="chip big" data-act="me" data-v="'+m.id+'">'+esc(m.name)+'</button>'}).join('')+'</div></div></div>'}
function ver(){return (document.querySelector('script[src*="app.js"]')||{src:''}).src.split('v=')[1]||''}
function nav(kid){var T=kid?[['home','📚','دروسي'],['hw','✅','واجباتي']]:isTch(me)?[['home','📚','دروسي']]:[['home','📚','الدروس'],['fam','👨‍👩‍👧','العائلة']];
  var hw=kid?items().filter(function(x){return x.ty==='h'&&forKid(x,me)&&!isDone(x,me)}).length:0;
  return '<nav class="bn">'+T.map(function(x){var c=x[0]==='hw'?hw:0;return '<button class="'+(TAB===x[0]?'on':'')+'" data-act="tab" data-v="'+x[0]+'"'+(TAB===x[0]?' aria-current="page"':'')+'><span>'+x[1]+(c?'<em>'+c+'</em>':'')+'</span>'+x[2]+'</button>'}).join('')+'</nav>'}

/* ---------- 40-day cleanup (also done daily by the server) ---------- */
var KEEP=40*864e5,purged=false;
function fresh(x){return x&&x.c&&Date.now()-x.c<KEEP}
function purgeOld(){if(purged||!loaded)return;purged=true;var lim=Date.now()-KEEP,keep={};
  function fsOf(x){var a=expand(x.f);rps(x).forEach(function(r){a=a.concat(expand(r.f))});return a}
  arr(H.items).forEach(function(x){if(x.c&&x.c<lim){if(mem(me)&&!isKid(me)&&!x.cc){fsOf(x).forEach(function(f){wq('/hqf/'+f.id,'DELETE')});wq('/hq/items/'+x.id,'DELETE')}}else fsOf(x).forEach(function(f){keep[f.id]=1})});
  arr(H.msgs).forEach(function(g){if(g.c&&g.c<lim){if(mem(me)&&!isKid(me)){expand(g.f).forEach(function(f){wq('/hqf/'+f.id,'DELETE')});wq('/hq/msgs/'+g.id,'DELETE')}}else expand(g.f).forEach(function(f){keep[f.id]=1})});
  Object.keys(seen).forEach(function(i){if(!(H.items&&H.items[i]))delete seen[i]});ls('hq_seen',JSON.stringify(seen));
  if(window.caches)caches.open(FC).then(function(c){return c.keys().then(function(ks){ks.forEach(function(r){var f=r.url.split('/__f/')[1];if(f&&!keep[f])c.delete(r)})})}).catch(function(){});
  HaqDevice.request(DB+'/pidx/'+code+'.json',{method:'PUT',body:'true'}).catch(function(){})}

/* ---------- notifications (same Web Push scheme as مهام العائلة) ---------- */
var VAPID='BK9pSZwhnJPm5ignUy7GkbfL49n9_lZbgnHEq6K5TeOaT5zDzkJp5RF0DbjShH-zWK-lDdx2SqQjcBrLsHDPNQc',nOn=ls('hq_sub_v27_'+code)!=null,nBusy=false,nErr='';
function pushOK(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function b64u(s){var p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/')),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function hkey(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 's'+h.toString(36)+s.length.toString(36)}
function enableNotif(){
  if(!pushOK()||nBusy)return;nBusy=true;nErr='';render();
  Notification.requestPermission().then(function(p){if(p!=='granted')throw new Error('لم يُمنح إذن الإشعارات. فعّله من إعدادات الهاتف ← التطبيقات ← حقيبتي ← الإشعارات.');return navigator.serviceWorker.ready})
  .then(function(reg){return reg.pushManager.getSubscription().then(function(x){return x||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)})})})
  .then(function(sub){var j=sub.toJSON(),k=hkey(j.endpoint);
    return HaqDevice.request(url('/hq/subs/'+k),{method:'PUT',body:JSON.stringify({e:j.endpoint,k:j.keys,m:me||'',t:Date.now(),device:HaqDevice.id()})}).then(function(r){if(!r.ok)throw new Error('تعذّر الحفظ، تحقّق من الاتصال.');ls('hq_sub_v27_'+code,k);nOn=true;HaqDevice.request(DB+'/pidx/'+code+'.json',{method:'PUT',body:'true'}).catch(function(){})})})
  .catch(function(e){nErr=(e&&e.message&&/[؀-ۿ]/.test(e.message))?e.message:'تعذّر تفعيل الإشعارات على هذا الجهاز.'}).then(function(){nBusy=false;render()})}
function syncSubMember(){var k=ls('hq_sub_v27_'+code);if(k&&code&&DB)HaqDevice.request(url('/hq/subs/'+k+'/m'),{method:'PUT',body:JSON.stringify(me||'')}).catch(function(){})}
function vNotif(kid){if(!pushOK()||nOn)return '';var den=window.Notification&&Notification.permission==='denied';
  return '<section class="card stack ncard"><b>🔔 '+(kid?'إشعارات الدروس والواجبات الجديدة':'إشعارات الدروس والواجبات الجديدة وإنجاز التلميذ لدروسه')+'</b>'+
    (den?'<p class="sub">الإشعارات ممنوعة على هذا الجهاز. فعّلها من إعدادات الهاتف ← التطبيقات ← حقيبتي ← الإشعارات، ثم اضغط الزر.</p>':'')+
    '<button class="btn" data-act="notif"'+(nBusy?' disabled':'')+'>'+(nBusy?'جارٍ التفعيل…':'فعّل الإشعارات')+'</button>'+(nErr?'<p class="err">'+esc(nErr)+'</p>':'')+'</section>'}

/* ---------- gender, themes ---------- */
function cfgFor(k){var c=(H.cfg&&H.cfg[k])||{};return {st:+c.st||30,br:c.br==null?10:+c.br,lk:c.lk==null?1:+c.lk,g:c.g==='m'?'m':c.g==='f'?'f':'',tt:TT_RE.test(c.tt||'')?c.tt:'',rn:Math.min(3,Math.max(1,+c.rn||1))}}
var TT_RE=/^https:\/\/telmidtice\.men\.gov\.ma(\/[^\s"'<>]*)?$/,extAt=0,extAway=false;
function G(f,m,k){return cfgFor(k||me).g==='m'?m:f}
var THEMES=[['paper','ورق دافئ','الكل'],['rose','وردي وزهور','بنت'],['lilac','بنفسجي ونجوم','بنت'],['sky','سماء وطائرات','ولد'],['space','الفضاء','ولد'],['garden','حديقة','الكل'],['sea','بحر وأسماك','الكل'],['sunset','غروب دافئ','الكل'],['mint','نعناع منعش','الكل'],['lemon','ليمون مشرق','الكل'],['candy','حلوى ملوّنة','بنت'],['desert','صحراء ونخيل','الكل']];
function curTheme(){var t=ls('hq_th');if(t)return t;var m=mem(me);if(m&&isKid(me)){var g=cfgFor(me).g;return g==='m'?'sky':g==='f'?'rose':'paper'}return 'paper'}
function applyTheme(){var t=curTheme();if(document.documentElement.dataset.th!==t){document.documentElement.dataset.th=t;var mt=document.querySelector('meta[name=theme-color]'),c={paper:'#005A2F',rose:'#B03A64',lilac:'#6B3FA0',sky:'#1F5C99',space:'#1B2440',garden:'#3F6B1F',sea:'#0E7480',sunset:'#B9501A',mint:'#0F7A55',lemon:'#8A6100',candy:'#9C3487',desert:'#9A5A24'}[t];if(mt&&c)mt.content=c}}
function vThemes(){var t=curTheme();return '<div class="thg">'+THEMES.map(function(x){return '<button class="thb'+(t===x[0]?' on':'')+'" data-act="theme" data-v="'+x[0]+'" aria-pressed="'+(t===x[0])+'"><span class="tp" data-th="'+x[0]+'"></span><b>'+x[1]+'</b><small>'+x[2]+'</small></button>'}).join('')+'</div>'}


/* ---------- مواقيت الصلاة (حساب فلكي تقريبي: الفجر 19°، العشاء 17°، العصر بالمثل الأول) ---------- */
var CITIES=[['الرباط',34.02,-6.84],['سلا',34.05,-6.80],['تمارة',33.93,-6.91],['القنيطرة',34.26,-6.58],['الدار البيضاء',33.57,-7.59],['المحمدية',33.69,-7.38],['الجديدة',33.25,-8.50],['سطات',33.00,-7.62],['خريبكة',32.88,-6.91],['بني ملال',32.34,-6.36],
  ['فاس',34.03,-5.00],['مكناس',33.90,-5.55],['تازة',34.21,-4.01],['وجدة',34.68,-1.91],['الناظور',35.17,-2.93],['الحسيمة',35.25,-3.93],['طنجة',35.76,-5.83],['تطوان',35.57,-5.37],['العرائش',35.19,-6.16],
  ['مراكش',31.63,-8.01],['آسفي',32.30,-9.24],['الصويرة',31.51,-9.77],['أكادير',30.42,-9.60],['تارودانت',30.47,-8.88],['ورزازات',30.92,-6.89],['الراشيدية',31.93,-4.42],['كلميم',28.99,-10.06],['العيون',27.15,-13.20],['الداخلة',23.68,-15.96]];
var PNAMES=['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'],PROPEN=false;
function prayTimes(day,la,lo){var R=Math.PI/180,jd=day/86400000+2440587.5,D=jd-2451545,g=(357.529+0.98560028*D)*R,q=280.459+0.98564736*D,L=(q+1.915*Math.sin(g)+0.020*Math.sin(2*g))*R,e=(23.439-0.00000036*D)*R;
  var RA=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/R/15,dec=Math.asin(Math.sin(e)*Math.sin(L)),EqT=q/15-((RA%24)+24)%24;EqT=((EqT+12)%24+24)%24-12;
  var noon=12-lo/15-EqT,lat=la*R,T=function(a){return Math.acos((-Math.sin(a*R)-Math.sin(dec)*Math.sin(lat))/(Math.cos(dec)*Math.cos(lat)))/R/15};
  var asrA=-Math.atan(1/(1+Math.tan(Math.abs(lat-dec))))/R,base=Date.UTC(new Date(day).getUTCFullYear(),new Date(day).getUTCMonth(),new Date(day).getUTCDate());
  /* الظهر والمغرب بعد الحساب الفلكي بدقائق قليلة كما هو معمول به */
  return [noon-T(19),noon-T(0.833),noon+5/60,noon+T(asrA),noon+T(0.833)+5/60,noon+T(17)].map(function(h){return base+Math.round(h*60)*60000})}
function prayNext(){var pc=H.pc;if(!pc||pc.la==null)return null;var n=Date.now(),day=new Date(),td=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate()),A=prayTimes(td+43200000,pc.la,pc.lo);
  for(var i=0;i<6;i++)if(i!==1&&A[i]>n)return {i:i,t:A[i],all:A};var B=prayTimes(td+86400000+43200000,pc.la,pc.lo);return {i:0,t:B[0],all:A}}
function hm(t){var d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())}
function inTime(ms){var m=Math.max(1,Math.round(ms/60000));return m<60?m+' د':Math.floor(m/60)+' س'+(m%60?' و'+(m%60)+' د':'')}
function vPray(){var p=prayNext();if(!p)return '';var soon=p.t-Date.now()<15*60000;
  return '<div class="pbar'+(soon?' soon':'')+'"><button class="pb1" data-act="prtog" aria-expanded="'+PROPEN+'"><span aria-hidden="true">🕌</span><span id="prtx">'+PNAMES[p.i]+' '+hm(p.t)+' · بعد '+inTime(p.t-Date.now())+'</span><span class="chv" aria-hidden="true">'+(PROPEN?'▴':'▾')+'</span></button>'+
    (PROPEN?'<div class="pall">'+p.all.map(function(t,i){return i===1?'':'<span class="'+(i===p.i&&p.t===t?'on':'')+'"><small>'+PNAMES[i]+'</small><b>'+hm(t)+'</b></span>'}).join('')+'</div><p class="pnote">'+esc(H.pc.n||'')+' · مواقيت تقريبية بالحساب، قد تختلف بدقائق عن المسجد</p>':'')+'</div>'}
setInterval(function(){var el=document.getElementById('prtx'),p=el&&prayNext();if(p)el.textContent=PNAMES[p.i]+' '+hm(p.t)+' · بعد '+inTime(p.t-Date.now())},30000);
function vPrayCfg(){var pc=H.pc||{};return '<section class="card stack"><h2 class="ctitle sm">🕌 شريط مواقيت الصلاة</h2><p class="sub">يظهر شريط رفيع أعلى التطبيق بالصلاة القادمة، للكبار والصغار.</p>'+
  '<label><span>المدينة</span><select data-act-change="pcity"><option value="">— لا تُظهر الشريط —</option>'+CITIES.map(function(c,i){return '<option value="'+i+'"'+(pc.n===c[0]?' selected':'')+'>'+c[0]+'</option>'}).join('')+(pc.n&&!CITIES.some(function(c){return c[0]===pc.n})?'<option selected>'+esc(pc.n)+'</option>':'')+'</select></label>'+
  '<button class="btn ghost" data-act="pgeo">📍 استعمل موقعي الحالي</button></section>'}

/* ---------- focus timer ---------- */
var TM=jget('hq_tm',null),AC=null,hidT=0;
function saveTM(){ls('hq_tm',TM?JSON.stringify(TM):null)}
function ac(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
var SND=null;function bigSound(n){try{SND=SND||new Audio('alert.ogg?v=1');SND.volume=1;SND.currentTime=0;var k=0;SND.onended=function(){if(++k<(n||1)){SND.currentTime=0;SND.play().catch(function(){})}};SND.play().catch(function(){chime('end')})}catch(e){}}
function chime(kind){var a=ac();if(!a)return;var S={warn:[[880,.2,0],[880,.2,.3],[880,.2,.6],[1175,.4,.9]],end:[[523,.22,0],[659,.22,.22],[784,.22,.44],[1047,.5,.66],[523,.22,1.4],[659,.22,1.62],[784,.22,1.84],[1047,.6,2.06]],bell:[[988,.5,0],[784,.5,.45],[659,.8,.9]]}[kind]||[];
  S.forEach(function(s){var o=a.createOscillator(),g=a.createGain(),t=a.currentTime+s[2];o.type=kind==='warn'?'square':'triangle';o.frequency.value=s[0];g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+s[1]);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+s[1]+.05)});
  try{navigator.vibrate&&navigator.vibrate(kind==='warn'?[150,100,150]:[400,150,400,150,600])}catch(e){}}
function mmss(ms){var s=Math.max(0,Math.ceil(ms/1000));return pad(Math.floor(s/60))+':'+pad(s%60)}
function startStudy(min){ac();var c=cfgFor(me),n=Date.now(),cont=TM&&TM.k===me&&TM.ph==='n';TM={k:me,ph:'s',s:cont?TM.s:n,d:min*60000,e:n+min*60000,b:c.br*60000,lk:c.lk,out:cont?TM.out:0,w:0,r:cont?TM.r+1:1,R:cont?TM.R:c.rn};saveTM();render();window.scrollTo(0,0)}
function afterBreak(){TM.ph=(TM.r||1)<(TM.R||1)?'n':'f';saveTM();bigSound(2);render()}
function endStudy(){var n=Date.now();TM.sd=n;if((TM.r||1)>=(TM.R||1)){TM.ph='x';TM.e=n+30000;saveTM();bigSound(3);render();return}if(TM.b>0){TM.ph='b';TM.e=n+TM.b;saveTM();bigSound(3);render()}else afterBreak()}
var ACT={f:['ساعدي في ترتيب غرفتك 🧸','اشربي كأس ماء وتمدّدي قليلاً 💧','ساعدي أمك أو جدتك في المطبخ 🍽️','اقرئي صفحات من قصة تحبينها 📖','ارسمي شيئاً جميلاً 🎨','العبي لعبة حركية مع إخوتك 🤸‍♀️','اسقي النباتات 🌱','رتّبي حقيبتك ليوم غد 🎒','توضّئي وصلّي إن حان وقت الصلاة 🕌'],
  m:['ساعد في ترتيب غرفتك 🧸','اشرب كأس ماء وتمدّد قليلاً 💧','ساعد أمك أو جدتك في المطبخ 🍽️','اقرأ صفحات من قصة تحبها 📖','ارسم شيئاً جميلاً 🎨','العب لعبة حركية مع إخوتك ⚽','اسقِ النباتات 🌱','رتّب حقيبتك ليوم غد 🎒','توضّأ وصلِّ إن حان وقت الصلاة 🕌']};
function acts(k){var o=H.acts&&H.acts[k]||{};return Object.keys(o).map(function(i){return {id:i,t:o[i]&&o[i].t,c:o[i]&&o[i].c}}).filter(function(x){return x.t}).sort(function(a,b){return a.c-b.c})}
function actList(){var L=acts(me).map(function(x){return x.t});return L.length?L:ACT[cfgFor(me).g==='m'?'m':'f']}
function activity(off){var L=actList();return L[(Math.floor((TM&&TM.s||0)/60000)+(TM&&TM.r||1)*2+(off||0))%L.length]}
function vTimer(){var c=cfgFor(me);
  if(!TM||TM.k!==me)return '<section class="card stack tcard"><div class="tch"><span class="ic o" aria-hidden="true">⏱️</span><div class="rx"><b>حصة مذاكرة مركّزة</b><small>'+G('اختاري','اختر')+' المدة، ثم '+G('ركّزي','ركّز')+' في '+G('درسك','درسك')+' حتى يرنّ المنبّه</small></div></div>'+
    '<div class="tdur">'+[15,20,30,45].concat(c.st>45||[15,20,30,45].indexOf(c.st)<0?[c.st]:[]).sort(function(a,b){return a-b}).map(function(n){return '<button class="'+(n===c.st?'on':'')+'" data-act="tstart" data-v="'+n+'"><b>'+n+'</b><small>دقيقة</small></button>'}).join('')+'</div>'+
    '<p class="sub">'+(c.rn>1?'الحصة '+(c.rn===2?'جزءان':c.rn+' أجزاء')+'، ':'')+(c.br>0?'بعد كل جزء استراحة '+c.br+' دقائق لنشاط في البيت'+(c.lk?'، ويُقفَل التطبيق خلالها':''):'')+'.</p>'+'</section>';
  if(TM.ph!=='s')return '';
  var rem=TM.e-Date.now(),C=2*Math.PI*88;
  return '<section class="card tbig" aria-live="off"><svg viewBox="0 0 200 200" class="ring" aria-hidden="true"><circle cx="100" cy="100" r="88" class="rb"/><circle cx="100" cy="100" r="88" class="rf" id="tmr" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-rem/TM.d)).toFixed(1)+'"/></svg>'+
    '<div class="tin"><small class="tpl">'+partLab()+'</small><b class="tmv" role="timer">'+mmss(rem)+'</b><small>'+G('ركّزي','ركّز')+' في '+G('درسك','درسك')+' 💪</small></div>'+
    '<p class="twarn" id="twarn"'+(TM.w?'':' hidden')+'>⏰ بقيت دقيقة، ثم '+(TM.b>0?'يُغلق التطبيق لوقت نشاط في البيت':'تنتهي الحصة')+'</p>'+
    (TM.out?'<p class="sub c">'+G('خرجتِ','خرجتَ')+' من التطبيق '+TM.out+(TM.out===1?' مرة':' مرات')+' خلال الحصة</p>':'')+
    '<button class="lnk" data-act="tend">'+G('أنهيتُ قبل الوقت','أنهيتُ قبل الوقت')+'</button></section>'}
function vBreak(){var rem=TM.e-Date.now();
  if(TM.ph==='b')return '<div class="brk"><div class="bin"><p class="bbig">🎉</p><h2>'+(TM.R>1?'انتهى الجزء '+TM.r+' من '+TM.R:'انتهت الحصة')+'، '+G('أحسنتِ','أحسنتَ')+'!</h2><p class="bmust">'+G('خذي','خذ')+' الآن استراحة '+Math.round(TM.b/60000)+' دقائق بعيداً عن الشاشة 🧘</p><p>'+G('جرّبي','جرّب')+' هذا النشاط في البيت:</p><p class="bact">'+esc(activity())+'</p>'+
    '<p class="sub">'+(TM.lk?'يُفتح التطبيق من جديد بعد':'الاستراحة')+'</p><b class="tmv bt" role="timer">'+mmss(rem)+'</b>'+
    (TM.lk?'<button class="lnk" data-act="adm">وليّ الأمر</button>':'<button class="btn ghost" data-act="tclear">رجوع إلى الدروس</button>')+'</div></div>';
  if(TM.ph==='n')return '<div class="brk"><div class="bin"><p class="bbig">🔔</p><h2>انتهت الاستراحة</h2><p>'+G('مرحباً بعودتكِ','مرحباً بعودتك')+'. بقي الجزء '+(TM.r+1)+' من '+TM.R+'.</p>'+
    '<button class="btn big" data-act="tstart" data-v="'+cfgFor(me).st+'">'+G('ابدئي','ابدأ')+' الجزء '+(TM.r+1)+' ('+cfgFor(me).st+' دقيقة)</button></div></div>';
  if(TM.ph==='x')return '<div class="brk"><div class="bin"><p class="bbig">🏆</p><h2>انتهت حصة اليوم، '+G('أحسنتِ','أحسنتَ')+'!</h2><p class="bmust">'+(TM.lk?'سيُغلق التطبيق بعد':'تنتهي الشاشة بعد')+'</p><b class="tmv bt" role="timer">'+mmss(rem)+'</b><p>'+G('استعدّي','استعدّ')+' لنشاطاتك في البيت 🏡</p></div></div>';
  var L=actList(),dn=TM.dn||{};
  return '<div class="brk"><div class="bin"><p class="bbig">🏡</p><h2>وقت النشاطات في البيت</h2><p>'+(acts(me).length?G('اختارت لكِ عائلتكِ','اختارت لك عائلتك')+' هذه النشاطات:':G('اختاري','اختر')+' نشاطاً أو أكثر:')+'</p>'+
    '<ul class="alist">'+L.map(function(t,i){return '<li><button class="'+(dn[i]?'on':'')+'" data-act="actdone" data-v="'+i+'" aria-pressed="'+!!dn[i]+'"><span>'+(dn[i]?'✅':'⬜')+'</span>'+esc(t)+'</button></li>'}).join('')+'</ul>'+
    (TM.lk?'<p class="sub">🔒 التطبيق مقفل حتى الغد، أو حتى يفتحه وليّ الأمر.</p><button class="lnk" data-act="adm">وليّ الأمر</button>':'<button class="btn ghost" data-act="tclear">إلى الدروس</button>')+'</div></div>'}
function tick(){if(!TM)return;var n=Date.now(),rem=TM.e-n;
  if((TM.ph==='f'||TM.ph==='x')&&TM.sd&&new Date(TM.sd).toDateString()!==new Date(n).toDateString()){TM=null;saveTM();render();return}
  if(TM.ph==='s'){
    if(rem<=60000&&!TM.w&&rem>0){TM.w=1;saveTM();chime('warn');setTimeout(function(){chime('warn')},1500);warnFlash();var w=document.getElementById('twarn');if(w)w.hidden=false}
    document.documentElement.dataset.tz=rem<=60000?'red':rem<=5*60000?'amber':'';
    if(rem<=0){endStudy();return}
  }else if(TM.ph==='b'&&rem<=0){afterBreak();return}
  else if(TM.ph==='x'&&rem<=0){TM.ph='f';saveTM();bigSound(1);render();return}
  document.querySelectorAll('.tmv').forEach(function(el){el.textContent=mmss(rem)});
  var r=document.getElementById('tmr');if(r&&TM.ph==='s'){var C=2*Math.PI*88;r.setAttribute('stroke-dashoffset',(C*(1-rem/TM.d)).toFixed(1))}
  var pb=document.getElementById('tbp');if(pb&&TM.ph==='s')pb.style.width=(100*(1-rem/TM.d)).toFixed(1)+'%'}
function warnFlash(){var d=document.createElement('div');d.className='wflash';d.setAttribute('role','alert');d.innerHTML='<b>⏰ دقيقة واحدة!</b><span>'+(TM&&TM.b>0?'بعدها يُغلق التطبيق لوقت الاستراحة':'بعدها تنتهي الحصة')+'</span>';document.body.appendChild(d);setTimeout(function(){d.remove()},5000)}
function partLab(){return (TM&&TM.R>1)?'الجزء '+TM.r+' من '+TM.R:'حصة مذاكرة'}
function vTbar(){if(!(TM&&TM.k===me&&TM.ph==='s'))return '';var rem=TM.e-Date.now();return '<div class="tbar" role="timer"><span class="tbl">⏱️ '+partLab()+'</span><b class="tmv">'+mmss(rem)+'</b><span class="tbt"><i id="tbp" style="width:'+(100*(1-rem/TM.d)).toFixed(1)+'%"></i></span></div>'}
setInterval(tick,1000);

/* ---------- explain & ask: voice + handwriting (per lesson, and family messages) ---------- */
var comp=null,REC=null,INK=null;
function upload(f0,name){return shrink(f0).then(function(f){if(f.size>MAXF)throw new Error('الملف أكبر من 7 ميغابايت');
  return readURL(f).then(function(du){var fid=rid('f'),mt=(f.type||'application/octet-stream').split(';')[0];du='data:'+mt+du.slice(du.indexOf(';'));
    return wr('/hqf/'+fid,'PUT',du).then(function(){if(window.caches)caches.open(FC).then(function(c){c.put(fkey(fid),new Response(f,{headers:{'content-type':mt}}))}).catch(function(){});
      return {id:fid,nm:(name||f.name||'ملف').slice(0,80),mt:mt,sz:f.size}})})})}
function rps(x){return arr(x&&x.rp).filter(function(r){return r.c}).sort(function(a,b){return a.c-b.c})}
function newRp(x){var s=+seen[x.id]||0;return rps(x).some(function(r){return r.by!==me&&r.c>s})}
function openComp(kind0,id){comp={k:kind0,id:id||null,t:'',ink:null,inkU:'',aud:null,audU:'',err:'',busy:false};sheet='comp';render()}
function compTitle(){var kid=isKid(me);if(comp.k==='rp')return kid?G('اسألي أو وضّحي','اسأل أو وضّح'):'اشرح '+(kids().length===1?'لـ'+kids()[0].name:'للتلميذ');
  return kid?'رسالة إلى أهلك':'رسالة إلى '+(kids().length===1?kids()[0].name:'التلاميذ')}
function vComp(){var c=comp,rec=REC&&REC.on;
  return '<div class="ov" data-act="ovx"><form class="sht stack" data-form="comp" role="dialog" aria-label="'+esc(compTitle())+'"><div class="sh2"><h2 class="ctitle">💬 '+esc(compTitle())+'</h2><button type="button" class="ib" data-act="cclose" aria-label="إغلاق">✕</button></div>'+
    '<textarea id="cT" rows="3" maxlength="1000" placeholder="'+(isKid(me)?'اكتب'+G('ي','')+' سؤالك أو ما '+G('تريدين','تريد')+' توضيحه':'اكتب شرحك هنا')+'">'+esc(c.t)+'</textarea>'+
    (c.brd?'<div class="cprev b">'+vBoard({d:c.brd.data.d},true)+'<button type="button" class="ib s" data-act="cdbrd" aria-label="احذف الشرح">✕</button></div>':'')+
    (c.inkU?'<div class="cprev"><img src="'+c.inkU+'" alt="الرسم"><button type="button" class="ib s" data-act="cdink" aria-label="احذف الرسم">✕</button></div>':'')+
    (c.audU&&!rec?'<div class="cprev a"><audio controls src="'+c.audU+'"></audio><button type="button" class="ib s" data-act="cdaud" aria-label="احذف التسجيل">✕</button></div>':'')+
    '<button type="button" class="btn big brdb" data-act="ink"'+(rec?' disabled':'')+'>🎬 '+(c.brd||c.ink?'لوح جديد':'لوح الشرح: اكتب وتكلّم معاً')+'</button>'+
    '<div class="two one">'+(rec?'<button type="button" class="btn recon" data-act="recstop">⏹ أوقف <b id="recT">'+mmss(Date.now()-REC.t0)+'</b></button>':'<button type="button" class="btn ghost" data-act="rec">🎤 '+(c.aud?'أعد التسجيل':'سجّل بصوتك')+'</button>')+
    '</div>'+
    '<p class="err" role="alert">'+esc(c.err)+'</p><button class="btn big" type="submit"'+(c.busy||rec?' disabled':'')+'>'+(c.busy?'جارٍ الإرسال…':'أرسل')+'</button></form></div>'}
function readComp(){var t=document.getElementById('cT');if(comp&&t)comp.t=t.value}
function recStart(){readComp();if(!(navigator.mediaDevices&&window.MediaRecorder)){comp.err='التسجيل غير مدعوم على هذا الجهاز.';render();return}
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(function(st){
    var mt=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'].filter(function(m){return MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m)})[0]||'';
    var mr=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:32000}:undefined),ch=[];
    REC={on:true,mr:mr,t0:Date.now(),st:st};mr.ondataavailable=function(e){if(e.data&&e.data.size)ch.push(e.data)};
    mr.onstop=function(){st.getTracks().forEach(function(t){t.stop()});var b=new Blob(ch,{type:(mr.mimeType||'audio/webm').split(';')[0]});REC=null;
      if(comp){if(comp.audU)URL.revokeObjectURL(comp.audU);comp.aud=b;comp.audU=URL.createObjectURL(b)}render()};
    mr.start(1000);comp.err='';render();
    REC.iv=setInterval(function(){if(!REC){return}var e=document.getElementById('recT');if(e)e.textContent=mmss(Date.now()-REC.t0);if(Date.now()-REC.t0>180000)recStop()},500)})
  .catch(function(){comp.err='لم يُسمح بالميكروفون. اسمح لـ«حقيبتي» باستعمال الميكروفون من إعدادات الهاتف، ثم أعد المحاولة.';render()})}
function recStop(){if(REC&&REC.on){clearInterval(REC.iv);REC.on=false;try{REC.mr.stop()}catch(e){}}}
function sendComp(){readComp();var c=comp;if(!c.t.trim()&&!c.ink&&!c.aud&&!c.brd){c.err='اكتب أو سجّل أو ارسم شيئاً أولاً';render();return}
  c.busy=true;c.err='';render();var f=[];
  var ch=Promise.resolve();
  if(c.ink)ch=ch.then(function(){return upload(new File([c.ink],'شرح.png',{type:c.ink.type||'image/png'}),'رسم باليد')}).then(function(m){m.k='ink';f.push(m)});
  if(c.brd){var bm={k:'brd',d:c.brd.data.d};
    if(c.brd.bg)ch=ch.then(function(){return upload(new File([c.brd.bg],'خلفية.jpg',{type:c.brd.bg.type||'image/jpeg'}),'خلفية')}).then(function(m){bm.bg=m.id});
    if(c.brd.aud)ch=ch.then(function(){var a=c.brd.aud;return upload(new File([a],'صوت.'+(/ogg/.test(a.type)?'ogg':/mp4/.test(a.type)?'m4a':'webm'),{type:a.type}),'صوت الشرح')}).then(function(m){bm.a=m.id});
    ch=ch.then(function(){return upload(new File([JSON.stringify(c.brd.data)],'شرح.json',{type:'application/json'}),'شرح بالكتابة والصوت')}).then(function(m){bm.id=m.id;bm.mt=m.mt;bm.nm=m.nm;bm.sz=m.sz;f.push(bm)})}
  if(c.aud)ch=ch.then(function(){return upload(new File([c.aud],'تسجيل.'+(/ogg/.test(c.aud.type)?'ogg':/mp4/.test(c.aud.type)?'m4a':'webm'),{type:c.aud.type}),'تسجيل صوتي')}).then(function(m){m.k='aud';f.push(m)});
  ch.then(function(){var o={by:me,c:Date.now(),t:c.t.trim().slice(0,1000)};if(f.length)o.f=f;
    if(c.k==='rp'){var x=H.items[c.id],rid0=rid('r');x.rp=x.rp||{};x.rp[rid0]=o;if(String(c.id).indexOf('~')>0){H.crp=H.crp||{};H.crp[c.id]=x.rp}seen[c.id]=o.c;ls('hq_seen',JSON.stringify(seen));cache();return wr(rpBase(c.id)+'/'+rid0,'PUT',o)}
    var gid=rid('g');H.msgs=H.msgs||{};H.msgs[gid]=o;cache();return wr('/hq/msgs/'+gid,'PUT',o)})
  .then(function(){if(c.inkU)URL.revokeObjectURL(c.inkU);if(c.audU)URL.revokeObjectURL(c.audU);comp=null;sheet=null;flash('أُرسل، وسيصل إشعار للطرف الآخر')})
  .catch(function(e){c.busy=false;c.err=(e&&e.message&&/[؀-ۿ]/.test(e.message))?e.message:'تعذّر الإرسال، تحقّق من الاتصال';render()})}
function vFiles(fs,cls){return (fs||[]).map(function(f){if(f.k==='brd')return vBoard(f,false);return '<div class="att '+(cls||'')+'" data-fid="'+esc(f.id)+'" data-mt="'+esc(f.mt)+'"><p class="sub" hidden>'+esc(f.nm)+'</p><div class="aw"><p class="sub">'+(f.k==='aud'?'🎧':'✏️')+' جارٍ التحميل…</p></div></div>'}).join('')}
function vReplies(x){var L=rps(x),kid=isKid(me),s=+seen[x.id]||0;
  return chWrap('it','الشرح والأسئلة',L,
    (L.length?lim('it'+x.id,L.map(function(r){var mine0=r.by===me,nw=!mine0&&r.c>s;return '<div class="bub'+(mine0?' me':'')+(nw?' nw':'')+'"><small><b>'+esc(nm(r.by))+'</b> · '+ago(r.c)+(r.e?' · مُعدّلة':'')+(nw?' · <em>جديد</em>':'')+'</small>'+mctl('r|'+x.id+'|'+r.id,r)+(r.t?'<p>'+esc(r.t)+'</p>':'')+vFiles(r.f,'rpa')+'</div>'}),false):
      '<p class="sub">'+(kid?G('لم تفهمي','لم تفهم')+' شيئاً؟ '+G('سجّلي','سجّل')+' سؤالك بصوتك، أو '+G('اكتبيه','اكتبه')+' بيدك.':'اشرح نقطة صعبة بصوتك، أو اكتب بيدك على لوح أو على صورة الدرس نفسها.')+'</p>')+
    '<button class="btn" data-act="comp" data-v="'+x.id+'">🎤 ✏️ '+(kid?G('اسألي أو وضّحي','اسأل أو وضّح'):'اشرح')+'</button>',s)}

/* synced board: handwriting + voice recorded together, replayed stroke by stroke with the voice */
function expand(fs){var o=[];(fs||[]).forEach(function(f){o.push(f);if(f.a)o.push({id:f.a});if(f.bg)o.push({id:f.bg})});return o}
function boardStart(){if(!(navigator.mediaDevices&&window.MediaRecorder)){alertInk('التسجيل غير مدعوم على هذا الجهاز');return}
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(function(st){
    var mt=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'].filter(function(m){return MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m)})[0]||'';
    var mr=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:32000}:undefined),ch=[];
    mr.ondataavailable=function(e){if(e.data&&e.data.size)ch.push(e.data)};
    mr.onstop=function(){st.getTracks().forEach(function(t){t.stop()});INK.aud=new Blob(ch,{type:(mr.mimeType||'audio/webm').split(';')[0]});boardFinish()};
    INK.mr=mr;INK.t0=Date.now();INK.ev=[];INK.all=INK.s.slice();INK.s.forEach(function(s){s.p.forEach(function(p){p[2]=0})});
    mr.start(1000);inkBar();
    INK.iv=setInterval(function(){var e=document.getElementById('brT');if(e)e.textContent=mmss(Date.now()-INK.t0);if(Date.now()-INK.t0>300000)boardStop()},500)})
  .catch(function(){alertInk('لم يُسمح بالميكروفون. اسمح لـ«حقيبتي» باستعماله من إعدادات الهاتف، ثم أعد المحاولة.')})}
function alertInk(t){var b=document.getElementById('inkmsg');if(b){b.textContent=t;b.hidden=false}}
function boardStop(){if(INK&&INK.mr){clearInterval(INK.iv);INK.dur=Date.now()-INK.t0;INK.t0=0;try{INK.mr.stop()}catch(e){}}}
function boardFinish(){var W=INK.W,n=function(v){return Math.round(v/W*10000)/10000};
  var data={v:1,r:Math.round(INK.H/W*10000)/10000,q:Math.round((INK.BW||W)/W*10000)/10000,d:INK.dur,
    s:INK.all.map(function(s){return {c:s.c,w:n(s.w),e:s.e?1:0,p:s.p.map(function(p){return [n(p[0]),n(p[1]),p[2]||0]})}}),ev:INK.ev};
  if(comp.brd&&comp.brd.u)comp.brd.u.forEach(function(u){URL.revokeObjectURL(u)});
  comp.brd={data:data,aud:INK.aud,bg:INK.bgBlob||null,u:[]};INK=null;sheet='comp';render()}
function inkBar(){var b=document.querySelector('.inkbar .rbox');if(!b)return;
  b.innerHTML=INK.mr&&INK.t0?'<button class="btn recon" data-act="brstop">⏹ أنهِ الشرح <b id="brT">'+mmss(Date.now()-INK.t0)+'</b></button>':
    '<button class="btn rec1" data-act="brstart">🔴 سجّل الشرح بالصوت</button><button class="tool" data-act="inkx">إلغاء</button><button class="btn" data-act="inkok">تم ✓</button>';
  var tip=document.getElementById('inktip');if(tip)tip.textContent=INK.mr&&INK.t0?'🎙️ تكلّم واكتب معاً، وكل ما تكتبه يُحفظ مع صوتك. للتكبير والتحريك: إصبعان، أو ＋ و − و 👁️':'اكتب فقط ثم «تم»، أو «سجّل الشرح» لتتكلّم وتكتب معاً. اللوح يطول ويتسع وحده كلما وصلت إلى حافته. بإصبعين تكبّر وتصغّر وتتحرك، و👁️ يعرض اللوح كله'}
/* timeline replay */
function tline(d){var L=[];d.s.forEach(function(s){L.push({t:(s.p[0]&&s.p[0][2])||0,s:s})});(d.ev||[]).forEach(function(e){L.push({t:e.t,k:e.k})});
  return L.sort(function(a,b){return a.t-b.t||(a.s?-1:1)})}
function paintAt(cv,lay,d,bg,T){var S=cv.width/(d.q||1),l=lay.getContext('2d'),x=cv.getContext('2d'),vis=[];
  d.tl=d.tl||tline(d);for(var i=0;i<d.tl.length&&d.tl[i].t<=T;i++){var o=d.tl[i];if(o.s)vis.push(o.s);else if(o.k==='u')vis.pop();else if(o.k==='c')vis=[]}
  l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,lay.width,lay.height);l.lineCap='round';l.lineJoin='round';
  vis.forEach(function(s){var P=s.p.filter(function(p){return p[2]<=T});if(!P.length)return;l.globalCompositeOperation=s.e?'destination-out':'source-over';l.strokeStyle=s.c;l.lineWidth=Math.max(1,s.w*S);l.beginPath();
    P.forEach(function(p,j){var X=p[0]*S,Y=p[1]*S;if(j===0)l.moveTo(X,Y);else{var q=P[j-1];l.quadraticCurveTo(q[0]*S,q[1]*S,(q[0]*S+X)/2,(q[1]*S+Y)/2)}});if(P.length===1)l.lineTo(P[0][0]*S+.1,P[0][1]*S+.1);else{var L=P[P.length-1];l.lineTo(L[0]*S,L[1]*S)}l.stroke()});
  l.globalCompositeOperation='source-over';x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);if(bg)x.drawImage(bg,0,0,S,Math.round(S*bg.height/bg.width));x.drawImage(lay,0,0)}
function vBoard(f,local){return '<div class="brd" '+(local?'data-local="1"':'data-fid="'+esc(f.id)+'" data-a="'+esc(f.a||'')+'" data-bg="'+esc(f.bg||'')+'"')+'><div class="bcv"><canvas></canvas><button type="button" class="bbig2" data-act="bplay" aria-label="شغّل الشرح">▶</button></div>'+
  '<div class="bctl"><button type="button" class="ib s" data-act="bplay" aria-label="تشغيل أو إيقاف">▶</button><input type="range" min="0" max="1000" value="1000" aria-label="موضع الشرح"><small class="btime">'+mmss(f&&f.d||0)+'</small></div></div>'}
/* مشغّل واحد لكل شرح: عند إعادة رسم الشاشة نُكمل بنفس الصوت بدل إنشاء صوت ثانٍ يتداخل معه */
var BPL={};
function mountBoards(){var live={};document.querySelectorAll('.brd').forEach(function(e){live[e.dataset.local?'local':e.dataset.fid]=1});
  Object.keys(BPL).forEach(function(k){var o=BPL[k];if(o.el&&!document.body.contains(o.el)&&!live[k]){if(o.au)o.au.pause();if(o.p){o.p.playing=false;cancelAnimationFrame(o.p.raf)}delete BPL[k]}});
  document.querySelectorAll('.brd:not([data-on])').forEach(function(el){el.dataset.on=1;var key=el.dataset.local?'local':el.dataset.fid;el.dataset.key=key;
  var get=function(id){return id?getFile(id):Promise.resolve(null)},P;
  if(el.dataset.local){var b=comp&&comp.brd;if(!b)return;P=Promise.resolve([b.data,b.aud,b.bg])}
  else P=Promise.all([getFile(el.dataset.fid).then(function(x){return x.text()}).then(JSON.parse),get(el.dataset.a),get(el.dataset.bg)]);
  P.then(function(R){var d=R[0],au=null,bg=null,cv=el.querySelector('canvas'),W=el.clientWidth||320,dp=Math.min(2,window.devicePixelRatio||1);
    cv.width=Math.round(W*dp);cv.height=Math.round(W*d.r/(d.q||1)*dp);cv.style.width='100%';var lay=document.createElement('canvas');lay.width=cv.width;lay.height=cv.height;
    var p={d:d,T:d.d,playing:false,raf:0,start:0};el._p=p;
    var old=BPL[key];if(old&&old.p){old.p.playing=false;cancelAnimationFrame(old.p.raf);p.T=old.p.T}
    if(old&&old.au&&old.blob===R[1])au=old.au;else{if(old&&old.au)old.au.pause();if(R[1]){au=new Audio();au.preload='auto';au.src=URL.createObjectURL(R[1])}}
    if(au){p.au=au;au.onended=function(){stop(true)}}
    BPL[key]={el:el,p:p,au:au,blob:R[1]};
    var rng=el.querySelector('input'),tm=el.querySelector('.btime'),btns=el.querySelectorAll('[data-act=bplay]');
    function now(){return au?au.currentTime*1000:(performance.now()-p.start)}
    function draw(){paintAt(cv,lay,d,p.bg,p.T);rng.value=Math.round(1000*Math.min(1,p.T/(d.d||1)));tm.textContent=mmss(p.T)+' / '+mmss(d.d)}
    function loop(){if(!p.playing)return;p.T=Math.min(d.d,now());draw();if(!au&&p.T>=d.d){stop(true);return}p.raf=requestAnimationFrame(loop)}
    function stop(end){p.playing=false;cancelAnimationFrame(p.raf);if(au&&!end)au.pause();if(end)p.T=d.d;draw();btns.forEach(function(b){b.textContent='▶'});el.classList.remove('playing')}
    p.toggle=function(){if(p.playing){stop(false);return}document.querySelectorAll('.brd').forEach(function(o){if(o!==el&&o._p&&o._p.playing)o._p.toggle()});
      if(p.T>=d.d-50)p.T=0;p.playing=true;el.classList.add('playing');btns.forEach(function(b){b.textContent='⏸'});
      if(au){au.currentTime=p.T/1000;au.play().catch(function(){})}else p.start=performance.now()-p.T;loop()};
    rng.addEventListener('input',function(){p.T=d.d*rng.value/1000;if(au)au.currentTime=p.T/1000;if(!au&&p.playing)p.start=performance.now()-p.T;draw()});
    var go=function(){if(au&&!au.paused){p.playing=true;el.classList.add('playing');btns.forEach(function(b){b.textContent='⏸'});loop()}else draw()};
    if(R[2]){var im=new Image();im.onload=function(){p.bg=im;go()};im.src=URL.createObjectURL(R[2])}else go()})
  .catch(function(){el.innerHTML='<p class="err">تعذّر تحميل الشرح. تحقّق من الاتصال.</p>'})})}

/* handwriting board (optionally over a lesson photo or PDF page) */
var PSZ=[2,4,8,14];
/* أيقونة قلم: كلما كبر السُّمك كبر رأس القلم وخطّه */
function penIcon(z,c){var t=1.6+z*.45;return '<svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true"><path d="M8 '+(40-z*.5)+'Q22 '+(32-z*.4)+' 36 '+(40-z*.5)+'" stroke="'+c+'" stroke-width="'+(z*.85+1)+'" fill="none" stroke-linecap="round"/>'+
  '<g transform="rotate(45 22 18)"><rect x="'+(22-t)+'" y="2" width="'+(2*t)+'" height="18" rx="'+Math.min(2,t)+'" fill="'+c+'"/><rect x="'+(22-t)+'" y="2" width="'+(2*t)+'" height="4" rx="'+Math.min(2,t)+'" fill="#F4A6B8"/><rect x="'+(22-t)+'" y="6" width="'+(2*t)+'" height="1.6" fill="#C9CED6"/>'+
  '<path d="M'+(22-t)+' 20L22 '+(27+t*.6)+'L'+(22+t)+' 20Z" fill="#F2D2A9"/><path d="M'+(22-t*.38)+' '+(24.6+t*.36)+'L22 '+(27+t*.6)+'L'+(22+t*.38)+' '+(24.6+t*.36)+'Z" fill="'+c+'"/></g></svg>'}var PENS=[['#1F2A2E','أسود'],['#D92D20','أحمر'],['#1F5C99','أزرق'],['#16794A','أخضر'],['#E8A100','أصفر']];
function openInk(bgBlob){readComp();INK={s:[],all:[],ev:[],col:'#D92D20',w:4,pts:{},pan:null,er:false,bg:null,bgBlob:bgBlob||null,cur:null};sheet='ink';
  if(bgBlob){var u=URL.createObjectURL(bgBlob),im=new Image();im.onload=function(){INK.bg=im;render()};im.src=u}else render()}
function vInk(){return '<div class="inkov" role="dialog" aria-label="لوح الكتابة"><div class="inkbar">'+
  PENS.map(function(p){return '<button class="pen'+(!INK.er&&INK.col===p[0]?' on':'')+'" style="background:'+p[0]+'" data-act="pen" data-v="'+p[0]+'" aria-label="قلم '+p[1]+'"></button>'}).join('')+
  PSZ.map(function(z){return '<button class="tool psz'+(INK.w===z?' on':'')+'" data-act="penw" data-v="'+z+'" aria-label="'+['قلم رفيع جداً','قلم رفيع','قلم عريض','قلم عريض جداً'][PSZ.indexOf(z)]+'">'+penIcon(z,INK.er?'#1F2A2E':INK.col)+'</button>'}).join('')+
  '<button class="tool'+(INK.er?' on':'')+'" data-act="eraser" aria-label="ممحاة">🧽</button>'+
  '<button class="tool" data-act="inku" aria-label="تراجع">↶</button><button class="tool" data-act="inkclr" aria-label="امسح الكل">🗑️</button><button class="tool" data-act="inkgrow" aria-label="مساحة أكبر للكتابة">⬇️＋</button><button class="tool" data-act="inkgrowx" aria-label="مساحة أكبر عرضاً">➡️＋</button>'+
  '<span class="zgrp"><button class="tool" data-act="inkzm" data-v="-" aria-label="صغّر اللوح">−</button><span class="zl" id="inkzl">'+Math.round((INK.Z||1)*100)+'%</span><button class="tool" data-act="inkzm" data-v="+" aria-label="كبّر اللوح">＋</button><button class="tool" data-act="inkfit" aria-label="اعرض اللوح كله">👁️</button></span>'+
  '<span class="sp"></span><span class="rbox"></span></div><p class="inktip" id="inktip"></p><p class="err" id="inkmsg" hidden></p>'+
  '<div class="inkwrap" id="inkw"><canvas id="inkc" aria-label="مساحة الكتابة باليد"></canvas></div></div>'}
function inkInit(){var w=document.getElementById('inkw'),cv=document.getElementById('inkc');if(!w||!cv||cv.dataset.ok)return;cv.dataset.ok=1;
  var W=w.clientWidth-16;INK.W=W;INK.BW=INK.BW||W;INK.d0=Math.min(2,window.devicePixelRatio||1);INK.Z=INK.Z||1;INK.bh=INK.bg?Math.round(W*INK.bg.height/INK.bg.width):0;
  inkSize(INK.H||(INK.bg?INK.bh:Math.max(w.clientHeight-16,320)));
  /* الإحداثيات تُحفظ بمقياس 1 مهما كان التكبير */
  function pt(e){var r=cv.getBoundingClientRect(),Z=INK.Z;return [(e.clientX-r.left)/Z,(e.clientY-r.top)/Z,INK.t0?Date.now()-INK.t0:0]}
  function P(){return Object.keys(INK.pts).map(function(k){return INK.pts[k]})}
  function mid(){var p=P();return {x:(p[0][0]+p[1][0])/2,y:(p[0][1]+p[1][1])/2,d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])||1}}
  cv.addEventListener('pointerdown',function(e){e.preventDefault();cv.setPointerCapture(e.pointerId);INK.pts[e.pointerId]=[e.clientX,e.clientY];
    if(P().length>1){if(INK.cur){var i=INK.s.indexOf(INK.cur);if(i>=0)INK.s.splice(i,1);i=INK.all.indexOf(INK.cur);if(i>=0)INK.all.splice(i,1);INK.cur=null;inkDraw()}var m=mid();INK.pan={x:m.x,y:m.y,d:m.d,Z:INK.Z};return}
    INK.cur={c:INK.col,w:INK.er?Math.max(16,INK.w*3):INK.w,e:INK.er,p:[pt(e)]};INK.s.push(INK.cur);INK.all.push(INK.cur);inkDraw()});
  cv.addEventListener('pointermove',function(e){if(e.pointerId in INK.pts)INK.pts[e.pointerId]=[e.clientX,e.clientY];
    if(INK.pan&&P().length>1){var m=mid(),z=INK.pan.Z*m.d/INK.pan.d;if(Math.abs(z-INK.Z)>0.04)inkZoom(z,m.x,m.y);w.scrollLeft-=m.x-INK.pan.x;w.scrollTop-=m.y-INK.pan.y;INK.pan.x=m.x;INK.pan.y=m.y;return}
    if(!INK.cur){if(!INK.nx)return;INK.cur=INK.nx;INK.nx=null;INK.cur.p=[pt(e)];INK.s.push(INK.cur);INK.all.push(INK.cur)}
    e.preventDefault();var ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];ev.forEach(function(x){INK.cur.p.push(pt(x))});
    var last=INK.cur.p[INK.cur.p.length-1];if(last[1]>INK.H-70)inkGrow();
    if(last[0]>(INK.BW||INK.W)-70){var g=inkGrowW();if(g){var cs=INK.cur;INK.nx={c:cs.c,w:cs.w,e:cs.e,p:[]};INK.cur=null;w.scrollLeft+=Math.round(g*(INK.Z||1)*0.8)}}
    inkDraw()});
  ['pointerup','pointercancel'].forEach(function(t){cv.addEventListener(t,function(e){delete INK.pts[e.pointerId];if(P().length<2)INK.pan=null;INK.cur=null;INK.nx=null})});
  inkDraw();inkBar()}
/* يكبّر اللوح نحو الأسفل: الكتابة محفوظة بالنسبة إلى العرض، فلا تتأثر */
function inkSize(H){var cv=document.getElementById('inkc');if(!cv)return;H=Math.min(Math.round(H),INK.W*10);INK.H=H;var Z=INK.Z||1,BW=INK.BW||INK.W;
  var d=Math.min(INK.d0*Math.max(1,Z),3,12000/Math.max(H,BW));INK.d=d;
  cv.width=Math.round(BW*d);cv.height=Math.round(H*d);cv.style.width=Math.round(BW*Z)+'px';cv.style.height=Math.round(H*Z)+'px';
  INK.lay=document.createElement('canvas');INK.lay.width=cv.width;INK.lay.height=cv.height;var zl=document.getElementById('inkzl');if(zl)zl.textContent=Math.round(Z*100)+'%'}
/* يتسع اللوح نحو اليمين عند الاقتراب من حافته، ويتحرك العرض ليبقى القلم في مكانه */
function inkGrowW(){if(!INK||(INK.BW||INK.W)>=INK.W*3)return false;var o=INK.BW||INK.W;INK.BW=Math.min(INK.W*3,o+Math.round(INK.W*0.6));inkSize(INK.H);inkDraw();return INK.BW-o}
function inkGrow(){if(!INK||INK.H>=INK.W*10)return;inkSize(INK.H+Math.round(INK.W*0.6));inkDraw()}
/* التكبير والتصغير مع إبقاء النقطة التي تحت الإصبعين (أو وسط الشاشة) في مكانها */
function inkZoom(z,cx,cy){var w=document.getElementById('inkw'),cv=document.getElementById('inkc');if(!w||!cv)return;z=Math.max(0.25,Math.min(3,z));var Z0=INK.Z||1;if(Math.abs(z-Z0)<0.001)return;
  var wr=w.getBoundingClientRect(),cr=cv.getBoundingClientRect();if(cx==null){cx=wr.left+wr.width/2;cy=wr.top+wr.height/2}
  var bx=(cx-cr.left)/Z0,by=(cy-cr.top)/Z0;INK.Z=z;inkSize(INK.H);inkDraw();
  var cr2=cv.getBoundingClientRect();w.scrollLeft+=cr2.left+bx*z-cx;w.scrollTop+=cr2.top+by*z-cy}
function inkFit(){var w=document.getElementById('inkw');if(!w||!INK.H)return;var z=Math.min(1,(w.clientHeight-16)/INK.H,(w.clientWidth-16)/(INK.BW||INK.W));INK.Z=Math.max(0.25,z);inkSize(INK.H);inkDraw();w.scrollTop=0;w.scrollLeft=0}
function inkDraw(){var cv=document.getElementById('inkc');if(!cv||!INK.lay)return;var d=INK.d,l=INK.lay.getContext('2d'),x=cv.getContext('2d');
  l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,INK.lay.width,INK.lay.height);l.setTransform(d,0,0,d,0,0);l.lineCap='round';l.lineJoin='round';
  INK.s.forEach(function(s){l.globalCompositeOperation=s.e?'destination-out':'source-over';l.strokeStyle=s.c;l.lineWidth=s.w;l.beginPath();
    s.p.forEach(function(p,i){if(i===0)l.moveTo(p[0],p[1]);else{var q=s.p[i-1];l.quadraticCurveTo(q[0],q[1],(q[0]+p[0])/2,(q[1]+p[1])/2)}});if(s.p.length===1){l.lineTo(s.p[0][0]+.1,s.p[0][1]+.1)}else{var L=s.p[s.p.length-1];l.lineTo(L[0],L[1])}l.stroke()});
  l.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0);x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
  if(INK.bg)x.drawImage(INK.bg,0,0,cv.width,Math.round(INK.bh*d));x.drawImage(INK.lay,0,0)}
function inkDone(){var cv=document.getElementById('inkc');if(!cv)return;
  if(!INK.s.length){sheet='comp';INK=null;render();return}
  cv.toBlob(function(b){if(comp.inkU)URL.revokeObjectURL(comp.inkU);comp.ink=b;comp.inkU=URL.createObjectURL(b);INK=null;sheet='comp';render()},INK.bg?'image/jpeg':'image/png',.85)}

/* ---------- render ---------- */
function render(){if(code&&!HaqDevice.active('k',code))return;
  if(sheet==='ink'&&INK&&document.getElementById('inkc'))return;
  if(!code){root.innerHTML=vJoin();return}
  if(sheet==='comp')readComp();
  applyFs();readDraft();
  if(gate()!=='open'){root.innerHTML=vLock();return}
  var m=mem(me),kid=m&&isKid(me),body;applyTheme();
  if(kid&&TM&&TM.k===me&&(TM.ph==='b'||TM.ph==='d'||TM.ph==='n'||TM.ph==='f'||TM.ph==='x')){root.innerHTML=vBreak()+(sheet==='adm'?vAdm():'');return}
  if(m&&kid&&TAB==='fam')TAB='home';if(m&&isTch(me)&&TAB!=='home')TAB='home';if(m&&!kid&&TAB==='hw')TAB='home';
  if(m&&OPEN&&H.items&&H.items[OPEN]){var x=H.items[OPEN];x.id=OPEN;markSeen(OPEN);
    var sv=+seen[OPEN]||0,lt=Math.max(x.c||0,rps(x).reduce(function(a,r){return Math.max(a,r.c)},0));
    root.innerHTML=vItem(x)+(kid?vTbar():'')+sheets()+(toast?'<div class="toast" role="status">'+esc(toast)+'</div>':'');fillAtt();mountBoards();if(sheet==='ink')inkInit();
    if(sv<lt){setTimeout(function(){seen[OPEN]=lt;ls('hq_seen',JSON.stringify(seen))},50)}return}
  OPEN=null;
  if(!m)body=vWho();else if(kid)body=kidHome();else body=vLockNote()+(TAB==='fam'?vFam():parentHome());
  var sub=m?(kid?(FN||'عائلتي'):(FN||'عائلتي')+' · '+(isTch(me)?tname(me):nm(me))):'دروس الأستاذ، من العائلة فقط';
  root.innerHTML=(kid?vTbar():'')+'<div class="wrap'+(kid&&TM&&TM.k===me&&TM.ph==='s'?' wtb':'')+'">'+hdr(sub)+(m?vPray():'')+body+'</div>'+(m?nav(kid)+(!kid&&TAB==='home'?'<button class="fab" data-act="new" aria-label="إرسال درس">＋</button>':''):'')+
    (sheet==='new'&&draft?vNew():'')+sheets()+(toast?'<div class="toast" role="status">'+esc(toast)+'</div>':'');
  if(qrFor)drawQR();if(document.querySelector('.att'))fillAtt();mountBoards();if(sheet==='ink')inkInit()}
function sheets(){return (sheet==='medit'&&MED?vMedit():'')+(sheet==='set'?vSet():'')+(sheet==='adm'?vAdm():'')+(sheet==='comp'&&comp?vComp():'')+(sheet==='ink'&&INK?vInk():'')}

/* ---------- actions ---------- */
function addMember(name,local,kidFlag){var id=rid('m'),i=M.length;var o={name:name,i:i};
  M.push({id:id,name:name,i:local?1000+i:i,l:local?1:0});
  if(kidFlag){H.kids=H.kids||{};H.kids[id]=true}
  if(local){H.mem=H.mem||{};H.mem[id]=o;wq('/hq/mem/'+id,'PUT',o)}else wq('/members/'+id,'PUT',o);
  if(kidFlag)wq('/hq/kids/'+id,'PUT',true);cache();return id}
document.addEventListener('click',function(e){
  if(e.target.closest('[data-ext]'))extAt=Date.now();
  var t=e.target.closest('[data-act]');if(!t)return;var a=t.dataset.act,v=t.dataset.v;if(a!=='sectog'&&a!=='chtog')pinOpen(t);
  if(a==='ovx'){if(e.target===t){readDraft();if(sheet!=='new'&&sheet!=='comp'){sheet=null}render()}return}
  if(a==='tab'){TAB=v;ls('hq_tab',v);OPEN=null;render();window.scrollTo(0,0);return}
  if(a==='subf'){SUBF=v;render();return}
  if(a==='big'){FL=(FL+1)%FSZ.length;ls('hq_fs',String(FL));applyFs();render();return}
  if(a==='set'){sheet=sheet==='set'?null:'set';render();return}
  if(a==='adm'){sheet='adm';render();return}
  if(a==='pk'){pinKey(v);return}
  if(a==='claim'){pinChange=true;pinBuf='';pinFirst='';pinErr='';render();return}
  if(a==='pinchg'){if(me===home||unlocked===me||mine.indexOf(me)>=0){sheet=null;pinChange=true;pinBuf='';pinFirst='';pinErr='';render();window.scrollTo(0,0)}return}
  if(a==='pinx'){pinChange=false;pinBuf='';pinFirst='';pinErr='';render();return}
  if(a==='me'){pinBuf='';pinFirst='';pinErr='';pinChange=false;unlocked=null;sheet=null;OPEN=null;TAB='home';me=v||null;ls('hq_me',me);syncSubMember();render();window.scrollTo(0,0);return}
  if(a==='leave'){HaqDevice.reset('k');return}
  if(a==='open'){OPEN=v;render();window.scrollTo(0,0);return}
  if(a==='back'){OPEN=null;render();return}
  if(a==='retry'){render();return}
  if(a==='zoom'){var w=t.parentNode;w.classList.toggle('zoomed');t.textContent=w.classList.contains('zoomed')?'🔍 تصغير':'🔍 تكبير';return}
  if(a==='done'){var x=H.items&&H.items[v];if(!x)return;x.dn=x.dn||{};if(x.dn[me]){delete x.dn[me];dnW(v,'DELETE')}else{x.dn[me]=Date.now();dnW(v,'PUT',x.dn[me]);try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(z){}}cache();render();return}
  if(a==='chmore'){CHM[v]=!CHM[v];render();return}
  if(a==='sectog'){CH['s_'+v]=t.getAttribute('aria-expanded')!=='true';ls('hq_ch',JSON.stringify(CH));render();return}
  if(a==='chtog'){var was=document.querySelector('[data-act=chtog][data-v="'+v+'"]');CH[v]=!(was&&was.getAttribute('aria-expanded')==='true');ls('hq_ch',JSON.stringify(CH));if(CH[v]&&v!=='it'){seen.__m=Date.now();ls('hq_seen',JSON.stringify(seen))}render();return}
  if(a==='mdel'){if(DELQ!==v){DELQ=v;render();setTimeout(function(){if(DELQ===v){DELQ=null;soft()}},4000);return}
    DELQ=null;var r0=mref(v);if(!r0.o){render();return}expand(r0.o.f).forEach(function(f){wq('/hqf/'+f.id,'DELETE')});wq(r0.path,'DELETE');r0.drop();cache();flash('حُذفت الرسالة');return}
  if(a==='medit'){var r1=mref(v);if(!r1.o)return;MED={key:v,t:r1.o.t||''};sheet='medit';render();setTimeout(function(){var e1=document.getElementById('medT');if(e1){e1.focus();e1.setSelectionRange(e1.value.length,e1.value.length)}},50);return}
  if(a==='medx'){MED=null;sheet=null;render();return}
  if(a==='medsave'){var r2=MED&&mref(MED.key),tv=(document.getElementById('medT')||{}).value||'';tv=tv.trim().slice(0,1000);if(!r2||!r2.o||!tv)return;
    r2.o.t=tv;r2.o.e=Date.now();wq(r2.path+'/t','PUT',tv);wq(r2.path+'/e','PUT',r2.o.e);MED=null;sheet=null;cache();flash('عُدّلت الرسالة');return}
  if(a==='love'){var g=H.msgs&&H.msgs[v];if(!g)return;g.r=g.r||{};if(g.r[me]){delete g.r[me];wq('/hq/msgs/'+v+'/r/'+me,'DELETE')}else{g.r[me]=Date.now();wq('/hq/msgs/'+v+'/r/'+me,'PUT',g.r[me])}cache();render();return}
  if(a==='idel'){var y=H.items&&H.items[v];if(!y||y.cc||(isTch(me)&&y.by!==me)||!confirm('حذف «'+ttl(y)+'» من حقيبة التلميذ؟'))return;expand(y.f).concat.apply(expand(y.f),rps(y).map(function(r){return expand(r.f)})).forEach(function(f){wq('/hqf/'+f.id,'DELETE')});delete H.items[v];wq('/hq/items/'+v,'DELETE');cache();OPEN=null;render();return}
  if(a==='notif'){sheet=null;enableNotif();return}
  if(a==='theme'){ls('hq_th',v);applyTheme();render();return}
  if(a==='tstart'){startStudy(+v||30);return}
  if(a==='tend'){if(TM&&TM.ph==='s')endStudy();return}
  if(a==='tunlock'){var kk3=TM&&TM.k;TM=null;saveTM();if(kk3){me=kk3;ls('hq_me',me);unlocked=null;TAB='home'}render();window.scrollTo(0,0);return}
  if(a==='actdone'){TM.dn=TM.dn||{};TM.dn[v]=!TM.dn[v];saveTM();render();return}
  if(a==='tclear'){TM=null;saveTM();render();return}
  if(a==='kg'){var kk=t.dataset.k;H.cfg=H.cfg||{};H.cfg[kk]=H.cfg[kk]||{};H.cfg[kk].g=v;wq('/hq/cfg/'+kk+'/g','PUT',v);cache();render();return}
  if(a==='comp'){openComp(v?'rp':'msg',v);return}
  if(a==='cclose'){if(REC)recStop();comp=null;sheet=null;render();return}
  if(a==='rec'){recStart();return}
  if(a==='recstop'){recStop();return}
  if(a==='cdink'){readComp();comp.ink=null;comp.inkU='';render();return}
  if(a==='cdaud'){readComp();comp.aud=null;comp.audU='';render();return}
  if(a==='ink'){openInk(null);return}
  if(a==='inkbg'||a==='inkpg'){var at=t.closest('.att'),src=a==='inkpg'?at.querySelectorAll('.pdf canvas')[(+t.dataset.n||1)-1]:at.querySelector('.pic');if(!src)return;
    if(!comp||comp.id!==v)comp={k:'rp',id:v,t:'',ink:null,inkU:'',aud:null,audU:'',err:'',busy:false};
    if(a==='inkpg')src.toBlob(function(b){openInk(b)},'image/jpeg',.9);else fetch(src.src).then(function(r){return r.blob()}).then(openInk);return}
  if(a==='pen'){INK.col=v;INK.er=false;document.querySelectorAll('.inkbar .pen').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)});var eb=document.querySelector('[data-act=eraser]');if(eb)eb.classList.remove('on');document.querySelectorAll('.inkbar .psz').forEach(function(p){p.innerHTML=penIcon(+p.dataset.v,v)});return}
  if(a==='penw'){INK.w=+v||4;document.querySelectorAll('.inkbar .psz').forEach(function(b){b.classList.toggle('on',+b.dataset.v===INK.w)});return}
  if(a==='inkzm'){inkZoom((INK.Z||1)*(v==='+'?1.25:0.8));return}
  if(a==='inkfit'){if((INK.Z||1)<0.999){inkZoom(1)}else inkFit();return}
  if(a==='clsdel'){var c0=v,k0=t.dataset.k;if(!confirm('فصل القسم؟ لن يرى الأستاذ اسم طفلك بعد الآن، وتختفي دروسه من حقيبته.'))return;
    if(H.cls)delete H.cls[c0];HaqDevice.request(DB+'/c/'+c0+'/mem/'+k0+'.json',{method:'DELETE'}).then(function(r){if(r.ok)wq('/hq/cls/'+c0,'DELETE');else flash('تعذّر فك الارتباط')});
    Object.keys(H.items||{}).forEach(function(k){if(k.indexOf('c~'+c0+'~')===0)delete H.items[k]});cache();render();return}
  if(a==='tchtog'){if(isTch(me)||!mem(v))return;H.tch=H.tch||{};if(H.tch[v]){delete H.tch[v];wq('/hq/tch/'+v,'DELETE')}else{H.tch[v]=true;wq('/hq/tch/'+v,'PUT',true)}cache();render();return}
  if(a==='addtch'){if(isTch(me))return;var ai=document.getElementById('adIn'),tn=(ai?ai.value:'').trim().slice(0,30);if(!tn){flash('اكتب اسم الأستاذ أولاً');return}var tid=addMember(tn,true,false);H.tch=H.tch||{};H.tch[tid]=true;wq('/hq/tch/'+tid,'PUT',true);cache();render();return}
  if(a==='inkgrowx'){var gx=inkGrowW(),w1=document.getElementById('inkw');if(gx&&w1)w1.scrollTo({left:w1.scrollWidth,behavior:'smooth'});return}
  if(a==='inkgrow'){inkGrow();var w0=document.getElementById('inkw');if(w0)w0.scrollTo({top:w0.scrollHeight,behavior:'smooth'});return}
  if(a==='eraser'){INK.er=!INK.er;t.classList.toggle('on',INK.er);document.querySelectorAll('.inkbar .pen').forEach(function(b){b.classList.toggle('on',!INK.er&&b.dataset.v===INK.col)});return}
  if(a==='inku'){INK.s.pop();if(INK.t0)INK.ev.push({t:Date.now()-INK.t0,k:'u'});inkDraw();return}
  if(a==='inkclr'){INK.s=[];if(INK.t0)INK.ev.push({t:Date.now()-INK.t0,k:'c'});inkDraw();return}
  if(a==='inkx'){INK=null;sheet=comp?'comp':null;render();return}
  if(a==='brstart'){var m0=document.getElementById('inkmsg');if(m0)m0.hidden=true;boardStart();return}
  if(a==='brstop'){boardStop();return}
  if(a==='bplay'){var bx=t.closest('.brd');if(bx&&bx._p)bx._p.toggle();return}
  if(a==='cdbrd'){readComp();comp.brd=null;render();return}
  if(a==='inkok'){inkDone();return}
  if(a==='new'){newDraft();render();return}
  if(a==='close'){readDraft();sheet=null;draft=null;render();return}
  if(a==='frm'){readDraft();draft.files.splice(+v,1);render();return}
  if(a==='dsub'){readDraft();draft.s=v;render();return}
  if(a==='dty'){readDraft();draft.ty=v;render();return}
  if(a==='dto'){readDraft();if(draft.to[v])delete draft.to[v];else draft.to[v]=1;render();return}
  if(a==='prtog'){PROPEN=!PROPEN;render();return}
  if(a==='pgeo'){if(!navigator.geolocation){flash('الموقع غير متاح في هذا الجهاز');return}navigator.geolocation.getCurrentPosition(function(p){H.pc={n:'موقعي',la:+p.coords.latitude.toFixed(3),lo:+p.coords.longitude.toFixed(3)};wq('/hq/pc','PUT',H.pc);cache();flash('حُدّد موقعك لمواقيت الصلاة')},function(){flash('لم نتمكّن من معرفة الموقع، اختر المدينة من القائمة')},{timeout:10000});return}
  if(a==='fbdel'){if(H.fb){delete H.fb[v];wq('/hq/fb/'+v,'DELETE');cache();render()}return}
  if(a==='actdel'){var kk2=t.dataset.k;if(H.acts&&H.acts[kk2]){delete H.acts[kk2][v];wq('/hq/acts/'+kk2+'/'+v,'DELETE');cache();render()}return}
  if(a==='usedel'){var um=mem(v);if(!um)return;if(!confirm('إزالة '+um.name+' من «حقيبتي»؟'))return;if(!um.l){H.use=H.use||{};H.use[v]=0;wq('/hq/use/'+v,'PUT',0)}
    if(um.l){um.x='1';wq('/hq/mem/'+v+'/x','PUT',true)}cache();render();return}
  if(a==='mkkid'){H.kids=H.kids||{};H.kids[v]=true;wq('/hq/kids/'+v,'PUT',true);cache();render();return}
  if(a==='unkid'){if(!confirm('إزالة '+nm(v)+' من التلاميذ؟'))return;delete H.kids[v];wq('/hq/kids/'+v,'DELETE');cache();render();return}
  if(a==='qr'){qrFor=v||null;render();var q=document.getElementById('qrbox');if(q)q.scrollIntoView({behavior:'smooth'});return}
  if(a==='invite'){var u=location.origin+'/haqibati/#a='+code,txt='السلام عليكم، هذا تطبيق «حقيبتي» لنرسل منه دروس الأستاذ للأولاد. ثبّته ثم افتح هذا الرابط واختر اسمك:\n'+u;
    if(navigator.share)navigator.share({title:'حقيبتي',text:txt}).catch(function(){});else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank');return}
});
document.addEventListener('change',function(e){var t=e.target;pinOpen(t);if(t.dataset&&t.dataset.actChange==='pcity'){var ci=CITIES[+t.value];if(t.value===''||!ci){H.pc=null;wq('/hq/pc','DELETE')}else{H.pc={n:ci[0],la:ci[1],lo:ci[2]};wq('/hq/pc','PUT',H.pc)}cache();render();return}if(t.dataset&&t.dataset.kc){var k=t.dataset.k,f=t.dataset.kc,v=f==='lk'?(t.checked?1:0):f==='tt'?t.value.trim():+t.value;if(f==='tt'&&v&&!TT_RE.test(v)){flash('الرابط يجب أن يبدأ بـ https://telmidtice.men.gov.ma');return}if(f==='tt'&&v)flash('حُفظ رابط دروس الدعم');H.cfg=H.cfg||{};H.cfg[k]=H.cfg[k]||{};H.cfg[k][f]=v;wq('/hq/cfg/'+k+'/'+f,'PUT',v);cache();return}if((t.id==='fIn'||t.id==='cIn')&&t.files&&t.files.length)addFiles(t.files)});
document.addEventListener('submit',async function(e){
  var f=e.target.dataset.form;if(!f)return;e.preventDefault();pinOpen(e.target);var g=function(i){var x=document.getElementById(i);return (x&&x.value||'').trim()};
  if(f==='cls'){var kk=e.target.dataset.k,cc=g('clsC_'+kk).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),nn=g('clsN_'+kk).slice(0,24);
    if(cc.length!==6){flash('اكتب رمز القسم المكوّن من 6 خانات');return}if(!nn){flash('اكتب الاسم الذي يراه الأستاذ');return}
    if((H.cls||{})[cc]){flash('هذا القسم مضاف من قبل');return}
    gc(cc,'/meta').then(async function(mt){if(!mt){flash('الرمز غير صحيح، أو لم يُفعَّل بعد. تأكّد منه مع الأستاذ');return}
      try{await wr('/hq/cls/'+cc,'PUT',{kid:kk,n:nn})}catch{return}H.cls=H.cls||{};H.cls[cc]={kid:kk,n:nn,cn:mt.cn||'',tn:mt.tn||''};
      HaqDevice.request(DB+'/c/'+cc+'/mem/'+kk+'.json',{method:'PUT',body:JSON.stringify({n:nn,c:Date.now()})}).catch(function(){});
      HaqDevice.request(DB+'/pidx/'+code+'.json',{method:'PUT',body:'true'}).catch(function(){});
      PCLS='';ls('hq_pc',null);pullCls().then(function(){cache();render();flash('أُضيف قسم «'+(mt.cn||'الأستاذ')+'»')})});return}
  if(f==='send'){if(!sending)send();return}
  if(f==='comp'){if(comp&&!comp.busy)sendComp();return}
  if(f==='join'){var s=g('joinIn'),m=s.match(/[#&]a=([A-Za-z0-9_-]{12,64})/)||s.match(/^([A-Za-z0-9_-]{12,64})$/),u=s.match(/[#&]u=([A-Za-z0-9_-]{1,40})/);
    if(!m){document.getElementById('joinErr').textContent='الرابط أو الرمز غير صحيح';return}
    location.replace(location.pathname+'#a='+m[1]+(u?'&u='+u[1]:''));location.reload();return}
  if(f==='create'){var fn=g('cF').slice(0,40),mn=g('cM').slice(0,30);if(!fn||!mn)return;
    var next=ls('hq_new_k')||rcode();if(!await HaqDevice.check('k',next,true))return;code=next;ls('hq_code',code);M=[];H={own:'',name:fn};FN=fn;loaded=true;
    var id=addMember(mn,true,false);H.own=id;OWN=id;me=id;ls('hq_me',id);setHome(id);
    wq('/hq/own','PUT',id);wq('/hq/name','PUT',fn);wq('/hq/sb','PUT',DEF_SUBS);TAB='fam';cache();render();return}
  if(f==='kid'){var kn=g('kidIn').slice(0,30);if(!kn)return;addMember(kn,true,true);render();return}
  if(f==='adult'){var an=g('adIn').slice(0,30);if(!an)return;addMember(an,true,false);render();return}
  if(f==='fb'){var ft=g('fbIn').slice(0,1500);if(!ft)return;var fid='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    wq('/hq/fbo/'+fid,'PUT',{t:ft,by:nm(me),c:Date.now(),v:ver()});HaqDevice.request(DB+'/pidx/'+code+'.json',{method:'PUT',body:'true'}).catch(function(){});
    var el=document.getElementById('fbIn');if(el)el.value='';flash('شكراً! وصلت ملاحظتك 💚');return}
  if(f==='act'){var kk=e.target.dataset.k,tv=g('actIn_'+kk).slice(0,80);if(!kk||!tv)return;var aid='a'+Date.now().toString(36);H.acts=H.acts||{};H.acts[kk]=H.acts[kk]||{};H.acts[kk][aid]={t:tv,c:Date.now()};wq('/hq/acts/'+kk+'/'+aid,'PUT',H.acts[kk][aid]);cache();render();return}
  if(f==='fname'){var fv=g('fnIn').slice(0,40);FN=fv;H.name=fv;wq('/hq/name',fv?'PUT':'DELETE',fv||undefined);cache();flash(fv?'حُفظ اسم العائلة':'أُزيل اسم العائلة');return}
  if(f==='msg'){var mt=g('msgIn').slice(0,200);if(!mt)return;var id2=rid('g'),o={by:me,t:mt,c:Date.now()};H.msgs=H.msgs||{};H.msgs[id2]=o;wq('/hq/msgs/'+id2,'PUT',o);cache();render();return}
  if(f==='subs'){var L=g('subIn').split(/[،,]/).map(function(x){return x.trim().slice(0,30)}).filter(Boolean).slice(0,12);if(!L.length)return;H.sb=L;wq('/hq/sb','PUT',L);cache();flash('حُفظت المواد');return}
});
if(!code)render();else HaqDevice.check('k',code).then(function(ok){if(ok){render();pull()}});
(SHARE?takeShare():Promise.resolve(false)).then(function(ok){if(!ok)return takeShare()}).then(function(){if(sheet==='new'){if(isKid(me)){sheet=null;draft=null}render()}});
if('serviceWorker' in navigator){var hadCtl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(hadCtl&&!window.__rl&&!sheet){window.__rl=1;location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(r){try{r.update()}catch(e){}}).catch(function(){})}
