/* ---------- Sonido ----------
   Todo vive en sonidos.mp3 y aquí está dónde empieza y cuánto dura cada uno.
   Grabaciones reales: gallinas (felix.blume, eksaa) y gallo (jsbarrett) de Freesound vía ESC-50, CC0; lobo del proyecto Moodist (Pixabay o CC0);
   cuerda, marimba, cencerros, maderas, tambores, matraca, flexátono y silbato de la Versilian Community Sample Library, CC0;
   telas, cartas y pisadas de Kenney, CC0. Las frases, el crujido y el soplo se armaron para este juego.
   Regla: al ver una palabra suena igual para todos. Nada de aquí sabe quién es el impostor hasta que el juego lo dice. */
window.SFX=(()=>{
const DONDE=/*INDICE*/;
const X={on:true};let ac,bus,buf;const vivos=[];
/* si el archivo no llega, quedan unos tonos de respaldo para lo indispensable */
const TONO={gallo:[[880,0,.2],[880,.3,.2],[1175,.6,.5]],tic:[[520,0,.06]],tac:[[430,0,.06]],latigo:[[880,0,.3]],salida:[[392,.1,.15],[494,.29,.15],[587,.48,.15],[784,.67,.3]],fiesta:[[523,0,.18],[659,.16,.18],[784,.32,.4]],aullido:[[392,0,.22],[330,.2,.22],[262,.4,.5]],atrapado:[[440,1.25,.15],[660,1.4,.35]],inocente:[[300,1.25,.2],[200,1.45,.4]],aviso:[[740,0,.09],[988,.1,.16]],mal:[[180,0,.18],[140,.2,.3]]};
/*solo-web*/fetch('sonidos.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject())/*/solo-web*//*solo-suelto*/Promise.resolve().then(()=>Uint8Array.from(atob(document.getElementById('mp3').textContent),c=>c.charCodeAt(0)).buffer)/*/solo-suelto*/.then(b=>new(window.OfflineAudioContext||webkitOfflineAudioContext)(1,1,44100).decodeAudioData(b)).then(b=>{buf=b;X.listo=true}).catch(()=>{X.listo=false});
const abre=()=>{
 if(!X.on)return false;
 try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=6;c.attack.value=.002;c.release.value=.18;bus=ac.createGain();bus.connect(c).connect(ac.destination)}return true}catch{return false}};
/* v volumen, r velocidad y tono, en segundos de espera, desde qué segundo del sonido */
X.play=(n,o)=>{try{toca(n,o)}catch{}}; /* si el audio falla, el juego sigue mudo: un sonido nunca debe trabar un botón */
const toca=(n,o)=>{
 if(!abre())return;if(ac.state==='running')return suena(n,o);
 /* si el audio estaba dormido, suena solo si despierta enseguida: nada se queda en fila para tronar después */
 const t=performance.now();ac.resume().then(()=>{if(performance.now()-t<500)suena(n,o)}).catch(()=>{})};
const suena=(n,{v=1,r=1,en=0,desde=0}={})=>{
 const t=ac.currentTime+en,g=ac.createGain();g.gain.value=v;g.connect(bus);
 if(!buf){for(const[f,a,d]of TONO[n]||[]){if(a<desde)continue;const o=ac.createOscillator(),q=ac.createGain(),b=t+a-desde;o.type='triangle';o.frequency.value=f*r;q.gain.setValueAtTime(.0001,b);q.gain.exponentialRampToValueAtTime(.3,b+.02);q.gain.exponentialRampToValueAtTime(.0001,b+d);o.connect(q).connect(g);o.start(b);o.stop(b+d+.05)}return}
 const[a,d]=DONDE[n],s=ac.createBufferSource();s.buffer=buf;s.playbackRate.value=r;s.connect(g);s.start(t,a+desde,d-desde);
 const h={n,s,g,d};vivos.push(h);s.onended=()=>{const i=vivos.indexOf(h);if(i>=0)vivos.splice(i,1)}};
const calla=(h,f)=>{const t=ac.currentTime;try{h.g.gain.setValueAtTime(h.g.gain.value,t);h.g.gain.linearRampToValueAtTime(0,t+f);h.s.stop(t+f+.02)}catch{}};
X.stop=(...n)=>{for(const h of[...vivos])if(n.includes(h.n))calla(h,.06)};
/* al cambiar de pantalla se apagan los largos; los cortitos terminan solos */
X.largos=()=>{for(const h of[...vivos])if(h.d>1)calla(h,.22)};
X.mudo=m=>{X.on=!m;if(m&&ac)for(const h of[...vivos])calla(h,.08)};
return X})();
