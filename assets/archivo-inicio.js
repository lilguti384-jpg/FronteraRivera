(()=>{
  const root=document.querySelector('.fr-stream');
  if(!root)return;
  const grid=root.querySelector('.fr-grid');
  const more=root.querySelector('.fr-controls button');
  const status=root.querySelector('[role=status]');
  const end=root.querySelector('#fr-end');
  const br=document.documentElement.lang.startsWith('pt');
  const key=url=>new URL(url,location.href).pathname.replace(/^\/pt\//,'/').replace(/\/index\.html$|\/$/,'');
  const seen=new Set();
  document.querySelectorAll('main img[src],main a[href]').forEach(el=>{
    if(!root.contains(el))seen.add(key(el.src||el.href));
  });
  function unique(selector){
    return Array.from(root.querySelectorAll(selector)).filter(el=>{
      const id=key(el.dataset.lightbox||el.href);
      if(seen.has(id))return false;
      seen.add(id);
      return true;
    });
  }
  const photos=unique('.fr-photo'), posts=unique('.fr-post'), news=unique('.fr-news');
  const cards=[];
  for(let i=0;i<Math.max(news.length,posts.length,Math.ceil(photos.length/2));i++){
    cards.push(news[i],photos[2*i],posts[i],photos[2*i+1]);
  }
  const queue=cards.filter(Boolean);
  if(!queue.length)return;
  let count=0, observer;
  function append(manual=false){
    const start=count;
    const stop=Math.min(count+6,queue.length);
    while(count<stop){
      const card=queue[count++];
      if(card.dataset.lightbox)card.querySelector('img').src=card.dataset.lightbox;
      grid.append(card);
    }
    if(manual && queue[start])queue[start].focus({preventScroll:true});
    if(count===queue.length){
      observer?.disconnect();
      more.hidden=true;
      status.textContent=br?'Fim do acervo':'Fin del archivo';
    }else{
      status.textContent=count+' / '+queue.length;
    }
  }
  root.hidden=false;
  root.querySelector('a[href="#top"]').addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
    document.querySelector('#cabecera .brand')?.focus({preventScroll:true});
    window.scrollTo({top:0,left:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    if(observer && count<queue.length)observer.observe(more);
  });
  more.addEventListener('click',()=>append(true));
  root.querySelector('.fr-skip').addEventListener('click',()=>{
    observer?.disconnect();
    end.focus({preventScroll:true});
  });
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting) && document.activeElement!==more &&
          !root.querySelector('dialog[open]') && location.hash!=='#fr-end')append();
    },{rootMargin:'0px 0px 400px 0px'});
    observer.observe(more);
  }
  append();
})();