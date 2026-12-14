var C='ad-v42',F=["./", "index.html", "app.css?v=42", "app.js?v=42", "warsh.woff2", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon-180.png", "fav-32.png", "manifest.webmanifest", "fonts/ibm-plex-sans-arabic-arabic-600.woff2", "fonts/reem-kufi-latin-700.woff2", "fonts/ibm-plex-sans-arabic-arabic-700.woff2", "fonts/reem-kufi-arabic-700.woff2", "fonts/ibm-plex-sans-arabic-latin-700.woff2", "fonts/reem-kufi-latin-600.woff2", "fonts/reem-kufi-arabic-600.woff2", "fonts/ibm-plex-sans-arabic-latin-400.woff2", "fonts/ibm-plex-sans-arabic-latin-600.woff2", "fonts/ibm-plex-sans-arabic-arabic-400.woff2"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('push',function(e){var d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'أذكار العائلة',body:e.data?e.data.text():''}}
e.waitUntil(self.registration.showNotification(d.title||'أذكار العائلة',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',dir:'rtl',lang:'ar',tag:d.tag||'adhkar',renotify:true,data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',function(e){e.notification.close();var u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){for(var i=0;i<cs.length;i++){if(cs[i].url.indexOf(self.registration.scope)===0&&'focus' in cs[i])return cs[i].focus()}return self.clients.openWindow(u)}))});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
var nav=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
if(nav){e.respondWith(page(e,u));return}
if(/[/]app[/]|[.](mp4|aab|apk)$/.test(u.pathname))return;
e.respondWith(caches.match(e.request).then(function(r){return r||fetch(e.request).then(function(res){if(res&&res.ok&&res.type==='basic'){var cp=res.clone();caches.open(C).then(function(c){c.put(e.request,cp)})}return res})}))});
/* pages: the network gets 4 seconds, then the copy saved on the phone opens, so the app works offline and on a weak signal */
function page(e,u){var req=e.request,net=fetch(req),cached=caches.match(req,{ignoreSearch:true}).then(function(r){return r||caches.match('./')});
e.waitUntil(net.then(function(res){if(res&&res.ok&&res.type==='basic'){var cp=res.clone();return caches.open(C).then(function(c){return c.put(u.origin+u.pathname,cp)})}}).catch(function(){}));
return new Promise(function(ok,no){var done=false,t=setTimeout(function(){cached.then(function(r){if(r&&!done){done=true;ok(r)}})},4000);
net.then(function(res){clearTimeout(t);if(!done){done=true;ok(res)}},function(){clearTimeout(t);cached.then(function(r){if(done)return;done=true;r?ok(r):no(new Error('offline'))})})})}
