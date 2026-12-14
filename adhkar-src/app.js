/* أذكار العائلة */
'use strict';
var VAPID='__VAPID__',nOn=ls0('ad_sub')!=null,nBusy=false,nErr='';
function ls0(k){try{return localStorage.getItem(k)}catch(e){return null}}
var DB='__DB__'.replace(/\/+$/,''),AD=__ADHKAR__;
var SES={m:{t:'أذكار الصباح',w:'من الفجر إلى الظهر',i:'☀️'},e:{t:'أذكار المساء',w:'من العصر إلى المغرب',i:'🌇'},s:{t:'أذكار النوم',w:'قبل أن تنام',i:'🌙'},p:{t:'أذكار بعد الصلاة',w:'بعد كل صلاة',i:'🕌'}};
var PRN=['الفجر','الظهر','العصر','المغرب','العشاء'],STL=[3,7,15,30];
var root=document.getElementById('app');
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function jget(k,d){try{var v=JSON.parse(ls(k));return v==null?d:v}catch(e){return d}}
function pad(n){return(n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function today(){var d=new Date();d.setHours(0,0,0,0);return d}
function dayIso(o){var d=today();d.setDate(d.getDate()-o);return iso(d)}
function bits(v){var n=0;while(v){n+=v&1;v>>=1}return n}
function num(n){return String(n)}
function rid(){return 'm'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)}
function newCode(){var a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789',b=new Uint8Array(16),o='';try{crypto.getRandomValues(b)}catch(e){for(var i=0;i<16;i++)b[i]=Math.random()*256}for(var k=0;k<16;k++)o+=a[b[k]%a.length];return o}

/* ---------- state ---------- */
var HCODE=(location.hash.match(/[#&]a=([A-Za-z0-9_-]{12,64})/)||[])[1]||'',code=ls('ad_code')||'',JW=null;
var SEED=null;try{var sd=(location.hash.match(/[#&]seed=([A-Za-z0-9+\/=_-]+)/)||[])[1];if(sd)SEED=JSON.parse(decodeURIComponent(escape(atob(sd.replace(/-/g,'+').replace(/_/g,'/')))))}catch(e){}
var SEED=null;try{var sd=(location.hash.match(/[#&]seed=([A-Za-z0-9_-]+)/)||[])[1];if(sd)SEED=JSON.parse(decodeURIComponent(escape(atob(sd.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-sd.length%4)%4)))))}catch(e){}
var RQ={};
var HU=(location.hash.match(/[#&]u=([A-Za-z0-9_-]{1,40})/)||[])[1]||'',HH=/[#&]hh=1/.test(location.hash);
if(HCODE&&HCODE!==code){if(SEED||/[#&]l=1/.test(location.hash)){switchCode(HCODE)}else{JW={c:HCODE,k:'chk',u:HU,hh:HH};HU=''}}
function switchCode(c){var o=ls('ad_code');if(o&&o!==c){ls('ad_home',null);ls('ad_mine',null);ls('ad_me',null)}code=c;ls('ad_code',c)}
if(code&&HU){ls('ad_me',HU);if(HH&&!ls('ad_home')){ls('ad_home',HU);var mm0=jget('ad_mine',[]);if(mm0.indexOf(HU)<0){mm0.push(HU);ls('ad_mine',JSON.stringify(mm0))}}}
if(location.hash)history.replaceState(null,'',location.pathname);
var S=jget('ad_S_'+code,null)||{info:{name:'',start:iso(today())},members:[]},DONE=jget('ad_D_'+code,{}),OB=jget('ad_ob',{}),obBusy=null;
var me=ls('ad_me')||null,home=ls('ad_home')||'',linked=false,OWN='',rqMsg='',rqKind='fix',mine=jget('ad_mine',[]),unlocked=null,hidAt=0;
var editId=null,view='home',sess=null,pIdx=0,pi=0,thOpen=false,TH=ls('ad_th')||'auto',sheet=null,welcome=!!code,celeb=null;
var pinBuf='',pinFirst='',pinErr='',pinFails=0,pinWait=0,pinChange=false;
var FSZ=[1,1.15,1.3,1.5],FL=parseInt(ls('ad_fs'),10);if(!(FL>=0&&FL<=3))FL=ls('ad_big')==='1'?2:0;
function applyFs(){var z=FSZ[FL];document.documentElement.style.zoom=z===1?'':String(z)}applyFs();
function mem(id){for(var i=0;i<S.members.length;i++)if(S.members[i].id===id)return S.members[i];return null}
function cache(){ls('ad_S_'+code,JSON.stringify(S));ls('ad_D_'+code,JSON.stringify(DONE))}

/* ---------- offline outbox ----------
   every change to the family's data waits here (saved on the phone) until it reaches the server,
   so ticks made without internet are sent once the connection is back */
function obSave(){ls('ad_ob',JSON.stringify(OB))}
function obq(path,method,body,or){if(!DB||!code)return;var k=code+'|'+path;delete OB[k];OB[k]={c:code,p:path,m:method,b:body==null?null:body,o:or?1:0};obSave();flush()}
function flush(){if(obBusy)return obBusy;if(!DB||navigator.onLine===false)return Promise.resolve();var ks=Object.keys(OB),i=0;if(!ks.length)return Promise.resolve();
  function next(){if(i>=ks.length)return Promise.resolve();var k=ks[i++],e=OB[k];if(!e)return next();var u=DB+'/k/'+e.c+e.p+'.json';
    /* a tick adds to what the server already has, so a tick made on another phone meanwhile is kept */
    var val=e.o?fetch(u,{cache:'no-store'}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(v){return (+v||0)|(+e.b||0)}):Promise.resolve(e.b);
    return val.then(function(b){return fetch(u,{method:e.m,body:b==null?undefined:JSON.stringify(b)})}).then(function(r){
      /* drop it once sent, or if the server refuses it for good (4xx), so one bad write never blocks the rest */
      if(r.ok||(r.status>=400&&r.status<500&&r.status!==408&&r.status!==429)){if(OB[k]===e){delete OB[k];obSave()}}return next()})}
  obBusy=next().catch(function(){}).then(function(){obBusy=null});return obBusy}
function netUi(){var off=navigator.onLine===false;document.querySelectorAll('.offl').forEach(function(x){x.hidden=!off})}
window.addEventListener('online',function(){netUi();pull()});window.addEventListener('offline',netUi);

/* ---------- sync ---------- */
function famVid(){var h=5381;for(var i=0;i<(code||'').length;i++)h=((h*33)^code.charCodeAt(i))>>>0;return h===1887904206}
function gj(path){return fetch(DB+'/k/'+code+path+'.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw r.status;return r.json()})}
function pull(){if(!code||!DB)return;flush().then(pull0)}
function pull0(){if(!code||!DB)return;
  Promise.all([gj('/ad'),gj('/members'),gj('/khatma'),gj('/rq')]).then(function(R){
  var r=R[0]||{},km=R[1],kh=R[2]||{},ms=[],m;
  if(km&&typeof km==='object'&&Object.keys(km).length){linked=true;m=km;OWN=kh.own||(famVid()?'mmwf6wd6v':'')}
  else{linked=false;m=r.members||{};OWN=(r.info&&r.info.own)||''}
  if(!km&&!r.members){
    if(SEED&&SEED.m&&!S.members.length){var b0=Date.now().toString(36),oi=+SEED.o;
      S={info:{name:String(SEED.n||'أذكار عائلتنا').slice(0,40),start:iso(today()),own:''},members:SEED.m.slice(0,40).map(function(n,i){return{id:'s'+i+b0,name:String(n).slice(0,24),i:i,k:'',h:''}})};SEED=null;
      var ow=S.members[oi];if(ow){OWN=ow.id;S.info.own=OWN;ow.h='1';me=OWN;ls('ad_me',me);home=OWN;ls('ad_home',home);mine=[OWN];ls('ad_mine',JSON.stringify(mine))}
      cache();pushAll();render()}
    else if(S.members.length)pushAll();return}
  for(var id in m){var x=m[id];if(x&&x.name)ms.push({id:id,name:String(x.name),i:+x.i||0,k:x.k||'',h:x.h?'1':'',x:x.x?'1':''})}
  ms.sort(function(a,b){return a.i-b.i});
  S={info:{name:(r.info&&r.info.name)||(linked?'أذكار عائلتنا':''),start:(r.info&&r.info.start)||iso(today()),own:OWN},members:ms};
  RQ=(linked?R[3]:r.rq)||{};
  var d=r.done||{},o={};for(var a in d){o[a]={};for(var b in d[a])o[a][b]=+d[a][b]||0}
  for(var k in OB){var e=OB[k],pp=e.p.split('/');if(e.c!==code)continue;
    if(pp[1]==='ad'&&pp[2]==='done'&&pp.length===5){o[pp[3]]=o[pp[3]]||{};o[pp[3]][pp[4]]=e.o?((o[pp[3]][pp[4]]||0)|e.b):(+e.b||0)}
    else if(e.m==='DELETE'&&pp[pp.length-2]==='rq')delete RQ[pp[pp.length-1]]}
  DONE=o;tmMerge(r.tm);cache();if(view==='sess'&&me&&!welcome&&code&&gate()==='open')return;render()}).catch(function(){})}
function pushAll(){if(linked)return;var m={};S.members.forEach(function(x,i){m[x.id]={name:x.name,i:i,k:x.k||'',h:x.h||'',x:x.x||''}});obq('/ad','PATCH',{info:{name:S.info.name,start:S.info.start,own:S.info.own||OWN||''},members:m})}
function putMember(x){if(linked){obq('/members/'+x.id,'PATCH',{k:x.k||'',h:x.h||''});return}obq('/ad/members/'+x.id,'PUT',{name:x.name,i:S.members.indexOf(x),k:x.k||'',h:x.h||'',x:x.x||''})}
function delMember(id){if(linked)return;obq('/ad/members/'+id,'DELETE')}
function markDone(bit){if(!me)return;var d=dayIso(0),cur=(DONE[me]&&DONE[me][d])||0,v=cur|(1<<bit);if(v===cur)return;
  (DONE[me]=DONE[me]||{})[d]=v;cache();
  obq('/ad/done/'+me+'/'+d,'PUT',v,1)}
setInterval(function(){if(!document.hidden)pull()},30000);

/* ---------- push reminders ---------- */
function pushOK(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function b64u(s){var p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/')),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function hkey(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 's'+h.toString(36)+s.length.toString(36)}
function subUrl(k,tail){return DB+'/k/'+code+'/ad/subs/'+k+(tail||'')+'.json'}
function enableNotif(){
  if(!pushOK()||nBusy)return;nBusy=true;nErr='';render();
  Notification.requestPermission().then(function(p){if(p!=='granted')throw new Error('لم تُمنح إذن التنبيهات.');return navigator.serviceWorker.ready})
  .then(function(reg){return reg.pushManager.getSubscription().then(function(x){return x||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)})})})
  .then(function(sub){var j=sub.toJSON(),k=hkey(j.endpoint);
    return fetch(subUrl(k),{method:'PUT',body:JSON.stringify({e:j.endpoint,k:j.keys,m:me||'',t:Date.now()})}).then(function(r){if(!r.ok)throw new Error('تعذّر الحفظ، تحقق من الاتصال.');ls('ad_sub',k);nOn=true;fetch(DB+'/pidx/'+code+'.json',{method:'PUT',body:'true'}).catch(function(){})})})
  .catch(function(e){nErr=(e&&e.message&&/[\u0600-\u06FF]/.test(e.message))?e.message:'تعذّر تفعيل التذكير على هذا الهاتف.'}).then(function(){nBusy=false;render()})}
function syncSubMember(){var k=ls('ad_sub');if(k&&code&&DB)fetch(subUrl(k,'/m'),{method:'PUT',body:JSON.stringify(me||'')}).catch(function(){})}
function vNotif(){
  if(!pushOK()||!code)return '';
  if(nOn)return '<p class="sub nok">🔔 التذكير مُفعَّل على هذا الهاتف</p>';
  return '<section class="card stack ntf"><h2 class="ctitle">🔔 ذكّرني بأذكاري</h2><p class="sub">ننبّهك بأذكار الصباح والمساء والنوم إن لم تُتمّها، فلا تفوتك ولا تنقطع سلسلتك.</p>'+
    (nErr?'<p class="err" role="alert">'+esc(nErr)+'</p>':'')+'<button class="btn" data-act="notif"'+(nBusy?' disabled':'')+'>'+(nBusy?'جارٍ التفعيل…':'فعّل التذكير')+'</button>'+
    '<p class="sub">على الآيفون: ثبّت التطبيق على الشاشة الرئيسية أولاً من زر المشاركة.</p></section>'}
/* ---------- derived ---------- */
function dget(id,o){return (DONE[id]&&DONE[id][dayIso(o)])||0}
function dayOk(id,o){var v=dget(id,o);return (v&3)===3}
function streak(id){var n=0,o=dayOk(id,0)?0:1;for(;o<400&&dayOk(id,o);o++)n++;return n}
function stLevel(n){var l=0;STL.forEach(function(x,i){if(n>=x)l=i+1});return l}
var MSL=[[10,'🌱','بداية طيبة'],[30,'🌿','ثبات'],[100,'🌳','مئة ذِكر'],[300,'🌙','ثلاثمئة'],[1000,'🏅','ألف ذِكر']],PDL=[[1,'🕌','يوم كامل للصلوات'],[7,'🕋','أسبوع كامل'],[30,'🌟','شهر كامل']];
function totSess(id){var n=0,o=DONE[id]||{};for(var k in o)n+=bits(o[k]&7);return n}
function prayDays(id){var n=0,o=DONE[id]||{};for(var k in o)if(((o[k]>>3)&31)===31)n++;return n}
function lvl(L,n){var l=0;L.forEach(function(x,i){if(n>=x[0])l=i+1});return l}
function famAllDone(){return vis().length>1&&vis().every(function(m){return (dget(m.id,0)&3)===3})}
function bdState(id){return {st:stLevel(streak(id)),ms:lvl(MSL,totSess(id)),pd:lvl(PDL,prayDays(id))}}
function vBadges(){
  var m=mem(me);if(!m)return '';
  var st=streak(me),sl=stLevel(st),n=totSess(me),ml=lvl(MSL,n),pd=prayDays(me),pl=lvl(PDL,pd);
  var stars=STL.map(function(x,i){return '<li class="'+(i<sl?'on':'')+'"><b>⭐</b><small class="num">'+x+' '+daysWord(x)+'</small></li>'}).join('');
  var ms=MSL.map(function(x,i){return '<li class="'+(i<ml?'on':'')+'"><b>'+x[1]+'</b><small>'+x[2]+'</small></li>'}).join('');
  var ps=PDL.map(function(x,i){return '<li class="'+(i<pl?'on':'')+'"><b>'+x[1]+'</b><small>'+x[2]+'</small></li>'}).join('');
  var nx=MSL[ml];
  return '<section class="card bdg">'+(famAllDone()?'<p class="famok">🌟 العائلة كلها أتمّت أذكار اليوم، بارك الله فيكم</p>':'')+
    '<h2 class="ctitle">علاماتي</h2>'+
    '<h3>المداومة</h3><ul class="bl">'+stars+'</ul>'+
    '<h3>مراحل الذكر <small class="num">'+n+' جلسة</small></h3><ul class="bl bl5">'+ms+'</ul>'+(nx?'<p class="bt">بقي <b class="num">'+(nx[0]-n)+'</b> جلسة للعلامة التالية</p>':'')+
    '<h3>أذكار الصلوات <small class="num">'+pd+' يوماً</small></h3><ul class="bl">'+ps+'</ul>'+
    '<p class="bq">«أحبُّ الأعمال إلى الله أدومُها وإن قلّ» <small>متفق عليه</small></p></section>';
}
function weekStart(){var d=today(),w=(d.getDay()+1)%7;d.setDate(d.getDate()-w);return d}
function weekCount(id){var ws=weekStart(),n=0,d=new Date(ws);while(d<=today()){var v=(DONE[id]&&DONE[id][iso(d)])||0;n+=bits(v&7);d.setDate(d.getDate()+1)}return n}
function vis(){return S.members.filter(function(m){return !m.x})}
function famGoal(){var L=vis(),t=L.length*7*3,n=0;L.forEach(function(m){n+=weekCount(m.id)});return [n,t]}
function daysWord(n){return n===1?'يوم':n===2?'يومان':n<=10?'أيام':'يوماً'}

/* ---------- PIN / phone owner ---------- */
function setHome(id){if(!home){home=id;ls('ad_home',id)}if(mine.indexOf(id)<0){mine.push(id);ls('ad_mine',JSON.stringify(mine))}}
function pinHash(id,pin){var t=code+':'+id+':'+pin;
  if(window.crypto&&crypto.subtle&&window.TextEncoder)return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b).slice(0,12),function(x){return(x<16?'0':'')+x.toString(16)}).join('')});
  var h=5381;for(var i=0;i<t.length;i++)h=((h*33)^t.charCodeAt(i))>>>0;return Promise.resolve('d'+h.toString(16))}
function gate(){var m=mem(me);if(!(code&&m))return 'open';
  if(home&&!mem(home)){home='';ls('ad_home',null)}
  if(pinChange)return 'set';
  if(OWN&&me===OWN&&(!m.k||!home||mine.indexOf(me)>=0)){setHome(me);if(!m.h){m.h='1';putMember(m)}return 'open'}
  if(me===home){if(!m.h){m.h='1';putMember(m)}return 'open'}
  if(m.k)return unlocked===me?'open':'enter';
  if(m.h)return 'blocked';
  if(!home){setHome(me);m.h='1';putMember(m);return 'open'}
  return unlocked===me?'open':'set'}
function vLock(){
  var m=mem(me),g=gate(),set=g==='set',dots='';
  if(g==='blocked')return '<div class="lock"><div class="lk-in"><img class="appic" src="icon-192.png" alt=""><p class="lk-hi">اسم <b>'+esc(m.name)+'</b> سبق اختياره من هاتف آخر</p><h2>لم يُنشأ رمزه بعد</h2><p class="lk-sub">إن كان هذا هاتفك أنت يا '+esc(m.name)+'، فاختر رمزاً سرياً من 4 أرقام ليبقى اسمك محفوظاً لك وحدك. وإن كنت غيره فاختر اسمك.</p><button class="gbtn" data-act="claim">هذا هاتفي: اختر رمزي السري</button><button class="gbtn" data-act="me" data-v="">اختر اسماً آخر</button></div></div>';
  for(var i=0;i<4;i++)dots+='<i class="'+(i<pinBuf.length?'on':'')+'"></i>';
  var keys=[1,2,3,4,5,6,7,8,9,'',0,'del'].map(function(k){return k===''?'<span></span>':'<button class="pk" data-act="pk" data-v="'+k+'"'+(k==='del'?' aria-label="امسح"':'')+'>'+(k==='del'?'⌫':k)+'</button>'}).join('');
  var wait=pinWait>Date.now();
  return '<div class="lock"><div class="lk-in"><img class="appic" src="icon-192.png" alt=""><p class="lk-hi">السلام عليكم يا <b>'+esc(m.name)+'</b></p>'+
    '<h2>'+(set?(pinFirst?'أعد كتابة الرمز للتأكيد':(pinChange?'اختر رمزك الجديد':'اختر رمزك السري')):'اكتب رمزك السري')+'</h2>'+
    '<p class="lk-sub">'+(set?'تكتبه فقط حين تذكر من هاتف غير هاتفك':'هذا ليس هاتفك، فاكتب رمزك لتُحسب أذكارك باسمك')+'</p>'+
    '<div class="lk-dots'+(pinErr?' bad':'')+'">'+dots+'</div><p class="lk-err" role="alert">'+esc(wait?'انتظر قليلاً ثم حاول من جديد':pinErr)+'</p>'+
    '<div class="lk-pad">'+keys+'</div>'+
    (pinChange?'<button class="lnk lk-sw" data-act="pinx">إلغاء</button>':'<button class="lnk lk-sw" data-act="me" data-v="">لستُ '+esc(m.name)+'؟ اختر اسمك</button>')+
    (!set?(mine.indexOf(m.id)>=0?'<button class="lnk lk-fg" data-act="pinchg">نسيتُ رمزي، أختار رمزاً جديداً</button>':'<p class="lk-fg">نسيتَ رمزك؟ غيّره من هاتفك أنت: «إدارة العائلة» ← «🔑 رمزي السري».</p>'):'')+
    '</div></div>';
}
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
      pinHash(id,p).then(function(h){m.k=h;m.h='1';unlocked=id;pinFirst='';pinBuf='';pinChange=false;if(mine.indexOf(id)<0){mine.push(id);ls('ad_mine',JSON.stringify(mine))}putMember(m);cache();render()});return}
    pinHash(id,p).then(function(h){
      if(h===m.k){unlocked=id;pinFails=0;pinBuf='';render()}
      else{pinFails++;pinBuf='';pinErr='الرمز غير صحيح';if(pinFails>=5){pinFails=0;pinWait=Date.now()+30000;setTimeout(render,30100)}render()}})},120);
}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){hidAt=Date.now();return}
  pull();
  if(hidAt&&Date.now()-hidAt>10*60000&&unlocked){unlocked=null;pinBuf='';render()}
});

/* ---------- views ---------- */
function hdr(){return '<header class="top"><div class="brand"><img class="appic" src="icon-192.png" alt=""><div><h1>أذكار العائلة</h1><p>'+esc(S.info.name)+'</p></div></div>'+
  '<button class="ib fsb" data-act="big" aria-label="حجم الخط: المستوى '+(FL+1)+' من 4. اضغط للتغيير"><b>أ</b><span class="fsd">'+[0,1,2,3].map(function(i){return '<i'+(i<=FL?' class="on"':'')+'></i>'}).join('')+'</span></button></header>'+
  '<p class="offl" role="status"'+(navigator.onLine===false?'':' hidden')+'>📴 أنت دون اتصال. الأذكار تعمل كاملة، وسيصل تقدّمك لعائلتك عند عودة الاتصال.</p>'+
  '<p class="tnf"><span class="ab">﴿</span><span class="aw">أَلَا بِذِكْرِ اِ۬للَّهِ تَطْمَئِنُّ اُ۬لْقُلُوبُۖ</span><span class="ab">﴾</span></p>'}
function doJoin(c,u,hh){JW=null;switchCode(c);if(u){ls('ad_me',u);if(hh&&!ls('ad_home')){ls('ad_home',u);var mm=jget('ad_mine',[]);if(mm.indexOf(u)<0){mm.push(u);ls('ad_mine',JSON.stringify(mm))}}}
  me=ls('ad_me')||null;home=ls('ad_home')||'';mine=jget('ad_mine',[]);unlocked=null;linked=false;OWN='';RQ={};
  S={info:{name:'',start:iso(today())},members:[]};DONE={};view='home';welcome=true;render();window.scrollTo(0,0);pull()}
function checkJoin(){if(!JW)return;var j=JW,b=DB+'/k/'+j.c;j.k='chk';render();
  Promise.all([fetch(b+'/ad/info.json',{cache:'no-store'}),fetch(b+'/members.json?shallow=true',{cache:'no-store'})]).then(function(R){if(!R[0].ok||!R[1].ok)throw 0;return Promise.all([R[0].json(),R[1].json()])}).then(function(R){
    if(JW!==j)return;
    if(R[0]&&R[0].name!=null){doJoin(j.c,j.u,j.hh);return}
    j.k=R[1]?'kh':'none';render()}).catch(function(){if(JW===j){j.k='net';render()}})}
function vJoinWarn(){var j=JW,back=code?'العودة إلى مجموعتي':'رجوع',h='<div class="wrap">'+hdr()+'<section class="card stack jw">';
  if(j.k==='chk')return h+'<p class="sub" role="status">جارٍ التحقق من الرابط…</p></section></div>';
  if(j.k==='kh')h+='<h2 class="ctitle">⚠️ هذا رابط «ختمة العائلة»</h2><p>الرابط أو الرمز الذي أدخلته خاص بالختمة، وليس بمجموعة أذكار. لو أكملت به ستكون في مجموعة أذكار فارغة، ولن ترى أهلك ولن يروا تقدّمك.</p>'+
    '<p class="sub">اطلب رابط «أذكار العائلة» من أحد أهلك: يجده في «⚙️ إدارة العائلة» ← «🔗 رابط دعوة العائلة». أو ابحث في واتساب عن رسالة فيها <span dir="ltr">tiloucloud.github.io/adhkar</span>.</p>'+
    '<button class="btn" data-act="jback">'+back+'</button>'+(j.c?'<button class="lnk" data-act="jgo">ليس لعائلتي مجموعة أذكار، أكمل بأسماء الختمة</button>':'');
  else if(j.k==='none')h+='<h2 class="ctitle">⚠️ لم نجد مجموعة بهذا الرمز</h2><p class="sub">تأكد أنك نسخت الرابط كاملاً من رسالة واتساب، فالرمز دقيق في الحروف الكبيرة والصغيرة.</p><button class="btn" data-act="jback">'+back+'</button>';
  else h+='<h2 class="ctitle">تعذّر التحقق من الرابط</h2><p class="sub">تحقق من الاتصال بالإنترنت ثم حاول مرة أخرى.</p><button class="btn" data-act="jretry">حاول مرة أخرى</button><button class="lnk" data-act="jback">'+back+'</button>';
  return h+'</section></div>'}
function vJoin(){
  return '<div class="wrap">'+hdr().replace('<p></p>','<p>للعائلة</p>')+'<section class="card stack"><h2 class="ctitle">انضم إلى عائلتك</h2><p class="sub">إن أرسل لك أحد أهلك رابط «أذكار العائلة» أو رمزها، فالصقه هنا. تجده في رسالة واتساب التي فيها <span dir="ltr">tiloucloud.github.io/adhkar</span>.</p>'+
    '<form class="form" data-form="join"><input id="joinIn" dir="ltr" autocomplete="off" placeholder="الرابط أو الرمز" aria-label="رابط العائلة أو رمزها"><button class="btn" type="submit">انضم</button></form><p class="sub" id="joinErr"></p></section>'+
    '<section class="card stack"><h2 class="ctitle">أو أنشئ مجموعة جديدة</h2><p class="sub warn">⚠️ إن كانت لعائلتك مجموعة من قبل، فلا تنشئ مجموعة جديدة؛ انضم إليها برابطها في الأعلى.</p><p class="sub">أنشئ مجموعة لعائلتك، ثم أرسل رابطها لأهلك، فيذكر كلٌّ منكم أذكاره، وتتنافسون في المداومة.</p>'+
    '<form class="stack" data-form="create"><label>اسمك<input id="cMe" maxlength="24" required autocomplete="off" placeholder="مثلاً: أبو محمد"></label>'+
    '<label>اسم المجموعة<input id="cName" maxlength="40" value="أذكار عائلتنا" required></label><button class="btn" type="submit">أنشئ المجموعة</button></form></section>'+'</div>';
}
function vWelcome(){
  var m=mem(me),g=famGoal(),pct=g[1]?Math.min(100,Math.round(g[0]/g[1]*100)):0;
  return '<div class="wel"><div class="wel-in"><div class="wel-top"><img class="wel-ic" src="icon-512.png" alt=""><h1>أذكار العائلة</h1><p>'+esc(S.info.name)+'</p>'+
    '<p class="tnf"><span class="ab">﴿</span><span class="aw">فَاذْكُرُونِےٓ أَذْكُرْكُمْ</span><span class="ab">﴾</span></p></div>'+
    '<div class="wel-msg">'+(m?'السلام عليكم يا '+esc(m.name)+'.\n':'السلام عليكم، أحبتي وعائلتي الكريمة والمباركة.\n')+
    'قال رسول الله ﷺ: «مَثَلُ الذي يذكر ربَّه والذي لا يذكر ربَّه مَثَلُ الحيِّ والميِّت» (رواه البخاري).\n\nهدف العائلة هذا الأسبوع: '+g[0]+' من '+g[1]+' ('+pct+'%)</div>'+
    '<div class="wvids"><button class="wvid" data-act="vid" data-v="ad-why"><img src="ad-why.jpg" alt=""><span><b>▶ لماذا الأذكار؟</b><small>50 ثانية</small></span></button>'+
    '<button class="wvid" data-act="vid" data-v="ad-how"><img src="ad-how.jpg" alt=""><span><b>▶ كيف نستعمله؟</b><small>68 ثانية</small></span></button></div>'+
    '<button class="gbtn wel-go" data-act="enter">'+(m?'ادخل يا '+esc(m.name):'ادخل')+'</button></div></div>';
}
function chips(){return S.members.map(function(m){return '<button class="chip" data-act="me" data-v="'+m.id+'">'+esc(m.name)+'</button>'}).join('')}
function tile(k,bit,m){var d=(dget(m.id,0)>>bit)&1,s=SES[k];
  return '<button class="tile'+(d?' done':'')+'" data-act="sess" data-v="'+k+'"><span class="ti">'+(d?'✓':s.i)+'</span><b>'+s.t+'</b><small>'+(d?'تقبّل الله':s.w)+'</small></button>'}
/* sunnah fasting reminder: Monday, Thursday and the white days (13-15 of the Hijri month, Umm al-Qura calendar) */
var HJF=null;try{HJF=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric'})}catch(e){}
function hijri(d){if(!HJF)return null;try{var p=HJF.formatToParts(d),o={};p.forEach(function(x){if(x.type==='day')o.d=+x.value;if(x.type==='month')o.m=+x.value});return o.d&&o.m?o:null}catch(e){return null}}
var WDN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function fastDay(off){var d=today();d.setDate(d.getDate()+off);var h=hijri(d),w=d.getDay(),r={wd:w,mt:w===1||w===4,wh:false,hd:h?h.d:0};
  if(h){if(h.m===9||(h.m===10&&h.d===1)||(h.m===12&&h.d>=10&&h.d<=13))return null;r.wh=h.d>=13&&h.d<=15}
  return r.mt||r.wh?r:null}
var fstOpen=false;
function vFast(){var H=new Date().getHours(),D=fastDay(0),T=fastDay(1),x,when;
  if(H>=16&&T){x=T;when='غداً'}else if(D){x=D;when='اليوم'}else if(H>=12&&T){x=T;when='غداً'}else return '';
  var key=dayIso(when==='غداً'?-1:0);if(ls('ad_fastx')===key)return '';
  var what=x.mt&&x.wh?WDN[x.wd]+' ومن الأيام البيض':x.wh?'من الأيام البيض ('+x.hd+')':WDN[x.wd];
  var tip=when==='غداً'?'لا تنسَ النيّة والسحور':'تقبّل الله صيامك';
  var hd=x.wh?'«صيامُ ثلاثةِ أيّامٍ من كلّ شهرٍ صيامُ الدهرِ كلِّه» متفق عليه':'«تُعرَضُ الأعمالُ يومَ الاثنينِ والخميسِ، فأُحبُّ أن يُعرَضَ عملي وأنا صائم» رواه الترمذي';
  return '<div class="fst'+(fstOpen?' open':'')+'" data-act="fsto" role="note"><span class="fmo" aria-hidden="true">🌙</span><span class="ftx"><b>'+when+' '+what+'</b> · صيام سنّة، '+tip+'<span class="fhd">'+hd+'</span></span><button class="fx" data-act="fstx" data-v="'+key+'" aria-label="إخفاء التذكير">✕</button></div>'}
function vHome(){
  var m=mem(me);
  if(!m)return '<section class="card stack"><h2 class="ctitle">من أنت؟</h2><p class="sub">'+(S.members.length?'اختر اسمك مرة واحدة، ويتذكرك هاتفك بعدها.':'أضف أفراد العائلة من «إدارة العائلة» في الأسفل.')+'</p><div class="chips">'+chips()+'</div></section>'+vFamily();
  var v=dget(me,0),st=streak(me),sl=stLevel(st),nx=STL[sl];
  var pr='';for(var i=0;i<5;i++)pr+='<button class="prb'+((v>>(3+i))&1?' on':'')+'" data-act="sess" data-v="p" data-p="'+i+'"><span>'+((v>>(3+i))&1?'✓':'')+'</span>'+PRN[i]+'</button>';
  var stars=STL.map(function(x,i){return '<i class="'+(i<sl?'on':'')+'" title="'+x+' '+daysWord(x)+'">⭐</i>'}).join('');
  return '<section class="hero"><div class="hi"><span>السلام عليكم يا <b>'+esc(m.name)+'</b></span><button class="lnk" data-act="me" data-v="">لستُ '+esc(m.name)+'؟</button></div>'+
    '<div class="tiles">'+tile('m',0,m)+tile('e',1,m)+tile('s',2,m)+'</div>'+
    '<p class="hl">أذكار بعد الصلاة</p><div class="pr-row">'+pr+'</div>'+
    '<div class="strk"><span class="stars">'+stars+'</span><span>'+(st?'داومتَ على أذكار الصباح والمساء '+st+' '+daysWord(st)+(nx?'، بقي '+(nx-st)+' للنجمة التالية':''):'أتمّ أذكار الصباح والمساء اليوم لتبدأ سلسلة المداومة')+'</span></div>'+(!linked&&DB&&!canManage()?'<button class="lnk hfix" data-act="fixgo">✍️ قلتَ أذكارك ولم تُسجَّل؟ اطلب التصحيح</button>':'')+'</section>'+
    vBadges()+vTime()+vGoal()+vRace()+vNotif()+vFamily();
}
function vTime(){var h=tmHist(),td=h[dayIso(0)]||{},tot=0,days=0,per={},cnt={};
  for(var o=0;o<7;o++){var d=h[dayIso(o)];if(!d)continue;var s=0;for(var k in d){s+=d[k];var g=k.charAt(0);per[g]=(per[g]||0)+d[k];cnt[g]=(cnt[g]||0)+1}if(s){tot+=s;days++}}
  if(!days)return '';var today=0;for(var k2 in td)today+=td[k2];
  var nm={m:'أذكار الصباح',e:'أذكار المساء',s:'أذكار النوم',p:'أذكار الصلاة (للصلاة الواحدة)'},rows='';
  ['m','e','s','p'].forEach(function(g){if(cnt[g])rows+='<div class="trow"><span>'+nm[g]+'</span><b>≈ '+tmWords(per[g]/cnt[g]*1000)+'</b></div>'});
  return '<section class="card tcard stack"><h2 class="ctitle">⏱ وقتك مع الأذكار</h2>'+
    '<p>اليوم: <span class="tbig num">'+(today?aFmt(today):'0:00')+'</span></p>'+
    '<p class="sub">متوسط الأيام السبعة الأخيرة: '+tmWords(tot/days*1000)+' في اليوم</p>'+rows+
    '<p class="sub">دقائق معدودة تُحصّن بها يومك، فاجعل لها وقتاً ثابتاً كل يوم 🤍</p></section>'}
function vGoal(){var g=famGoal(),pct=g[1]?Math.min(100,Math.round(g[0]/g[1]*100)):0,ok=g[1]&&g[0]>=g[1];
  return '<section class="card goal"><h2 class="ctitle">هدف العائلة هذا الأسبوع</h2><div class="gbar"><i style="width:'+pct+'%"></i></div>'+
    '<p class="gt"><b class="num">'+g[0]+'</b> من <span class="num">'+g[1]+'</span> ذِكراً (صباح ومساء ونوم لكل فرد) · <b>'+pct+'%</b></p>'+
    (ok?'<p class="famok">🌟 بلغت العائلة هدف الأسبوع، بارك الله فيكم</p>':'<p class="sub">يبدأ الأسبوع يوم السبت. كل ذِكر يُتمّه أيّ فرد يقرّب العائلة من الهدف.</p>')+'</section>'}
function vEdit(m){
  var rows='';
  for(var o=0;o<14;o++){var d=dayIso(o),v=(DONE[m.id]&&DONE[m.id][d])||0,dt=new Date();dt.setDate(dt.getDate()-o);
    var lab=o===0?'اليوم':o===1?'أمس':dt.toLocaleDateString('ar',{weekday:'short',day:'numeric',month:'numeric'});
    var ch=['ص','م','ن'].map(function(l,b){return '<i class="'+((v>>b)&1?'on':'')+'" data-act="dtog" data-v="'+m.id+'|'+d+'|'+b+'">'+l+'</i>'}).join('')+'<em></em>'+PRN.map(function(l,b){return '<i class="pr '+((v>>(b+3))&1?'on':'')+'" data-act="dtog" data-v="'+m.id+'|'+d+'|'+(b+3)+'">'+['فج','ظه','عص','مغ','عش'][b]+'</i>'}).join('');
    rows+='<div class="dr"><span class="dl">'+lab+'</span><span class="dc">'+ch+'</span></div>'}
  return '<div class="ed"><form class="form" data-form="ren" data-id="'+m.id+'"><input id="renN" maxlength="24" value="'+esc(m.name)+'" autocomplete="off"><button class="btn" type="submit">حفظ الاسم</button></form>'+
    '<p class="sub">أيام '+esc(m.name)+' (آخر 14 يوماً): اضغط الحرف ليُسجَّل أو يُلغى. ص صباح · م مساء · ن نوم، ثم الصلوات: فج ظه عص مغ عش.</p>'+rows+'</div>'}
function vRace(){
  var adm=canManage(),list=(adm?S.members:vis()).slice().sort(function(a,b){return streak(b.id)-streak(a.id)||weekCount(b.id)-weekCount(a.id)});
  if(!list.length)return '';
  var wd=Math.round((today()-weekStart())/864e5)+1,wmax=Math.max(3,wd*3),PAL=['#e07a5f','#3d8bfd','#2a9d8f','#b5179e','#f4a261','#6a4c93','#43aa8b','#ef476f','#118ab2','#8d6e63'];
  function col(m){var h=0;for(var q=0;q<m.name.length;q++)h=(h*31+m.name.charCodeAt(q))>>>0;return PAL[h%PAL.length]}
  function av(m,cls){return '<span class="rav '+(cls||'')+'" style="--ac:'+col(m)+'">'+esc(Array.from(m.name.trim())[0]||'؟')+'</span>'}
  function today3(m){var v=dget(m.id,0);return '<span class="rtd">'+['ص','م','ن'].map(function(l,j){return '<i class="'+((v>>j)&1?'on':'')+'" title="'+['الصباح','المساء','النوم'][j]+'">'+((v>>j)&1?'✓':l)+'</i>'}).join('')+'</span>'}
  function stl(st){return st?'<b class="rfl">🔥 <span class="num">'+st+'</span></b><small>'+daysWord(st)+'</small>':'<b class="rfl off">—</b><small>ابدأ اليوم</small>'}
  function ctl(m){return adm?'<div class="ctl"><button data-act="redit" data-v="'+m.id+'">'+(editId===m.id?'✕ أغلق':'✏️ تعديل')+'</button>'+((m.k||m.h)&&m.id!==OWN?'<button data-act="rpin" data-v="'+m.id+'">🔑 صفّر الرمز</button>':'')+'</div>':''}
  function tag(m){return (m.id===me?' <small class="you">أنت</small>':'')+(m.x?' <small>(مخفي)</small>':'')}
  var top=list.length>=3?list.slice(0,3):[],rest=list.slice(top.length),h='';
  var myI=-1;list.forEach(function(m,i){if(m.id===me)myI=i});
  if(myI>0){var gap=streak(list[myI-1].id)-streak(me);h+='<p class="rme">'+(myI<3?'أنت في المركز <b class="num">'+(myI+1)+'</b> 🌟':'أنت في المركز <b class="num">'+(myI+1)+'</b>')+(gap>0?'<br>داوِم '+(gap===1?'يوماً واحداً':gap===2?'يومين':'<span class="num">'+gap+'</span> '+daysWord(gap))+' لتلحق بـ'+esc(list[myI-1].name)+' 💪':'<br>أنت و'+esc(list[myI-1].name)+' متساويان، فأتمّ أذكارك اليوم وتقدّم 💪')+'</p>'}
  else if(myI===0&&list.length>1)h+='<p class="rme">👑 أنت في الصدارة، ثبّتك الله على المداومة</p>';
  if(top.length){var ord=[1,0,2];
    h+='<div class="pod">'+ord.map(function(k){var m=top[k],st=streak(m.id);
      return '<div class="pc p'+(k+1)+(m.id===me?' me':'')+(m.x?' hid':'')+'">'+(k===0?'<span class="crown" aria-hidden="true">👑</span>':'')+av(m,'big')+
        '<b class="pnm">'+esc(m.name)+tag(m)+'</b><span class="pst">'+stl(st)+'</span>'+today3(m)+
        '<div class="pb"><span class="num">'+(k+1)+'</span></div>'+ctl(m)+'</div>'}).join('')+'</div>';
    top.forEach(function(m){if(adm&&editId===m.id)h+='<div class="red">'+vEdit(m)+'</div>'})}
  h+='<div class="rl">'+rest.map(function(m,ix){var i=ix+top.length,st=streak(m.id),wc=weekCount(m.id),pct=Math.min(100,Math.round(wc/wmax*100));
    return '<div class="row'+(m.id===me?' me':'')+(m.x?' hid':'')+'"><span class="rk num">'+(i+1)+'</span>'+av(m)+'<div class="who"><b>'+esc(m.name)+tag(m)+'</b>'+today3(m)+
      '<span class="wk"><i style="width:'+pct+'%"></i></span></div><span class="rs">'+stl(st)+'</span>'+ctl(m)+'</div>'+(adm&&editId===m.id?vEdit(m):'')}).join('')+'</div>';
  return '<section class="card race"><div class="rh"><h2 class="ctitle">🏆 سباق المداومة</h2><span class="rsub">هذا الأسبوع: <b class="num">'+list.reduce(function(s,m){return s+weekCount(m.id)},0)+'</b> ذِكراً للعائلة</span></div>'+h+
    '<p class="sub">🔥 أيام متتالية أتمّ فيها الفرد أذكار الصباح والمساء · ✓ ما أتمّه اليوم (ص الصباح، م المساء، ن النوم) · الشريط: أذكار هذا الأسبوع</p></section>'}
function canManage(){return !linked&&(!OWN||(me===OWN&&(me===home||unlocked===me)))}
function rqList(){return Object.keys(RQ||{}).map(function(k){var x=RQ[k]||{};x.id=k;return x}).sort(function(a,b){return (a.at||0)-(b.at||0)})}
function vReqs(){var L=rqList();if(!L.length)return '<p class="sub">لا طلبات جديدة.</p>';
  return '<div class="rqs">'+L.map(function(x){var fx=x.t==='fix'&&x.d&&x.b;
    return '<div class="rq"><p><b>'+(fx?'✍️ تصحيح أذكار':esc(RQK[x.t]||'طلب'))+'</b> · '+esc(x.n||'')+(fx?'<br>'+esc(isoLab(String(x.d)))+'<span class="fxs">'+fxNames(+x.b).map(function(n){return '<i>'+n+'</i>'}).join('')+'</span>':'')+(x.x?'<br>'+esc(x.x):'')+'</p><div class="rqa">'+
      (x.t==='add'?'<button class="btn" data-act="rqadd" data-v="'+x.id+'">أضِف</button>':'')+(fx?'<button class="btn" data-act="rqfix" data-v="'+x.id+'">✓ صحّح</button>':'')+
      '<button class="lnk" data-act="rqdone" data-v="'+x.id+'">'+(x.t==='add'||fx?(fx?'رفض':'تجاهل'):'تمّ')+'</button></div></div>'}).join('')+'</div>'}
var RQK={fix:'تصحيح أذكاري',add:'إضافة فرد',ren:'تعديل اسم',del:'حذف فرد'};
/* a member asks the owner to record adhkar they said but did not tick */
var FXN=['الصباح','المساء','النوم','الفجر','الظهر','العصر','المغرب','العشاء'],fxDay=0,fxBits=0;
function dayLab(o){if(o===0)return 'اليوم';if(o===1)return 'أمس';var d=today();d.setDate(d.getDate()-o);return d.toLocaleDateString('ar',{weekday:'long'})}
function isoLab(s){for(var o=0;o<15;o++)if(dayIso(o)===s)return dayLab(o)+(o>1?' '+s.slice(8)+'/'+s.slice(5,7):'');return s}
function fxNames(b){var a=[];for(var i=0;i<8;i++)if((b>>i)&1)a.push((i>2?'بعد ':'')+FXN[i]);return a}
function vFix(on){var cur=dget(me,fxDay),pend=rqList().filter(function(x){return x.t==='fix'&&x.m===me});
  return (pend.length?'<p class="fxw">⏳ لك '+(pend.length===1?'طلب تصحيح ينتظر':pend.length+' طلبات تصحيح تنتظر')+' موافقة '+esc(on)+'</p>':'')+
    '<p class="fxl">أيّ يوم؟</p><div class="fxd">'+[0,1,2,3,4,5,6].map(function(o){return '<button type="button" class="'+(fxDay===o?'on':'')+'" data-act="fxd" data-v="'+o+'">'+dayLab(o)+'</button>'}).join('')+'</div>'+
    '<p class="fxl">ما الأذكار التي قلتَها ولم تُسجَّل؟</p><div class="fxb">'+FXN.map(function(n,b){var done=(cur>>b)&1;return '<button type="button" class="'+((fxBits>>b)&1?'on':'')+'" data-act="fxb" data-v="'+b+'"'+(done?' disabled title="مسجّلة"':'')+'>'+(done?'✓ ':'')+(b>2?'بعد ':'')+n+'</button>'}).join('')+'</div>'+
    '<input id="rqText" maxlength="200" placeholder="ملاحظة (اختياري)" autocomplete="off">'}
var mlOpen=false,fbType='bug',fbBusy=false,fbErr='',fbSent=false;
function vFb(){if(!DB||!code)return '';
  var h='<div class="fsec"><h3 class="fh">📝 أرسل ملاحظة أو أبلغ عن خطأ</h3>';
  if(fbSent)return h+'<p class="sub nok">وصلت ملاحظتك، جزاك الله خيراً. ستُراجَع ويُعمل بها في التحديثات القادمة بإذن الله.</p><button class="btn ghost" data-act="fbagain">أرسل ملاحظة أخرى</button></div>';
  return h+'<div class="seg seg2">'+[['bug','خطأ أو مشكلة'],['idea','اقتراح أو تحسين']].map(function(x){return '<button type="button" class="'+(fbType===x[0]?'on':'')+'" data-act="fbt" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<textarea id="fbText" rows="4" maxlength="2000" aria-label="نص الملاحظة" placeholder="'+(fbType==='bug'?'صف ما حدث، وفي أي صفحة أو زر':'ما الذي تقترح إضافته أو تحسينه؟')+'"></textarea>'+
    (fbErr?'<p class="err" role="alert">'+esc(fbErr)+'</p>':'')+'<button class="btn" data-act="fbsend"'+(fbBusy?' disabled':'')+'>'+(fbBusy?'جارٍ الإرسال…':'أرسل الملاحظة')+'</button>'+
    '<p class="sub">تُرسَل ملاحظتك إلى مطوّر التطبيق مع اسمك ونوع هاتفك، ليسهل فهم المشكلة.</p></div>'}
function sendFb(){var el=document.getElementById('fbText'),t=((el&&el.value)||'').trim();
  if(t.length<3){fbErr='اكتب ملاحظتك أولاً.';sheet='fam';render();return}
  var m=mem(me),id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ver=(document.querySelector('script[src*="app.js"]')||{src:''}).src.split('v=')[1]||'';
  fbBusy=true;fbErr='';sheet='fam';render();var el2=document.getElementById('fbText');if(el2)el2.value=t;
  fetch(DB+'/k/'+code+'/ad/fb/'+id+'.json',{method:'PUT',body:JSON.stringify({t:fbType,x:t.slice(0,2000),m:me||'',n:m?m.name:'',at:Date.now(),v:ver,d:navigator.userAgent.slice(0,160)})})
    .then(function(r){if(!r.ok)throw 0;fbSent=true}).catch(function(){fbErr='تعذّر الإرسال، تحقق من الاتصال وحاول مرة أخرى.'})
    .then(function(){fbBusy=false;sheet='fam';render();if(!fbSent){var e3=document.getElementById('fbText');if(e3)e3.value=t}})}
function vFamily(){
  var m=mem(me),own=mem(OWN),on=own?own.name:'صاحب المجموعة';
  if(linked&&rqKind==='fix')rqKind='add';
  var mg=canManage()?'<form class="form" data-form="add"><input id="addN" maxlength="24" placeholder="اسم فرد جديد" autocomplete="off"><button class="btn" type="submit">أضف</button></form>':'';
  var rqs=canManage()?vReqs():
    (linked?'<p class="sub">أسماء العائلة هي نفسها في «ختمتنا العائلية»، ويديرها '+esc(on)+' وحده حفاظاً على القائمة.</p>':'<p class="sub">إضافة الأفراد وحذفهم وتعديل أسمائهم بيد '+esc(on)+' وحده حفاظاً على القائمة. أرسل طلبك وسيصله.</p>')+
    (DB?'<form class="stack" data-form="rq"><div class="seg'+(linked?'':' seg4')+'">'+(linked?['add','ren','del']:['fix','add','ren','del']).map(function(x){return '<button type="button" class="'+(rqKind===x?'on':'')+'" data-act="rqk" data-v="'+x+'">'+RQK[x]+'</button>'}).join('')+'</div>'+(rqKind==='fix'?vFix(on):'<input id="rqText" maxlength="200" placeholder="'+({add:'اسم الفرد الذي تريد إضافته',ren:'الاسم الحالي ← الاسم الصحيح',del:'اسم الفرد وسبب حذفه'})[rqKind]+'" autocomplete="off">')+'<button class="btn" type="submit">'+(rqKind==='fix'?'أرسل طلب التصحيح إلى ':'أرسل الطلب إلى ')+esc(on)+'</button>'+(rqMsg?'<p class="sub nok">'+esc(rqMsg)+'</p>':'')+'</form>':'');
  return '<details class="card fam"'+(sheet==='fam'?' open':'')+'><summary><h2 class="ctitle">⚙️ إدارة العائلة</h2></summary><div class="stack">'+
    '<button class="btn ghost" data-act="invite">🔗 رابط دعوة العائلة</button>'+
    (m&&(me===home||unlocked===me)?'<button class="btn ghost" data-act="pinchg">🔑 '+(m.k?'تغيير رمزي السري':'رمزي السري (للذكر من هاتف آخر)')+'</button>':'')+
    '<div class="mlw"><button type="button" class="mlt" data-act="mlt" aria-expanded="'+mlOpen+'"><span>👨‍👩‍👧‍👦 أفراد العائلة <small class="num">('+S.members.length+')</small></span><i>'+(mlOpen?'▴':'▾')+'</i></button>'+
    (mlOpen?'<div class="mlb">'+mg+'<ul class="ml">'+S.members.map(function(x){return '<li><span>'+esc(x.name)+(x.id===OWN?' <small>(صاحب المجموعة)</small>':'')+'</span>'+(canManage()?'<button class="lnk" data-act="del" data-v="'+x.id+'">حذف</button>':'')+'</li>'}).join('')+'</ul></div>':'')+'</div>'+
    '<div class="fsec"><h3 class="fh">📩 طلبات الأفراد</h3>'+rqs+'</div>'+vFb()+
    '<p class="sub">التطبيق مجاني وبلا إعلانات. <a href="privacy.html">الخصوصية</a></p></div></details>'}
function itemsFor(k,p){return AD[k].filter(function(it){return !it.only||(it.only==='fm'?(p===0||p===3):it.only==='f'?p===0:true)}).map(function(it){
  var n=it.n;if(it.n3==='fm'&&(p===0||p===3))n=3;return {t:it.t,q:it.q,qn:it.qn,f:it.f,n:n,info:it.info}})}
var THS=[['auto','تلقائي','#eef0f4','#141d2b'],['white','أبيض','#ffffff','#000000'],['cream','كريمي','#f6efd9','#2b2113'],['yellow','أصفر فاتح','#fff59d','#000000'],['dark','داكن','#121a27','#e6ebf2'],['black','أسود','#000000','#ffffff'],['ybk','أصفر على أسود','#000000','#ffe14d'],['blue','أزرق','#0b2a4a','#ffffff']];
/* round counter: the ring fills with every repetition */
var RC=2*Math.PI*29;
function ringHtml(c,n){var ok=c>=n,left=n-c;
  return '<span class="cb cr'+(ok?' ok':'')+'" role="img" aria-label="'+(ok?'تمّ':'بقي '+left+' من '+n)+'"><svg viewBox="0 0 70 70" aria-hidden="true"><circle class="rt" cx="35" cy="35" r="29"/><circle class="rp" cx="35" cy="35" r="29" stroke-dasharray="'+RC.toFixed(1)+'" stroke-dashoffset="'+(RC*(1-Math.min(c,n)/n)).toFixed(1)+'"/></svg>'+(ok?'<b>✓</b>':'<b class="num">'+left+'</b>')+'</span>'}
function ringSet(card,c,n){var cb=card&&card.querySelector('.cb'),p=cb&&cb.querySelector('.rp'),b=cb&&cb.querySelector('b');if(!cb)return;
  if(p)p.setAttribute('stroke-dashoffset',(RC*(1-Math.min(c,n)/n)).toFixed(1));if(b)b.textContent=n-c;cb.setAttribute('aria-label','بقي '+(n-c)+' من '+n);
  cb.classList.remove('bump');void cb.offsetWidth;cb.classList.add('bump')}
/* time spent: each tap adds the time since the previous action, capped so a pause or an open screen is not counted */
var LA=Date.now();
function tmKey(){return progKey()+'_t'}
function tmCap(it){return Math.max(20,aPer(it)*(it.n>1?3:2.5))*1000}
function addTime(i,it){var now=Date.now(),d=Math.min(Math.max(0,now-LA),tmCap(it)),t=jget(tmKey(),{});t[i]=(t[i]||0)+d;ls(tmKey(),JSON.stringify(t));LA=now;return t}
function tmSum(t){var s=0;for(var k in t)s+=t[k]||0;return s}
function tmWords(ms){var s=Math.max(1,Math.round(ms/1000)),m=Math.floor(s/60),r=s%60;return m?((m===1?'دقيقة':m===2?'دقيقتان':m+(m<=10?' دقائق':' دقيقة'))+(r?' و'+r+' ثانية':'')):s+' ثانية'}
/* the server keeps each member's times, so they come back after the cache is cleared or on a new phone */
function tmMerge(srv){if(!me||!srv||!srv[me])return;var s=srv[me],h=tmHist(),ch=false;
  for(var d in s){if(!/^\d{4}-\d\d-\d\d$/.test(d)||!s[d])continue;for(var k in s[d]){var v=+s[d][k]||0;if(v>0&&(!h[d]||!h[d][k])){h[d]=h[d]||{};h[d][k]=v;ch=true}}}
  if(ch)ls('ad_tmh_'+me,JSON.stringify(h))}
function tmHist(){return jget('ad_tmh_'+me,{})}
function tmSave(ms){if(!me)return;var h=tmHist(),d=dayIso(0),k=sess+(sess==='p'?pIdx:''),sec=Math.round(ms/1000);h[d]=h[d]||{};h[d][k]=sec;obq('/ad/tm/'+me+'/'+d+'/'+k,'PUT',sec);
  var keep={};for(var o=0;o<60;o++){var x=dayIso(o);if(h[x])keep[x]=h[x]}ls('ad_tmh_'+me,JSON.stringify(keep))}
function progKey(){return 'ad_pg_'+me+'_'+dayIso(0)+'_'+sess+(sess==='p'?pIdx:'')}
function vSession(){
  var its=itemsFor(sess,pIdx),pg=jget(progKey(),{}),done=0;
  its.forEach(function(it,i){if((pg[i]||0)>=it.n)done++});
  var s=SES[sess],title=s.t+(sess==='p'?' · '+PRN[pIdx]:'');
  var tmv=jget(tmKey(),{}),tsum=tmSum(tmv);
  var cards=its.map(function(it,i){var c=Math.min(pg[i]||0,it.n),left=it.n-c,ok=left<=0,ti=tmv[i]?'<span class="dtm">⏱ <span class="num">'+aFmt(tmv[i]/1000)+'</span></span>':'<span class="dtm"></span>';
    return '<div class="pgi"><article class="dk'+(ok?' ok':'')+'" id="dk'+i+'" data-act="tap" data-v="'+i+'">'+'<span class="fr" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><b class="ct"></b><b class="cb2"></b></span>'+
      (it.qn?'<p class="qn">'+esc(it.qn)+'</p>':'')+'<p class="dt">'+esc(it.t)+'</p>'+(it.q?'<p class="dq">﴿'+esc(it.q)+'﴾</p>':'')+
      (it.f?'<p class="df">'+esc(it.f)+'</p>':'')+
      autoUi(it,i,ok)+'<div class="dc"><span class="dn">'+(ok?'✓ تمّ':(it.n>1?'بقي <b class="num">'+left+'</b> من '+it.n:'مرة واحدة'))+ti+'</span>'+ringHtml(c,it.n)+'</div></article></div>'}).join('');
  var bar=thOpen?'<div class="thbar">'+THS.map(function(x){return '<button class="sw'+(TH===x[0]?' on':'')+'" data-act="th" data-v="'+x[0]+'" style="background:'+x[2]+';color:'+x[3]+'"><b>أ</b><small>'+x[1]+'</small></button>'}).join('')+'<button class="sw fz" data-act="big"><b>أ+</b><small>حجم الخط</small></button></div>':'';
  return '<div class="sv" data-th="'+TH+'"><header class="sh"><button class="ib" data-act="home" aria-label="رجوع">→</button><div><h1>'+title+'</h1><div class="sp"><i style="width:'+(its.length?done/its.length*100:0)+'%"></i></div></div><span class="num sc">'+done+'/'+its.length+'<small class="stm" id="stm">⏱ '+aFmt(tsum/1000)+'</small></span><button class="ib" data-act="thm" aria-label="الخلفية والخط">🎨</button></header>'+bar+
    '<p class="hint">اضغط على الذِّكر بعد كل مرة تقوله · اسحب يميناً أو يساراً للتنقل</p><div class="pgr" id="pgr">'+cards+'</div>'+
    '<footer class="pf"><button class="pn" data-act="pg" data-v="-1">→ السابق</button><span class="num" id="pgl">'+(pi+1)+' / '+its.length+'</span><button class="pn" data-act="pg" data-v="1">التالي ←</button><button class="lnk rs0" data-act="reset">إعادة البدء</button></footer></div>';
}
function afterSess(){var p=document.getElementById('pgr');if(!p)return;var n=p.children.length;if(pi>=n)pi=n-1;if(pi<0)pi=0;
  if(p.children[pi])p.children[pi].scrollIntoView({behavior:'instant',inline:'start',block:'nearest'});
  var tm;p.addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){if(!p.isConnected||document.getElementById('pgr')!==p)return;var w=p.clientWidth||1,k=Math.round(Math.abs(p.scrollLeft)/w);if(k>=n)k=n-1;if(k!==pi)LA=Date.now();pi=k;var l=document.getElementById('pgl');if(l)l.textContent=(k+1)+' / '+n},90)},{passive:true})}
function goPg(k,smooth){var p=document.getElementById('pgr');if(!p)return;if(k<0||k>=p.children.length)return;pi=k;p.children[k].scrollIntoView({behavior:smooth?'smooth':'instant',inline:'start',block:'nearest'});var l=document.getElementById('pgl');if(l)l.textContent=(k+1)+' / '+p.children.length}

/* ---- timed reading for long counts (screen kept awake) ---- */
var AUTO=null,AWL=null;
function aSpd(){var v=parseFloat(ls('ad_spd')||'1');return v>=.5&&v<=2.5?v:1}
function aPer(it){var w=String(it.t||'').trim().split(/\s+/).length;return Math.max(1.6,(w/2.4+0.9)*aSpd())}
function aFmt(sec){sec=Math.max(0,Math.round(sec));var m=Math.floor(sec/60),r=sec%60;return m+':'+(r<10?'0':'')+r}
function autoUi(it,i,ok){if(ok||it.n<10)return '';
  var per=aPer(it);
  if(AUTO&&AUTO.i===i){var rem=(it.n-Math.min((jget(progKey(),{})[i]||0),it.n))*per;
    return '<div class="au on"><span class="at">⏱ المتبقي <b class="num" id="atm">'+aFmt(rem)+'</b></span><button class="ab" data-act="aspd" data-v="-1" aria-label="أبطأ">أبطأ</button><button class="ab" data-act="aspd" data-v="1" aria-label="أسرع">أسرع</button><button class="ab stop" data-act="astop">⏸ إيقاف</button></div>'}
  var rem0=(it.n-Math.min((jget(progKey(),{})[i]||0),it.n))*per;
  return '<div class="au"><button class="ab go" data-act="astart" data-v="'+i+'">⏱ اقرأ بعدّاد المدة · ≈ '+aFmt(rem0)+'</button></div>'}
function aLock(){if(AWL||!('wakeLock' in navigator))return;try{navigator.wakeLock.request('screen').then(function(l){AWL=l;l.addEventListener('release',function(){if(AWL===l)AWL=null});if(!AUTO)aUnlock()}).catch(function(){})}catch(e){}}
function aUnlock(){if(AWL){try{AWL.release()}catch(e){}AWL=null}}
function aStop(rerender){if(AUTO){clearTimeout(AUTO.tm);AUTO=null}aUnlock();if(rerender!==false&&view==='sess')render()}
function aTick(){if(!AUTO)return;var i=AUTO.i,its=itemsFor(sess,pIdx),it=its[i],card=document.getElementById('dk'+i);
  if(!it||!card||view!=='sess'||document.hidden){aStop(false);return}
  var pg=jget(progKey(),{}),c=pg[i]||0;if(c>=it.n){aStop();return}
  if(c+1>=it.n){addTime(i,it);aStop(false);tapItem(i);return}
  pg[i]=c+1;ls(progKey(),JSON.stringify(pg));tmShow(i,addTime(i,it));try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}
  var left=it.n-(c+1),dn=card.querySelector('.dn'),cb=card.querySelector('.cb b'),tm=document.getElementById('atm');
  if(dn){var dtm=dn.querySelector('.dtm');dn.innerHTML='بقي <b class="num">'+left+'</b> من '+it.n;if(dtm)dn.appendChild(dtm)}ringSet(card,c+1,it.n);if(tm)tm.textContent=aFmt(left*aPer(it));
  AUTO.tm=setTimeout(aTick,aPer(it)*1000)}
function aStart(i){var its=itemsFor(sess,pIdx),it=its[i];if(!it)return;aStop(false);LA=Date.now();AUTO={i:i,tm:null};aLock();render();AUTO.tm=setTimeout(aTick,aPer(it)*1000)}
document.addEventListener('visibilitychange',function(){if(document.hidden&&AUTO)aStop(false);if(!document.hidden)LA=Date.now()});
function tmShow(i,tmv){var card=document.getElementById('dk'+i),e=card&&card.querySelector('.dtm'),s=document.getElementById('stm');
  if(e&&tmv[i])e.innerHTML='⏱ <span class="num">'+aFmt(tmv[i]/1000)+'</span>';if(s)s.textContent='⏱ '+aFmt(tmSum(tmv)/1000)}
function tapItem(i){var its=itemsFor(sess,pIdx),pg=jget(progKey(),{}),it=its[i];if(!it)return;
  var c=pg[i]||0;if(c>=it.n)return;pg[i]=c+1;ls(progKey(),JSON.stringify(pg));var tmv=AUTO&&AUTO.i===i?jget(tmKey(),{}):addTime(i,it);tmShow(i,tmv);
  try{navigator.vibrate&&navigator.vibrate(c+1>=it.n?[20,40,30]:12)}catch(e){}
  var all=its.every(function(x,j){return (pg[j]||0)>=x.n}),card=document.getElementById('dk'+i);
  if(c+1<it.n&&card&&!AUTO){var left=it.n-(c+1),dn=card.querySelector('.dn'),cb=card.querySelector('.cb b'),go=card.querySelector('.ab.go');
    if(dn){var dtm=dn.querySelector('.dtm');dn.innerHTML='بقي <b class="num">'+left+'</b> من '+it.n;if(dtm)dn.appendChild(dtm)}ringSet(card,c+1,it.n);if(go)go.textContent='⏱ اقرأ بعدّاد المدة · ≈ '+aFmt(left*aPer(it));return}
  render();
  if(c+1>=it.n){var nx=null;for(var j=i+1;j<its.length;j++)if((pg[j]||0)<its[j].n){nx=j;break}
    if(nx!==null&&!all)setTimeout(function(){goPg(nx,true)},300)}
  if(all)finishSession()}
function finishSession(){aStop(false);var tms=tmSum(jget(tmKey(),{}));tmSave(tms);var bit=sess==='m'?0:sess==='e'?1:sess==='s'?2:3+pIdx,b0=bdState(me),before=b0.st;markDone(bit);var b1=bdState(me),after=b1.st,st=streak(me),nb=[];
  if(b1.ms>b0.ms)nb.push(MSL[b1.ms-1][1]+' '+MSL[b1.ms-1][2]);if(b1.pd>b0.pd)nb.push(PDL[b1.pd-1][1]+' '+PDL[b1.pd-1][2]);
  celeb={t:'تقبّل الله منك',tm:tms,s:SES[sess].t+(sess==='p'?' · '+PRN[pIdx]:''),star:after>before?STL[after-1]:0,st:st,nb:nb};view='home';render();window.scrollTo(0,0)}
function vCeleb(){if(!celeb)return '';var c=celeb;
  return '<div class="cel" role="dialog"><div class="cel-in"><div class="ci">'+(c.star?'⭐':'🤍')+'</div><h2>'+esc(c.t)+'</h2><p>أتممتَ '+esc(c.s)+'</p>'+(c.tm?'<p class="cs ctm">⏱ المدة: '+tmWords(c.tm)+'</p>':'')+
    (c.star?'<p class="cs">نجمة المداومة: '+c.star+' '+daysWord(c.star)+' متتالية</p>':'')+(c.nb&&c.nb.length?c.nb.map(function(x){return '<p class="cs">علامة جديدة: '+esc(x)+'</p>'}).join(''):'')+
    '<p class="cq">«أحبُّ الأعمال إلى الله أدومُها وإن قلّ» (متفق عليه)</p><button class="gbtn" data-act="cel">الحمد لله</button></div></div>'}
function fitWel(){var e=root.querySelector('.wel-in');if(!e)return;e.style.zoom='';var room=window.innerHeight-32,h=e.offsetHeight;if(h>room&&h>0)e.style.zoom=String(Math.max(.6,room/h))}
window.addEventListener('resize',function(){if(welcome)fitWel()});
function render(){
  if(JW){root.innerHTML=vJoinWarn();return}
  if(!code){root.innerHTML=vJoin();return}
  if(welcome){document.documentElement.style.zoom='';root.innerHTML=vWelcome();fitWel();return}
  applyFs();
  if(gate()!=='open'){root.innerHTML=vLock();return}
  if(view==='sess'&&me){root.innerHTML=vSession();afterSess();return}
  root.innerHTML='<div class="wrap">'+vFast()+hdr()+vHome()+'<p class="ver">الإصدار '+((document.querySelector('script[src*="app.js"]')||{src:''}).src.split('v=')[1]||'')+'</p></div>'+vCeleb();
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-act]');if(!t)return;var a=t.dataset.act,v=t.dataset.v;
  if(a==='notif'){enableNotif();return}
  if(a==='fbt'){var ft=document.getElementById('fbText'),keep=ft?ft.value:'';fbType=v;fbErr='';sheet='fam';render();var ft2=document.getElementById('fbText');if(ft2)ft2.value=keep;return}
  if(a==='mlt'){mlOpen=!mlOpen;sheet='fam';render();return}
  if(a==='fbsend'){if(!fbBusy)sendFb();return}
  if(a==='fbagain'){fbSent=false;fbErr='';sheet='fam';render();return}
  if(a==='rqdone'){delete RQ[v];obq('/ad/rq/'+v,'DELETE');sheet='fam';render();return}
  if(a==='rqadd'){if(!canManage())return;var rx=RQ[v],nm0=rx&&String(rx.x||'').trim().slice(0,24);if(nm0){var x0={id:rid(),name:nm0,i:S.members.length,k:'',h:''};S.members.push(x0);putMember(x0);cache()}delete RQ[v];obq('/ad/rq/'+v,'DELETE');sheet='fam';render();return}
  if(a==='fstx'){ls('ad_fastx',v);render();return}
  if(a==='fsto'){fstOpen=!fstOpen;var fs=document.querySelector('.fst');if(fs)fs.classList.toggle('open',fstOpen);return}
  if(a==='rqfix'){if(!canManage())return;var fq=RQ[v];if(fq&&fq.m&&mem(fq.m)&&/^\d{4}-\d\d-\d\d$/.test(String(fq.d))){var fd=String(fq.d),fc=(DONE[fq.m]&&DONE[fq.m][fd])||0,fv=fc|((+fq.b||0)&255);(DONE[fq.m]=DONE[fq.m]||{})[fd]=fv;cache();obq('/ad/done/'+fq.m+'/'+fd,'PUT',fv,1)}
    delete RQ[v];obq('/ad/rq/'+v,'DELETE');sheet='fam';render();return}
  if(a==='fxd'){var k2=document.getElementById('rqText'),kv=k2?k2.value:'';fxDay=+v;fxBits=fxBits&~dget(me,fxDay);rqMsg='';sheet='fam';render();var k3=document.getElementById('rqText');if(k3)k3.value=kv;return}
  if(a==='fxb'){var k4=document.getElementById('rqText'),kw=k4?k4.value:'';fxBits^=(1<<+v);rqMsg='';sheet='fam';render();var k5=document.getElementById('rqText');if(k5)k5.value=kw;return}
  if(a==='fixgo'){rqKind='fix';rqMsg='';sheet='fam';render();var fe=document.querySelector('details.fam form[data-form=rq]');if(fe)fe.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(a==='rqk'){var tx=document.getElementById('rqText');rqKind=v;rqMsg='';sheet='fam';render();return}
  if(a==='vid'){var o=document.createElement('div');o.className='vov';o.innerHTML='<div class="vbx"><button class="vx" data-act="vclose" aria-label="إغلاق">✕</button><video src="'+t.dataset.v+'.mp4" poster="'+t.dataset.v+'.jpg" controls autoplay playsinline></video></div>';document.body.appendChild(o);return}
  if(a==='vclose'){var ov=document.querySelector('.vov');if(ov){var vv=ov.querySelector('video');vv&&vv.pause();ov.remove()}return}
  if(a==='jback'){JW=null;render();window.scrollTo(0,0);return}
  if(a==='jgo'){if(JW)doJoin(JW.c,JW.u,JW.hh);return}
  if(a==='jretry'){checkJoin();return}
  if(a==='enter'){welcome=false;render();window.scrollTo(0,0);return}
  if(a==='rhide'){if(!canManage())return;var hm=mem(v);if(hm){hm.x=hm.x?'':'1';putMember(hm);cache();render()}return}
  if(a==='redit'){if(!canManage())return;editId=editId===v?null:v;render();return}
  if(a==='dtog'){if(!canManage())return;var pp=v.split('|'),eid=pp[0],ed=pp[1],eb=+pp[2],cu=(DONE[eid]&&DONE[eid][ed])||0,nv=cu^(1<<eb);(DONE[eid]=DONE[eid]||{})[ed]=nv;cache();obq('/ad/done/'+eid+'/'+ed,'PUT',nv);render();return}
  if(a==='rpin'){if(!canManage())return;var pm=mem(v);if(pm&&confirm('تصفير الرمز السري لـ «'+pm.name+'»؟ سيختار رمزه من جديد عند دخوله.')){pm.k='';pm.h='';putMember(pm);cache();render()}return}
  if(a==='claim'){pinChange=true;pinBuf='';pinFirst='';pinErr='';render();window.scrollTo(0,0);return}
  if(a==='pk'){pinKey(v);return}
  if(a==='pinchg'){if(me===home||unlocked===me||mine.indexOf(me)>=0){pinChange=true;pinBuf='';pinFirst='';pinErr='';render();window.scrollTo(0,0)}return}
  if(a==='pinx'){pinChange=false;pinBuf='';pinFirst='';pinErr='';render();return}
  if(a==='me'){pinBuf='';pinFirst='';pinErr='';pinChange=false;unlocked=null;me=v||null;view='home';if(me)ls('ad_me',me);else ls('ad_me',null);syncSubMember();render();window.scrollTo(0,0);return}
  if(a==='sess'){aStop(false);LA=Date.now();sess=v;pIdx=+(t.dataset.p||0);view='sess';thOpen=false;pi=0;(function(){var its=itemsFor(sess,pIdx),pg=jget(progKey(),{});for(var q=0;q<its.length;q++)if((pg[q]||0)<its[q].n){pi=q;break}})();render();window.scrollTo(0,0);return}
  if(a==='home'){aStop(false);view='home';render();window.scrollTo(0,0);return}
  if(a==='tap'){tapItem(+v);return}
  if(a==='astart'){aStart(+v);return}
  if(a==='astop'){aStop();return}
  if(a==='aspd'){var sp=aSpd()*(+v>0?0.8:1.25);sp=Math.min(2.5,Math.max(.5,sp));ls('ad_spd',String(sp));if(AUTO){var it2=itemsFor(sess,pIdx)[AUTO.i];clearTimeout(AUTO.tm);AUTO.tm=setTimeout(aTick,aPer(it2)*1000)}render();return}
  if(a==='pg'){goPg(pi+(+v),true);return}
  if(a==='thm'){thOpen=!thOpen;render();return}
  if(a==='th'){TH=v;ls('ad_th',v);render();return}
  if(a==='reset'){ls(progKey(),null);ls(tmKey(),null);LA=Date.now();pi=0;render();window.scrollTo(0,0);return}
  if(a==='cel'){celeb=null;render();return}
  if(a==='big'){FL=(FL+1)%4;ls('ad_fs',String(FL));applyFs();render();return}
  if(a==='invite'){var url=location.origin+location.pathname.replace(/index\.html$/,'')+'#a='+code+(linked?'&l=1':''),txt='أحبتي، انضموا إلى «أذكار العائلة» لنتنافس في المداومة على الأذكار:\n'+url;
    if(navigator.share)navigator.share({title:'أذكار العائلة',text:txt}).catch(function(){});else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank');return}
  if(a==='del'){if(!canManage())return;var x=mem(v);if(x&&confirm('حذف '+x.name+' من العائلة؟')){S.members=S.members.filter(function(y){return y.id!==v});delMember(v);if(me===v){me=null;ls('ad_me',null)}cache();sheet='fam';render()}return}
});
document.addEventListener('submit',function(e){
  var f=e.target.dataset.form;if(!f)return;e.preventDefault();
  if(f==='join'){var s=(document.getElementById('joinIn').value||'').trim(),m=s.match(/[#&]a=([A-Za-z0-9_-]{12,64})/)||s.match(/^([A-Za-z0-9_-]{12,64})$/);
    if(/\/khatma|[?#&]k=/i.test(s)){JW={c:(s.match(/[?#&]k=([A-Za-z0-9_-]{6,64})/)||[])[1]||(m?m[1]:''),k:'kh'};render();return}
    if(!m){document.getElementById('joinErr').textContent='الرابط أو الرمز غير صحيح';return}
    if(m[1]===code){JW=null;render();return}
    JW={c:m[1],k:'chk'};render();checkJoin();return}
  if(f==='create'){var n=document.getElementById('cMe').value.trim(),fn=document.getElementById('cName').value.trim()||'أذكار عائلتنا';if(!n)return;
    var id=rid();code=newCode();ls('ad_code',code);S={info:{name:fn,start:iso(today()),own:id},members:[{id:id,name:n,i:0,k:'',h:'1'}]};OWN=id;DONE={};
    me=id;ls('ad_me',id);setHome(id);welcome=false;cache();pushAll();render();return}
  if(f==='rq'){var t=(document.getElementById('rqText').value||'').trim(),mm=mem(me),fx=rqKind==='fix';
    if(fx){if(!me||!mm){rqMsg='اختر اسمك أولاً.';sheet='fam';render();return}if(!fxBits){rqMsg='اختر الأذكار التي قلتَها أولاً.';sheet='fam';render();var k1=document.getElementById('rqText');if(k1)k1.value=t;return}}
    else if(t.length<2){rqMsg='اكتب تفاصيل الطلب أولاً.';sheet='fam';render();return}
    var rid2='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),body={t:rqKind,x:t.slice(0,300),m:me||'',n:mm?mm.name:'',at:Date.now()};
    if(fx){body.d=dayIso(fxDay);body.b=fxBits}
    fetch(DB+'/k/'+code+(linked?'':'/ad')+'/rq/'+rid2+'.json',{method:'PUT',body:JSON.stringify(body)}).then(function(r){if(!r.ok)throw 0;rqMsg='وصل طلبك، جزاك الله خيراً.';if(fx){RQ[rid2]=body;fxBits=0}}).catch(function(){rqMsg='تعذّر الإرسال، حاول مرة أخرى.'}).then(function(){sheet='fam';render()});return}
  if(f==='ren'){if(!canManage())return;var rm=mem(e.target.dataset.id),rn=(document.getElementById('renN').value||'').trim().slice(0,24);if(rm&&rn){rm.name=rn;putMember(rm);cache();render()}return}
  if(f==='add'){if(!canManage())return;var nm=document.getElementById('addN').value.trim();if(!nm)return;var x={id:rid(),name:nm,i:S.members.length,k:'',h:''};S.members.push(x);putMember(x);cache();sheet='fam';render();return}
});
if(!me&&code&&ls0('kf_code')===code&&ls0('kf_me')){me=ls0('kf_me');ls('ad_me',me)}
if(!home&&code&&ls0('kf_code')===code&&ls0('kf_home')){home=ls0('kf_home');ls('ad_home',home);if(mine.indexOf(home)<0){mine.push(home);ls('ad_mine',JSON.stringify(mine))}}
if(me&&!home&&code&&!linked){setHome(me)}
render();pull();if(JW)checkJoin();
if('serviceWorker' in navigator){var hadCtl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(hadCtl&&!window.__rl){window.__rl=1;location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(r){try{r.update()}catch(e){}}).catch(function(){})}
