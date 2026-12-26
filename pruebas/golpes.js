/* Toca botones al azar y revisa, en cada pantalla, que se cumplan las reglas del juego. Lo corre golpes.py. */
(async([steps,seed,modo])=>{const zz=t=>new Promise(r=>setTimeout(r,t));
 let r=seed;const R=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff},pickR=a=>a[Math.floor(R()*a.length)];
 const st=()=>JSON.parse(decodeURIComponent(escape(atob(localStorage.getItem('impostor-v4'))))),app=document.getElementById('app');
 const bad=[],seenV={},ends={},cnt={rounds:0,maxP:0,imps:{},tries:{},hits:0,fails:0,lock:0};let prev=null,pTried=0;
 const ui=new Set('corazón estrella campana voto tiempo juego trampa pista secreto regreso cascarón palabra jugador minuto candado figura votación amarillo celular respuesta empate mitad pantalla botón votos reparto impostor segundo cuervo número gallina orden acuerdo'.split(' '));
 const B=(...x)=>{if(bad.length<14)bad.push(x)};
 for(let i=0;i<steps&&bad.length<14;i++){
  const s=st(),g=s.g,n=s.players.length;seenV[s.v]=(seenV[s.v]||0)+1;cnt.maxP=Math.max(cnt.maxP,n);
  if(R()<.05){window.__off+=Math.floor(R()*200000);if(g&&g.end&&R()<.6){await zz(130);continue}}
  const btn=[...app.querySelectorAll('[data-a]')].filter(b=>!b.disabled),hold=document.getElementById('hold'),press=document.getElementById('press');
  if(!btn.length&&!hold)B('sin salida',s.v);
  const txt=app.innerText.toLowerCase();
  if(/undefined|null|NaN|\[object/.test(app.innerText))B('texto roto',s.v,app.innerText.match(/.{0,30}(undefined|null|NaN|\[object).{0,30}/)[0]);
  if(prev==='cierre'&&s.v==='setup'&&(s.players.some(p=>p.p||p.z||p.s)||s.jug!==0))B('no quedó en cero');if(s.v==='cierre'){const mx=Math.max(...s.players.map(p=>p.p)),tp=s.players.filter(p=>p.p===mx);if(prev!=='cierre')cnt.cierres=(cnt.cierres||0)+1;if(!mx)B('cierre sin puntos');if(tp.length===1!==!!app.querySelector('.rey'))B('ganador mal');if(tp.length>1){cnt.cierreEmpate=1;if(!app.querySelector('.reyes'))B('sin empate')}if(app.querySelectorAll('.res li').length!==n)B('marcador incompleto')}
  if(g&&!['end','cierre'].includes(s.v)&&!(s.v==='guess'&&g.show)){const w=g.w.toLowerCase();if(w.length>5&&!ui.has(w)&&txt.includes(w)&&!s.players.some(p=>p.n.toLowerCase().includes(w)))B('fuga',s.v,g.w)}
  if(document.documentElement.scrollWidth>document.documentElement.clientWidth)B('ancho',s.v,g&&g.w);
  if(g){const left=g.imps.filter(x=>g.alive.includes(x)).length,rem=g.max-g.tried,mx=Math.max(1,Math.min(5,Math.floor((n-1)/2)));
   if(g.imps.length<1||g.imps.length>mx||new Set(g.imps).size!==g.imps.length)B('impostores',n,g.imps.length);
   if(new Set(g.order).size!==n||g.order.some(x=>!s.players.some(p=>p.id===x)))B('orden');
   if(rem<0)B('votaciones de más',g.tried,g.max);
   if(n>3&&g.imps.includes(g.order[0]))B('recibe primero un impostor');if(n>3&&g.imps.includes(g.first))B('empieza un impostor',s.v,g.lap);if(n>3&&g.lap===1&&g.first!==g.order[0])B('no empieza el primero');if(n>3&&g.lap>1&&g.alive.includes(g.first)&&g.first!==g.order[0])B('regala otro inocente');cnt.vueltas=Math.max(cnt.vueltas||0,g.lap);
   if(g.tried!==n-g.alive.length)B('acusados no cuadran',g.tried,n-g.alive.length);
   if(g.out.length!==g.imps.length-left)B('descubiertos no cuadran');
   if(['pass','first','ready','talk','again','point','vote','count'].includes(s.v)&&(!left||rem<left))B('debio acabar',s.v,left,rem);
   if(s.v==='talk'&&g.out.includes(g.first))B('empieza uno que ya salió');
   const dec=!left||rem<left||(g.ult&&!g.hit),T=g.end?Math.min(g.left,Math.max(0,g.end-Date.now())):g.left,K=[s.round,s.deals,g.order.join()].join('/');
   if(g.end&&!(s.v==='talk'||s.v==='verdict'&&!dec))B('reloj corriendo fuera',s.v);if(s.v==='verdict'&&!dec&&s.min&&!g.end&&g.left>0)B('reloj parado tras votar');
   if(window.__k===K&&!['ready','first'].includes(s.v)&&window.__ini&&T>window.__t+(g.plus-window.__p)*6e4+3)B('el reloj subió',s.v,window.__t,T,g.plus);window.__k=K;window.__t=T;window.__p=g.plus;window.__ini=!['pass','ready','first'].includes(s.v)||!!g.line;
   if(s.min&&!g.end&&!g.left){cnt.fin=(cnt.fin||0)+1;if(app.querySelector('[data-a=lap],[data-a=more],[data-a=empate],[data-a=pause]'))B('sigue jugando sin tiempo',s.v);if(s.v==='verdict'&&!g.ult&&!dec)cnt.finVeredicto=(cnt.finVeredicto||0)+1}
   if(s.v==='verdict'&&dec&&app.querySelector('[data-a=lap],[data-a=tovote],[data-a=giveup]'))B('sigue después de decidido');if(s.v==='verdict'&&!dec&&app.querySelector('[data-a=nomore],[data-a=win],[data-a=chance]'))B('acaba antes de tiempo');
   if(s.v==='count'&&g.open&&app.querySelector('[data-a=empate]'))cnt.empates=(cnt.empates||0)+1;if(g.emp)cnt.vueltasEmpate=(cnt.vueltasEmpate||0)+1;if(g.line){cnt.otra=(cnt.otra||0)+1;if(s.v!=='pass')B('línea fuera de lugar',s.v);if(g.line.some(x=>g.out.includes(x)))B('pasa uno que ya salió');if(app.querySelector('[data-a=swap]'))B('cambiar en la segunda pasada')}if(!s.lock&&(s.v==='again'||app.querySelector('[data-a=again]')))B('ver palabra ajena en sencillo');
   if(!s.lock&&['vote','count'].includes(s.v)&&!window.__cambio)B('voto secreto en sencillo');
   if(s.v==='verdict'&&prev!=='verdict')g.hit?cnt.hits++:cnt.fails++;
   if(s.v==='verdict'&&g.hit!==g.imps.includes(g.last))B('veredicto falso');
   if(s.v==='end'){if(prev!=='end'){ends[g.why]=(ends[g.why]||0)+1}
     const okw={caught:g.won&&!left,missed:g.won&&!left,stole:!g.won&&!left,votes:!g.won&&left&&rem<left&&!g.sin,todos:!g.won&&left&&rem<left&&g.sin,time:!g.won&&left&&rem>=left&&g.ult,giveup:!g.won&&left}[g.why];if(!okw)B('fin raro',g.why,g.won,left,rem);
     if(Object.keys(g.gain).length)for(const p of s.players){const im=g.imps.includes(p.id),e=(im?(g.won?0:2):(g.won?1:0))+(!im&&g.imps.includes(g.votes[p.id])?1:0);if((g.gain[p.id]||0)!==e)B('puntos',p.id,g.gain[p.id],e)}}
   if(s.v==='ready'&&prev!=='ready'){cnt.rounds++;cnt.imps[g.imps.length]=(cnt.imps[g.imps.length]||0)+1;cnt.tries[g.max]=(cnt.tries[g.max]||0)+1;if(s.lock)cnt.lock++}
  }
  prev=s.v;
  if(hold&&!hold.dataset.x&&(s.v==='again'||!g.seen||R()<.1)){
   hold.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));
   const id=s.v==='again'?g.peek:(g.line||g.order)[g.i],im=g.imps.includes(id),w=document.getElementById('word').textContent,c=document.getElementById('cat').textContent;
   if(im?!/impostor/i.test(w):w!==g.w)B('tarjeta mal',w,g.w);
   if(im&&!s.hint?!c.startsWith('Tema: secreto'):!c.startsWith('Tema: '+g.c))B('tema mal',c,g.c);
   {const pal=g.imps.filter(x=>x!==id),k=s.know&&s.imp!==1,q=c.replace('Tema: '+(im&&!s.hint?'secreto':g.c),''),okc=!k?q==='':!im?q==='. No eres impostor.':!pal.length?q==='. Eres el único impostor.':new RegExp(pal.length>1?'^. Los otros impostores son .*\\.$':'^. El otro impostor es .*\\.$').test(q);if(!okc)B('cómplices mal',c)}
   if(document.documentElement.scrollWidth>document.documentElement.clientWidth)B('ancho tarjeta',w);
   const cr=document.getElementById('card').getBoundingClientRect(),wr=document.getElementById('word').getBoundingClientRect();if(wr.right>cr.right+1||wr.left<cr.left-1||document.getElementById('inside').scrollHeight>cr.height+2)B('palabra no cabe',w);
   document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
   if(document.getElementById('word')?.textContent)B('no se escondió');
   if(s.v==='again'&&document.getElementById('hold'))document.getElementById('hold').dataset.x=1;continue}
  if(press&&!press.disabled&&R()<.6){press.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));if(R()<.15){document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));await zz(12);if(st().v!=='point')B('acusó al soltar')}else{await zz(12);if(st().v!=='verdict')B('no acusó',st().v)}document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));continue}
  if(R()<.004)await zz(230);
  let b=pickR(btn);const fg=btn.filter(b=>b.dataset.a==='fig');
  if(fg.length&&R()<.95){const id=s.v==='vote'?g.vs[g.vi]:s.v==='again'?g.peek:s.v==='guess'?g.last:(g.line||g.order)[g.i],k=s.players.find(p=>p.id===id).k;b=k==null?pickR(fg):fg.find(b=>+b.dataset.v===k[g.half==null?0:1])}
  else if(!fg.length&&['pass','vote'].includes(s.v)&&R()<.5)b=btn.find(b=>['next','cast'].includes(b.dataset.a))||b;const a=b.dataset.a;
  if(['quit','redeal','again','zero','back','del','first','forgot','reopen','nofig','wipe','giveup','rewrite','openly'].includes(a)&&R()<.85)continue;
  if(a==='lock'&&(b.dataset.v!==modo))continue;
  if(s.v==='setup'&&R()<.12&&!document.getElementById('go').disabled)b=document.getElementById('go');
  const own=document.getElementById('own');if(own&&R()<.2){own.value=pickR(['','Tía Chela','Uno,Dos,Tres','<b>x</b>, "y" & z','El rancho del abuelo Chuy en Tepatitlán de Morelos, Jalisco, con todo y vacas']);if(R()<.7){document.querySelector('[data-a=addown]').click();continue}}
  const sy=document.getElementById('say');if(sy&&R()<.7){sy.value=R()<.4?g.w.toUpperCase():'cualquier cosa';sy.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('saygo').click();continue}
  const inp=app.querySelectorAll('.pl input');if(inp.length&&R()<.2){const t=pickR([...inp]);t.value=pickR(['Ana','ana','','  ','<i>Leo</i>','Mamá','WWWWWWWWWWWWWWWWWW','José María']);t.dispatchEvent(new Event('input',{bubbles:true}))}
  b.click();if(a==='giveup'&&b.isConnected)b.click();
 }
 return {bad,seenV,ends,cnt}
})