/* ---------- 3D: gallinero, huevo y veredicto (three.js r159) ----------
   Solo adorna: si no carga o el celular no puede, se quedan los dibujos planos.
   Nunca sabe quién es el impostor hasta que el juego lo descubre. */
window.G3=(()=>{
const COL=['#ffffff','#ffb9d5','#ffd98a','#c9b6ff','#ffab7d','#8fdccb','#a4cfff','#f2849f','#dfc096','#d3de6e'];
const G={on:false,av:{},eggOpen:0,ready:null};
let T,R,scene,cam,clay,gloss,S={},cur=null,spot=null,t0=0,prev=0,raf=0,ent=0,pr=1,fast=0,slow=0,frames=0,size='';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ----- curvas: pocas keys, [tiempo, valor, entrada] ----- */
const EZ={o:x=>1-(1-x)**3,i:x=>x*x*x,io:x=>x<.5?4*x*x*x:1-(2-2*x)**3/2,b:x=>1+2.9*(x-1)**3+1.9*(x-1)**2,l:x=>x};
const key=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const a=k[i-1],b=k[i];return a[1]+(b[1]-a[1])*EZ[b[2]||'io']((t-a[0])/(b[0]-a[0]))}return k[k.length-1][1]};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ring=(t,f,d)=>t<0?0:Math.exp(-d*t)*Math.cos(f*t);          /* péndulo que se apaga */
const blink=(t,at)=>{let s=1;for(const a of at){const d=t-a;if(d>-.07&&d<.13)s=Math.min(s,d<0?clamp(-d/.07,.08):clamp(d/.13,.08))}return s};

/* ----- piezas ----- */
const soft=g=>{g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),K=i=>Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
 for(let i=0;i<p.count;i++){const k=K(i),a=m.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);m.set(k,a)}
 for(let i=0;i<p.count;i++){const a=m.get(K(i)),l=Math.hypot(a[0],a[1],a[2])||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g};
const bend=(g,f)=>{const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}return soft(g)};
const ball=(w=20,h=14)=>new T.SphereGeometry(1,w,h);
const lathe=(pts,n=26)=>soft(new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(p[0],p[1]))).getPoints(pts.length*4).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),n));
const tone=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
/* Junta piezas rígidas en una sola malla con color por vértice: pocas llamadas de dibujo en un celular modesto. */
const fuse=(parts,m=clay)=>{
 const pos=[],nor=[],col=[],idx=[],M=new T.Matrix4(),N=new T.Matrix3(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(),c=new T.Color();let off=0;
 for(const [g,hex,[x=0,y=0,z=0]=[],[rx=0,ry=0,rz=0]=[],sc=1] of parts){
  const k=Array.isArray(sc)?sc:[sc,sc,sc];M.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(...k));N.getNormalMatrix(M);c.set(hex);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();nor.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b)}
  if(g.index)for(const i of g.index.array)idx.push(i+off);else for(let i=0;i<p.count;i++)idx.push(i+off);off+=p.count}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('color',new T.Float32BufferAttribute(col,3));o.setIndex(idx);
 const h=new T.Mesh(o,m);h.castShadow=h.receiveShadow=true;return h};
const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g};

/* ----- gallina ----- */
const hen=c=>{
 const w=COL[c%10],d=tone(w,.8),red='#ff3350',org='#ffa21a';
 const root=grp(),body=grp(root,0,.4,0),head=grp(body,0,.62,.36),eyes=grp(head,0,.79,.2),jaw=grp(head,0,.665,.27),wl=grp(body,.575,.68,.2),wr=grp(body,-.575,.68,.2);
 const torso=bend(ball(30,22),v=>{const b=Math.max(0,-v.z),f=Math.max(0,v.z);v.x*=.61*(1-.45*b*b);v.y=v.y*.53+b**1.7*.5+f*.12+.5;v.z*=.76});
 const plume=bend(ball(12,10),v=>{v.x*=.3*(1-.3*v.y);v.z*=.55});
 body.add(fuse([[torso,w],[plume,d,[0,1.12,-.74],[-.75,0,0],[.36,.34,.3]],[plume,w,[.13,1.04,-.7],[-.85,.45,0],[.32,.3,.28]],[plume,w,[-.13,1.04,-.7],[-.85,-.45,0],[.32,.3,.28]]]));
 const neck=lathe([[0,-.2],[.2,-.17],[.3,-.04],[.325,.16],[.275,.42],[.262,.56],[.3,.72],[.3,.85],[.235,.98],[.11,1.055],[0,1.07]]);
 {const P=neck.attributes.position,N=neck.attributes.normal;for(let i=0;i<P.count;i++){const y=P.getY(i),k=clamp((.46-y)/.28);if(!k)continue;const a=[P.getX(i)/.372,(y+.12)/.281,(P.getZ(i)+.36)/.578],l=Math.hypot(...a)||1,n=[N.getX(i),N.getY(i),N.getZ(i)].map((v,q)=>v*(1-k)+a[q]/l*k),L=Math.hypot(...n)||1;N.setXYZ(i,n[0]/L,n[1]/L,n[2]/L)}}
 const cone=soft(new T.ConeGeometry(.105,.27,14,3));
 const hp=[[neck,w,[],[.1,0,0]],[ball(12,10),red,[0,1.1,.2],[],[.052,.1,.1]],[ball(12,10),red,[0,1.17,.06],[],[.056,.13,.115]],[ball(12,10),red,[0,1.1,-.09],[],[.052,.1,.1]],[cone,org,[0,.715,.42],[Math.PI/2-.06,0,0],[1,1,.62]],[ball(10,8),red,[.05,.555,.32],[],[.045,.1,.05]],[ball(10,8),red,[-.05,.555,.32],[],[.045,.1,.05]]];
 if(c>9)hp.push([soft(new T.TorusGeometry(.285,.075,10,24)),'#7b2cff',[0,.36,.04],[Math.PI/2+.1,0,0]],[ball(10,8),'#5a16c9',[.12,.2,.33],[0,0,.3],[.07,.17,.05]]);
 head.add(fuse(hp));
 jaw.add(fuse([[cone,tone(org,.82),[0,-.01,.11],[Math.PI/2+.05,0,0],[.82,.8,.4]]]));
 const ey=x=>[[ball(16,12),'#ffffff',[x*.19,0,.045],[],[.105,.12,.085]],[ball(12,10),'#1b0629',[x*.213,0,.104],[],[.056,.066,.045]],[ball(8,6),'#ffffff',[x*.213+.022,.03,.142],[],.018]];
 eyes.add(fuse([...ey(1),...ey(-1)],gloss));
 const wing=x=>bend(ball(18,12),v=>{const b=Math.max(0,-v.z),y=v.y;v.x=v.x*.085*(1-.5*b)+x*(.03-y*y*.07-b*b*.13+Math.max(0,-y)*-.05);v.y=y*.27*(1-.5*b*b)-.14+b*.08;v.z=v.z*.42-.24});
 wl.add(fuse([[wing(1),d]]));wr.add(fuse([[wing(-1),d]]));
 const leg=new T.CylinderGeometry(.034,.034,.46,8),toe=soft(new T.CapsuleGeometry(.032,.14,3,8)),L=[];
 for(const x of[.17,-.17]){L.push([leg,org,[x,.23,.03]]);for(const a of[-.55,0,.55])L.push([toe,org,[x+Math.sin(a)*.09,.035,.03+Math.cos(a)*.1],[Math.PI/2,0,-a]])}
 const legs=fuse(L);root.add(legs);
 return{root,body,head,eyes,jaw,wl,wr,legs}};

/* ----- coyote y su disfraz ----- */
const coyote=()=>{
 const br='#c4793f',dk='#7d4423',cr='#ffe6cb',bk='#24081f';
 const root=grp(),body=grp(root),tail=grp(body,.3,.22,-.3),head=grp(body,0,1.36,.1),earL=grp(head,.25,.36,-.04),earR=grp(head,-.25,.36,-.04),eyes=grp(head,0,.1,.33),pup=grp(eyes),lids=grp(eyes),brow=grp(head,0,.27,.37),mask=grp(head,0,-.03,.34),comb=grp(head,0,.42,.02);
 const torso=lathe([[0,.0],[.34,.02],[.52,.16],[.54,.4],[.44,.74],[.33,1.04],[.27,1.24],[.2,1.36],[0,1.4]]);
 const leg=soft(new T.CapsuleGeometry(.095,.62,4,12)),paw=ball(14,10);
 body.add(fuse([[torso,br],[ball(18,14),cr,[0,.72,.22],[-.2,0,0],[.27,.46,.24]],[ball(16,12),br,[.42,.26,.1],[0,0,-.12],[.22,.29,.36]],[ball(16,12),br,[-.42,.26,.1],[0,0,.12],[.22,.29,.36]],
  [leg,br,[.17,.42,.42],[-.1,0,.04]],[leg,br,[-.17,.42,.42],[-.1,0,-.04]],[paw,cr,[.17,.07,.5],[],[.12,.075,.16]],[paw,cr,[-.17,.07,.5],[],[.12,.075,.16]],[paw,cr,[.44,.06,.4],[],[.13,.07,.17]],[paw,cr,[-.44,.06,.4],[],[.13,.07,.17]]]));
 const bush=bend(ball(18,16),v=>{const u=(v.y+1)/2;const r=.2*Math.sin(Math.PI*Math.min(1,u*.92+.06))**.8;const n=Math.hypot(v.x,v.z)||1;v.x=v.x/n*r*Math.sqrt(1-v.y*v.y>0?1:0)+u*u*.42;v.z=v.z/n*r-u*.1;v.y=u*1.02});
 tail.add(fuse([[bush,br],[bend(ball(14,10),v=>{v.x*=.135;v.z*=.135;v.y*=.2}),cr,[.38,.93,-.1],[0,0,-.55]]]));
 const skull=bend(ball(26,18),v=>{v.x*=.45*(1-.1*Math.max(0,v.y));v.y*=.39;v.z*=.4});
 const tuft=soft(new T.ConeGeometry(.15,.4,10,2));
 head.add(fuse([[skull,br],[ball(20,14),cr,[0,-.15,.33],[],[.24,.175,.3]],[ball(16,12),br,[0,-.02,.36],[.12,0,0],[.135,.1,.27]],[tuft,cr,[.38,-.14,.06],[0,0,-1.95],[1,1,.6]],[tuft,cr,[-.38,-.14,.06],[0,0,1.95],[1,1,.6]],
  [soft(new T.TorusGeometry(.13,.013,6,16,2.3)),bk,[0,-.12,.575],[-.35,0,Math.PI+.42]]]));
 const nose=fuse([[ball(14,10),bk,[0,-.03,.645],[],[.075,.058,.05]]],gloss);head.add(nose);
 const ear=soft(new T.ConeGeometry(.155,.52,14,3));
 for(const [e,x] of[[earL,1],[earR,-1]])e.add(fuse([[ear,br,[x*.03,.2,0],[0,0,-x*.16],[1,1,.55]],[ear,dk,[x*.032,.17,.045],[0,0,-x*.16],[.62,.74,.4]]]));
 const wh=x=>[ball(16,12),'#ffffff',[x*.165,0,0],[],[.105,.1,.075]],pu=x=>[[ball(12,10),bk,[x*.165,0,.056],[],[.05,.055,.032]],[ball(8,6),'#ffffff',[x*.165+.02,.022,.082],[],.014]];
 eyes.add(fuse([wh(1),wh(-1)],gloss));pup.add(fuse([...pu(1),...pu(-1)],gloss));
 const lid=soft(new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2));
 lids.add(fuse([[lid,tone(br,.84),[.165,0,0],[0,0,-.1],[.115,.112,.1]],[lid,tone(br,.84),[-.165,0,0],[0,0,.1],[.115,.112,.1]]]));
 const bw=soft(new T.CapsuleGeometry(.024,.13,3,8));brow.add(fuse([[bw,dk,[.17,0,0],[0,0,1.3]],[bw,dk,[-.17,0,0],[0,0,-1.3]]]));
 const boca=fuse([[ball(12,10),'#5c0f2c',[0,0,0],[],[.075,.1,.06]]]);boca.position.set(0,-.2,.56);boca.visible=false;head.add(boca);
 /* disfraz: pico de papel con hilo y cresta de guante */
 const pap=new T.ConeGeometry(.44,1,4,1);pap.rotateY(Math.PI/4);const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true});
 mask.add(fuse([[pap,'#ffb52b',[0,-.17,.3],[Math.PI/2+.2,0,0],[.8,1,.5]],[pap,'#e8901a',[0,-.3,.2],[Math.PI/2+.52,0,0],[.62,.72,.4]],[ball(8,6),'#7a4300',[.1,.0,.27],[],[.022,.014,.04]],[ball(8,6),'#7a4300',[-.1,.0,.27],[],[.022,.014,.04]]],flat));
 const band=fuse([[soft(new T.TorusGeometry(.445,.012,6,40)),'#fff7ea',[0,.0,-.0],[Math.PI/2-.12,0,0],[1,.92,1]]]);head.add(band);
 const fin=soft(new T.CapsuleGeometry(.062,.15,4,12));comb.add(fuse([[fin,'#ff3350',[.115,.07,0],[0,0,-.42]],[fin,'#ff3350',[0,.12,0],[],[1.05,1.15,1.05]],[fin,'#ff3350',[-.115,.07,0],[0,0,.42]],[ball(14,10),'#ff3350',[0,-.02,0],[],[.17,.09,.11]]]));
 return{root,body,tail,head,earL,earR,eyes,pup,lids,brow,mask,comb,band,nose,boca}};
const abre=(y,k)=>{y.boca.visible=k>.03;y.boca.scale.set(1,Math.max(.05,k),1)};

/* ----- huevo que se parte: dos cascarones que embonan exacto ----- */
const TH=72,egr=a=>.79*Math.sin(a)*(1-.17*Math.cos(a)),egd=a=>.79*(Math.cos(a)*(1-.17*Math.cos(a))+.17*Math.sin(a)**2);
const zig=u=>{const n=9,x=((u/(2*Math.PI))%1+1)%1*n,i=Math.floor(x),f=x-i,h=[.9,1.15,.75,1.05,.85,1.2,.7,1,.95][i%9];return(f<.5?f*4-1:3-f*4)*h};
const edge=u=>1.2+.125*zig(u);
const shell=(top,k,side,m,V=16,to=edge)=>{
 const P=[],N=[],U=[],I=[];
 for(let j=0;j<=V;j++)for(let i=0;i<=TH;i++){const u=i/TH*2*Math.PI,b=to(u),a=top?b*j/V:b+(Math.PI-b)*j/V,r=egr(a),n=[Math.sin(a),egd(a)],l=Math.hypot(...n)||1;
  P.push(Math.sin(u)*r*k,Math.cos(a)*k,Math.cos(u)*r*k);N.push(Math.sin(u)*n[0]/l*side,n[1]/l*side,Math.cos(u)*n[0]/l*side);U.push(i/TH,1-a/Math.PI)}
 for(let j=0;j<V;j++)for(let i=0;i<TH;i++){const a=j*(TH+1)+i,b=a+TH+1;side>0?I.push(a,b,a+1,b,b+1,a+1):I.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const h=new T.Mesh(g,m);h.castShadow=side>0;h.receiveShadow=true;return h};
const strip=(f,m)=>{const P=[],I=[];for(let i=0;i<=TH*2;i++){const u=i/(TH*2)*2*Math.PI;P.push(...f(u,0),...f(u,1));if(i){const a=i*2;I.push(a-2,a-1,a,a-1,a+1,a)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return new T.Mesh(g,m)};
const at=(u,a,k)=>{const r=egr(a)*k;return[Math.sin(u)*r,Math.cos(a)*k,Math.cos(u)*r]};
const eggTex=c=>{const w=document.createElement('canvas');w.width=512;w.height=256;const x=w.getContext('2d'),b=COL[c%10];x.fillStyle=b;x.fillRect(0,0,512,256);let s=7+c*13;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 x.fillStyle=c%10?'#ffffff':'#ffb9d5';x.globalAlpha=.55;if(c>9)for(let i=0;i<7;i++){x.fillRect(0,40+i*30,512,9)}else{const put=[];for(let i=0;i<900&&put.length<34;i++){const y=34+r()*184,q=put.length<12?11+r()*5:4.5+r()*4,X=r()*512,z=Math.sin(y/256*Math.PI);if(put.some(b=>{const d=Math.abs(b[0]-X),h=Math.min(d,512-d)*z;return Math.hypot(h,b[1]-y)<b[2]+q+7}))continue;put.push([X,y,q]);for(const o of[0,512,-512]){x.beginPath();x.ellipse(X+o,y,q/Math.max(.35,Math.sin(y/256*Math.PI)),q,0,0,7);x.fill()}}}
 const t=new T.CanvasTexture(w);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t};
const eggRig=()=>{
 const root=grp(),all=grp(root),top=grp(all),bot=grp(all),out=new T.MeshStandardMaterial({roughness:.42}),inn=new T.MeshStandardMaterial({color:'#fff3dc',roughness:.8,emissive:'#ffb43a',emissiveIntensity:0});
 const rim=(a)=>strip((u,s)=>at(u,edge(u),s?.945:1),inn);
 top.add(shell(1,1,1,out),shell(1,.945,-1,inn),rim());bot.add(shell(0,1,1,out),shell(0,.945,-1,inn),rim());rim().material.side=T.DoubleSide;inn.side=T.DoubleSide;
 const full=shell(1,1,1,out,44,()=>Math.PI);all.add(full);
 const crack=grp(all);crack.add(strip((u,s)=>at(u,edge(u)+(s?.021:-.021),1.008),new T.MeshBasicMaterial({color:'#3a1050',side:T.DoubleSide})));
 const aid=fuse([[soft(new T.CapsuleGeometry(.12,.36,5,14)),'#f0a878',[],[],[1,1,.16]],[ball(12,8),'#ffd9bd',[0,0,.016],[],[.1,.11,.012]]]);aid.position.set(.14,.36,.775);aid.rotation.set(-.12,.2,.6);crack.add(aid);
 const st=new T.CylinderGeometry(.02,.016,1,5),n=120,nest=new T.InstancedMesh(st,new T.MeshStandardMaterial({roughness:.9}),n),M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<n;i++){const u=r()*6.283,R0=.62+r()*.36,y=-.98+r()*.32;q.setFromEuler(e.set(Math.PI/2+(r()-.5)*.7,0,-u+Math.PI/2+(r()-.5)*.8,'YXZ'));q.setFromEuler(e.set((r()-.5)*.5,u,Math.PI/2+(r()-.5)*.55,'YXZ'));M.compose(new T.Vector3(Math.sin(u)*R0,y,Math.cos(u)*R0),q,new T.Vector3(1,.5+r()*.55,1));nest.setMatrixAt(i,M);nest.setColorAt(i,new T.Color(['#e9b44c','#f5cd6e','#c98f2e'][i%3]))}
 nest.castShadow=nest.receiveShadow=true;root.add(nest);
 return{root,all,full,top,bot,crack,nest,out,inn,tex:{},c:-1,o:0,v:0,sq:0}};

/* ----- plumas ----- */
const fluff=n=>{const g=bend(ball(8,8),v=>{v.x*=.042*(1-.35*v.y);v.y=v.y*.16;v.z=v.z*.012+v.y*v.y*1.5}),m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:'#fff',roughness:.8,side:T.DoubleSide}),n);m.castShadow=true;m.frustumCulled=false;return m};
const setF=(()=>{let o;return(m,i,x,y,z,a,b,c,s=1)=>{o=o||new T.Object3D();o.position.set(x,y,z);o.rotation.set(a,b,c);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)}})();

/* ----- armar todo ----- */
const build=()=>{
 clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.16});
 scene=new T.Scene();cam=new T.PerspectiveCamera(26,1,.1,60);
 scene.add(new T.HemisphereLight('#b9a4ff','#ff5a9d',1.25));
 const k=new T.DirectionalLight('#fff1da',2.7);k.position.set(-3.4,5.2,6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.radius=5;k.shadow.bias=-.0006;k.shadow.normalBias=.02;Object.assign(k.shadow.camera,{left:-5,right:5,top:4,bottom:-2,near:1,far:16});scene.add(k);S.key=k;
 const r=new T.DirectionalLight('#7ea6ff',3);r.position.set(4.5,3.5,-5);scene.add(r);
 /* gallinero */
 const co=S.coop=grp(scene);co.h=[0,1,2,0].map((c,i)=>{const h=hen(c);h.x=[-3.22,-1.74,1.66,3.34][i];h.root.position.set(h.x,.13,0);h.root.rotation.y=.62;h.root.scale.setScalar(.94);co.add(h.root);return h});
 co.y=coyote();co.y.root.position.set(0,.13,.02);co.add(co.y.root);
 const lg=bend(new T.CylinderGeometry(.15,.15,40,16,80),v=>{const a=v.y;v.x+=Math.sin(a*2.1)*.012;v.z+=Math.sin(a*1.3)*.014});co.palo=fuse([[lg,'#9a5a33',[0,0,.05],[0,0,Math.PI/2]],...[-4.1,-2.3,.8,2.4,4.4].map((x,i)=>[ball(10,8),'#6d3b20',[x,.02,.19],[],[.07,.045,.02]])]);co.add(co.palo);
 co.f=fluff(9);co.add(co.f);co.sweat=fuse([[bend(ball(10,10),v=>{const u=(v.y+1)/2;v.x*=.055*(1-u*.8);v.z*=.055*(1-u*.8);v.y*=.09}),'#a8e2ff']],gloss);co.y.head.add(co.sweat);co.sweat.position.set(.42,.3,.2);
 /* solista */
 const so=S.solo=grp(scene);so.y=coyote();so.add(so.y.root);so.f=fluff(26);so.add(so.f);so.hens={};
 const fl=new T.Mesh(new T.PlaneGeometry(14,8),new T.ShadowMaterial({opacity:.34}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S.floor=fl;scene.add(fl);
 S.egg=eggRig();scene.add(S.egg.root);
};
const soloHen=c=>{const so=S.solo;if(!so.hens[c]){so.hens[c]=hen(c);so.add(so.hens[c].root)}for(const k in so.hens)so.hens[k].root.visible=+k===c;return so.hens[c]};
/* Corona de quien gana todo: aro, seis picos y sus bolitas en una sola malla. */
const corona=()=>{
 const P=[[new T.LatheGeometry([[.2,0],[.25,0],[.275,.15],[.225,.15],[.2,0]].map(p=>new T.Vector2(...p)),24),'#ffd23f']],pico=soft(new T.ConeGeometry(.07,.24,10,2)),bola=ball(10,8);
 for(let i=0;i<6;i++){const a=i/6*2*Math.PI+.26,s=Math.sin(a),c=Math.cos(a);P.push([pico,'#ffd23f',[s*.262,.235,c*.262],[c*.2,0,-s*.2]],[bola,'#ff5a9d',[s*.292,.37,c*.292],[],.038])}
 return fuse(P,gloss)};
const eggColor=c=>{const e=S.egg;if(e.c===c)return;e.c=c;e.tex[c]=e.tex[c]||eggTex(c);e.out.map=e.tex[c];e.out.needsUpdate=true};

/* ----- actuación ----- */
const rest=h=>{h.root.position.y=h.y0||0;h.body.scale.set(1,1,1);h.body.rotation.set(0,0,0);h.head.rotation.set(0,0,0);h.head.position.z=.36;h.eyes.scale.y=1;h.jaw.rotation.x=0;h.wl.rotation.set(0,0,0);h.wr.rotation.set(0,0,0);h.legs.scale.y=1};
const restY=y=>{y.root.position.y=y.y0||0;y.root.rotation.set(0,0,0);y.root.scale.setScalar(1);y.body.scale.set(1,1,1);y.body.rotation.set(0,0,0);y.head.rotation.set(0,0,0);y.earL.rotation.set(0,0,0);y.earR.rotation.set(0,0,0);y.eyes.scale.set(1,1,1);y.pup.position.set(0,0,0);y.pup.scale.set(1,1,1);y.lids.k=1;y.brow.position.y=.27;y.mask.visible=y.comb.visible=y.band.visible=true;y.mask.rotation.set(0,0,0);y.mask.position.set(0,-.03,.34);y.comb.rotation.set(0,0,0);y.tail.rotation.set(0,0,0);abre(y,0)};
/* Párpados: 0 ojos pelones, 1 mirada pícara, 2 cerrados */
const lid=y=>{const k=y.lids.k;y.lids.rotation.x=k<1?-1.3+1.12*k:-.18+1.25*(k-1);y.nose.visible=!y.mask.visible||Math.abs(y.mask.rotation.x)>.3};
const flap=(h,a)=>{h.wl.rotation.z=a;h.wr.rotation.z=-a};
const squash=(g,s)=>g.scale.set(1/Math.sqrt(s),s,1/Math.sqrt(s));

/* Portada, ciclo de 9 s. El coyote quiere pasar por gallina; se le cae el pico, todas lo voltean a ver, se congela y disimula. */
const LOOP=9;
const HY=[ /* giros de cabeza de cada gallina: brinco corto y pausa, como gallinas de verdad */
 [[0,0],[.7,0],[.82,.5,'b'],[1.7,.5],[1.82,-.15,'b'],[3.18,-.15],[3.3,.72,'b'],[5.75,.72],[5.88,0,'b'],[9,0]],
 [[0,.2],[1.1,.2],[1.22,-.4,'b'],[2.72,-.4],[2.84,.78,'b'],[5.35,.78],[5.48,-.1,'b'],[6.95,-.1],[7.07,.8,'b'],[7.85,.8],[7.98,.2,'b'],[9,.2]],
 [[0,-.2],[.45,-.2],[.57,.35,'b'],[2.95,.35],[3.1,-1.9,'b'],[5.55,-1.9],[5.7,-.2,'b'],[9,-.2]],
 [[0,.1],[1.45,.1],[1.57,-.35,'b'],[3.42,-.35],[3.58,-1.85,'b'],[6.05,-1.85],[6.2,.1,'b'],[9,.1]]];
const HP=[[[0,0],[2,0],[2.12,.28,'b'],[2.6,.28],[2.72,0,'b'],[9,0]],[[0,0],[1.9,0],[2.0,.34,'b'],[2.15,0,'b'],[9,0]],[[0,0],[1.6,0],[1.72,.3,'b'],[1.95,0,'b'],[7.4,0],[7.52,.3,'b'],[7.75,0,'b'],[9,0]],[[0,0],[7.0,0],[7.12,.32,'b'],[7.4,0,'b'],[9,0]]];
const CAE=[.10,.29,.48,.67],TARDE=1.08,AL=[.72,.78,-1.9,-1.85];
const cae=(t,at,g,h=3.1)=>{ /* gravedad, aplastón y rebote corto; regresa cuánto falta para tocar */
 const d=.27,p=(t-at+d)/d;if(p<0){g.visible=false;return 1}g.visible=true;if(p<1){g.position.y+=h*(1-p*p);return 1-p*p}return 0};
const golpe=u=>u<0?1:key(u,[[0,1.12],[.05,.72,'o'],[.15,1.13,'o'],[.26,.96],[.38,1]]);
const coop=T0=>{
 const c=S.coop,y=c.y,on=ent&&T0<3.3;let t=on?Math.max(0,T0-2.35):ent?T0-2.35:T0;c.palo.position.y=0;t%=LOOP;c.f.visible=false;c.sweat.visible=false;y.y0=.13;restY(y);y.root.rotation.y=key(t,[[0,.62],[2.38,.62],[2.6,.2,'b'],[4.5,.2],[4.78,.62,'b'],[9,.62]]);
 c.h.forEach((h,i)=>{h.root.visible=true;h.y0=.13;rest(h);const br=Math.sin((t/LOOP*3+i*.27)*2*Math.PI)*.012;squash(h.body,1+br);
  h.head.rotation.y=key(t,HY[i]);const p=key(t,HP[i]);h.head.rotation.x=p;h.head.position.z=.36+p*.12;h.eyes.scale.y=blink(t,[[.8,3.9,6.6],[1.2,4.35,7.05],[.55,3.6,7.5],[1.55,4.8,8.3]][i])});
 /* cabeceo de gallina mal imitado: llega tarde y de más */
 const imi=key(t,[[0,0],[1.32,0],[1.46,-.1],[1.58,.24,'o'],[1.8,0],[2.0,0],[4.72,0],[4.8,-.12],[4.92,.3,'o'],[5.08,-.05],[5.16,-.12],[5.28,.3,'o'],[5.5,0,'b'],[9,0]]);
 const fix=key(t,[[0,0],[4.2,0],[4.36,.24,'o'],[4.5,-.26,'o'],[4.72,0,'b'],[9,0]]);
 y.head.rotation.x=imi+fix;y.head.rotation.y=key(t,[[0,-.12],[.95,-.12],[1.08,.2,'b'],[1.3,.2],[1.42,-.12,'b'],[2.38,-.12],[2.6,0,'b'],[4.5,0],[4.78,-.12,'b'],[9,-.12]]);
 /* el pico se zafa, cuelga y vuelve de un cabezazo */
 const d=t-2.35;y.mask.rotation.x=t<2.35?0:t<4.36?.98*(1-ring(d,14,6.5)):key(t,[[4.36,1.02],[4.52,-.16,'o'],[4.68,0,'io'],[9,0]]);{const f=t<2.35?0:t<4.36?EZ.o(clamp(d/.12)):1-clamp((t-4.36)/.16);y.mask.position.y=-.03-.05*f;y.mask.position.z=.34+.08*f}
 const sus=key(t,[[0,0],[2.4,0],[2.52,1,'o'],[4.3,1],[4.5,0],[9,0]]);
 y.lids.k=key(t,[[0,1],[2.42,1],[2.54,.2,'o'],[4.3,.2],[4.5,1],[5.9,1],[6.15,1.5],[6.9,1.5],[7.15,1],[9,1]]);y.pup.scale.setScalar(1-.28*sus);y.brow.position.y=.27+.09*sus;
 y.pup.position.x=key(t,[[0,-.035],[.95,-.035],[1.0,.045,'o'],[1.34,.045],[1.4,-.035,'o'],[2.5,-.035],[2.56,0,'o'],[3.0,0],[3.05,-.055,'o'],[3.4,-.055],[3.46,.055,'o'],[3.95,.055],[4.0,0,'o'],[4.7,0],[4.8,-.035],[7.12,-.035],[7.18,-.058,'o'],[7.8,-.058],[7.86,-.035,'o'],[9,-.035]]);
 y.pup.position.y=key(t,[[0,0],[2.56,0],[2.62,-.045,'o'],[2.96,-.045],[3.02,0,'o'],[9,0]]);
 y.eyes.scale.y=blink(t,[1.9,3.72,6.0,8.4]);
 const er=key(t,[[0,0],[2.44,0],[2.58,.62,'b'],[4.4,.62],[4.6,-.08,'o'],[4.8,0],[9,0]]),er2=key(t,[[0,0],[2.52,0],[2.66,.62,'b'],[4.46,.62],[4.66,-.08,'o'],[4.86,0],[7.2,0],[7.28,.3,'o'],[7.44,0,'b'],[9,0]]);y.earL.rotation.z=-er;y.earR.rotation.z=er2;
 squash(y.body,1+Math.sin(t/LOOP*3*2*Math.PI)*.01*(1-sus)+key(t,[[0,0],[2.44,0],[2.6,.05,'o'],[4.2,.05],[4.36,-.05,'o'],[4.6,.02],[5.9,0],[6.3,-.045],[6.9,0],[9,0]]));
 y.tail.rotation.z=Math.sin(t/LOOP*2*2*Math.PI)*.12*(1-sus);y.comb.rotation.z=key(t,[[0,.06],[2.35,.06],[2.55,.3,'b'],[4.4,.3],[4.6,.06,'b'],[9,.06]]);
 if(on){
  let dip=0;c.h.forEach((h,i)=>{const u=T0-CAE[i],k=cae(T0,CAE[i],h.root);squash(h.body,k?1.14:golpe(u));flap(h,k?1.15:key(u,[[0,1.15],[.12,.3,'o'],[.2,.55],[.34,0]]));dip+=u>0?.05*ring(u,20,7):0;
   /* los ojos y la cabeza llegan al coyote un instante después del golpe */
   h.head.rotation.y=key(T0,[[TARDE+.08+i%3*.03,h.head.rotation.y],[TARDE+.2+i%3*.03,AL[i],'b'],[2.25,AL[i]],[2.4,h.head.rotation.y,'b']])});
  const u=T0-TARDE,k=cae(T0,TARDE,y.root,3.4);squash(y.body,k?1.1:key(u,[[0,1.1],[.06,.66,'o'],[.18,1.1,'o'],[.32,.95],[.46,1]]));dip+=u>0?.11*ring(u,17,5.5):0;
  y.root.rotation.z=u>0?.16*ring(u-.05,9,3.4)*clamp(u*12):.1;y.mask.rotation.x=u>0?.42*Math.abs(ring(u-.04,15,4)):0;y.lids.k=key(u,[[0,.2],[.75,.2],[1.0,1]]);y.pup.position.x=key(u,[[.3,0],[.36,-.055,'o'],[.66,-.055],[.72,.055,'o'],[1.05,.055],[1.12,-.035,'o']]);y.earL.rotation.z=-key(u,[[0,.7],[.5,.5],[1,0]]);y.earR.rotation.z=key(u,[[0,.7],[.56,.5],[1.06,0]]);
  c.palo.position.y=-dip;for(const g of[...c.h.map(h=>h.root),y.root])if(g.visible)g.position.y-=dip}else for(const h of c.h)h.root.visible=true,y.root.visible=true;
 lid(y)};

/* Diez segundos: todas voltean a ver al coyote, que mira a un lado y a otro y suda. Al acabarse, cacarean como despertador y se le quedan viendo. */
const rush=(t,over)=>{
 const c=S.coop,y=c.y;c.f.visible=false;y.y0=.13;restY(y);const L=2.4,v=t%L;
 c.h.forEach((h,i)=>{h.root.visible=true;h.y0=.13;rest(h);const to=[.72,.78,-1.9,-1.85][i],d=[.05,0,.03,.1][i];h.head.rotation.y=key(t,[[0,to*.3],[d,to*.3],[d+.14,to,'b'],[9,to]]);
  const u=over?t-d*1.4:-1,A=over&&u<1.75;const hop=A?key(u,[[0,0],[.12,0],[.28,.3,'o'],[.44,0,'i'],[.56,0],[.72,.24,'o'],[.88,0,'i'],[1.0,0],[1.14,.16,'o'],[1.28,0,'i'],[2,0]]):0;h.root.position.y=.13+hop;
  if(A){squash(h.body,key(u,[[0,1],[.1,.84,'o'],[.2,1.12],[.44,1.02],[.52,.86,'o'],[.64,1.1],[.88,1.02],[.96,.88,'o'],[1.08,1.06],[1.28,1],[1.38,.9,'o'],[1.62,1,'b'],[2,1]]));flap(h,key(u,[[0,0],[.1,.1],[.2,1.2,'o'],[.3,.45],[.4,1.1],[.54,.3],[.64,1.15,'o'],[.76,.45],[.88,.9],[1.0,.3],[1.1,.9,'o'],[1.28,.3],[1.6,0],[2,0]]));h.jaw.rotation.x=key(u,[[0,0],[.14,.55,'o'],[.44,.1],[.6,.55,'o'],[.88,.1],[1.04,.5,'o'],[1.3,0],[2,0]])}
  else{squash(h.body,1+Math.sin((t/L+i*.27)*2*Math.PI)*.012);const p=over?0:key((v+i*.6)%L,[[0,0],[.2,0],[.32,.3,'b'],[.5,0,'b'],[L,0]]);h.head.rotation.x=p;h.head.position.z=.36+p*.12}
  h.eyes.scale.y=blink((v+i*.5)%L,[1.1])});
 /* los ojos llegan antes que la cabeza */
 y.root.rotation.y=.12;y.lids.k=key(t,[[0,1],[.12,.25,'o'],[99,.25]]);y.pup.scale.setScalar(.8);y.brow.position.y=.36;
 if(over){y.pup.position.x=0;y.pup.position.y=key(t,[[1.7,0],[1.78,-.03,'o'],[99,-.03]]);y.head.rotation.x=key(t,[[0,0],[.16,-.12,'o'],[1.6,-.12],[1.9,.12],[99,.12]]);y.earL.rotation.z=-key(t,[[0,.2],[.3,1.0,'b'],[99,1.0]]);y.earR.rotation.z=key(t,[[0,.2],[.36,1.0,'b'],[99,1.0]])}
 else{y.pup.position.x=key(v,[[0,-.055],[1.02,-.055],[1.08,.055,'o'],[2.3,.055],[2.36,-.055,'o'],[L,-.055]]);y.head.rotation.y=key(v,[[0,-.42],[1.08,-.42],[1.28,.42,'b'],[2.36,.42],[L,.36]])+(v<.16?key(v,[[0,.78],[.16,0,'b']]):0);y.earL.rotation.z=-.42;y.earR.rotation.z=.42}
 y.eyes.scale.y=blink(v,[1.12]);squash(y.body,.965);y.tail.rotation.z=.35;y.comb.rotation.z=.06;const w=t%1.2;c.sweat.visible=w<1.05;c.sweat.position.set(.4,.34-key(w,[[0,0],[.4,.02],[1.05,.5,'i']]),.2);c.sweat.scale.setScalar(key(w,[[0,0],[.2,1,'b'],[1.05,.9]]));lid(y)};

/* Final: lo atraparon. Sin disfraz, orejas gachas, y las gallinas festejan a destiempo. */
const lose=t=>{
 const c=S.coop,y=c.y;c.f.visible=false;c.palo.position.y=0;y.y0=.13;restY(y);y.root.visible=true;y.mask.visible=y.comb.visible=y.band.visible=false;const L=2.6;
 c.h.forEach((h,i)=>{h.root.visible=true;h.y0=.13;rest(h);const F=1.1,uno=t<F+1.56,u=uno?t-F-[0,.05,.09,.03][i]:(t-F+[0,.42,.95,.7][i])%L,hop=key(u,[[0,0],[.16,0],[.36,.42,'o'],[.56,0,'i'],[L,0]]);h.root.position.y=.13+hop;
  squash(h.body,key(u,[[0,1],[.15,.84,'o'],[.26,1.12],[.42,1],[.56,1.02],[.64,.86,'o'],[.84,1,'b'],[L,1]]));flap(h,key(u,[[0,0],[.14,.1],[.24,1.25,'o'],[.34,.5],[.44,1.2],[.56,.4],[.76,0],[L,0]]));
  if(uno&&u<0)squash(h.body,key(t,[[0,1],[.75,1],[1.05,.86]]));h.head.rotation.y=AL[i];h.head.rotation.x=key(u,[[0,0],[1.1,0],[1.2,.3,'b'],[1.36,0,'b'],[1.6,0],[1.7,.3,'b'],[1.86,0,'b'],[L,0]]);h.jaw.rotation.x=key(u,[[0,0],[.2,0],[.28,.45,'o'],[.6,0],[1.12,0],[1.2,.4,'o'],[1.36,0],[L,0]]);h.eyes.scale.y=blink(u,[.9])});
 const v=t%5.2;y.earL.rotation.z=-.95;y.earR.rotation.z=.95;y.lids.k=1.1;y.brow.position.y=.33;y.head.rotation.x=.2+key(v,[[0,0],[3.2,0],[3.6,.12],[4.6,.12],[5.2,0]]);
 const g=key(v,[[0,-1],[1.5,-1],[1.6,1,'o'],[3.1,1],[3.2,0,'o'],[4.7,0],[4.8,-1,'o'],[5.2,-1]]);y.pup.position.x=g*.05;y.head.rotation.y=key(v,[[0,-.3],[1.54,-.3],[1.74,.3,'b'],[3.14,.3],[3.4,0,'b'],[4.74,0],[4.94,-.3,'b'],[5.2,-.3]]);y.pup.position.y=-.03;
 y.eyes.scale.y=blink(v,[.9,2.4,4.2]);squash(y.body,.95+Math.sin(v/5.2*4*Math.PI)*.012);y.tail.rotation.z=.75;const w=t%1.9;c.sweat.visible=w<1.3;c.sweat.position.set(.4,.34-key(w,[[0,0],[.5,.02],[1.3,.5,'i']]),.2);c.sweat.scale.setScalar(key(w,[[0,0],[.25,1,'b'],[1.3,.9]]));lid(y)};

/* Final: ganó el impostor. Ya no hay gallinas, solo plumas; se ríe con el pico en la frente. */
const win=t=>{
 const c=S.coop,y=c.y;c.h.forEach(h=>h.root.visible=false);c.sweat.visible=false;c.f.visible=true;y.y0=.13;restY(y);y.band.visible=false;y.mask.position.set(.17,.4,-.02);y.mask.rotation.set(-.95,.1,-.5);y.comb.visible=false;
 for(let i=0;i<9;i++){const T0=3.6+i%4*.5,u=((t+i*.83)%T0)/T0,x=[-3.3,-2.4,-1.6,-1.1,1.2,1.7,2.4,3.2,3.7][i],s=Math.sin(u*9+i*2);setF(c.f,i,x+s*.28,3.1-u*3.3,.35+(i%3)*.2,.5+s*.35,i,s*.8,clamp(Math.min(u*8,(1-u)*7)))}c.f.instanceMatrix.needsUpdate=true;c.palo.position.y=0;y.root.visible=true;const A=3.75;
 if(t<A){const hi=[3.05,3.22,3.39].reduce((m,a)=>Math.max(m,t>=a?key(t-a,[[0,0],[.07,1,'o'],[.17,0,'i']]):0),0);
  squash(y.body,key(t,[[0,1],[.26,.88,'o'],[.55,1.09,'o'],[2.6,1.07],[2.95,.97],[3.05,1]])+hi*.05);y.root.position.y=.13+hi*.08;y.head.rotation.x=key(t,[[0,0],[.26,.34,'o'],[.6,-.92,'o'],[2.55,-.86],[2.95,.06],[A,.05]])-hi*.12;y.head.rotation.z=t>.6&&t<2.6?Math.sin((t-.6)*4.2)*.035:0;
  abre(y,key(t,[[.28,0],[.5,1.05,'o'],[2.5,.9],[2.75,0]])+hi*.55);y.lids.k=key(t,[[0,1.1],[.3,1.95],[2.9,1.95],[3.02,1.9],[3.5,1.9],[A,1.15]]);y.earL.rotation.z=-key(t,[[0,0],[.3,.1],[.6,.75,'o'],[2.6,.7],[2.95,0]]);y.earR.rotation.z=key(t,[[0,0],[.34,.1],[.64,.75,'o'],[2.64,.7],[3,0]]);
  y.tail.rotation.z=key(t,[[0,0],[.6,-.25,'o'],[2.6,-.2],[3,.1],[A,0]]);y.brow.position.y=.27+key(t,[[0,0],[.6,.06],[2.6,.06],[3,0]]);lid(y);return}
 const v=(t-A)%3.4,ha=u=>key(u,[[0,0],[.09,1,'o'],[.26,0,'i']]);let b=0;for(const a of[.5,.8,1.1,1.4])b=Math.max(b,v>=a?ha(v-a):0);
 squash(y.body,1+b*.055-key(v,[[0,0],[.3,.05],[.5,0],[3.4,0]]));y.root.position.y=.13+b*.07;y.head.rotation.x=key(v,[[0,.05],[.3,.14],[.5,-.3,'o'],[1.66,-.3],[2.0,.05],[3.4,.05]])-b*.07;
 y.lids.k=key(v,[[0,1.15],[.32,1.15],[.46,1.9],[1.7,1.9],[1.95,1.15],[3.4,1.15]]);y.pup.position.x=key(v,[[0,0],[2.2,0],[2.26,.05,'o'],[2.8,.05],[2.86,0,'o'],[3.4,0]]);y.brow.position.y=.27+key(v,[[0,0],[2.2,0],[2.3,.07,'o'],[2.8,.07],[2.95,0],[3.4,0]]);
 y.earL.rotation.z=-b*.12;y.earR.rotation.z=key(v,[[0,0],[.55,.02],[3.4,0]])+b*.1;y.tail.rotation.z=Math.sin(v/3.4*4*Math.PI)*.2;y.eyes.scale.y=blink(v,[2.95]);lid(y)};

/* Quien empieza: brinca con anticipación, aletea y cacarea. */
const cheer=(t,c)=>{
 const so=S.solo,h=soloHen(c);so.y.root.visible=so.f.visible=false;h.y0=0;rest(h);h.root.rotation.y=.42;h.root.scale.setScalar(1);
 const D=.18,po=[D,D+.19,D+.38],G=D+.57,cab=po.reduce((m,a)=>Math.max(m,t>=a?key(t-a,[[0,0],[.05,1,'o'],[.15,0]]):0),0);
 h.root.position.y=key(t,[[G-.02,0],[G+.17,.5,'o'],[G+.4,0,'i'],[G+.5,0],[G+.58,.06,'o'],[G+.66,0,'i']]);
 squash(h.body,key(t,[[D,1],[G-.12,1],[G-.03,.78,'o'],[G+.08,1.14],[G+.24,1],[G+.4,1.05],[G+.47,.8,'o'],[G+.7,1.03,'o'],[G+.85,1]])+cab*.035+(t>G+1?Math.sin((t-G-1)*2)*.01:0));
 flap(h,cab*.12+key(t,[[G-.05,.1],[G+.05,1.35,'o'],[G+.14,.45],[G+.23,1.3],[G+.32,.5],[G+.42,.8],[G+.65,0]]));
 h.jaw.rotation.x=cab*.4+key(t,[[G-.02,0],[G+.06,.62,'o'],[G+.42,.5],[G+.58,0]]);h.head.rotation.x=cab*.22+key(t,[[G-.12,0],[G-.03,.16],[G+.1,-.24,'o'],[G+.42,-.14],[G+.5,.18,'o'],[G+.7,0,'b']]);
 const v=t<2?0:(t-2)%5;h.head.rotation.y=key(t,[[0,-.3],[D-.1,-.3],[D,.05,'b'],[2,.05]])+key(v,[[0,0],[.6,0],[.72,-.5,'b'],[1.9,-.5],[2.02,.4,'b'],[3.6,.4],[3.72,0,'b'],[5,0]]);h.eyes.scale.y=blink(t<2?t:v+2,[1.5,2.66,4.02,5.7])};

/* Quien gana la partida: la ve venir, le cae la corona, se agacha con el golpe y entonces festeja. */
const champ=(t,c)=>{
 cheer(t-.95,c);const so=S.solo,h=soloHen(c),k=so.corona=so.corona||corona();if(k.parent!==h.head)h.head.add(k);
 k.position.set(0,1.0+key(t,[[0,2.6],[.5,0,'i'],[.6,.15,'o'],[.7,0,'i']]),.045);k.rotation.set(-.1,.3,key(t,[[0,-.5],[.5,.28],[.6,-.04,'o'],[.74,.14,'b']]));
 if(t<.95){squash(h.body,key(t,[[.5,1],[.56,.8,'o'],[.72,1.04,'o'],[.9,1]]));h.head.rotation.x=key(t,[[0,-.2],[.4,-.3],[.55,.18,'o'],[.78,0,'b']])}};

/* Veredicto: pausa, y entonces truena el disfraz o la gallina se ofende. Un solo clímax. */
const BOOM=1.25;
const verdict=(t,c,hit)=>{
 const so=S.solo,h=soloHen(c),y=so.y;h.y0=0;rest(h);h.root.rotation.y=.25;y.y0=0;restY(y);const p=t<BOOM;
 h.head.rotation.y=key(t,[[0,0],[.18,0],[.3,-.75,'b'],[.62,-.75],[.74,.6,'b'],[1.0,.6],[1.1,0,'b'],[9,0]]);h.eyes.scale.y=blink(t,[.24,.68]);
 if(hit){
  h.root.visible=p;y.root.visible=!p;so.f.visible=t>=BOOM-.02;
  squash(h.body,key(t,[[0,1],[.95,1],[1.16,.72,'o'],[BOOM,1.3,'i']]));flap(h,key(t,[[0,0],[1.0,0],[1.2,.5]]));
  const u=t-BOOM;if(!p){
   y.root.scale.setScalar(key(u,[[0,.45],[.12,1.14,'o'],[.26,.96],[.4,1]]));y.root.rotation.y=.1;y.mask.position.set(.05,-.3-.12*clamp(u/.15),.36);y.mask.rotation.set(1.02*(1-ring(u-.05,13,3.6)),0,.22+.3*ring(u-.05,9,2.6));y.comb.rotation.z=.7;y.comb.visible=true;
   const e=key(u,[[0,-.1],[.3,-.1],[.5,.95,'b']]);y.earL.rotation.z=-e;y.earR.rotation.z=key(u,[[0,-.1],[.38,-.1],[.58,.95,'b']]);
   y.lids.k=key(u,[[0,.2],[1.0,.2],[1.2,1.05]]);abre(y,key(u,[[.12,0],[.2,.9,'o'],[.5,.35],[.62,.8,'o'],[.9,0]]));y.pup.scale.setScalar(key(u,[[0,.7],[1,.7],[1.2,1]]));y.brow.position.y=key(u,[[0,.37],[1.0,.37],[1.3,.33]]);
   const v=u<1.1?0:(u-1.1)%4.2;y.pup.position.x=key(v,[[0,0],[.1,-.05,'o'],[1.2,-.05],[1.28,.05,'o'],[2.5,.05],[2.58,0,'o'],[4.2,0]]);y.head.rotation.y=key(v,[[0,0],[.08,0],[.28,-.26,'b'],[1.24,-.26],[1.44,.26,'b'],[2.54,.26],[2.76,0,'b'],[4.2,0]]);y.head.rotation.x=key(u,[[0,-.1],[.5,-.1],[1.1,.14]]);y.eyes.scale.y=u>1?blink(v,[.6,1.9,3.3]):1;
   squash(y.body,1+Math.sin(u*1.9)*.01);y.tail.rotation.z=key(u,[[0,0],[.5,0],[.9,.6]]);
   for(let i=0;i<26;i++){const a=i*2.399,q=.75+(i*37%10)/10*.95,T1=1.7+(i%5)*.22,k=clamp(u/T1),sw=Math.sin(u*5+i)*.12*k;lid(y);setF(so.f,i,Math.sin(a)*q*EZ.o(clamp(u/.55))*1.35+sw,.9+Math.cos(a)*q*.75*EZ.o(clamp(u/.45))-Math.max(0,u-.3)**1.4*.62,.4+Math.cos(a*1.7)*.6,a+u*2,i,sw*4,u<0?0:clamp((T1-u)*3)*1.15)}so.f.instanceMatrix.needsUpdate=true}
 }else{
  y.root.visible=so.f.visible=false;const u=t-BOOM,v=u<0?0:u%4;
  squash(h.body,key(u,[[-.3,1],[-.1,.86,'o'],[.1,1.14,'o'],[.32,1.05,'b'],[1.4,1.05],[1.8,1]])+(u>1.8?Math.sin(u*2)*.01:0));flap(h,key(u,[[-.1,0],[.02,1.1,'o'],[.14,.35],[.26,1.1],[.38,.35],[.5,.9],[.8,.12],[1.5,.12],[1.8,0]]));
  h.jaw.rotation.x=key(u,[[-.05,0],[.06,.55,'o'],[.2,.15],[.3,.55],[.44,.15],[.54,.5],[.72,0]]);h.head.rotation.x=key(u,[[-.1,.12],[.08,-.2,'o'],[.8,-.2],[1.0,.06],[1.26,-.34,'b'],[2.6,-.34],[2.74,-.1,'b'],[3.1,-.1],[3.24,-.34,'b'],[9,-.34]]);h.root.rotation.y=key(u,[[0,.25],[.98,.25],[1.06,.36,'o'],[1.3,-1.0,'b'],[9,-1.0]]);
  if(u>1)h.head.rotation.y=key(u,[[1,0],[1.14,-.35,'b'],[2.6,-.35],[2.72,.95,'b'],[3.1,.95],[3.22,-.35,'b'],[9,-.35]]);h.eyes.scale.y=u>1?Math.min(blink(v,[1.05,2.66]),key(u,[[1,1],[1.24,.14],[2.62,.14],[2.72,.7],[3.12,.7],[3.24,.14],[9,.14]])):blink(t,[.24,.68]);
 }};

/* Huevo: anticipa, se abre con rebote y se cierra con peso. o = qué tan abierto. */
const egg=(t,dt,m)=>{
 const e=S.egg,want=G.eggOpen;e.crack.visible=m.k==='rota';eggColor(m.c);
 if(want!==e.w){e.w=want;e.from=e.o;e.at=t}const u=t-(e.at??-9);
 e.o=calm?want:want?key(u,[[0,e.from],[.07,e.from-.0],[.26,1.06,'o'],[.4,1]]):key(u,[[0,e.from],[.17,0,'i'],[.25,.055*(e.from>.5),'o'],[.33,0,'i']]);
 const sq=calm?1:want?key(u,[[0,1],[.07,.9,'o'],[.2,1.04],[.36,1]]):e.from>.2?key(u,[[0,1],[.17,1],[.23,.9,'o'],[.42,1,'b']]):1;
 /* entero: se mece un poquito cada rato, como si algo se moviera adentro */
 const w=(t+.8)%4.6,r=!want&&e.o<.01&&!calm&&m.k!=='rota'?.075*ring(w,17,3.4)*clamp(w*14):0;
 squash(e.all,sq);e.all.position.y=(sq-1)*.95;e.all.rotation.z=r;e.all.position.x=-r*.7;
 const fu=calm?9:t-(e.fall??-9),h0=e.h0||.46;
 /* el cascarón es duro: casi no se aplasta; rebota, se bambolea y lo que cede es el nido */
 if(fu<h0+.9){const p=clamp((fu-h0+.3)/.3),u=fu-h0,bota=(a,d,h)=>u>a&&u<a+d?h*4*((u-a)/d)*(1-(u-a)/d):0;e.all.visible=fu>h0-.3;e.all.position.y+=2.7*(1-p*p)+bota(0,.15,.2)+bota(.15,.09,.05);
  if(u>0){squash(e.all,key(u,[[0,.93],[.05,1.03,'o'],[.13,1],[.15,.965],[.2,1]]));e.all.rotation.z+=.085*Math.sin(u*19)*Math.exp(-u*5)}const g=u>0?ring(u,22,8):0;e.nest.scale.set(1+.05*g,1-.24*g,1+.05*g)}else{e.all.visible=true;e.nest.scale.set(1,1,1)}
 const o=e.o;e.full.visible=o<.004;e.top.visible=e.bot.visible=!e.full.visible;e.top.position.set(o*.12,o*1.48,-o*.25);e.top.rotation.set(-o*.42,0,-o*.2);e.bot.position.y=-o*1.4;e.crack.position.y=0;e.crack.visible=m.k==='rota'&&e.full.visible;e.nest.position.y=-o*1.4;e.inn.emissiveIntensity=o*.55};

/* ----- cámara y ciclo ----- */
const fit=(w,h,k)=>{ /* encuadra una caja de w×h centrada en k */
 const a=cam.aspect,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(h/2/f,w/2/f/a);const y=k[4]!=null?d*f-k[4]:k[1];cam.position.set(k[0],y+d*(k[3]||0),d+(k[2]||0));cam.lookAt(k[0],y,0);cam.updateProjectionMatrix()};
const paint=(t,dt)=>{
 const m=cur;if(calm&&m.s!=='egg')t={win:1.1,lose:1.5,cheer:.1,hit:3.3,miss:4.6,prisa:.8,fin:3,champ:1}[m.k]||.3;S.coop.visible=m.s==='coop';S.solo.visible=m.s==='solo';S.egg.root.visible=m.s==='egg';S.floor.visible=m.s!=='coop'&&!(m.s==='egg'&&S.egg.o>.02);S.floor.position.y=m.s==='egg'?-1.02:0;
 if(m.s==='coop'){m.k==='prisa'||m.k==='fin'?rush(t,m.k==='fin'):(m.k==='win'?win:m.k==='lose'?lose:coop)(t);fit(8.7,2.75,[.04,1.2,0,.05,.2])}
 else if(m.s==='solo'){const rey=m.k==='champ';if(S.solo.corona)S.solo.corona.visible=rey;rey?champ(t,m.c):m.k==='cheer'?cheer(t,m.c):verdict(t,m.c,m.k==='hit');rey?fit(2.6,3.4,[0,1.45,0,.05]):m.k==='cheer'?fit(2.6,3.25,[0,1.4,0,.05]):fit(2.8,3.0,[0,1.2,0,.07])}
 else{egg(t,dt,m);fit(2.1,2.45,[0,-.03,0,.06])}
 R.render(scene,cam)};
const resize=()=>{const w=spot.clientWidth,h=spot.clientHeight;if(!w||!h)return false;const k=w+'x'+h+'@'+pr;if(k!==size){size=k;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h}return true};
const loop=n=>{
 raf=0;if(!spot||!spot.isConnected||document.hidden)return;
 if(cur.s!=='egg'&&n-prev<28){raf=requestAnimationFrame(loop);return}
 const dt=Math.min(.1,(n-prev)/1000);prev=n;
 if(resize()){paint((n-t0)/1000,dt);
  /* si el celular va lento, primero baja la resolución y luego los cuadros */
  if(++frames>12&&dt<.1){slow+=dt;fast++;if(fast===45){const a=slow/45;if(a>.03&&pr>1)pr=1;else if(a>.05)G.lite=true;fast=slow=0}}}
 if(!calm||frames<3||G.busy)G.lite?setTimeout(()=>{if(!raf)raf=requestAnimationFrame(loop)},60):raf=requestAnimationFrame(loop)};
const wake=()=>{if(G.on&&spot&&!raf){prev=performance.now();raf=requestAnimationFrame(loop)}};

/* Pone el lienzo en el hueco que diga la pantalla: data-s escena, data-k momento, data-c color. */
G.mount=()=>{
 if(!G.on)return;const el=[...document.querySelectorAll('.spot')].find(e=>e.offsetParent!==null||e.clientWidth);
 if(!el){spot=null;return}const m={s:el.dataset.s,k:el.dataset.k||'',c:+el.dataset.c||0},same=!G.enter&&!G.drop&&cur&&cur.s===m.s&&cur.c===m.c&&(m.s==='egg'||cur.k===m.k);
 if(!same)ent=0;if(G.enter&&m.s==='coop')ent=1;
 if(!same)t0=performance.now();if(!(cur&&cur.s==='egg'&&same)){G.eggOpen=0;S.egg.o=0;S.egg.w=0;S.egg.at=-9}
 if(m.s==='egg'&&!same){S.egg.fall=G.drop?0:-9;S.egg.h0=+G.drop||0}G.enter=G.drop=0;
 cur=m;spot=el;el.classList.add('on3d');el.prepend(R.domElement);size='';frames=0;resize()&&paint(same?(performance.now()-t0)/1000:0,0);wake()};
G.egg=o=>{G.eggOpen=o?1:0;if(calm&&cur?.s==='egg'){frames=0}wake()};
/* Retratos: la misma gallina 3D en las listas. */
G.avatar=c=>{
 if(G.av[c])return G.av[c];if(S.solo.corona)S.solo.corona.visible=false;const keep=[cur,spot];cur={s:'solo',k:'x',c};S.coop.visible=S.egg.root.visible=S.floor.visible=false;S.solo.visible=true;const h=soloHen(c);S.solo.y.root.visible=S.solo.f.visible=false;h.y0=0;rest(h);h.root.rotation.y=.55;h.root.scale.setScalar(1);h.head.rotation.y=-.25;
 R.setPixelRatio(1);R.setSize(96,116,false);cam.aspect=96/116;fit(1.7,2.42,[.03,1.1,0,.06]);R.render(scene,cam);const u=R.domElement.toDataURL('image/png');size='';[cur,spot]=keep;if(cur&&spot&&resize())paint((performance.now()-t0)/1000,0);return G.av[c]=u};
G.frame=(s,k,c,t,w,h,o)=>{cur={s,k,c};ent=G.enter;S.egg.fall=G.drop?0:-9;S.egg.h0=.46;if(o!=null){S.egg.w=G.eggOpen;}R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;size='';paint(t,1/24);return R.domElement.toDataURL('image/png')};
G.info=()=>({llamadas:R.info.render.calls,triangulos:R.info.render.triangles,texturas:R.info.memory.textures,geometrias:R.info.memory.geometries});
G.start=()=>{
 try{
  T=window.THREE;R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});R.outputColorSpace=T.SRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.setClearColor(0,0);pr=Math.min(1.5,window.devicePixelRatio||1);
  R.domElement.className='g3';R.domElement.setAttribute('aria-hidden','true');R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();G.on=false;R.domElement.remove();document.querySelectorAll('.on3d').forEach(x=>x.classList.remove('on3d'))});
  build();G.on=true;G.enter=1;document.addEventListener('visibilitychange',wake);addEventListener('resize',()=>{size='';wake()});G.ready?.()
 }catch(e){G.on=false;G.err=String(e)}};
return G})();
