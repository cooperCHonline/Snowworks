// Titelbild: gemaltes Bild in Ebenen statt der laufenden 3D-Welt. Himmel, Gipfel, Hang und Fahrzeuge sind Bilder aus dem Spiel (img/titel),
// Bahnen, Glitzern und Flocken zeichnet eine kleine Leinwand mit höchstens 30 Bildern pro Sekunde.
// Steht schon beim Laden da und verschwindet beim Spielstart. Fehlt ein Bild, bleibt die 3D-Szene als Titelbild (siehe loop in game.js)
{
const V='?v=6.8',ORT='img/titel/',tb=document.getElementById('tb'),bn=tb.firstElementChild,ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches,L={},S={};
let DATEN=null,n='',W=0,H=0,D,cv,x,q=1,mx=0,my=0,sx=0,sy=0,last=0,aus=false,offen=0,T=9,tempo=0,gut=0,vor=0,gemalt=false;
const spielt=()=>typeof G!=='undefined'&&G.title===false;
const lage=(e,b)=>{e.style.left=b[0]*100+'%';e.style.top=b[1]*100+'%';e.style.width=b[2]*100+'%';e.style.height=b[3]*100+'%'};
const fehlt=()=>{window.titelbildDa=false;weg()};
const bild=(k,b,end='.webp')=>{const i=new Image();i.alt='';lage(i,b);const m=n;offen++;i.onload=()=>{if(m===n&&!--offen){tb.classList.add('da');window.titelbildDa=!aus}};i.onerror=()=>{if(m===n)fehlt()};i.src=ORT+k+end+V;bn.append(i);return i};
const auf=()=>{if(aus||!DATEN)return;const w=innerWidth,h=innerHeight,m=h>w*1.05?'hoch':'quer',a=m==='hoch'?.5:16/9;
 if(m!==n){n=m;offen=0;D=DATEN[m];bn.textContent='';const B=DATEN.box;L.h=bild('himmel',m==='hoch'?[-.9,-.02,2.9,.5]:[-.12,-.02,1.3,.47],'.jpg');L.g=bild(m+'_gipfel',B[m+'_gipfel']);L.m=bild(m+'_hang',B[m+'_hang']);cv=document.createElement('canvas');lage(cv,[0,0,1,1]);bn.append(cv);x=cv.getContext('2d');L.f=bild(m+'_cat',B[m+'_cat'])}
 H=Math.max(h,w/a)*1.035;W=H*a;bn.style.cssText=`width:${W}px;height:${H}px;left:${(w-W)*(m==='hoch'?.42:.62)}px;top:${(h-H)*(m==='hoch'?.5:.8)}px`;q=Math.min(devicePixelRatio||1,Math.max(1,1800/Math.max(W,H)));cv.width=W*q;cv.height=H*q;gemalt=false};
const an=(P,s)=>{let a=0,b=P.length-1;if(s<=P[0][0]||s>=P[b][0])return null;while(b-a>1){const m=a+b>>1;P[m][0]<=s?a=m:b=m}const A=P[a],B=P[b],k=(s-A[0])/(B[0]-A[0]);return A.map((v,i)=>v+(B[i]-v)*k)};
const FL=Array.from({length:26},(_,i)=>({x:(i*.618)%1,y:(i*.381+.13)%1,z:.4+(i*.271)%.6}));
const mal=t=>{const w=cv.width,h=cv.height;x.clearRect(0,0,w,h);const st=[];
 for(const b of D.bahnen){const v=b.i===2?2.6:3.6,im=S['s'+b.i+b.r],bx=DATEN.box['s'+b.i+b.r],e=b.P[b.P.length-1][0];if(!im.naturalWidth)continue;const o=(t*v)%b.gap;for(let s=(b.r?b.gap-o:o);s<e;s+=b.gap){const p=an(b.P,s);if(!p||p[4]<.5||p[1]<-.15||p[1]>1.15)continue;st.push([p[3],im,bx,p,b])}}
 st.sort((a,b)=>a[0]-b[0]);for(const [,im,bx,p,b] of st){const g=p[3]*h/DATEN.anker['s'+b.i+b.r][1],rand=Math.min(1,(p[0]-b.P[0][0])/5+.0,(b.P[b.P.length-1][0]-p[0])/8);x.globalAlpha=Math.max(0,rand);const [y0,ek]=DATEN.anker['s'+b.i+b.r],sw=Math.sin(t*1.1+p[0]*.02)*.02;x.save();x.translate(p[1]*w,p[2]*h);x.rotate(sw);x.drawImage(im,(bx[0]-.5)*g,(bx[1]-y0)*g,bx[2]*g,bx[3]*g);x.restore()}x.globalAlpha=1;
 x.globalAlpha=1;x.fillStyle='#fff';for(let i=0;i<34;i++){const a=Math.sin(t*1.7+i*2.4)**24;if(a<.05)continue;const X=((i*.6180)%1)*w,Y=(.62+((i*.377)%1)*.36)*h,r=h*.0032*a;x.globalAlpha=a;x.beginPath();x.moveTo(X-r*2,Y);x.quadraticCurveTo(X,Y,X,Y-r*2);x.quadraticCurveTo(X,Y,X+r*2,Y);x.quadraticCurveTo(X,Y,X,Y+r*2);x.quadraticCurveTo(X,Y,X-r*2,Y);x.fill()}
 for(const f of FL){const X=((f.x+t*.012*f.z+Math.sin(t*.5+f.y*9)*.01)%1)*w,Y=((f.y+t*.02*f.z)%1)*h;x.globalAlpha=.55*f.z;x.beginPath();x.arc(X,Y,h*.0017*f.z,0,7);x.fill()}x.globalAlpha=1};
const weg=()=>{if(aus)return;aus=true;removeEventListener('resize',auf);tb.classList.add('weg');setTimeout(()=>{tb.hidden=true;bn.textContent='';if(cv)cv.width=cv.height=1},400)};
// Beim Laden steht das Bild still, das Gerät hat dann genug zu tun. Bewegt wird erst, wenn 25 Bilder nacheinander flüssig kamen, und dann sanft vom gleichen Bild aus
const laedt=()=>{const l=document.getElementById('load');return!!l&&!l.hidden};
const setz=()=>{const b=(e,k,d=0)=>{e.style.transform=`translate3d(${(-sx*k*W+d).toFixed(2)}px,${(-sy*k*.5*W).toFixed(2)}px,0)`};b(L.h,.0012,Math.sin(T*.012)*W*.07);b(L.g,.0022);b(L.m,.0052);b(cv,.0052);b(L.f,.0105);mal(T)};
const lauf=z=>{if(aus)return;if(spielt())return weg();requestAnimationFrame(lauf);if(!cv)return;const d=z-vor;vor=z;
 if(!tempo){if(!gemalt&&Object.values(S).every(i=>i.complete)){gemalt=true;setz()}gut=!laedt()&&!ruhig&&!document.hidden&&d<45?gut+1:0;if(gut<25)return;tempo=.001;last=z;return}
 if(z-last<31)return;const dt=Math.min(.05,(z-last)/1000);last=z;tempo=Math.min(1,tempo+dt/1.8);T+=dt*tempo;sx+=((mx||Math.sin(T*.16)*.7)-sx)*.05*tempo;sy+=((my||Math.sin(T*.11)*.5)-sy)*.05*tempo;setz()};
window.titelbildLage=()=>({T,tempo,gemalt});
addEventListener('pointermove',e=>{if(!aus&&e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1}});addEventListener('resize',auf);
if(new URLSearchParams(location.search).has('test'))weg();else fetch(ORT+'daten.json'+V).then(r=>r.json()).then(d=>{if(aus)return;DATEN=d;for(const k of ['s20','s21','s30','s31']){S[k]=new Image();S[k].src=ORT+k+'.webp'+V}auf();requestAnimationFrame(lauf)}).catch(fehlt);
}
