(function(G){
// Levenshtein opcodes like python-Levenshtein / rapidfuzz: [tag,i1,i2,j1,j2], tags equal/replace/insert/delete
G.levEditops=function(a,b,pref){if(pref==='rf'||!pref){var p0=0;while(p0<a.length&&p0<b.length&&a[p0]===b[p0])p0++;var s0=0;while(s0<a.length-p0&&s0<b.length-p0&&a[a.length-1-s0]===b[b.length-1-s0])s0++;if(p0||s0){var r=rawEd(a.slice(p0,a.length-s0),b.slice(p0,b.length-s0),'rf');return r.map(function(o){return [o[0],o[1]+p0,o[2]+p0]})}return rawEd(a,b,'rf')}return rawEd(a,b,pref)};
function rawEd(a,b,pref){var n=a.length,m=b.length,W=m+1,D=new Int32Array((n+1)*W);
 for(var i=0;i<=n;i++)D[i*W]=i;for(var j=0;j<=m;j++)D[j]=j;
 for(i=1;i<=n;i++)for(j=1;j<=m;j++){var c=a[i-1]===b[j-1]?0:1,x=D[(i-1)*W+j-1]+c,y=D[(i-1)*W+j]+1,z=D[i*W+j-1]+1;D[i*W+j]=x<y?(x<z?x:z):(y<z?y:z)}
 var ops=[];i=n;j=m;
 if(pref==='rf'){while(i>0&&j>0){if(D[i*W+j]-D[(i-1)*W+j]===1){ops.push(['delete',i-1,j]);i--}
   else{j--;if(j>0&&D[i*W+j]-D[(i-1)*W+j]===-1)ops.push(['insert',i,j]);else{i--;if(a[i]!==b[j])ops.push(['replace',i,j])}}}
  while(i>0){ops.push(['delete',i-1,j]);i--}while(j>0){ops.push(['insert',i,j-1]);j--}return ops.reverse()}
 pref=pref||'dsi';
 while(i>0||j>0){var cur=D[i*W+j],done=false;
  for(var p=0;p<3&&!done;p++){var t=pref[p];
   if(t==='d'&&i>0&&j>0&&D[(i-1)*W+j-1]+(a[i-1]===b[j-1]?0:1)===cur){if(a[i-1]!==b[j-1])ops.push(['replace',i-1,j-1]);i--;j--;done=true}
   else if(t==='s'&&i>0&&D[(i-1)*W+j]+1===cur){ops.push(['delete',i-1,j]);i--;done=true}
   else if(t==='i'&&j>0&&D[i*W+j-1]+1===cur){ops.push(['insert',i,j-1]);j--;done=true}}
 }return ops.reverse()}
G.levOpcodes=function(a,b,pref){var ed=G.levEditops(a,b,pref),out=[],i=0,j=0,k=0;
 while(k<ed.length){var e=ed[k];var si=e[1],sj=e[2];
  if(i<si||j<sj){var di=si-i;out.push(['equal',i,si,j,j+di]);i=si;j+=di}
  var tag=e[0],i1=i,j1=j;while(k<ed.length&&ed[k][0]===tag&&ed[k][1]===i&&ed[k][2]===j){if(tag!=='insert')i++;if(tag!=='delete')j++;k++}
  out.push([tag,i1,i,j1,j])}
 if(i<a.length||j<b.length)out.push(['equal',i,a.length,j,b.length]);return out};
G.levDistance=function(a,b){return G.levEditops(a,b).length};
})(typeof window!=='undefined'?window:globalThis);
