/* ---------- 3D: los personajes, gallinas y zorro ----------
   Las mallas, los huesos y los pesos vienen en modelos.json (los saca herramientas/modelos/ligero.py).
   Aquí van la piel, el plumaje con semilla, los ojos, lo que cuelga y los controles que mueve gallinero.js.
   Cada personaje es una malla con huesos, más ojos y párpados: pocas llamadas de dibujo. Antes de dibujar se llama a pon(dt). */
const PERSONAJES=(T,{COL,clay,gloss,fuse,soft,ball,grp,clamp},J)=>{
const pasos=(a,b)=>J.fino?b:a; /* J.fino: mallas finas, solo para sacar íconos y portada (herramientas/imagenes.py) */
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),M4=()=>new T.Matrix4(),Q=()=>new T.Quaternion(),mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const tr=(x,y,z)=>M4().makeTranslation(x,y,z),rx=a=>M4().makeRotationX(a),ry=a=>M4().makeRotationY(a),rz=a=>M4().makeRotationZ(a),esc=(x,y,z)=>M4().makeScale(x,y,z),SX=esc(-1,1,1),espejo=m=>M4().multiplyMatrices(SX,m).multiply(SX);
const en=(p,m)=>tr(p.x,p.y,p.z).multiply(m).multiply(tr(-p.x,-p.y,-p.z)),gira=(p,x,y,z)=>en(p,M4().makeRotationFromEuler(new T.Euler(x,y,z))),qe=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ')),lado=(v,s)=>V(v.x*s,v.y,v.z);
/* hueso con el largo en Y y el doblez hacia atrás en -Z */
const marco=(o,t,b,k=1)=>{const y=t.clone().normalize(),z=b.clone().addScaledVector(y,-b.dot(y)).normalize().negate(),x=V().crossVectors(y,z);return M4().makeBasis(x,y.multiplyScalar(k),z).setPosition(o)};

/* ----- leer las mallas: números chicos, guardados como diferencias ----- */
const lee=(j,k,A)=>{const b=atob(j[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const malla=j=>{const n=j.v,pos=new Float32Array(n*3),nor=new Float32Array(n*3),D=new Float32Array(n*5),ao=new Float32Array(n).fill(1),F=new Float32Array(n*4),p=lee(j,'p',Int16Array),m=lee(j,'n',Int8Array),q=lee(j,'i',Int16Array),idx=new Uint16Array(q.length);
 for(let k=0;k<3;k++)for(let i=0,a=0;i<n;i++){a=(a+p[k*n+i])&65535;pos[i*3+k]=j.o[k]+a*j.e;nor[i*3+k]=m[k*n+i]/127}
 for(let i=0,a=0;i<q.length;i++)idx[i]=a=(a+q[i])&65535;
 if(j.d){const d=lee(j,'d',Uint8Array);for(let i=0;i<n;i++)for(let k=0;k<5;k++)D[i*5+k]=d[k*n+i]/255*.12}else for(let i=0;i<n;i++)D.set([0,9,9,9,9],i*5);
 if(j.a){const a=lee(j,'a',Uint8Array);for(let i=0;i<n;i++)ao[i]=a[i]/255}
 if(j.f){const f=lee(j,'f',Int16Array);for(let i=0;i<n;i++){const a=f[n+i]/32767*Math.PI;F.set([f[i]/1e3,Math.cos(a),Math.sin(a),1],i*4)}}
 return{n,pos,nor,D,ao,F,idx,h:j.h&&lee(j,'h',Uint8Array)}};
/* junta piezas en una sola malla con huesos; peso(i,x,y) dice a cuáles sigue cada punto */
const armar=()=>{const P=[],N=[],D=[],E=[],F=[],H=[],W=[],I=[];let off=0;const v=V(),n=V(),nm=new T.Matrix3();return{
 pieza(q,m,peso,fF,esp){if(m)nm.getNormalMatrix(m);for(let i=0;i<q.n;i++){v.fromArray(q.pos,i*3);n.fromArray(q.nor,i*3);const x=v.x,y=v.y;if(m){v.applyMatrix4(m);n.applyMatrix3(nm).normalize()}const s=esp?-1:1;P.push(v.x*s,v.y,v.z);N.push(n.x*s,n.y,n.z);const d=i*5;D.push(q.D[d],q.D[d+1],q.D[d+2],q.D[d+3]);E.push(q.D[d+4],q.ao[i]);const f=[q.F[i*4],q.F[i*4+1],q.F[i*4+2],q.F[i*4+3]];if(fF)fF(f,x,y);F.push(...f);const w=peso(i,x,y);for(let k=0;k<4;k++){H.push(w[k]?w[k][0]:0);W.push(w[k]?w[k][1]:0)}}
  for(let i=0;i<q.idx.length;i+=3){const[a,b,c]=[q.idx[i],q.idx[i+1],q.idx[i+2]];I.push(a+off,(esp?c:b)+off,(esp?b:c)+off)}off+=q.n;return this},
 propio:q=>i=>[0,1,2,3].map(k=>[q.h[k*q.n+i],q.h[(k+4)*q.n+i]/255]),
 fin(){const g=new T.BufferGeometry();for(const[k,a,m]of[['position',P,3],['normal',N,3],['aD',D,4],['aE',E,2],['aF',F,4],['skinWeight',W,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,m));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(H,4));g.setIndex(I);return g}}};
const lisa=(j,hex,m)=>{const q=malla(j),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q.pos,3));g.setAttribute('normal',new T.BufferAttribute(q.nor,3));g.setIndex(new T.BufferAttribute(q.idx,1));return m?[g,hex]:g};

/* ----- plumaje: cada gallina nace de su número. La semilla reparte tonos y marcas pluma por pluma, siempre igual ----- */
const NC=18,NF=26,
 CLA=['#ffffff','#ffe4ee','#fff2cf','#ede6ff','#ffdcc6','#d3f5ec','#dfeeff','#ffc9d5','#f5e7d0','#f0f5bd'],
 OSC=['#b9a9d6','#ef6f9f','#e79a35','#8a6be0','#e0683a','#38a48f','#4f8bdc','#bd3d64','#a2713f','#8fa32c'];
const azar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const plumaje=c=>{const r=azar(977+c*7919),d=new Uint8Array(NC*NF*4),b=c%10,k=[1,2,1,3,4,2,1,3,2,4, 2,3,4,1,2,1,3,4,1,2][c%20]; /* 1 orilla, 2 lunar, 3 barra, 4 manchas */
 /* tonos: 0 base, 1 claro, 2 oscuro. La cabeza siempre va del color de la gallina, para reconocerla en chiquito */
 const flama=[2,2,1,2,1,2,1,1,2,2][b],capa=c>9?1:4,ala=[2,2,0,0,2,0,2,2,0,0][(b+(c>9?5:0))%10],cola=r()<.8?2:0;
 /* manchas: un autómata que junta plumas iguales, como el moteado de una gallina de verdad */
 let M=Array.from({length:NF},()=>Array.from({length:NC},()=>+(r()<.42)));for(let q=0;q<2;q++)M=M.map((f,y)=>f.map((v,x)=>{let n=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)n+=(M[clamp(y+i,0,NF-1)][(x+j+NC)%NC]);return+(n>4)}));
 /* lunares: el que cae más lejos de los demás, para que no se amontonen */
 const L=new Set(),P=[];for(let i=0;i<60;i++){let m=null,e=-1;for(let q=0;q<12;q++){const p=[5+Math.floor(r()*13),Math.floor(r()*NC)],l=Math.min(9,...P.map(o=>{const w=Math.abs(o[1]-p[1]);return Math.hypot(o[0]-p[0],Math.min(w,NC-w))}));if(l>e){e=l;m=p}}if(e<1.2)break;P.push(m);L.add(m[0]*NC+m[1])}
 for(let y=0;y<NF;y++)for(let x=0;x<NC;x++){const i=(y*NC+x)*4;let t=0,m=0,w=2;
  if(y<5){m=y<1?0:capa;w=flama}else if(k===1){m=1;w=y<8&&b?1:2}else if(k===2)m=L.has(y*NC+x)?2:0;else if(k===3){m=3;w=y%2||!b?2:1}else t=M[y][x]?2:0;
  d.set([t*85,m*51,w*85,Math.floor(r()*256)],i)}
 const tx=new T.DataTexture(d,NC,NF,T.RGBAFormat);tx.magFilter=tx.minFilter=T.NearestFilter;tx.wrapS=T.RepeatWrapping;tx.needsUpdate=true;
 return{tx,tonos:[COL[b],CLA[b],OSC[b]].map(h=>new T.Color(h)),k:new T.Vector4(0,ala,cola,k),cresta:.88+r()*.3,ladeo:(r()-.5)*.3}};
/* ----- piel: cada punto guarda qué tan lejos está de cada color y se pinta el más cercano, con borde nítido.
   Las plumas se calculan por punto de pantalla, en tejas, cada fila encima de la siguiente ----- */
const PLUMAS=`
uniform vec3 uT[3];uniform sampler2D uM;uniform vec4 uK;varying vec4 vF;vec2 cuesta=vec2(0.);
vec3 tono(float i){return i<.5?uT[0]:i<1.5?uT[1]:uT[2];}
float teja(vec2 p,float pt){float y=max(0.,(p.y-.5265)/.5265),a=length(vec2(p.x,y)),b=abs(p.x)+pow(y,1.25);return mix(a,b,pt);}
vec3 una(vec2 p,vec2 id,float r,float f){vec4 k=texture2D(uM,(id+.5)/vec2(${NC}.,${NF}.))*vec4(3.,5.,3.,1.);vec3 c=tono(k.x)*(1.+(k.w-.5)*.07),m=tono(k.z);float g=floor(k.y+.5),w=0.;
 if(g>.5&&g<1.5)w=smoothstep(-f,f,r-.80);else if(g>1.5&&g<2.5)w=1.-smoothstep(-f,f,length(vec2(p.x*.85,(p.y-.80)*1.75))-.33);else if(g>2.5&&g<3.5)w=1.-smoothstep(-f,f,abs(p.y-.80-.05*p.x*p.x)*3.4-.22);else if(g>3.5)w=(1.-smoothstep(-f,f,abs(p.x)*1.5-.34*(1.05-p.y)*1.6))*.75;
 return mix(c,m,w);}
vec3 larga(vec4 F){float u=F.x,v=F.y,k=F.z,fv=fwidth(v)+.002,fu=fwidth(u)+.001,t=uK.w,q=u>.6?length(vec2(v,(u-.6)/.4)):abs(v);vec4 m=texture2D(uM,vec2((k+.5)/${NC}.,(${NF}.-.5)/${NF}.));float o=k>7.5?uK.z:uK.y;vec3 c=tono(o)*(1.+(m.w-.5)*.10),d=tono(o<.5?2.:0.);float w=0.;
 if(t<1.5)w=smoothstep(-.02-fv,-.02+fv,q-.80);else if(t<2.5)w=1.-smoothstep(-fv,fv,length(vec2(v*.9,(u-.82)*3.0))-.42);else if(t<3.5)w=smoothstep(-fu*4.6,fu*4.6,abs(fract(u*4.6+.12*v*v)-.5)-.34)*smoothstep(.3,.36,u);else if(m.w>.5)w=smoothstep(-fu,fu,u-.80+.10*v*v);
 c=mix(c,d,w);cuesta=-vec2(dFdx(v),dFdy(v))*v*.55;return c*(1.-.20*(1.-smoothstep(.030,.030+fv,abs(v)))*(1.-smoothstep(.80,.92,u)))*mix(.66,1.,smoothstep(.10,.55,u));}
vec3 plumas(vec4 F){if(F.w>1.5&&F.w<2.5)return larga(F);
 float q=F.x,pl=step(2.5,F.w),a,fa;vec2 da,dq=vec2(dFdx(q),dFdy(q));if(pl>.5){a=F.y*1.7+8.;da=vec2(dFdx(a),dFdy(a));}else{a=atan(F.z,F.y)*${NC}./6.2831853;vec2 z=vec2(F.y,F.z),zx=dFdx(z),zy=dFdy(z);da=vec2(z.x*zx.y-z.y*zx.x,z.x*zy.y-z.y*zy.x)/max(dot(z,z),1e-4)*${NC}./6.2831853;}fa=abs(da.x)+abs(da.y);if(q<.0)return tono(uK.x);
 float fq=abs(dq.x)+abs(dq.y),j=floor(q),t=q-j,f=max((fa*2.+fq*.96)*.55,.004),det=1.-smoothstep(.16,.50,max(fq,fa)),o1=.5*mod(j+1.,2.),o2=.5*mod(j,2.),J=j+pl*9.;vec2 p1=vec2((fract(a+o1)-.5)*2.,(t+1.)/1.9),p2=vec2((fract(a+o2)-.5)*2.,t/1.9);
 float r1=teja(p1,1.-step(5.5,J)),r2=teja(p2,1.-step(4.5,J)),s=smoothstep(1.-f,1.+f,r1);
 vec3 c1=vec3(0.),c2=vec3(0.);if(pl>.5&&uK.y>.5)c1=c2=tono(uK.y);else{if(s<1.||det<1.)c1=J<.5?tono(uK.x):una(p1,vec2(mod(floor(a+o1),${NC}.),J-1.),r1,f);if(s>0.||det<1.)c2=una(p2,vec2(mod(floor(a+o2),${NC}.),J),r2,f);}
 vec3 c=mix(c1*(1.+.05*smoothstep(.6,1.,r1)),c2*(1.-.30*exp(-max(0.,r1-1.)*4.5)),s);cuesta=(dq*.30-da*mix(p1.x*(.5+.5*p1.y),p2.x*.5,s)*.62)*det;return mix(mix(c1,c2,.4),c,det);}
vec3 relieve(vec3 pos,vec3 n,vec2 h){vec3 dx=dFdx(pos),dy=dFdy(pos),r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(h.x*r1+h.y*r2);float l=length(g),M=abs(d)*.6;if(l>M)g*=M/l;return normalize(abs(d)*n-g);}`;
const piel=(pal,P)=>{const m=new T.MeshStandardMaterial({roughness:.72}),uP={value:pal.map(h=>new T.Color(h))};if(P)uP.value[1]=P.tonos[1];m.customProgramCacheKey=()=>P?'plumas':'pelo';m.onBeforeCompile=s=>{s.uniforms.uP=uP;if(P)Object.assign(s.uniforms,{uT:{value:P.tonos},uM:{value:P.tx},uK:{value:P.k}});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aD;attribute vec2 aE;attribute vec4 aF;varying vec4 vD;varying vec2 vE;varying vec4 vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=aD;vE=aE;vF=aF;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uP[5];varying vec4 vD;varying vec2 vE;'+(P?PLUMAS:'')).replace('#include <color_fragment>',`{float e[5];e[0]=vD.x;e[1]=vD.y;e[2]=vD.z;e[3]=vD.w;e[4]=vE.x;vec3 c=vec3(0.);float W=0.,w0=0.;for(int i=0;i<5;i++){float o=9.;for(int k=0;k<5;k++)if(k!=i)o=min(o,e[k]);float q=o-e[i],f=max(fwidth(q)*.8,.0012),w=smoothstep(-f,f,q);if(i==0)w0=w;else c+=w*uP[i];W+=w;}
 c+=w0*${P?'(vF.w>.5?plumas(vF):uT[0]);cuesta*=w0':'uP[0]'};diffuseColor.rgb*=c/max(W,.001)*mix(vec3(.48,.30,.38),vec3(1.),vE.y);}`);
 if(P)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=relieve(-vViewPosition,normal,cuesta*.085);')};return m};

/* ----- ojos: el globo no gira. Se mueve el iris sobre él, así que nunca se sale ni se voltea; los párpados son
   cáscaras que se recogen debajo de la ceja. Los dos ojos van en una malla y los cuatro párpados en otra ----- */
const ojos=(papa,[cx,cy,cz,az,R,ky],iris,tinta)=>{
 const pasa=l=>{const c=Math.cos(l*az),s=Math.sin(l*az);return(P,N,k,x,y,z,a,b,d)=>{P[k]=c*x+s*z+l*cx;P[k+1]=y*ky+cy;P[k+2]=c*z-s*x+cz;b/=ky;const e=Math.hypot(a,b,d)||1;N[k]=(c*a+s*d)/e;N[k+1]=b/e;N[k+2]=(c*d-s*a)/e}},LL=[1,-1];
 const geo=(n,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setIndex(I);return g};
 /* globos */
 const NA=pasos(16,48),NB=pasos(10,32),I=[],nv=(NA+1)*(NB+1),O=new Float32Array(nv*8);for(let l=0;l<2;l++)for(let i=0;i<NB;i++)for(let k=0;k<NA;k++){const a=l*nv+i*(NA+1)+k,b=a+NA+1;I.push(a,a+1,b,a+1,b+1,b)}
 const g=geo(nv*2,I);LL.forEach((l,q)=>{const f=pasa(l);for(let i=0;i<=NB;i++)for(let k=0;k<=NA;k++){const t=(i/NB-.5)*Math.PI,u=(k/NA-.5)*4,x=Math.sin(u)*Math.cos(t),y=Math.sin(t),z=Math.cos(u)*Math.cos(t),n=q*nv+i*(NA+1)+k;f(g.attributes.position.array,g.attributes.normal.array,n*3,x*R,y*R,z*R,x,y,z);O.set([x,y,z,q],n*4)}});g.setAttribute('aO',new T.BufferAttribute(O,4));
 const U={uG:{value:[V(),V()]},uL:{value:[new T.Vector4(),new T.Vector4()]},uH:{value:[V(),V()]},uR:{value:new T.Vector2(.56,.33)},uI:{value:iris.map(c=>V(...c))}},m=new T.MeshStandardMaterial({roughness:.22});
 m.customProgramCacheKey=()=>'ojos';m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aO;varying vec4 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vO;uniform vec3 uG[2];uniform vec4 uL[2];uniform vec3 uH[2];uniform vec2 uR;uniform vec3 uI[3];float luz=0.;').replace('#include <color_fragment>',`{float e=step(.5,vO.w);vec3 g=mix(uG[0],uG[1],e),h=mix(uH[0],uH[1],e),n=normalize(vO.xyz);vec4 L=mix(uL[0],uL[1],e);float a=acos(clamp(dot(n,g),-1.,1.)),f=fwidth(a)*.9+.002,y=(n.y-g.y)/max(sin(uR.x),.05);
  vec3 c=vec3(1.,.955,.90)*mix(.86,1.,smoothstep(1.35,.5,acos(clamp(n.z,-1.,1.))));vec3 ir=mix(mix(uI[0],uI[1],smoothstep(-.75,.85,y)),uI[2],smoothstep(uR.x*.80,uR.x*.97,a));c=mix(c,ir,1.-smoothstep(uR.x-f,uR.x+f,a));c=mix(c,vec3(.012,.002,.02),1.-smoothstep(uR.y-f,uR.y+f,a));
  float th=atan(n.y,n.z);c*=1.-.45*smoothstep(-.42,.03,th-(L.x+L.y*n.x));c*=1.-.22*smoothstep(-.22,.03,(L.z+L.w*n.x)-th);
  float b=acos(clamp(dot(n,h),-1.,1.)),b2=acos(clamp(dot(n,normalize(g+vec3(.22,-.24,0.))),-1.,1.)),q=.115*clamp(uR.y/.33,.62,1.1);luz=max(1.-smoothstep(q-f,q+f,b),.55*(1.-smoothstep(q*.45-f,q*.45+f,b2)));diffuseColor.rgb*=c*(1.-luz);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(luz*.95);')};
 const globo=new T.Mesh(g,m);globo.receiveShadow=true;
 /* párpados: arriba y abajo de cada ojo */
 const NU=pasos(12,36),NV=pasos(4,9),RI=pasos(1,4),nf=NV+1+RI,ns=(NU+1)*nf,K=[],C=new Float32Array(ns*12),t0=new T.Color(tinta[0]);for(let q=0;q<4;q++){const sup=q%2===0,t1=new T.Color(tinta[sup?1:2]);for(let j=0;j<nf;j++)for(let i=0;i<=NU;i++){const a=q*ns+j*(NU+1)+i,b=a+NU+1,c=j>=NV-(sup?1:0)?t1:t0;C.set([c.r,c.g,c.b],a*3);if(j<nf-1&&i<NU)sup?K.push(a,b,a+1,b,b+1,a+1):K.push(a,a+1,b,b,a+1,b+1)}}
 const gp=geo(ns*4,K);gp.setAttribute('color',new T.BufferAttribute(C,3));const parp=new T.Mesh(gp,clay);parp.receiveShadow=true;globo.frustumCulled=parp.frustumCulled=false;papa.add(globo,parp);
 const cascara=(q,l,s,f)=>{const P=gp.attributes.position.array,N=gp.attributes.normal.array,p=pasa(l);for(let i=0;i<=NU;i++){const a=-1.5+3*i/NU,sa=Math.sin(a),ca=Math.cos(a),e=f(sa);for(let j=0;j<nf;j++){let th,r,w=0;if(j<=NV){const t=j/(NV-2),e2=e+s*.085;th=j===NV?e:j===NV-1?e+s*.078:s*1.95+(e2-s*1.95)*(1-(1-t)*(1-t));r=1.052}else{const v=(j-NV)/RI*Math.PI/2;w=Math.sin(v);th=e-s*.075*w;r=1+.052*Math.cos(v)}
  const st=Math.sin(th),ct=Math.cos(th);p(P,N,(q*ns+j*(NU+1)+i)*3,R*r*sa,R*r*ca*st,R*r*ca*ct,sa*(1-w),ca*st*(1-w)-s*ct*w,ca*ct*(1-w)+s*st*w)}}};
 let antes='';
 /* k: 0 pelones, 1 pícaro, 2 cerrados · t: inclinación · arc: ojo sonriente · ci: parpadeo · g: mirada · ir, pu: iris y pupila · di: qué tanto se abren */
 return(c,ci,ade=0)=>{const z=-.18,v=LL.map(l=>{const k=clamp(c.k+(l>0?c.kL:c.kR),0,2);let a=k<1?mix(1.21,.30,k):mix(.30,z,k-1),b=k<1?mix(-1.14,-.62,k):mix(-.62,z,k-1);a=mix(a,z,ci);b=mix(b,z,ci);const ab=clamp((a-b)/.5),t=c.t*ab*l,ar=c.arc*(1-ab*.7),gx=clamp(c.g[0]+ade-l*(az-c.di),-.78,.78),gy=clamp(c.g[1],-.45,.45);return{l,a,b,t,ar,gx,gy}});U.uR.value.set(c.ir,c.pu);
  v.forEach(({a,b,t,ar,gx,gy},q)=>{U.uL.value[q].set(a+ar,t,b+ar,0);U.uG.value[q].set(Math.sin(gx)*Math.cos(gy),Math.sin(gy),Math.cos(gx)*Math.cos(gy));const hx=gx-.25,hy=Math.min(gy+.31,a+ar+t*Math.sin(hx)-.20);U.uH.value[q].set(Math.sin(hx)*Math.cos(hy),Math.sin(hy),Math.cos(hx)*Math.cos(hy))});
  const n=v.map(o=>[o.a,o.b,o.t,o.ar].map(x=>x.toFixed(3))).join();if(n===antes)return;antes=n;v.forEach(({l,a,b,t,ar},q)=>{cascara(q*2,l,1,x=>a+t*x+ar*(1-x*x));cascara(q*2+1,l,-1,x=>Math.min(b-t*.25*x+ar*(1-x*x),a+t*x+ar*(1-x*x)-.012))});gp.attributes.position.needsUpdate=gp.attributes.normal.needsUpdate=true}};

/* ----- lo que cuelga: cresta, barbas, cola, orejas y puntas del ala siguen a su hueso con un resorte amortiguado,
   a paso fijo y con tope. Sin eso tiembla o se voltea ----- */
const colgante=(w,z,tope)=>{const X=V(),U=V(),A0=V(),A=V(),d=V(),r=V(),va=V();let vivo=0;return{suelta(){vivo=0},paso(a,dt){if(!vivo||!dt){X.copy(a);U.set(0,0,0);A0.copy(a);vivo=1;return}const n=Math.max(1,Math.round(dt*120)),h=dt/n;va.copy(a).sub(A0).divideScalar(dt);for(let i=1;i<=n;i++){A.copy(A0).lerp(a,i/n);U.addScaledVector(d.copy(A).sub(X),w*w*h).addScaledVector(r.copy(va).multiplyScalar(.55).sub(U),2*z*w*h);X.addScaledVector(U,h)}A0.copy(a)},
 atras(a,qi,tp){d.copy(X).sub(a).applyQuaternion(qi);const l=d.length();if(l>tp)d.multiplyScalar(tp/l);return d.clone()},
 giro(a,qi,eje,largo){d.copy(X).sub(a).applyQuaternion(qi).divideScalar(largo);r.crossVectors(eje,d);let l=r.length();if(l>tope){r.multiplyScalar(tope*(1+.35*Math.tanh(l/tope-1))/l);l=r.length()}return l<1e-5?Q():Q().setFromAxisAngle(r.divideScalar(l),l)}}};
const piso=(dt)=>clamp(dt||0,0,.1);

/* ===== gallina ===== */
const RG=J.gallina.rig,GR=Math.PI/180;
/* plumas del ala: dónde nacen, ángulo abierta, ángulo recogida, largo y ancho */
const PLU=[[.270,.060,16,10,.54,.80],[.310,.010,-7,2,.55,.80],[.305,-.050,-30,-7,.51,.78],[.270,-.095,-53,-17,.45,.74],[.200,-.120,-75,-28,.39,.70],[.115,-.125,-94,-41,.34,.66],[.030,-.110,-112,-55,.29,.62]];
/* plumas de la cola: vuelta, altura, largo y ancho */
const COLA=[[0,66,.86,1.14],[.34,60,.82,1.12],[-.34,60,.82,1.12],[.70,49,.74,1.06],[-.70,49,.74,1.06],[1.06,35,.62,.98],[-1.06,35,.62,.98]];
/* la pluma larga va acostada de 0 a 1 en X, con la orilla redonda y un poco de curva */
const pluma=(NU,NV)=>{const pos=[],nor=[],D=[],F=[],idx=[],W=u=>u<.6?.036+.099*sm(-.25,.62,u):.135*Math.sqrt(Math.max(0,1-((u-.6)/.4)**2)),P=(u,b)=>{const w=W(u);return V(u,w*Math.cos(b),.031*Math.pow(w/.135,.7)*Math.sin(b)-.13*u*u)};
 for(let i=0;i<=NU;i++){const s=i/NU,u=s<.5?-.02+s*1.24:.6+.4*Math.sin((s-.5)*Math.PI);for(let k=0;k<=NV;k++){const t=k/NV*2*Math.PI,p=P(u,t),v=Math.min(u,.9985),n=P(v+.001,t).sub(P(v-.001,t)).cross(P(v,t+.01).sub(P(v,t-.01))).normalize();if(n.y*Math.cos(t)+n.z*Math.sin(t)<0)n.negate();pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);D.push(0,9,9,9,9);F.push(clamp(u),p.y/.137,0,2);if(i<NU&&k<NV){const q=i*(NV+1)+k,r=q+NV+1;idx.push(q,q+1,r,q+1,r+1,r)}}}
 return{n:pos.length/3,pos,nor,D,ao:new Array(pos.length/3).fill(1),F,idx}};
const vec=k=>V(...RG[k]),HC=vec('HC'),HOM=vec('HOM'),CAD=vec('CAD'),TOB=vec('TOB'),PIE=vec('PIE'),AT=V(0,0,-1),UNO=V(1,1,1);
const cuerpoG=(()=>{const A=armar(),HU=[...RG.hu],ix=n=>{let i=HU.indexOf(n);return i<0?HU.push(n)-1:i},j=J.gallina,cu=malla(j.cuerpo),PL=pluma(pasos(7,24),pasos(5,20)),pata=malla(j.pata),ala=malla(j.ala),R0={},uno=k=>()=>[[k,1]];
 A.pieza(cu,null,A.propio(cu)).pieza(malla(j.quijada),null,uno(ix('quijada')));
 for(const[l,e]of[['L',0],['R',1]]){const t=['tib','tar','pie'].map(k=>ix(k+l));A.pieza(pata,null,(i,x,y)=>{const a=sm(TOB.y-.02,TOB.y+.05,y),b=sm(PIE.y+.07,PIE.y+.02,y);return[[t[0],a],[t[1],(1-a)*(1-b)],[t[2],(1-a)*b]]},null,e);
  const B=tr(HOM.x,HOM.y,HOM.z);R0['ala'+l]=e?espejo(B):B;A.pieza(ala,B,uno(ix('ala'+l)),(f,x,y)=>{f[0]=(x+.20)/.150;f[1]=y/.235;f[2]=0;f[3]=3},e);
  PLU.forEach(([x,y,ab,re,la,an],k)=>{const b=M4().multiplyMatrices(B,tr(x,y,-.012-.007*k)).multiply(rz(ab*GR));R0['pl'+l+k]=e?espejo(b):b;A.pieza(PL,b.clone().multiply(esc(la,an,an)),uno(ix('pl'+l+k)),f=>{f[2]=k},e)})}
 const c1=ix('cola'),c2=ix('cola2');COLA.forEach(([gi,al,la,an],k)=>{const c=Math.cos(al*GR),d=V(Math.sin(gi)*c*.9,Math.sin(al*GR),-Math.cos(gi)*c).normalize(),z=V(Math.sin(gi)*1.15,.35,.85).normalize();z.addScaledVector(d,-z.dot(d)).normalize();
  A.pieza(PL,M4().makeBasis(d,V().crossVectors(z,d),z).setPosition(gi*.09,1.115-Math.abs(gi)*.09,-.52+Math.abs(gi)*.05-.010*(k%2)).multiply(esc(la,an,an)),(i,x)=>{const t=sm(.15,1,x);return[[c1,1-t],[c2,t]]},f=>{f[2]=8+k})});
 return{g:A.fin(),HU,R0}})();
/* ala: hacia dónde va la punta y hacia dónde queda el filo de arriba, de recogida a levantada */
const FA=[[0,[.02,-.20,-.98],[.05,1,-.20]],[.35,[.46,-.62,-.64],[.45,.78,-.42]],[1,[.985,.04,-.10],[-.04,1,-.05]],[1.5,[.80,.60,.06],[-.60,.80,-.02]],[2.1,[.30,.95,.10],[-.95,.30,0]]].map(([a,x,y])=>{const X=V(...x).normalize(),Y=V(...y),Z=V().crossVectors(X,Y).normalize();Y.crossVectors(Z,X);return[a,Q().setFromRotationMatrix(M4().makeBasis(X,Y,Z))]});
const giroAla=a=>{a=clamp(a,0,2.1);for(let i=1;i<FA.length;i++)if(a<=FA[i][0])return FA[i-1][1].clone().slerp(FA[i][1],(a-FA[i-1][0])/(FA[i][0]-FA[i-1][0]))};
const BA=V(0,1.02,.19),TO=V(0,1.62,.375),EC=TO.clone().sub(BA),UN=[1.18,1.31,1.46].map(y=>(y-1.02)/.6),COL0=V(0,1.12,-.50),COL2=V(0,1.42,-.80),CRE=V(0,2,.42),BAR=V(.05,1.645,.625),QUI=V(0,1.70,.56),IRG=[[.42,.115,.20],[.13,.025,.08],[.035,.004,.03]];
const calmaG=()=>({g:[0,0],di:.15,ir:.60,pu:.45,k:.24,kL:0,kR:0,t:-.07,arc:0,aL:null,aR:null});
const mezcla=(()=>{const p=V(),q=Q(),s=V(),p2=V(),q2=Q(),s2=V();return(a,b,k)=>{a.decompose(p,q,s);b.decompose(p2,q2,s2);return M4().compose(p.lerp(p2,k),q.slerp(q2,k),s.lerp(s2,k))}})();
const huesos=(root,HU,R0)=>{const ix={},B=HU.map((n,i)=>{const o=new T.Object3D();o.matrixAutoUpdate=false;root.add(o);ix[n]=i;return o}),inv=HU.map(n=>R0[n].clone().invert());return{ix,B,inv,set:(n,m)=>B[ix[n]].matrix.copy(m)}};
const conPiel=(root,g,m,H)=>{const o=new T.SkinnedMesh(g,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;root.add(o);o.bind(new T.Skeleton(H.B,H.inv),M4());return o};
const gallina=c=>{const{g,HU,R0:RP}=cuerpoG,P=plumaje(c),b=c%10;
 /* controles: los grupos de siempre. body aplasta y ladea, head gira desde la base del cuello, wl y wr abren el ala con rotation.z */
 const root=grp(),body=grp(root,0,.4,0),head=grp(body,0,.62,.36),eyes=grp(head),jaw=grp(head),wl=grp(body),wr=grp(body);
 const R0={raiz:M4(),cuerpo:tr(0,.4,0),cola:tr(...COL0),cola2:tr(...COL2),cabeza:tr(...HC),pico:tr(...QUI),quijada:tr(...QUI),cresta:tr(...CRE),barL:tr(...BAR),barR:tr(-BAR.x,BAR.y,BAR.z),...RP};UN.forEach((u,i)=>{R0['cue'+i]=tr(...BA.clone().addScaledVector(EC,u))});
 for(const[l,s]of[['L',1],['R',-1]]){const a=lado(CAD,s),t=lado(TOB,s),p=lado(PIE,s);R0['tib'+l]=marco(a,t.clone().sub(a),AT);R0['tar'+l]=marco(t,p.clone().sub(t),AT);R0['pie'+l]=tr(...p)}
 const H=huesos(root,HU,R0),{ix,B,inv,set}=H;conPiel(root,g,piel(['#ffffff','#ffffff','#5a1230','#ff3350','#ffa21a'],P),H);
 const hueso=B[ix.cabeza],cab=grp(hueso,0,1.02-HC.y,.36-HC.z),mira=ojos(hueso,RG.ojo,IRG,[OSC[b],'#5a1230','#'+new T.Color(OSC[b]).multiplyScalar(.72).getHexString()]);
 let buf=null;if(c>9){const a=Math.atan2(EC.z,EC.y),p=BA.clone().addScaledVector(EC,.44);buf=fuse([[soft(new T.TorusGeometry(.352,.074,pasos(8,16),pasos(22,48))),'#7b2cff',[...p],[Math.PI/2+a,0,0],[1,1.02,1.15]],[ball(10,8),'#6a20e6',[.17,p.y-.075,p.z+.375],[.2,.35,.3],[.075,.085,.055]],[ball(8,8),'#5a16c9',[.20,p.y-.245,p.z+.395],[-.12,.3,.16],[.062,.165,.030]],[ball(8,8),'#6a20e6',[.10,p.y-.22,p.z+.425],[-.10,.1,-.22],[.055,.14,.028]]]);buf.matrixAutoUpdate=buf.frustumCulled=false;root.add(buf)}
 const sg={cola:colgante(13,.42,.55),cre:colgante(26,.26,.32),bar:colgante(19,.24,.75),aL:colgante(17,.45,.7),aR:colgante(17,.45,.7),cue:colgante(25,.55,1)};let ry0=null;
 const h={root,body,head,eyes,jaw,wl,wr,cab,y0:0,x:calmaG(),suelta(){for(const k in sg)sg[k].suelta();ry0=null},
  /* lleva la punta del ala hacia un punto del mundo: señalar, agarrar */
  toca(l,p,k=1,o={}){if(k<=0)return;const s=l==='L'?1:-1,q=V(...p);root.updateMatrixWorld(true);q.applyMatrix4(body.matrixWorld.clone().invert());q.x*=s;q.y+=.4;const X=q.sub(HOM),l0=X.length();X.normalize();const N=V(...(o.n||[0,0,1])).applyQuaternion(root.quaternion.clone().multiply(body.quaternion).invert());N.x*=s;const Y=N.cross(X),Z=V().crossVectors(X,Y).normalize();Y.crossVectors(Z,X);h.x['a'+l]={q:Q().setFromRotationMatrix(M4().makeBasis(X,Y,Z)),w:k,ab:mix(Math.abs((s>0?wl:wr).rotation.z),o.ab??.55,k),fan:(o.fan??-.45)*k,la:mix(1,clamp(l0/.8,.92,o.mx||1.2),k)}},
  pon(dt){dt=piso(dt);const x=h.x,sb=body.scale,sq=sb.y,ag=sq<1?(sq-1)*.34:(sq-1)*.20;
   body.updateMatrix();root.updateMatrix();const RW=root.matrix,qR=root.quaternion,ec=root.scale.x,MB=body.matrix.clone();MB.elements[13]+=ag;const KB=MB.clone().multiply(tr(0,-.4,0)),qB=body.quaternion.clone(),qL=qe(head.rotation.x,head.rotation.y,head.rotation.z),qH=qB.clone().multiply(qL);
   /* el cuello amortigua: la cabeza llega un poco después que el cuerpo */
   const KH0=MB.clone().multiply(M4().compose(head.position,qL,UNO)).multiply(tr(0,-1.02,-.36)),A=TO.clone().applyMatrix4(KH0).applyMatrix4(RW);sg.cue.paso(A,dt);const at=sg.cue.atras(A,qR.clone().invert(),.16*ec).divideScalar(ec);KH0.premultiply(tr(at.x*.35,at.y*.6,at.z*.35));const vy=ry0===null||!dt?0:(head.rotation.y-ry0)/dt;ry0=head.rotation.y;
   const SH=V(mix(1,sb.x,.45),mix(1,sb.y,.45),mix(1,sb.z,.45)),pN=TO.clone().applyMatrix4(KH0),KH=M4().compose(pN.clone().add(HC.clone().sub(TO).multiply(SH).applyQuaternion(qH)),qH,SH).multiply(tr(-HC.x,-HC.y,-HC.z));
   set('cuerpo',KB.clone().multiply(R0.cuerpo));set('cabeza',KH.clone().multiply(R0.cabeza));
   /* cuello: curva entre los hombros y la nuca; el giro se reparte y las plumas se enroscan con él */
   const a0=BA.clone().applyMatrix4(KB),L=a0.distanceTo(pN)*1.05,t0=EC.clone().applyQuaternion(qB).setLength(L),t1=EC.clone().applyQuaternion(qH).setLength(L);UN.forEach((u,i)=>{const u2=u*u,u3=u2*u,p=V().addScaledVector(a0,2*u3-3*u2+1).addScaledVector(t0,u3-2*u2+u).addScaledVector(pN,3*u2-2*u3).addScaledVector(t1,u3-u2);set('cue'+i,M4().compose(p,qB.clone().slerp(qH,[.14,.44,.80][i]),V(mix(sb.x,SH.x,u),mix(sb.y,1,u),mix(sb.z,SH.z,u))))});
   const cuelga=(k,K,q,piv,tip)=>{const A=tip.clone().applyMatrix4(K).applyMatrix4(RW);sg[k].paso(A,dt);const eje=tip.clone().sub(piv),l=eje.length();return K.clone().multiply(en(piv,M4().makeRotationFromQuaternion(sg[k].giro(A,qR.clone().multiply(q).invert(),eje.normalize(),l*ec))))};
   const KC=cuelga('cola',KB,qB,COL0,V(0,1.62,-.98));set('cola',mezcla(KB,KC,.45).multiply(R0.cola));set('cola2',KC.multiply(R0.cola2));set('cresta',cuelga('cre',KH,qH,CRE,V(0,2.24,.38)).multiply(gira(CRE,0,0,P.ladeo*.35)).multiply(en(CRE,esc(1,P.cresta,1))).multiply(R0.cresta));
   const KW=cuelga('bar',KH,qH,V(0,1.645,.625),V(0,1.51,.63));set('barL',KW.clone().multiply(R0.barL));set('barR',KW.multiply(R0.barR));const ja=jaw.rotation.x;set('pico',KH.clone().multiply(gira(QUI,-ja*.30,0,0)).multiply(R0.pico));set('quijada',KH.clone().multiply(gira(QUI,ja*.95,0,0)).multiply(R0.quijada));
   /* alas: recogidas pegan al cuerpo; al abrir se despliegan en abanico y las puntas se quedan atrás */
   const KS=M4().compose(V().setFromMatrixPosition(KB),qB,UNO.clone().lerp(sb,.7));for(const[l,s,m,ex]of[['L',1,wl,x.aL],['R',-1,wr,x.aR]]){const o=Math.abs(m.rotation.z),ab=ex?ex.ab:o,q=giroAla(o);if(ex)q.slerp(ex.q,ex.w);const fan=clamp(sm(.22,.95,ab)+(ex?ex.fan:0)),ml=tr(HOM.x+.02*sm(0,.4,ab),HOM.y+.02*ab,HOM.z+.05*sm(.2,1,ab)).multiply(M4().makeRotationFromQuaternion(q));if(ex)ml.multiply(esc(ex.la,1,1));
    const lo=m=>KS.clone().multiply(s<0?espejo(m):m),tip=V(.62,-.12,0).applyMatrix4(ml);tip.x*=s;const A=tip.applyMatrix4(KS).applyMatrix4(RW);sg['a'+l].paso(A,dt);const v=sg['a'+l].giro(A,qR.clone().multiply(qB).multiply(s<0?Q().set(q.x,-q.y,-q.z,q.w):q).invert(),V(s,0,0),.62*ec),fy=2*v.y*s*fan,fz=2*v.z*s*(.25+.75*fan);
    ml.multiply(ry(fy*.25)).multiply(rz(fz*.25));set('ala'+l,lo(ml));PLU.forEach(([px,py,a1,a2],i)=>set('pl'+l+i,lo(ml.clone().multiply(tr(px,py,-.012-.007*i)).multiply(rz(mix(a2,a1,fan)*GR+fz*(.5+.08*i))).multiply(ry(mix(.10,0,fan)+fy*(.75-.05*i))))))}
   /* patas: el pie se queda en su lugar, la cadera sube y baja con el cuerpo; en el aire cuelgan */
   const aire=clamp((root.position.y-h.y0)/(.14*ec));for(const[l,s]of[['L',1],['R',-1]]){const a=lado(CAD,s).applyMatrix4(KB),p=lado(PIE,s);p.y-=.035*aire;p.z-=.085*aire;const n=p.clone().sub(a),d=n.length(),f=Math.max(1,d/((CAD.distanceTo(TOB)+TOB.distanceTo(PIE))*.995)),l1=CAD.distanceTo(TOB)*f,l2=TOB.distanceTo(PIE)*f;n.divideScalar(d);const x=(l1*l1-l2*l2+d*d)/(2*d),t=a.clone().addScaledVector(n,x).addScaledVector(AT.clone().addScaledVector(n,-AT.dot(n)).normalize(),Math.sqrt(Math.max(0,l1*l1-x*x)));set('tib'+l,marco(a,t.clone().sub(a),AT));set('tar'+l,marco(t,p.clone().sub(t),AT));set('pie'+l,tr(...p).multiply(rx(.75*aire)))}
   mira(x,clamp((1-eyes.scale.y)/.92),clamp(vy*.04,-.42,.42));if(buf)buf.matrix.copy(B[ix.cue1].matrix).multiply(inv[ix.cue1])}};
 return h};

/* ===== zorro y su disfraz ===== */
const RZ=J.zorro.rig,TONO=['#d9772e','#ffe8cf','#4b2314','#cd756c','#5c0f2c'];
/* postura de descanso: sentado, patas de enfrente apoyadas, mirada tranquila */
const PATA={w:[.158,.068,.335],f:[.05,-.03,1],u:[0,1,0],p:[.30,0,-1],d:0};
const calmaZ=()=>({cr:[0,0,0],g:[0,0],di:.045,ir:.56,pu:.33,kL:0,kR:0,t:.12,arc:0,ch:0,ca:.12,chL:0,chR:0,ja:0,so:.6,ad:0,mL:null,mR:null,co:{y:0,l:1,a:.06,f:0,e:1}});
const zorro=()=>{
 const HU=[...RZ.hu],root=grp(),hc=V(0,1.36,.10),v3=q=>V(...q),P0={raiz:V(),cadera:V(0,.20,-.06),lomo:V(0,.50,-.02),pecho:V(0,.84,.03),cuello:V(0,1.12,.05),cabeza:hc},R0={},Az=armar(),cu=malla(J.zorro.cuerpo),mand=HU.push('mand')-1;for(const n in P0)R0[n]=tr(...P0[n]);
 const S0=v3(RZ.S0),D0=v3(RZ.D0),B0=v3(RZ.B0);for(const[l,s]of[['L',1],['R',-1]]){R0['com'+l]=tr(...lado(v3(RZ.com),s).add(hc));const a=lado(v3(RZ.ore[0]),s),b=lado(v3(RZ.ore[1]),s);RZ.to.forEach((t,i)=>{R0['ore'+l+i]=tr(...a.clone().lerp(b,t).add(hc))});RZ.sb.forEach((q,i)=>{R0['bra'+l+i]=marco(lado(S0,s).addScaledVector(lado(D0,s),q),lado(D0,s),lado(B0,s))})}
 const MA=V(0,1.24,.15);R0.mand=tr(...MA);Az.pieza(cu,null,Az.propio(cu)).pieza(malla(J.zorro.mand),null,()=>[[mand,1]]);const H=huesos(root,HU,R0),{ix,B,inv,set}=H,pel=piel(TONO);conPiel(root,Az.fin(),pel,H);
 const hueso=B[ix.cabeza],cab=grp(hueso),mira=ojos(hueso,RZ.ojo,[[1,.50,.06],[.50,.13,.015],[.16,.035,.02]],['#c4662a','#3a1810','#8e421c']);
 /* controles: los grupos de siempre */
 const body=grp(root),head=grp(body,0,1.36,.1),eyes=grp(head),pup=grp(eyes),lids=grp(eyes),brow=grp(head,0,.27,.37),earL=grp(head),earR=grp(head),tail=grp(body);
 const lengua=grp(B[mand]);lengua.add(fuse([[ball(12,8),'#e5677d',[0,-.112,.315],[.03,0,0],[.056,.021,.118]]],gloss));lengua.children[0].castShadow=false;
 const fondo=fuse([[ball(14,10),'#4a0a24',[],[],[.118,1,.165]]]);fondo.castShadow=false;hueso.add(fondo);const die=soft(new T.ConeGeometry(.016,.055,7,1)),nose=fuse([[lisa(J.zorro.nariz),'#24081f',[0,-hc.y,-hc.z]],...[1,-1].map(l=>[die,'#fffaf0',[l*.060,-.236,.470],[Math.PI-.1,0,0]])],gloss);hueso.add(nose);
 const gc=lisa(J.zorro.ceja),gi=gc.clone();gi.applyMatrix4(SX);{const i=gi.index.array;for(let k=0;k<i.length;k+=3){const t=i[k+1];i[k+1]=i[k+2];i[k+2]=t}}const cejas=[[1,gc],[-1,gi]].map(([l,g])=>{const o=fuse([[g,TONO[2]]]);o.castShadow=false;hueso.add(o);return{l,o}});
 /* disfraz: pico de papel doblado, hilo y un guante de hule de cresta */
 const mask=grp(hueso,0,-.03,.34),comb=grp(hueso,0,.42,.02),band=grp(hueso),pap=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,flatShading:true,side:T.DoubleSide});
 const hojas=(L,hex)=>{const p=[],c=[],q=new T.Color(hex),m=V();for(const f of L){const[a,b,e]=f.map(i=>V(...i));m.crossVectors(b.clone().sub(a),e.clone().sub(a));const o=a.add(b).add(e).multiplyScalar(1/3);if(m.dot(o.sub(V(0,-.13,mix(.5,o.z,.9))))<0)f.reverse();for(const i of f){p.push(i[0],i[1]+.03,i[2]-.34);c.push(q.r,q.g,q.b)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const o=new T.Mesh(g,pap);o.castShadow=o.receiveShadow=true;return o};
 const caras=(A,C,P)=>A.flatMap((_,i)=>{const k=(i+1)%A.length;return[[A[i],C[i],C[k]],[A[i],C[k],A[k]],[C[i],P,C[k]]]});
 const low=grp(mask,0,-.09,.05),lo=hojas(caras([[.250,-.105,.345],[-.250,-.105,.345],[0,-.385,.345]],[[.158,-.122,.64],[-.158,-.122,.64],[0,-.305,.64]],[0,-.205,.92]),'#e8901a');lo.position.set(0,.09,-.05);low.add(lo);mask.add(hojas(caras([[-.262,-.115,.345],[.262,-.115,.345],[0,.092,.335]],[[-.150,-.130,.70],[.150,-.130,.70],[0,.040,.705]],[0,-.172,1.03]),'#ffb52b'),
  fuse([[ball(8,6),'#7a4300',[.056,.026,.265],[.25,0,-.75],[.021,.007,.034]],[ball(8,6),'#7a4300',[-.056,.026,.265],[.25,0,.75],[.021,.007,.034]],...[1,-1].map(l=>[new T.BoxGeometry(.075,.06,.012),'#fff7ea',[l*.236,-.062,.035],[0,l*.92,l*-.35]])]));
 {const p=RZ.hilo.map(v3),k=[V(.250,-.092,.358),...p.slice(1),...p.slice(1,-1).reverse().map(q=>lado(q,-1)),V(-.250,-.092,.358)];band.add(fuse([[new T.TubeGeometry(new T.CatmullRomCurve3(k),pasos(44,120),.0105,pasos(4,8)),'#fff7ea']]))}comb.add(fuse([[lisa(J.zorro.guante),'#ff3350']]));
 /* cola: se calcula anillo por anillo, sin huesos que la quiebren */
 const NS=pasos(18,58),NL=pasos(12,36),KT=11,tg=new T.BufferGeometry(),nt=(NS+1)*(NL+1),TP=new Float32Array(nt*3),TN=new Float32Array(nt*3),TD=new Float32Array(nt*4).fill(1),TI=[],dien=x=>4*Math.abs(x-Math.floor(x+.5))-1;for(let i=0;i<=NS;i++)for(let k=0;k<=NL;k++){const n=i*(NL+1)+k;TD[n*4]=0;TD[n*4+1]=clamp((.69+.05*dien(k/NL*6)-i/NS)*1.3,-.05,.05);if(i<NS&&k<NL)TI.push(n,n+NL+1,n+1,n+1,n+NL+1,n+NL+2)}
 for(const[k,a,m]of[['position',TP,3],['normal',TN,3],['aD',TD,4],['aE',new Float32Array(nt*2).fill(1),2],['aF',new Float32Array(nt*4),4]])tg.setAttribute(k,new T.BufferAttribute(a,m));tg.setIndex(TI);const cola3=new T.Mesh(tg,pel);cola3.castShadow=cola3.receiveShadow=true;cola3.frustumCulled=false;root.add(cola3);
 const cola=(o,d,M)=>{const L=1.30/KT;let q=V(0,.16,-.36).applyMatrix4(M);const pt=[q];for(let i=0;i<KT;i++){const u=(i+.5)/KT,f=-.10+o.y*.35+1.92*sm(.10,.72,u)*o.l-1.15*sm(.70,1,u)*o.l+o.a*(.35+1.5*u)*Math.sin(o.f-u*3.6)+d*u*(1.3-.3*u);q=V(q.x+Math.cos(f)*L*.97,q.y+Math.sin(f)*L,q.z-.028*Math.sin(u*3.1)+.012);pt.push(q)}
  const cv=new T.CatmullRomCurve3(pt),N=V(),Bn=V(),tn=V(),ps=V(),Z=V(0,0,1),rr=u=>.172*o.e*(.34+.66*sm(0,.42,u))*Math.pow(Math.max(0,1-Math.pow(Math.max(0,(u-.55)/.45),2.1)),.72)+.001;for(let i=0;i<=NS;i++){const u=i/NS;cv.getPoint(u,ps);cv.getTangent(u,tn);Bn.crossVectors(tn,Z).normalize();N.crossVectors(Bn,tn);const r=rr(u),dr=(rr(Math.min(1,u+.01))-rr(Math.max(0,u-.01)))/.026,w=.055*sm(.08,.35,u)*(1-.6*sm(.8,1,u));for(let k=0;k<=NL;k++){const a=k/NL*2*Math.PI,e=1+w*Math.cos(a*6+u*7),de=-w*6*Math.sin(a*6+u*7),ca=Math.cos(a),sa=Math.sin(a),n=(i*(NL+1)+k)*3,R=r*e,nx=ca*e+sa*de,ny=sa*e-ca*de;
   TP[n]=ps.x+(Bn.x*ca+N.x*sa)*R;TP[n+1]=ps.y+(Bn.y*ca+N.y*sa)*R;TP[n+2]=ps.z+(Bn.z*ca+N.z*sa)*R;const X=Bn.x*nx+N.x*ny-tn.x*dr,Y=Bn.y*nx+N.y*ny-tn.y*dr,W=Bn.z*nx+N.z*ny-tn.z*dr,l=Math.hypot(X,Y,W)||1;TN[n]=X/l;TN[n+1]=Y/l;TN[n+2]=W/l}}tg.attributes.position.needsUpdate=tg.attributes.normal.needsUpdate=true};
 /* pata de enfrente: dos huesos con codo de verdad, y ocho tramos que redondean codo y muñeca */
 const pata=(l,s,o,MP,qP)=>{const L1=RZ.SE,L2=RZ.SW-RZ.SE,Sh=lado(S0,s).applyMatrix4(MP),W=lado(v3(o.w),s),F=lado(v3(o.f),s).normalize(),U=lado(v3(o.u),s),p=lado(v3(o.p),s);let d=Sh.distanceTo(W);const jala=clamp((d-.66)/.2)*.07;if(jala){Sh.addScaledVector(W.clone().sub(Sh).normalize(),jala);d=Sh.distanceTo(W)}
  const es=Math.max(1,d/((L1+L2)*.992)),a=L1*es,b=L2*es,n=W.clone().sub(Sh).normalize(),x=(a*a-b*b+d*d)/(2*d),po=p.addScaledVector(n,-p.dot(n)).normalize(),E=Sh.clone().addScaledVector(n,x).addScaledVector(po,Math.sqrt(Math.max(0,a*a-x*x))),d1=E.clone().sub(Sh).normalize(),d2=W.clone().sub(E).normalize(),bk1=po.clone().addScaledVector(d1,-po.dot(d1)).normalize(),bk2=po.clone().addScaledVector(d2,-po.dot(d2)).normalize(),bh=U.clone().negate(),SW=L1+L2,r=.115,rw=.075;
  const curva=(A,C,D,u)=>A.multiplyScalar((1-u)*(1-u)).addScaledVector(C,2*u*(1-u)).addScaledVector(D,u*u),pun=q=>{if(q<L1-r)return[Sh.clone().addScaledVector(d1,q*es),d1];if(q<L1+r){const u=(q-L1+r)/(2*r);return[curva(E.clone().addScaledVector(d1,-r*es),E,E.clone().addScaledVector(d2,r*es),u),d1.clone().lerp(d2,u).normalize()]}if(q<SW-rw)return[E.clone().addScaledVector(d2,(q-L1)*es),d2];if(q<SW+rw){const u=(q-SW+rw)/(2*rw);return[curva(W.clone().addScaledVector(d2,-rw*es),W,W.clone().addScaledVector(F,rw),u),d2.clone().lerp(F,u).normalize()]}return[W.clone().addScaledVector(F,q-SW),F]};
  RZ.sb.forEach((q,i)=>{const[o2,t]=pun(q),bb=i<3?bk1:i===3?bk1.clone().add(bk2):bk2.clone().lerp(bh,[0,0,0,.5,.08,.35,.8,1][i]);let M=marco(o2,t,bb,i<6?es:1);if(!i){const q1=Q().setFromRotationMatrix(M4().extractRotation(M)),q0=Q().setFromRotationMatrix(R0['bra'+l+'0']).premultiply(qP);M=M4().compose(Sh,q1.slerp(q0,.5),UNO)}if(i===7&&o.d)M.multiply(rx(-o.d));set('bra'+l+i,M)})};
 const FR=RZ.frente,frente=(u,l)=>{u=clamp(u)*(FR.length-1);const a=Math.min(FR.length-2,Math.floor(u)),q=FR[a].map((x,k)=>x+(FR[a+1][k]-x)*(u-a));return[V(q[0]*l,q[1],q[2]),V(q[3]*l,q[4],q[5]).normalize()]};
 const ID=Q(),sg={oL:colgante(21,.30,1),oR:colgante(21,.30,1),co:colgante(10.5,.34,1)};
 const y={root,body,head,eyes,pup,lids,brow,earL,earR,tail,mask,comb,band,cab,y0:0,x:calmaZ(),suelta(){for(const k in sg)sg[k].suelta()},
  pon(dt){dt=piso(dt);const x=y.x,s=body.scale.y,k=1/Math.sqrt(s),S=V(k,s,k),cr=qe(...x.cr);
   /* tronco: cadera, lomo, pecho, cuello y cabeza. El Root se lleva todo */
   const pas=(p,q,a,b,s2=S)=>p.clone().add(b.clone().sub(a).multiply(s2).applyQuaternion(q)),qP=cr.clone(),pH=P0.cadera.clone().multiply(S),pL=pas(pH,ID,P0.cadera,P0.lomo),pP=pas(pL,ID,P0.lomo,P0.pecho),pC=pas(pP,qP,P0.pecho,P0.cuello),qK=ID.clone().slerp(qP,.55).multiply(qe(head.rotation.x,head.rotation.y,head.rotation.z)),qC=qP.clone().slerp(qK,.45),pK=pas(pC,qC,P0.cuello,P0.cabeza,V(1,mix(1,s,.6),1)),K=M4().compose(pK,qK,UNO);
   set('cadera',M4().compose(pH,ID,S));set('lomo',M4().compose(pL,ID,S));set('pecho',M4().compose(pP,qP,S));set('cuello',M4().compose(pC,qC,V(mix(1,k,.5),mix(1,s,.5),mix(1,k,.5))));set('cabeza',K);const MP=M4().compose(pP,qP,S).multiply(inv[ix.pecho]),KI=K.clone().multiply(inv[ix.cabeza]);
   root.updateMatrix();const RW=root.matrix,qi=root.quaternion.clone().multiply(qK).invert(),ec=root.scale.x,lag=[];
   for(const[l,e,g]of[['L',1,earL],['R',-1,earR]]){const off=V(e*.022,.040,-.012).multiplyScalar(x.so);set('com'+l,KI.clone().multiply(tr(...off)).multiply(R0['com'+l]));
    const A=V(e*.29,.52,-.06).applyMatrix4(K).applyMatrix4(RW),z=sg['o'+l];z.paso(A,dt);const d=z.atras(A,qi,.5*ec).divideScalar(ec),af=clamp((d.x*e*.85-d.y*.5)*3,-.5,.5),ad=clamp(d.z*2.4,-.5,.5),o=-g.rotation.z*e*.75;lag.push(af);let M=KI.clone();for(let i=0;i<3;i++){const b=R0['ore'+l+i],p=V().setFromMatrixPosition(b);M.multiply(gira(p,x.ad*[.62,.24,.14][i]+ad*[.25,.45,.45][i],0,-e*(o*[.62,.24,.14][i]+af*[.25,.45,.45][i])));set('ore'+l+i,M.clone().multiply(b))}
    pata(l,e,x['m'+l]||PATA,MP,qP)}
   const T0=V(0,.8,0).applyMatrix4(MP).applyMatrix4(RW);sg.co.paso(T0,dt);const dc=sg.co.atras(T0,root.quaternion.clone().invert(),.5*ec).divideScalar(ec);
   /* cara */
   mira({...x,k:lids.k??.62,g:[x.g[0]+pup.position.x*7.6,x.g[1]+pup.position.y*6.7],ir:x.ir*mix(.55,1,clamp((pup.scale.x-.6)/.4)),pu:x.pu*mix(.42,1,clamp((pup.scale.x-.6)/.4))},clamp((1-eyes.scale.y)/.92));
   for(const{l,o}of cejas){const[p,n]=frente(clamp(.34+(brow.position.y-.27)*6+x.ch+(l>0?x.chL:x.chR)),l),X=V().crossVectors(V(0,1,0),n).normalize();o.position.copy(p).addScaledVector(n,.004);o.quaternion.setFromRotationMatrix(M4().makeBasis(X,V().crossVectors(n,X),n));o.rotateZ(x.ca*l)}
   set('mand',KI.clone().multiply(gira(MA,x.ja,0,0)).multiply(R0.mand));fondo.visible=x.ja>.02;fondo.position.set(0,-.196-x.ja*.13,.285);fondo.scale.set(1,.028+x.ja*.155,1);low.rotation.x=x.ja*.8;comb.children[0].rotation.z=clamp((lag[1]-lag[0])*.35,-.2,.2);
   cola(x.co,-tail.rotation.z*.55+clamp((dc.x*1.1-dc.y*.55)*2.2,-.6,.6),M4().compose(pH,ID,S).multiply(inv[ix.cadera]))}};
 return y};
return{gallina,zorro,calmaG,calmaZ,PATA,pluma}};
