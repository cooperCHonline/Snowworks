// Titelbild: ein gemaltes Bild (img/titel/quer.jpg und hoch.jpg, _m für kleine Bildschirme), darüber eine Leinwand mit höchstens 30 Bildern pro Sekunde:
// Gondeln am Seil, Sonnenschein, Glitzern im Schnee, Flocken und das Drehlicht am Töff. Die Punkte unten sind Anteile der Bildbreite und Bildhöhe.
// Steht schon beim Laden da und verschwindet beim Spielstart. Fehlt ein Bild, bleibt die 3D-Szene als Titelbild (siehe loop in game.js)
{
const V='?v=12.1',ORT='img/titel/',tb=document.getElementById('tb'),bn=tb.firstElementChild,ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
// auf/ab: Seile vom Tal (rechts) zum Berg, z: Höhe einer Kabine an dieser Stelle. boden: ab hier glitzert der Schnee
const D={
 quer:{wer:[.757,.84,.225],a:2400/1357,lx:.62,ly:.62,boden:.46,sonne:[1.0,.215,.34],licht:[.6595,.634,.055],rand:.532,z:[[.525,.011],[.60,.022],[.66,.046],[.80,.082],[1.02,.15]],
  seil:[[[.525,.3262],[.55,.3230],[.575,.3120],[.60,.2980],[.625,.2815],[.64,.2715],[.662,.2665],[.684,.2647],[.70,.2625],[.75,.2485],[.80,.2277],[.85,.2075],[.90,.1806],[.95,.1500],[1.0,.1180],[1.08,.066]],
   [[.525,.3264],[.55,.3235],[.575,.3150],[.60,.3027],[.625,.2875],[.645,.2752],[.662,.2685],[.684,.2650],[.70,.2632],[.75,.2505],[.80,.2310],[.85,.2100],[.90,.1870],[.95,.1600],[1.0,.1300],[1.08,.082]]]},
 hoch:{wer:[.18,.548,.112],a:1400/2476,lx:.10,ly:.42,boden:.46,sonne:[1.0,.300,.30],licht:[.2186,.5475,.03],rand:.383,z:[[.375,.008],[.43,.013],[.55,.02],[.69,.036],[.82,.052],[1.04,.08]],
  seil:[[[.375,.3695],[.39,.3645],[.407,.3585],[.43,.3583],[.45,.3595],[.475,.3625],[.50,.3630],[.525,.3625],[.55,.3610],[.575,.3588],[.60,.3560],[.625,.3525],[.64,.3490],[.675,.3444],[.70,.3425],[.725,.3402],[.75,.3380],[.775,.3350],[.80,.3310],[.85,.3230],[.90,.3135],[.95,.3037],[1.0,.2937],[1.08,.277]],
   [[.375,.3702],[.40,.3658],[.42,.3620],[.44,.3620],[.45,.3626],[.475,.3658],[.50,.3672],[.525,.3674],[.55,.3667],[.575,.3653],[.60,.3632],[.625,.3600],[.65,.3570],[.675,.3540],[.70,.3506],[.75,.3467],[.80,.3420],[.85,.3344],[.90,.3263],[.95,.3184],[1.0,.3100],[1.08,.297]]]}};
let mw=0,mh=0,n='',B,W=0,H=0,im,cv,x,q=1,mx=0,my=0,sx=0,sy=0,last=0,aus=false,T=9,tempo=0,gut=0,vor=0,gemalt=false;const K=[new Image(),null],WER=new Image();let SCH=null;
const spielt=()=>typeof G!=='undefined'&&G.title===false,zw=(P,v,i=0,j=1)=>{let a=0;while(a<P.length-2&&P[a+1][i]<=v)a++;const A=P[a],C=P[a+1],k=Math.max(0,Math.min(1,(v-A[i])/(C[i]-A[i])));return A[j]+(C[j]-A[j])*k};
const weg=()=>{if(aus)return;aus=true;removeEventListener('resize',auf);tb.classList.add('weg');setTimeout(()=>{tb.hidden=true;bn.textContent='';if(cv)cv.width=cv.height=1},400)};
const fehlt=()=>{window.titelbildDa=false;weg()};
// Weg am Seil in Kabinenhöhen messen: weit weg fahren die Gondeln langsamer und enger, wie in echt
for(const k in D)D[k].bahn=D[k].seil.map(P=>{const S=[],E=P[P.length-1][0];let s=0,ox=P[0][0],oy=P[0][1];for(let i=0;i<=160;i++){const X=P[0][0]+(E-P[0][0])*i/160,Y=zw(P,X),z=zw(D[k].z,X);s+=Math.hypot((X-ox)*D[k].a,Y-oy)/z;ox=X;oy=Y;S.push([s,X,Y,z])}return S});
const auf=()=>{if(aus)return;const w=mw=innerWidth,h=mh=innerHeight,m=h>w*1.05?'hoch':'quer';
 if(m!==n){n=m;B=D[m];bn.textContent='';im=new Image();im.alt='';im.style.cssText='left:0;top:0;width:100%;height:100%';im.onload=()=>{if(m===n){tb.classList.add('da');window.titelbildDa=!aus}};im.onerror=()=>{if(m===n)fehlt()};
  const px=Math.max(w,h*B.a)*Math.min(devicePixelRatio||1,2);im.src=ORT+m+(px<(m==='hoch'?1000:1700)||Math.min(w,h)<520?'_m':'')+'.jpg'+V;bn.append(im);cv=document.createElement('canvas');cv.style.cssText='left:0;top:0;width:100%;height:100%';bn.append(cv);x=cv.getContext('2d')}
 H=Math.max(h,w/B.a)*1.03;W=H*B.a;bn.style.cssText=`width:${W}px;height:${H}px;left:${(w-W)*B.lx}px;top:${(h-H)*B.ly}px`;q=Math.min(devicePixelRatio||1,Math.max(1,1800/Math.max(W,H)));cv.width=W*q;cv.height=H*q;gemalt=false};
const FL=Array.from({length:30},(_,i)=>({x:(i*.618)%1,y:(i*.381+.13)%1,z:.35+(i*.271)%.65}));
const schein=(X,Y,r,c0,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${c0},${a})`);g.addColorStop(.35,`rgba(${c0},${a*.35})`);g.addColorStop(1,`rgba(${c0},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)};
const mal=t=>{const w=cv.width,h=cv.height;x.clearRect(0,0,w,h);
 const st=[];if(K[0].naturalWidth)B.bahn.forEach((S,r)=>{const e=S[S.length-1][0],gap=5.2;for(let s=r?gap-(t*.42+2.1)%gap:(t*.42)%gap;s<e;s+=gap){const X=zw(S,s,0,1);if(X<B.rand)continue;st.push([zw(S,s,0,3),X,zw(S,s,0,2),r])}});
 st.sort((a,b)=>a[0]-b[0]);for(const [z,X,Y,r] of st){const g=z*h,b=K[r]||K[0],f=b.naturalWidth?b.naturalWidth/b.naturalHeight:b.width/b.height,gr=r?1-GR[0]:GR[0];x.globalAlpha=Math.min(1,(X-B.rand)/.02);x.save();x.translate(X*w,Y*h);x.rotate(Math.sin(t*1.1+X*30)*.025);x.drawImage(b,-gr*g*f,-GR[1]*g,g*f,g);x.restore()}x.globalAlpha=1;
  // Cooper steht klein vor dem Bully, im Hochformat weiter oben auf der Piste (wer: Fusspunkt und Höhe), mit Schatten nach links wie bei den Fahrzeugen
 if(WER.naturalWidth){const [fx,fy,fh]=B.wer,g=fh*h,f=WER.naturalWidth/WER.naturalHeight;if(!SCH){SCH=document.createElement('canvas');SCH.width=200*f|0;SCH.height=200;const c=SCH.getContext('2d');c.drawImage(WER,0,0,SCH.width,200);c.globalCompositeOperation='source-in';c.fillStyle='#1b2f63';c.fillRect(0,0,SCH.width,200)}x.save();x.translate(fx*w,fy*h-g*.012);x.transform(1,0,1.25,.07,0,0);x.globalAlpha=.45;x.drawImage(SCH,-g*f/2,-g*.99,g*f,g);x.restore();x.globalAlpha=1;x.imageSmoothingQuality='high';x.drawImage(WER,fx*w-g*f/2,fy*h-g,g*f,g)}
 x.globalCompositeOperation='lighter';const [ox,oy,or]=B.sonne;schein(ox*w,oy*h,or*h*(1+.05*Math.sin(t*.6)),'255,196,120',.30+.08*Math.sin(t*.45));
 const bl=Math.max(0,Math.sin(t*4.2))**6;if(bl>.02)schein(B.licht[0]*w,B.licht[1]*h,B.licht[2]*h*(.7+.5*bl),'255,150,30',.95*bl);x.globalCompositeOperation='source-over';
 x.fillStyle='#fff';for(let i=0;i<44;i++){const a=Math.sin(t*1.7+i*2.4)**24;if(a<.05)continue;const X=((i*.6180)%1)*w,Y=(B.boden+((i*.377)%1)*(1-B.boden))*h,r=h*.0034*a*(.5+Y/h);x.globalAlpha=a;x.beginPath();x.moveTo(X-r*2,Y);x.quadraticCurveTo(X,Y,X,Y-r*2);x.quadraticCurveTo(X,Y,X+r*2,Y);x.quadraticCurveTo(X,Y,X,Y+r*2);x.quadraticCurveTo(X,Y,X-r*2,Y);x.fill()}
 for(const f of FL){const X=((f.x-t*.014*f.z+Math.sin(t*.5+f.y*9)*.01+99)%1)*w,Y=((f.y+t*.02*f.z)%1)*h;x.globalAlpha=.6*f.z;x.beginPath();x.arc(X,Y,h*.0019*f.z,0,7);x.fill()}x.globalAlpha=1};
const GR=[.52,.045]; // Aufhängepunkt der Kabine im Bild gondel.webp
// Beim Laden steht das Bild still, das Gerät hat dann genug zu tun. Bewegt wird erst, wenn 25 Bilder nacheinander flüssig kamen, und dann sanft vom gleichen Bild aus
const laedt=()=>{const l=document.getElementById('load');return!!l&&!l.hidden};
const setz=()=>{const k=1.012+.010*Math.sin(T*.05);bn.style.transform=`translate3d(${(-sx*.006*W).toFixed(2)}px,${(-sy*.004*W).toFixed(2)}px,0) scale(${k.toFixed(4)})`;mal(T)};
const lauf=z=>{if(aus)return;if(spielt())return weg();requestAnimationFrame(lauf);if(innerHeight!==mh||innerWidth!==mw)auf();/* das iPhone meldet die neue Höhe nicht immer */if(!cv)return;const d=z-vor;vor=z;
 if(!tempo){if(!gemalt&&K[0].complete&&im.complete){gemalt=true;setz()}gut=!laedt()&&!ruhig&&!document.hidden&&d<45?gut+1:0;if(gut<25)return;tempo=.001;last=z;return}
 if(z-last<31)return;const dt=Math.min(.05,(z-last)/1000);last=z;tempo=Math.min(1,tempo+dt/1.8);T+=dt*tempo;sx+=((mx||Math.sin(T*.16)*.7)-sx)*.05*tempo;sy+=((my||Math.sin(T*.11)*.5)-sy)*.05*tempo;setz()};
window.titelbildLage=()=>({T,tempo,gemalt});
addEventListener('pointermove',e=>{if(!aus&&e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1}});addEventListener('resize',auf);
if(new URLSearchParams(location.search).has('test'))weg();else{K[0].onload=()=>{const c=document.createElement('canvas');c.width=K[0].naturalWidth;c.height=K[0].naturalHeight;const g=c.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(K[0],0,0);K[1]=c;gemalt=false};K[0].src=ORT+'gondel.webp'+V;WER.onload=()=>{gemalt=false};WER.src='img/leute/cooper_klein.webp';auf();requestAnimationFrame(lauf)}
}
