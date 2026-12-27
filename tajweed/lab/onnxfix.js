// Rewrite ConvInteger nodes (not in onnxruntime-web's wasm build) as float Conv: Cast/Sub the int8/uint8 inputs,
// Conv, Cast back to int32, so the rest of the dynamic-quantized graph is unchanged. Minimal protobuf, no deps.
(function(G){
function rv(b,p){var x=0,s=0,c;do{c=b[p.i++];x+=(c&127)*Math.pow(2,s);s+=7}while(c&128);return x}
function fields(b){var p={i:0},out=[];while(p.i<b.length){var st=p.i,k=rv(b,p),f=Math.floor(k/8),w=k&7,v=null,s;
  if(w===0)rv(b,p);else if(w===1)p.i+=8;else if(w===5)p.i+=4;else if(w===2){var n=rv(b,p);s=p.i;p.i+=n;v=b.subarray(s,p.i)}else throw new Error('wire '+w);
  out.push({f:f,w:w,v:v,raw:b.subarray(st,p.i)})}return out}
function wv(a,x){while(x>127){a.push((x%128)|128);x=Math.floor(x/128)}a.push(x)}
function key(a,f,w){wv(a,f*8+w)}
function bytes(f,u8){var a=[];key(a,f,2);wv(a,u8.length);var h=new Uint8Array(a.length+u8.length);h.set(a);h.set(u8,a.length);return h}
var te=new TextEncoder(),td=new TextDecoder();
function str(f,s){return bytes(f,te.encode(s))}
function cat(list){var n=0;list.forEach(function(x){n+=x.length});var o=new Uint8Array(n),k=0;list.forEach(function(x){o.set(x,k);k+=x.length});return o}
function attrInt(name,v){var a=[];key(a,20,0);wv(a,2);var t=[];key(t,3,0);wv(t,v);return cat([str(1,name),new Uint8Array(t),new Uint8Array(a)])}
function node(ins,outs,name,op,attrs){var l=[];ins.forEach(function(s){l.push(str(1,s))});outs.forEach(function(s){l.push(str(2,s))});l.push(str(3,name));l.push(str(4,op));(attrs||[]).forEach(function(a){l.push(bytes(5,a))});return cat(l)}
G.fixConvInteger=function(buf){var b=new Uint8Array(buf),top=fields(b),gi=-1,count=0,ops={};
 top.forEach(function(x,i){if(x.f===7&&x.w===2)gi=i});if(gi<0)return {buf:buf,count:0,ops:ops};
 var gf=fields(top[gi].v),parts=[];
 gf.forEach(function(x){if(x.f!==1){parts.push(x.raw);return}
  var nf=fields(x.v),ins=[],outs=[],name='',op='',attrs=[];
  nf.forEach(function(y){if(y.f===1)ins.push(td.decode(y.v));else if(y.f===2)outs.push(td.decode(y.v));else if(y.f===3)name=td.decode(y.v);else if(y.f===4)op=td.decode(y.v);else if(y.f===5)attrs.push(y.v)});
  ops[op]=(ops[op]||0)+1;
  if(op!=='ConvInteger'){parts.push(x.raw);return}
  count++;var p='__fix'+count+'_',F=1,I32=6;
  var xf=p+'xf',wf=p+'wf',nl=[node([ins[0]],[p+'xc'],p+'c1','Cast',[attrInt('to',F)]),node([ins[1]],[p+'wc'],p+'c2','Cast',[attrInt('to',F)])];
  if(ins[2]){nl.push(node([ins[2]],[p+'xz'],p+'c3','Cast',[attrInt('to',F)]),node([p+'xc',p+'xz'],[xf],p+'s1','Sub'))}else nl.push(node([p+'xc'],[xf],p+'i1','Identity'));
  if(ins[3]){nl.push(node([ins[3]],[p+'wz'],p+'c4','Cast',[attrInt('to',F)]),node([p+'wc',p+'wz'],[wf],p+'s2','Sub'))}else nl.push(node([p+'wc'],[wf],p+'i2','Identity'));
  nl.push(node([xf,wf],[p+'y'],p+'conv','Conv',attrs),node([p+'y'],[outs[0]],p+'c5','Cast',[attrInt('to',I32)]));
  nl.forEach(function(n){parts.push(bytes(1,n))})});
 var graph=cat(parts),tp=[];top.forEach(function(x,i){tp.push(i===gi?bytes(7,graph):x.raw)});
 return {buf:cat(tp).buffer,count:count,ops:ops}};
})(typeof window!=='undefined'?window:globalThis);
