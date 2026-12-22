(() => {
 const poll=document.querySelector('.crest-poll');
 if(!poll)return;
 const pt=document.documentElement.lang.startsWith('pt'), loc=pt?'pt-BR':'es-UY';
 const t=pt?{vote:'Votar no escudo ',number:'Escudo ',chosen:'Seu voto',voting:'Registrando o voto…',fail:'Não foi possível conectar à enquete. Tente novamente.',done:'Obrigado por votar!',one:'voto',many:'votos',unavailable:'A enquete está indisponível.',start:'Escolha seu escudo favorito.'}:{vote:'Votar por el escudo ',number:'Escudo ',chosen:'Tu voto',voting:'Registrando el voto…',fail:'No se pudo conectar con la encuesta. Intentá nuevamente.',done:'¡Gracias por votar!',one:'voto',many:'votos',unavailable:'La encuesta no está disponible.',start:'Elegí tu escudo favorito.'};
 const grid=poll.querySelector('.crest-poll-grid'),status=poll.querySelector('.crest-poll-status');
 const items=[...document.querySelectorAll('.shields-history .mini-shield[data-crest-id]')].map((figure,i)=>({id:figure.dataset.crestId,num:i+1,figure}));
 if(items.length!==11||new Set(items.map(i=>i.id)).size!==11){poll.hidden=true;return}
 const key='frontera-escudos-v1-voter';let token='';
 try{token=localStorage.getItem(key)||''}catch{}
 if(!/^[a-f0-9]{64}$/.test(token)){
  try{token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}catch{status.textContent=t.unavailable;return}
  try{localStorage.setItem(key,token)}catch{}
 }
 let busy=false,voted=null;
 const buttons=items.map(item=>{
  const b=document.createElement('button');b.type='button';b.className='crest-poll-choice';b.setAttribute('aria-label',t.vote+item.num);
  const track=document.createElement('span');track.className='crest-poll-track';track.setAttribute('aria-hidden','true');
  const number=document.createElement('span');number.textContent=item.num;
  const result=document.createElement('span');result.className='crest-poll-result';result.hidden=true;
  b.append(track,number,result);grid.append(b);b.addEventListener('click',()=>send(item.id));
  item.figure.addEventListener('click',()=>{if(!b.disabled)send(item.id)});return {b,track,result,...item};
 });
 function setBusy(value){busy=value;buttons.forEach(({b,id,figure})=>{b.disabled=value||id===voted;figure.style.cursor=b.disabled?'default':'pointer'});poll.setAttribute('aria-busy',String(value))}
 function show(r){
  const selected=items.find(i=>i.id===r.voted);
  if(!selected||!r.votes||!Number.isInteger(r.total)||r.total<1)return false;
  const counts=items.map(({id})=>Number(r.votes[id]||0));
  if(counts.some(n=>!Number.isInteger(n)||n<0)||counts.reduce((a,b)=>a+b,0)!==r.total)return false;
  const exact=counts.map(n=>n*100/r.total),pct=exact.map(Math.floor);
  exact.map((n,i)=>({i,rem:n-pct[i]})).sort((a,b)=>b.rem-a.rem||a.i-b.i).slice(0,100-pct.reduce((a,b)=>a+b,0)).forEach(({i})=>pct[i]++);
  voted=r.voted;
  buttons.forEach(({id,num,b,track,result},i)=>{
   b.dataset.voted=String(id===r.voted);b.setAttribute('aria-pressed',String(id===r.voted));result.hidden=false;result.textContent=pct[i]+'%';track.style.width=pct[i]+'%';
   b.setAttribute('aria-label',t.number+num+', '+pct[i]+'%'+(id===r.voted?', '+t.chosen:''));
  });
  status.textContent=t.done+' '+t.chosen+': '+selected.num+' · '+r.total.toLocaleString(loc)+' '+(r.total===1?t.one:t.many)+'. '+(pt?'Para alterar seu voto, toque em outro escudo ou número.':'Para cambiar tu voto, tocá otro escudo o número.');
  return true;
 }
 async function send(crest){
  if(busy||(crest!==undefined&&crest===voted))return;setBusy(true);
  if(crest!==undefined)status.textContent=t.voting;
  try{
   const response=await fetch('https://frontera-encuesta-escudos.stonydell29.chatgpt.site/vote',{method:'POST',mode:'cors',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,crest}),cache:'no-store'});
   if(!response.ok)throw new Error();const result=await response.json();
   if(result.voted){if(!show(result)|| (crest!==undefined&&result.voted!==crest))throw new Error();}else if(crest!==undefined||voted)throw new Error();else status.textContent=t.start;
  }catch{status.textContent=t.fail}finally{setBusy(false)}
 }
 send();
 window.addEventListener('focus',()=>{if(voted)send()});
})();