// Whisper 80-bin log-mel (faster-whisper FeatureExtractor, padding=0), 16 kHz
(function(G){
var NF=400,HOP=160,NB=201,NM=80,WIN=new Float32Array(NF),COS=new Float32Array(NF*NB),SIN=new Float32Array(NF*NB),FB=null;
for(var i=0;i<NF;i++)WIN[i]=0.5-0.5*Math.cos(2*Math.PI*i/NF);
for(var k=0;k<NB;k++)for(var n=0;n<NF;n++){var a=2*Math.PI*k*n/NF;COS[k*NF+n]=Math.cos(a);SIN[k*NF+n]=Math.sin(a)}
function filters(){var sr=16000,fft=new Float64Array(NB);for(var i=0;i<NB;i++)fft[i]=i*sr/NF;
 var mels=new Float64Array(NM+2),freqs=new Float64Array(NM+2),maxm=45.245640471924965,fsp=200/3,mlh=1000,mlm=mlh/fsp,ls=Math.log(6.4)/27;
 for(i=0;i<NM+2;i++){mels[i]=maxm*i/(NM+1);freqs[i]=fsp*mels[i];if(mels[i]>=mlm)freqs[i]=mlh*Math.exp(ls*(mels[i]-mlm))}
 var W=new Float32Array(NM*NB);for(var m=0;m<NM;m++){var en=2/(freqs[m+2]-freqs[m]);for(var j=0;j<NB;j++){var lo=-(freqs[m]-fft[j])/(freqs[m+1]-freqs[m]),up=(freqs[m+2]-fft[j])/(freqs[m+2]-freqs[m+1]);W[m*NB+j]=Math.max(0,Math.min(lo,up))*en}}return W}
G.logMel=function(x){if(!FB)FB=filters();var P=NF/2,L=x.length+2*P,y=new Float32Array(L);
 for(var i=0;i<L;i++){var j=i-P;if(j<0)j=-j;else if(j>=x.length)j=2*(x.length-1)-j;y[i]=x[j]}
 var nfr=1+Math.floor((L-NF)/HOP)-1;if(nfr<1)nfr=1;var out=new Float32Array(NM*nfr),fr=new Float32Array(NF),pw=new Float32Array(NB),mx=-1e9;
 for(var t=0;t<nfr;t++){var o=t*HOP;for(i=0;i<NF;i++)fr[i]=y[o+i]*WIN[i];
  for(var k=0;k<NB;k++){var re=0,im=0,b=k*NF;for(var n=0;n<NF;n++){re+=fr[n]*COS[b+n];im-=fr[n]*SIN[b+n]}pw[k]=re*re+im*im}
  for(var m=0;m<NM;m++){var s=0,c=m*NB;for(k=0;k<NB;k++)s+=FB[c+k]*pw[k];var v=Math.log10(Math.max(s,1e-10));out[m*nfr+t]=v;if(v>mx)mx=v}}
 for(i=0;i<out.length;i++)out[i]=(Math.max(out[i],mx-8)+4)/4;
 return {data:out,frames:nfr}};
})(typeof window!=='undefined'?window:globalThis);
