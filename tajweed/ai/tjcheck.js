// Port of HisnLabs imam.py listen() (Apache-2.0), Warsh, Arabic messages, no sifat. ref from tjref.json.
(function(G){
var LONG={'ا':1,'ۥ':1,'ۦ':1},HAR={'َ':1,'ُ':1,'ِ':1},ONSET=3,TIME_SIX=8.3,TIME_FIVE=7.0;
var MADD={NormalMaddRule:'المد الطبيعي',MonfaselMaddRule:'المد المنفصل',MottaselMaddRule:'المد المتصل',MottaselMaddPauseRule:'المد المتصل وقفا',LazemMaddRule:'المد اللازم',AaredMaddRule:'المد العارض للسكون',LeenMaddRule:'مد اللين',BadalMadd:'مد البدل',LeenHamzaMadd:'مد اللين المهموز'};
var WGOLD={MonfaselMaddRule:6,MottaselMaddRule:6,MottaselMaddPauseRule:6};
var CW={2:'حركتان',3:'ثلاث حركات',4:'أربع حركات',5:'خمس حركات',6:'ست حركات'};
function counts(n){return n?(CW[n]||n+' حركات'):'بلا مد'}
var VN={'َ':'فتحة','ُ':'ضمة','ِ':'كسرة'};
var T={madd_short:'{name}: {heard} بدل {want}',madd_long:'{name}: {heard} بدل {want}',madd_missing:'{name}: المد محذوف',madd_added:'مد زائد في غير موضعه',madd_uneven:'{name}: سوِّ بين المدود ({lens})',
 ghunnah_short:'الغنة ناقصة: أطِل الغنة حركتين',ikhfa_izhar:'إخفاء: أظهرتَ النون، والصواب إخفاؤها مع الغنة',ikhfa_short:'إخفاء: الغنة قصيرة',iqlab_missed:'إقلاب: تُقلب النون ميمًا مخفاة مع الغنة',
 idgham_missed:'إدغام: أظهرتَ النون، والصواب إدغامها في {letter}',idgham_ghunnah_short:'إدغام بغنة: الغنة ناقصة',shadda_missing:'الشدة على {letter} غير ظاهرة',qalqalah_missing:'القلقلة غير ظاهرة على {letter}',
 letter:'نطقتَ {heard} بدل {want}',vowel:'الحركة: {heard} بدل {want}',dropped:'سقط حرف: {want}',added:'زيادة: {heard}',word_missing:'لم تُقرأ هذه الكلمة'};
function msg(k,o){return T[k].replace(/\{(\w+)\}/g,function(_,x){return o&&o[x]!==undefined?o[x]:''})}
function pyRound(x){var f=Math.floor(x),d=x-f;if(d>0.5)return f+1;if(d<0.5)return f;return f%2===0?f:f+1}
function bounds(ref,heard){var b=new Array(ref.length+1).fill(0);levOpcodes(ref,heard).forEach(function(o){var i1=o[1],i2=o[2],j1=o[3],j2=o[4];for(var k=i1;k<=i2;k++)b[k]=j1+(i2>i1?pyRound((k-i1)*(j2-j1)/(i2-i1)):0)});b[ref.length]=heard.length;return b}
function run(h,a,b,c){var k=-1;for(var x=a;x<b;x++)if(h[x]===c){k=x;break}if(k<0)return [0,a,a];var s=k,e=k;while(s>0&&h[s-1]===c)s--;while(e<h.length&&h[e]===c)e++;return [e-s,s,e]}
function dur(h,t,s,e){var a=s&&HAR[h[s-1]]?t[s-1]:t[s];return Math.max(0,t[Math.min(e,t.length-1)]-a)}
function stripLen(s){var o=[];for(var i=0;i<s.length;i++){if(o.length&&o[o.length-1]===s[i])continue;o.push(s[i])}return o.filter(function(c){return !LONG[c]&&c!=='ں'&&c!=='ڇ'&&c!=='۾'}).join('')}
function setLE(a,b){for(var i=0;i<a.length;i++)if(!b[a[i]])return false;return true}
function U(u){return {s:u[0],e:u[1],kind:u[2],word:u[3],golden:u[4],allowed:u[5],rule:u[6],char:u[7]}}
function tempo(ref,units,h,b,t){if(!t||t.length!==h.length+1)return null;var ends={};(ref.ends||[ref.w.length-1]).forEach(function(e){ends[e]=1});var nat=[];
 units.forEach(function(u){if(u.kind==='madd'&&u.rule==='NormalMaddRule'&&!ends[u.word]){var r=run(h,Math.max(0,b[u.s]-1),Math.min(h.length,b[u.e]+1),u.char);if(r[0]>=1&&r[0]<=3)nat.push(dur(h,t,r[1],r[2]))}});
 nat=nat.filter(function(d){return d>0.08&&d<2});if(nat.length<2)return null;nat.sort(function(a,b){return a-b});return nat[Math.floor(nat.length/2)]/2}
G.tjListen=function(ref,heard,probs,times,o){o=o||{};var minP=o.min_prob!==undefined?o.min_prob:0.3,minJ=o.min_prob_jali!==undefined?o.min_prob_jali:0.7;
 heard=heard.replace(/ /g,'');var ph=ref.ph,sp=ref.sp,units=ref.u.map(U),b=bounds(ph,heard),notes=ref.w.map(function(){return []}),cov=new Array(ph.length).fill(false),pos=0,span=[0,0];
 function unsure(hs,he,thr){if(!probs)return false;var seg=probs.slice(Math.max(0,hs-1),Math.min(probs.length,he+1));if(!seg.length)return false;return Math.min.apply(null,seg)<(thr!==undefined?thr:minP)}
 function add(w,rule,sev,exp,got,kind,k){if(unsure(span[0],span[1]))return;notes[w].push({rule:rule,severity:sev,expected:exp,heard:got,pos:pos,msg:msg(kind,k)})}
 function cnt(s,c){var n=0;for(var i=0;i<s.length;i++)if(s[i]===c)n++;return n}
 function moreNun(u,hs,he){return cnt(heard.slice(Math.max(0,hs-2),he),'ن')>cnt(ph.slice(Math.max(0,u.s-2),u.e),'ن')}
 var seen={},seenOrder=[],mh=ref.w.map(function(){return []}),unit=tempo(ref,units,heard,b,times);
 units.forEach(function(u){for(var x=u.s;x<u.e;x++)cov[x]=true;var hs=b[u.s],he=b[u.e];pos=u.s;span=[hs,he];
  if(u.kind==='madd'){var r=run(heard,Math.max(0,hs-1),Math.min(heard.length,he+1),u.char),n=r[0];n+=(u.rule.indexOf('Leen')===0&&n>0)?1:0;
   var sym=n,allowed=u.allowed,shown=n?(n<=3?2:n<=5?4:6):0;
   if(unit&&(n===4||n===5)){var tc=dur(heard,times,r[1],r[2])/unit;n=tc>=TIME_SIX?6:tc>=TIME_FIVE?5:4;shown=tc>=TIME_SIX?6:4;if(WGOLD[u.rule]){allowed=[6];shown=tc>=TIME_FIVE?6:4}}
   var name=MADD[u.rule],near=allowed[0];allowed.forEach(function(a){if(Math.abs(a-n)<Math.abs(near-n))near=a});
   if(!seen[u.rule]){seen[u.rule]=[];seenOrder.push(u.rule)}seen[u.rule].push([u.word,sym]);
   if(shown&&u.rule!=='NormalMaddRule')mh[u.word].push({rule:u.rule,heard:shown,name:name});
   if(n===0&&u.rule.indexOf('Leen')!==0)add(u.word,u.rule,'jali',u.golden,0,'madd_missing',{name:name});
   else if(Math.abs(n-near)>1&&!unsure(hs,he)){var lg=n>near;notes[u.word].push({rule:u.rule,severity:'khafi',expected:allowed.slice().sort(),heard:n,pos:u.s,msg:msg(lg?'madd_long':'madd_short',{name:name,heard:counts(n),want:counts(u.allowed.indexOf(u.golden)>=0?u.golden:near)})})}
  }else if(u.kind==='qalqalah'){if(heard.slice(Math.max(0,hs-1),he+1).indexOf('ڇ')<0)add(u.word,'qalqalah','khafi','ڇ','','qalqalah_missing',{letter:u.s?ph[u.s-1]:''})}
  else if(u.kind==='ikhfa'){var r2=run(heard,hs,Math.max(he,hs+1),'ں');if(r2[0]===0&&heard.slice(hs,he+1).indexOf('ن')>=0)add(u.word,'ikhfa','khafi',u.golden,0,'ikhfa_izhar');else if(r2[0]&&r2[0]<u.golden-1)add(u.word,'ikhfa','khafi',u.golden,r2[0],'ikhfa_short')}
  else if(u.kind==='iqlab'){if(heard.slice(Math.max(0,hs-1),he+1).indexOf('۾')<0)add(u.word,'iqlab','khafi',u.golden,0,'iqlab_missed')}
  else if(u.kind==='ghunnah'||u.kind==='idgham_ghunnah'){var n3=run(heard,Math.max(0,hs-1),Math.min(heard.length,he+1),u.char)[0];
   if(u.kind==='idgham_ghunnah'&&u.char!=='ن'&&moreNun(u,hs,he))add(u.word,'idgham','khafi',u.golden,n3,'idgham_missed',{letter:u.char});
   else if(n3<u.golden)add(u.word,u.kind,'khafi',u.golden,n3,u.kind==='ghunnah'?'ghunnah_short':'idgham_ghunnah_short')}
  else if(u.kind==='shadda'||u.kind==='idgham'){var n4=run(heard,Math.max(0,hs-1),Math.min(heard.length,he+1),u.char)[0];
   if(u.kind==='idgham'&&moreNun(u,hs,he))add(u.word,'idgham','khafi',2,n4,'idgham_missed',{letter:u.char});else if(n4===1)add(u.word,'shadda','jali',2,1,'shadda_missing',{letter:u.char})}
 });
 var EXTRA={'ڇ':1,'ں':1,'۾':1,'ن':1,'م':1};for(var k in LONG)EXTRA[k]=1;
 levOpcodes(ph,heard).forEach(function(op){var tag=op[0],i1=op[1],i2=op[2],j1=op[3],j2=op[4];if(tag==='equal')return;var exp=ph.slice(i1,i2),got=heard.slice(j1,j2);
  if(i2>i1&&cov.slice(i1,i2).every(Boolean)){var okset={};for(var q=0;q<exp.length;q++)okset[exp[q]]=1;for(var z in EXTRA)okset[z]=1;if(!got||setLE(got,okset))return}
  if(tag==='insert'&&units.some(function(u){var cs={};cs[u.char]=1;return u.kind==='madd'&&u.s<=i1&&i1<=u.e&&setLE(got,cs)}))return;
  var hz={'ء':1,'َ':1,'ُ':1,'ِ':1};if((tag==='insert'||tag==='replace')&&setLE(stripLen(got),hz)&&got.indexOf('ء')>=0)return;
  var w=ref.w.length-1;for(var k2=0;k2<sp.length;k2++)if(sp[k2][0]<=i1&&i1<sp[k2][1]){w=k2;break}
  pos=i1;span=[j1,j2];if(i1<ONSET)return;var ec=stripLen(exp),gc=stripLen(got);if(ec===gc)return;if(unsure(j1,j2,minJ))return;
  if(tag==='replace'&&ec.length===1&&gc.length===1&&HAR[ec]&&HAR[gc])notes[w].push({rule:'vowel',severity:'jali',expected:exp,heard:got,pos:i1,msg:msg('vowel',{want:VN[ec],heard:VN[gc]})});
  else if(tag==='replace')add(w,'letter','jali',exp,got,'letter',{want:exp,heard:got});
  else if(tag==='delete'){var al={'ا':1,'ۥ':1,'ۦ':1,'َ':1,'ُ':1,'ِ':1};if(setLE(exp,al)&&exp.length===1)return;add(w,'dropped','jali',exp,'','dropped',{want:exp})}
  else if(tag==='insert'){if(i1===0||i1===ph.length)return;if(setLE(got,LONG)){if(got.length>=2)add(w,'madd_added','khafi','',got,'madd_added');return}if(got.length===1&&HAR[got])return;add(w,'added','jali','',got,'added',{heard:got})}
 });
 for(var k3=0;k3<sp.length;k3++){var a=sp[k3][0],z2=sp[k3][1];if(z2>a&&b[z2]-b[a]<=Math.max(0,Math.floor((z2-a)/4)))notes[k3]=[{rule:'word',severity:'jali',expected:ph.slice(a,z2),heard:heard.slice(b[a],b[z2]),pos:a,msg:msg('word_missing')}]}
 seenOrder.forEach(function(rule){var s=seen[rule];if(['MonfaselMaddRule','MottaselMaddRule','AaredMaddRule','BadalMadd'].indexOf(rule)>=0&&s.length>=2){var lens=s.map(function(x){return x[1]}).filter(Boolean);
  if(lens.length&&Math.max.apply(null,lens)-Math.min.apply(null,lens)>=2){var avg=pyRound(lens.reduce(function(p,c){return p+c},0)/lens.length),bw=s[0],bd=-1;s.forEach(function(x){var d=Math.abs(x[1]-avg);if(d>bd){bd=d;bw=x}});
   notes[bw[0]].push({rule:rule+':uneven',severity:'khafi',expected:'same',heard:lens,pos:null,msg:msg('madd_uneven',{name:MADD[rule],lens:lens.join(' / ')})})}}});
 return ref.w.map(function(w,k){return {word:w,index:k,ok:!notes[k].length,notes:notes[k],madd:mh[k]}})};
})(typeof window!=='undefined'?window:globalThis);
