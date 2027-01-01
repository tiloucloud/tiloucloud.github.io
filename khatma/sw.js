var C='kf-v91',D='kf-data-1';
/* ملفات المصحف والخطوط والصور في كاش دائم (D) لا يُمسح عند تحديث التطبيق؛ واجهة التطبيق في كاش الإصدار (C) */
function isData(p){return /\/(juz|hjuz|m|hm)\/\d+\.js$/.test(p)||/\.(woff2|png|jpg|jpeg|webp)$/.test(p)}
self.addEventListener('install',function(e){e.waitUntil(Promise.all([caches.open(C).then(function(c){return c.addAll(['./','manifest.webmanifest'])}),caches.open(D).then(function(c){return Promise.all(['warsh.woff2','icon2-192.png','fonts/reem-kufi-arabic-700.woff2','fonts/ibm-plex-sans-arabic-arabic-400.woff2','fonts/ibm-plex-sans-arabic-arabic-600.woff2'].map(function(u){return c.match(u).then(function(h){return h||c.add(u)})}))})]).then(function(){return self.skipWaiting()}))});
/* نسخ قديمة من ملفات المصحف فيها خطأ صُحّح: نحذفها من الكاش الدائم إن كانت ما زالت تحمل الخطأ، فيُنزَّل الملف المصحّح مرة واحدة */
var STALE=[['juz/25.js','\u064a\u064e\u0648\u0652\u0645\u064d\u06d6 \u0627\u064e\u0644\u0650\u064a\u0645']];
function dropStale(d){return Promise.all(STALE.map(function(s){var u=new URL(s[0],self.registration.scope).href;return d.match(u,{ignoreSearch:true}).then(function(r){return r&&r.text().then(function(t){if(t.indexOf(s[1])>=0)return d.delete(u,{ignoreSearch:true})})})})).catch(function(){})}
self.addEventListener('activate',function(e){e.waitUntil(caches.open(D).then(function(d){return dropStale(d).then(function(){return caches.keys()}).then(function(k){return Promise.all(k.filter(function(x){return x!==C&&x!==D&&x!=='kf-push'&&x.indexOf('kf-audio')!==0}).map(function(x){
  return caches.open(x).then(function(o){return o.keys().then(function(rs){return Promise.all(rs.filter(function(r){return isData(new URL(r.url).pathname)}).map(function(r){return d.match(r).then(function(h){return h||o.match(r).then(function(v){return v&&d.put(r,v)})})}))})}).then(function(){return caches.delete(x)})}))})}).then(function(){return self.clients.claim()}))});
self.addEventListener('push',function(e){
  var d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'ختمة العائلة',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'ختمة العائلة',{body:d.body||'',icon:'icon2-192.png',badge:'icon2-192.png',dir:'rtl',lang:'ar',tag:d.tag||'khatma',renotify:true,vibrate:[250,120,250],silent:false,timestamp:Date.now(),data:{url:d.url||'./'}}));
});
/* إذا غيّر المتصفح اشتراك التنبيهات والتطبيق مغلق: نشترك من جديد ونحفظه حتى لا تنقطع رسائل الوِرد */
function b64u(s){var p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/')),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function hkey(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 's'+h.toString(36)+s.length.toString(36)}
self.addEventListener('pushsubscriptionchange',function(e){
  e.waitUntil(caches.open('kf-push').then(function(c){return c.match('kf-sub-info')}).then(function(r){return r&&r.json()}).then(function(info){
    if(!info||!info.base)return;
    var ns=e.newSubscription?Promise.resolve(e.newSubscription):self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(info.key)});
    return ns.then(function(sub){var j=sub.toJSON();return fetch(info.base+hkey(j.endpoint)+'.json',{method:'PUT',body:JSON.stringify({e:j.endpoint,k:j.keys,m:info.m||'',t:Date.now()})})}).then(function(){
      if(e.oldSubscription&&e.oldSubscription.endpoint)return fetch(info.base+hkey(e.oldSubscription.endpoint)+'.json',{method:'DELETE'});
    });
  }).catch(function(){}));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if(cs[i].url.indexOf(self.registration.scope)===0&&'focus' in cs[i])return cs[i].focus()}
    return self.clients.openWindow(u);
  }));
});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\.mp4$/.test(u.pathname))return;
  if(e.request.mode==='navigate'){
    /* صفحات أخرى مثل join.html و play.html تُفتح من الشبكة كما هي، حتى لا تحلّ محلّ واجهة التطبيق المحفوظة */
    var sp=u.origin+u.pathname,sc=self.registration.scope;if(sp!==sc&&sp!==sc+'index.html')return;
    /* الشبكة أولاً لكن بمهلة 2.5 ثانية: دون إنترنت أو مع شبكة ضعيفة يفتح التطبيق فوراً من النسخة المحفوظة */
    var net=fetch(new Request(e.request.url,{cache:'no-cache',credentials:'same-origin'})).then(function(r){if(r.ok){var cp=r.clone();caches.open(C).then(function(c){c.put('./',cp)})}return r});
    e.waitUntil(net.catch(function(){}));
    e.respondWith(caches.match('./').then(function(h){if(!h)return net;return Promise.race([net.catch(function(){return h}),new Promise(function(ok){setTimeout(function(){ok(h)},2500)})])}));
    return;
  }
  var K=isData(u.pathname)?D:C;
  e.respondWith(caches.match(e.request,{ignoreSearch:K===D}).then(function(h){return h||fetch(e.request).then(function(r){if(r.ok){var cp=r.clone();caches.open(K).then(function(c){c.put(e.request,cp)})}return r})}));
});
