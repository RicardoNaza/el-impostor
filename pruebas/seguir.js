/* Sigue jugando una partida alterada: toca al azar y se detiene en cuanto algo quede mal. Lo corre ataque.py. */
(async([toques,semilla])=>{const zz=t=>new Promise(r=>setTimeout(r,t));let r=semilla;const R=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff},al=a=>a[Math.floor(R()*a.length)];
 const app=document.getElementById('app'),telon=document.getElementById('telon'),hizo=[],pantalla=()=>JSON.parse(decodeURIComponent(escape(atob(localStorage.getItem('impostor-v4'))))).v;
 const dedo=(e,x)=>e.dispatchEvent(new PointerEvent(x,{bubbles:true,pointerId:1}));
 const mal=()=>{const t=app.innerText,m=t.match(/.{0,25}(undefined|NaN|\[object).{0,25}/);
  return telon.hidden===false?'el telón no se quitó':m?'texto roto: '+m[0]:window.__malo||app.querySelector('[onerror],[onload],[onclick],iframe,object,embed,img[src=x]')?'entró código':app.querySelector('[data-a]:not(:disabled)')?'':'sin botones: '+t.slice(0,60)};
 for(let i=0;i<toques;i++){
  for(let w=0;!telon.hidden&&w<60;w++)await zz(40);
  const m=mal();if(m)return[m,hizo];
  if(i&&pantalla()==='setup')break; /* regresó al menú: ya no hay partida alterada */
  const hold=document.getElementById('hold'),press=document.getElementById('press'),botones=[...app.querySelectorAll('[data-a]')].filter(b=>!b.disabled),x=R();
  if(hold&&x<.35){dedo(hold,'pointerdown');const t=document.getElementById('inside')?.innerText||'';dedo(document,'pointerup');hizo.push('tarjeta');if(/undefined|NaN|\[object/.test(t))return['tarjeta rota: '+t,hizo]}
  else if(press&&!press.disabled&&x<.5){dedo(press,'pointerdown');await zz(12);dedo(document,'pointerup');hizo.push('acusar')}
  else if(x>.94){window.__off+=al([2e3,61e3,4e5]);hizo.push('reloj');await zz(120)}
  else{
   /* con candado, casi siempre pone las figuras correctas */
   let b=al(botones);const fg=botones.filter(b=>b.dataset.a==='fig');
   if(fg.length&&R()<.9){const s=JSON.parse(decodeURIComponent(escape(atob(localStorage.getItem('impostor-v4'))))),g=s.g,id=s.v==='vote'?g.vs[g.vi]:s.v==='again'?g.peek:s.v==='guess'?g.last:(g.line||g.order)[g.i],k=s.players.find(p=>p.id===id)?.k;b=k?fg.find(b=>+b.dataset.v===k[g.half==null?0:1])||b:al(fg)}
   const a=b.dataset.a,say=document.getElementById('say');if(['quit','home','menu','redeal','again3'].includes(a)&&R()<.85)continue;
   if(say){say.value='abc';dedo(say,'pointerdown');say.dispatchEvent(new Event('input',{bubbles:true}))}
   hizo.push(a);b.click();if(['giveup','relook','dunno','forgot'].includes(a)&&b.isConnected)b.click();await zz(2)}}
 await zz(20);return[mal(),hizo]})
