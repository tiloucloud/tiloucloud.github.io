/* Automatic recitation check, on the device. Model: HisnLabs Tajweed v2 (Apache-2.0), downloaded once from Hugging Face
   and kept in the browser's cache; the learner's recording never leaves the phone. */
(function(G){
var MODEL='https://huggingface.co/Hisnlabs/tajweed-v2/resolve/main/onnx/model-int8.onnx',FIXED=MODEL+'?fixed=1',CACHE='tj-ai-1',REF=null,ready=null;
var SIZE_MB=34;
function loadScript(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('script '+src))};document.head.appendChild(s)})}
function getModel(onP){return caches.open(CACHE).then(function(c){return c.match(MODEL).then(function(r){if(r)return r.arrayBuffer();
  return fetch(MODEL).then(function(res){if(!res.ok)throw new Error('model '+res.status);var tot=+res.headers.get('content-length')||23e6;
   if(!res.body)return res.arrayBuffer();var rd=res.body.getReader(),ch=[],got=0;
   return (function pump(){return rd.read().then(function(x){if(x.done){var b=new Uint8Array(got),o=0;ch.forEach(function(q){b.set(q,o);o+=q.length});return b.buffer}ch.push(x.value);got+=x.value.length;if(onP)onP(got/tot);return pump()})})()})
  .then(function(buf){return c.put(MODEL,new Response(buf.slice(0),{headers:{'content-type':'application/octet-stream'}})).catch(function(){}).then(function(){return buf})})})})}
// the model as the browser can run it (ConvInteger rewritten), kept so later loads skip the rewrite
function getFixed(onP){return caches.open(CACHE).then(function(c){return c.match(FIXED).then(function(r){if(r)return r.arrayBuffer();
  return getModel(onP).then(function(buf){var f=fixConvInteger(buf).buf;return c.put(FIXED,new Response(f.slice(0),{headers:{'content-type':'application/octet-stream'}})).then(function(){return c.delete(MODEL)}).catch(function(){}).then(function(){return f})})})})}
G.tjAI={size:SIZE_MB,
 has:function(){if(!('caches' in window))return Promise.resolve(false);return caches.open(CACHE).then(function(c){return c.match(FIXED).then(function(r){return r||c.match(MODEL)})}).then(function(r){return !!r}).catch(function(){return false})},
 drop:function(){ready=null;return caches.delete(CACHE).catch(function(){})},
 ensure:function(onP){if(ready)return ready;window.TJ_ORT='ort/';
  ready=loadScript('ort/ort.wasm.min.js').then(function(){return Promise.all(['ai/mel.js','ai/onnxfix.js','ai/hear.js','ai/lev.js','ai/tjcheck.js'].map(loadScript))})
   .then(function(){return fetch('ai/ref.json').then(function(r){return r.json()})}).then(function(j){REF=j;return getFixed(onP)})
   .then(function(buf){ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('ort/',document.baseURI).href;return ort.InferenceSession.create(new Uint8Array(buf),{executionProviders:['wasm'],graphOptimizationLevel:'all'})})
   .then(function(s){tjSetSession(s);return true});
  ready.catch(function(){ready=null});return ready},
 check:function(key,blob,rule,ruleName){var ref=REF&&REF[key];if(!ref)return Promise.reject(new Error('noref'));
  var T0=performance.now();window.__tm={};return blob.arrayBuffer().then(tjTo16k).then(function(a){window.__tm.dec=performance.now()-T0;window.__tm.len0=a.length/16000;a=trim(a);window.__tm.len=a.length/16000;if(a.length<16000*0.4)return {unclear:true,voice:['ai_unclear']};return tjHear(a,'warsh').then(function(h){window.__tm.inf=h.ms;window.__tm.mel=performance.now()-T0-window.__tm.dec-h.ms;return judge(ref,h,rule,ruleName)})})}
};
function trim(a){var F=320,n=Math.floor(a.length/F);if(n<10)return a;var r=new Float32Array(n),i,j;
 for(i=0;i<n;i++){var e=0;for(j=i*F;j<(i+1)*F;j++)e+=a[j]*a[j];r[i]=Math.sqrt(e/F)}
 var srt=Array.prototype.slice.call(r).sort(function(x,y){return x-y}),noise=srt[Math.floor(n*0.1)],peak=srt[Math.floor(n*0.98)],th=Math.max(noise*3,peak*0.08,0.004);
 var s0=0,s1=n-1;while(s0<n&&r[s0]<th)s0++;while(s1>s0&&r[s1]<th)s1--;if(s1-s0<5)return a;
 var b=Math.max(0,(s0-15)*F),e2=Math.min(a.length,(s1+20)*F);return a.subarray(b,e2)}
var LONGC={'ۥ':'و','ۦ':'ي','ں':'ن','۾':'م','ٲ':'ا'};
function clean(s){var o='',p='';for(var i=0;i<s.length;i++){var c=LONGC[s[i]]||s[i];if('َُِڇـؙ۪ۜ'.indexOf(c)>=0)continue;if(c===p)continue;o+=c;p=c}return o}
var KEEP={vowel:1,word:1,ghunnah:1,ikhfa:1,iqlab:1,idgham:1,idgham_ghunnah:1,shadda:1,qalqalah:1};
var NOCHECK={tq:1,tr:1,tg:1};
function friendly(n,rule){var r=n.rule;
 if(KEEP[r]||/Madd/.test(r))return n.msg;
 var e=String(n.expected||''),g=String(n.heard||''),ce=clean(e),cg=clean(g);
 if(r==='letter'){if((rule==='iz'||rule==='mz')&&/[ں۾]/.test(g))return 'أخفيتَ '+(rule==='mz'?'الميم':'النون')+'، والصواب إظهارها واضحةً';
  return ce&&cg&&ce!==cg?'نطقتَ «'+cg+'» بدل «'+ce+'»':'في النطق هنا شيء يحتاج مراجعة'}
 if(r==='dropped')return ce?'سقط صوت «'+ce+'»':'نقص في النطق (حركة أو مدّ)';
 if(r==='added')return cg?'زيادة صوت «'+cg+'»':'زيادة في النطق';
 return n.msg}
var MADDR={NormalMaddRule:1,MonfaselMaddRule:1,MottaselMaddRule:1,MottaselMaddPauseRule:1,LazemMaddRule:1,AaredMaddRule:1,LeenMaddRule:1,BadalMadd:1,LeenHamzaMadd:1};
// which fixed voice clip (a/<key>.mp3, in the user's own voice) says this note
function vkey(n,rule){var r=n.rule,m=String(n.msg||'');
 if(/:uneven$/.test(r))return 'f_uneven';
 if(MADDR[r]){if(/محذوف/.test(m))return 'f_maddgone';var w=/ست حركات$/.test(m)?6:/أربع حركات$/.test(m)?4:/حركتان$/.test(m)?2:0,h=+n.heard||0,lg=h>w;
  var k=(lg?'f_ml':'f_ms')+(w&&(lg?w<6:true)?w:'');return k}
 if(r==='madd_added')return 'f_maddplus';
 if(r==='vowel')return /فتحة$/.test(m)?'f_va':/ضمة$/.test(m)?'f_vu':/كسرة$/.test(m)?'f_vi':'f_other';
 if(r==='letter'){if((rule==='iz'||rule==='mz')&&/[ں۾]/.test(String(n.heard||'')))return rule==='mz'?'f_hidm':'f_hidn';return 'f_letter'}
 return {dropped:'f_drop',added:'f_add',word:'f_word',ghunnah:'f_ghunnah',idgham_ghunnah:'f_idghunnah',iqlab:'f_iqlab',idgham:'f_idgham',shadda:'f_shadda',qalqalah:'f_qalqalah',ikhfa:/أظهرت/.test(m)?'f_ikhfa_izhar':'f_ikhfa_short'}[r]||'f_other'}
function plainWord(w){return w.replace(/[\u06EA\u06EC\u06D6-\u06DC\u06DF\u06E0\u06E2\u06ED\u08F0-\u08F2\u200F]/g,'')}
// find the part of what was heard that best matches the example (the learner may read the whole ayah)
function cut(ph,h){var hd=h.heard,n=ph.length,m=hd.length;if(m<=n*1.3)return h;
 var prev=new Array(m+1),cur,st=new Array(m+1),cst;for(var j=0;j<=m;j++){prev[j]=0;st[j]=j}
 for(var i=1;i<=n;i++){cur=new Array(m+1);cst=new Array(m+1);cur[0]=i;cst[0]=0;
  for(j=1;j<=m;j++){var a=prev[j-1]+(ph[i-1]===hd[j-1]?0:1),b=prev[j]+1,c=cur[j-1]+1;
   if(a<=b&&a<=c){cur[j]=a;cst[j]=st[j-1]}else if(b<=c){cur[j]=b;cst[j]=st[j]}else{cur[j]=c;cst[j]=cst[j-1]}}
  prev=cur;st=cst}
 var be=1e9,e=m;for(j=0;j<=m;j++)if(prev[j]<be){be=prev[j];e=j}var s=st[e];if(e<=s)return h;
 return {heard:hd.slice(s,e),probs:h.probs.slice(s,e),times:h.times.slice(s,e).concat([h.times[e]])}}
function judge(ref,h,rule,ruleName){h=cut(ref.ph,h);var heard=h.heard;
 if(heard.length<ref.ph.length*0.4||levDistance(ref.ph,heard)>ref.ph.length*0.6)return {unclear:true,heard:heard,voice:['ai_unclear']};
 var res=tjListen(ref,heard,h.probs,h.times),skip={};(ref.rf||[]).forEach(function(x){skip[x[0]+':'+x[1]]=1});
 var tw={};(ref.tw||[]).forEach(function(i){tw[i]=1});
 var words=res.map(function(w,i){var ns=w.notes.filter(function(n){return !skip[i+':'+n.rule]}),u=[],ks=[];ns.forEach(function(n){var x=friendly(n,rule);if(u.indexOf(x)<0){u.push(x);ks.push(vkey(n,rule))}});return {w:plainWord(w.word),ok:!u.length,notes:u,keys:ks,target:!!tw[i]}});
 var bad=words.filter(function(w){return !w.ok});bad.sort(function(a,b){return (b.target?1:0)-(a.target?1:0)});
 var head,say,unchecked=!!NOCHECK[rule];
 if(!bad.length){head=unchecked?'لم أجد خطأ في الحروف والمدود':'أحسنت! تلاوتك صحيحة';
  say=unchecked?head+'. أما '+ruleName+' فلا أستطيع فحصه بعد، فقارنه بتلاوة القارئ بأذنك.':'أحسنت، تلاوتك صحيحة، وطبّقت '+ruleName+'. بارك الله فيك.'}
 else{head=bad.length===1?'انتبه لموضع واحد':'انتبه لـ'+bad.length+' مواضع';
  say='انتبه. '+bad.slice(0,2).map(function(w){return 'في كلمة '+w.w+': '+w.notes[0]}).join('. ')+'. استمع للقارئ ثم أعد التسجيل.'}
 var voice;if(!bad.length)voice=[unchecked?'ai_ok_part':'ai_ok'];else{voice=[bad.length===1?'ai_one':'ai_many'];bad.slice(0,2).forEach(function(w){if(voice.indexOf(w.keys[0])<0)voice.push(w.keys[0])});voice.push('ai_end')}
 return {ok:!bad.length,head:head,say:say,voice:voice,words:words,unchecked:unchecked,ruleName:ruleName,heard:heard}}
})(window);
