// HisnLabs Tajweed v2 (Apache-2.0) in the browser: audio -> tajweed-aware phonetic script, per inference.py
(function(G){
var PH=["ء","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي","ا","ۦ","ۥ","َ","ُ","ِ","۪","ـ","ٲ","ڇ","ں","۾","ۜ","ؙ"];
var sess=null;
G.tjLoad=function(url,onProgress){if(sess)return Promise.resolve(sess);
 ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=window.TJ_ORT||'../ort/';
 return fetch(url).then(function(r){if(!r.ok)throw new Error('model '+r.status);var tot=+r.headers.get('content-length')||0;if(!r.body||!onProgress)return r.arrayBuffer();
  var rd=r.body.getReader(),ch=[],got=0;return (function pump(){return rd.read().then(function(x){if(x.done){var b=new Uint8Array(got),o=0;ch.forEach(function(c){b.set(c,o);o+=c.length});return b.buffer}ch.push(x.value);got+=x.value.length;onProgress(got,tot);return pump()})})()})
 .then(function(buf){var f=fixConvInteger(buf);G.tjFix=f.count;return ort.InferenceSession.create(new Uint8Array(f.buf),{executionProviders:['wasm']})}).then(function(s){sess=s;return s})};
G.tjTo16k=function(arrayBuf){var AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
 return new Promise(function(ok,no){ac.decodeAudioData(arrayBuf.slice(0),ok,no)}).then(function(ab){try{ac.close()}catch(e){}
  var n=Math.ceil(ab.duration*16000),oc=new OfflineAudioContext(1,n,16000),src=oc.createBufferSource();src.buffer=ab;src.connect(oc.destination);src.start();return oc.startRendering()})
 .then(function(r){return r.getChannelData(0)})};
G.tjSetSession=function(s){sess=s};G.tjHear=function(audio,riwaya){var LEAD=6400,x=new Float32Array(audio.length+2*LEAD);x.set(audio,LEAD);
 var m=logMel(x),fr=Math.min(3000,Math.floor(m.frames/2)*2),d=m.data;
 if(fr<m.frames){var dd=new Float32Array(80*fr);for(var r=0;r<80;r++)dd.set(d.subarray(r*m.frames,r*m.frames+fr),r*fr);d=dd}
 var t0=performance.now();
 return sess.run({mel:new ort.Tensor('float32',d,[1,80,fr]),riwaya:new ort.Tensor('int64',BigInt64Array.from([BigInt(riwaya==='hafs'?0:1)]),[1])}).then(function(o){
  var lp=o[Object.keys(o)[0]],T=lp.dims[1],C=lp.dims[2],v=lp.data,step=x.length/16000/T,out=[],probs=[],times=[],prev=0,last=-1;
  for(var t=0;t<T;t++){var bi=0,bv=-1e9;for(var c=0;c<C;c++){var q=v[t*C+c];if(q>bv){bv=q;bi=c}}
   if(bi!==prev&&bi!==0){out.push(PH[bi-1]);probs.push(Math.exp(bv));times.push((t+0.5)*step-LEAD/16000)}if(bi!==0)last=t;prev=bi}
  times.push(last>=0?(last+1)*step-LEAD/16000:0);
  return {heard:out.join(''),probs:probs,times:times,ms:Math.round(performance.now()-t0),frames:fr}})};
})(window);
