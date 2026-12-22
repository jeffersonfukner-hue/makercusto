// Texturas prontas: cada uma é uma função de altura (0 a 1). x e y vêm em "repetições" (mm divididos pelo tamanho do desenho).
window.TEXTURAS=(()=>{
const fr=x=>x-Math.floor(x),lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)},TAU=Math.PI*2;
const az=(i,j)=>fr(Math.sin(i*127.1+j*311.7)*43758.5453);
const ru=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j);return(az(i,j)*(1-u)+az(i+1,j)*u)*(1-v)+(az(i,j+1)*(1-u)+az(i+1,j+1)*u)*v};
const cel=(x,y)=>[fr(x)-.5,fr(y)-.5,(Math.floor(x)+Math.floor(y))&1];
const T=[
['escamas','Escamas','Animais',5,(x,y)=>{const f=Math.floor(y*2);for(let r=f+1;r>f-2;r--){const a=fr(x+(r&1)*.5)-.5,b=y-r/2,d=Math.hypot(a,b);if(d<.56)return lim(1.05-d*1.35)}return 0}],
['crocodilo','Crocodilo','Animais',6,(x,y)=>{const i=Math.floor(x),j=Math.floor(y*1.3);let a=9,b=9;for(let m=-1;m<2;m++)for(let n=-1;n<2;n++){const d=Math.hypot(i+m+.5+(az(i+m,j+n)-.5)*.6-x,(j+n+.5+(az(j+n,i+m)-.5)*.6-y*1.3));if(d<a){b=a;a=d}else if(d<b)b=d}return ss(.03,.3,b-a)}],
['zebra','Zebra','Animais',8,(x,y)=>ss(.35,.65,.5+.5*Math.sin(TAU*(x*.9+1.5*ru(x*.7,y*.55))))],
['folhas','Folhas','Plantas',9,(x,y)=>{const[a,b,p]=cel(x,y),k=Math.SQRT1_2,t=(p?a+b:a-b)*k,s=(p?a-b:a+b)*k,w=.25*Math.cos(Math.PI*lim(t/1.1,-.5,.5));if(Math.abs(s)>w)return 0;const v=ss(.012,.04,Math.abs(s)),n=ss(.1,.3,Math.abs(fr(t*7-Math.abs(s)*6)-.5)*2);return ss(0,.05,w-Math.abs(s))*(.35+.65*v*(.55+.45*n))}],
['madeira','Madeira','Plantas',7,(x,y)=>lim(.12+.6*(.5+.5*Math.sin(TAU*(y*1.5+2.2*ru(x*.28,y*.55))))+.3*ru(x*1.1,y*11))],
['bambu','Bambu','Plantas',6,(x,y)=>{const i=Math.floor(x),a=fr(x)*2-1,n=Math.abs(fr(y*.33+az(i,3))-.5);return Math.sqrt(Math.max(0,1-a*a))*(n<.035?1:n<.065?.55:.82)}],
['flores','Flores','Florais',9,(x,y)=>{const l=Math.floor(y),a=fr(x+(l&1)*.5)-.5,b=fr(y)-.5,r=Math.hypot(a,b),q=Math.atan2(b,a)+l,R=.33+.12*Math.cos(q*5);if(r<.09)return 1;if(r<.125)return .2;return ss(0,.07,R-r)*(.5+.4*Math.abs(Math.cos(q*2.5)))}],
['arabesco','Arabesco','Florais',11,(x,y)=>{const[a,b,p]=cel(x,y),r=Math.hypot(a,b),q=Math.atan2(b,a)*(p?1:-1)/TAU;if(r<.47)return ss(.42,.78,1-Math.abs(fr(r*4.6+q)-.5)*2)*ss(.47,.43,r);const c=Math.hypot(Math.abs(a)-.5,Math.abs(b)-.5);return ss(.15,.09,c)}],
['losangos','Losangos','Geométricas',5,(x,y)=>ss(.02,.16,.5-Math.max(Math.abs(fr(x+y)-.5),Math.abs(fr(x-y)-.5)))],
['colmeia','Colmeia','Geométricas',6,(x,y)=>{const S=1.7320508,m=(v,s)=>v-Math.floor(v/s)*s;const a=[m(x,1)-.5,m(y,S)-S/2],b=[m(x-.5,1)-.5,m(y-S/2,S)-S/2],g=Math.hypot(...a)<Math.hypot(...b)?a:b,X=Math.abs(g[0]),Y=Math.abs(g[1]);return ss(.04,.1,.5-Math.max(X,X*.5+Y*.8660254))}],
['piramides','Pirâmides','Geométricas',5,(x,y)=>1-2*Math.max(Math.abs(fr(x)-.5),Math.abs(fr(y)-.5))],
['ondas','Ondas','Geométricas',5,(x,y)=>.5+.5*Math.sin(TAU*(y+.22*Math.sin(TAU*x*.5)))],
['trancado','Trançado','Tecidos',5,(x,y)=>{let[a,b,p]=cel(x,y);if(p)[a,b]=[b,a];return Math.cos(Math.PI*a)*.55*ss(.5,.4,Math.abs(b))+.45*ss(.5,.4,Math.abs(b))}],
['trico','Tricô','Tecidos',6,(x,y)=>{const s=Math.abs(fr(x)-.5),l=(s-.25)*4,k=fr(y*1.25-s*1.1);return Math.sqrt(Math.max(0,1-l*l))*(.35+.65*Math.sin(Math.PI*k))}]];
return T.map(([id,nome,grupo,tam,h])=>({id,nome,grupo,tam,h}))})();
