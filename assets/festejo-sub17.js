(()=>{
  const banner=document.querySelector('.annual-win');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!banner || reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate)return;
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting && e.intersectionRatio>=0.55))return;
    observer.disconnect();
    if(reduced.matches)return;
    const layer=document.createElement('div');
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:90;overflow:hidden;contain:strict';
    const colors=['#fec10e','#c41013','#ffdc45','#f62829','#fff1d0'];
    const random=Math.random;
    const count=Math.min(124,Math.max(58,Math.round(innerWidth/9)));
    document.body.append(layer);
    for(let i=0;i<count;i++){
      const piece=document.createElement('i');
      const width=5+random()*5;
      const x=100*(i+random())/count;
      piece.style.cssText='position:absolute;top:-24px;left:'+x+'%;width:'+width+'px;height:'+width*(1+random())+'px;background:'+colors[i%colors.length]+';border-radius:1px';
      layer.append(piece);
      const drift=random()*130-65, turn=(random()>.5?1:-1)*(360+random()*560);
      const phase=random()*Math.PI*2;
      const frames=Array.from({length:17},(_,n)=>{
        const t=n/16;
        const dx=drift*t+Math.sin(phase+t*10)*28;
        return {transform:'translate3d('+dx+'px,'+((innerHeight+60)*t*(.66+.34*t))+'px,0) rotate('+turn*t+'deg) rotateY('+(turn*1.6*t)+'deg)',opacity:t<.81?1:(1-t)/.19};
      });
      piece.animate(frames,{duration:2300+random()*1300,delay:random()*850,fill:'both'});
    }
    function clear(){
      layer.remove();
      reduced.removeEventListener?.('change',clear);
      window.removeEventListener('pagehide',clear);
    }
    reduced.addEventListener?.('change',clear);
    window.addEventListener('pagehide',clear);
    setTimeout(clear,4500);
  },{threshold:.55});
  observer.observe(banner);
})();