(()=>{const root=document.querySelector('[data-match-share]');if(!root)return;const pt=document.documentElement.lang.startsWith('pt');const url=location.origin+location.pathname+'#proximo-partido';const text=root.dataset.text;const status=root.querySelector('[role=status]');const ig=root.querySelector('[data-match-instagram]');let file;
const download=()=>{const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);};
const board=document.querySelector('.next-match-board');
const save=document.createElement('button');save.type='button';save.className='button button-outline';save.textContent=pt?'Baixar imagem':'Descargar imagen';save.disabled=true;ig.parentElement.append(save);save.addEventListener('click',download);
let busy=false;
async function prepare(){if(busy||!root.open)return;busy=true;ig.disabled=true;save.disabled=true;status.textContent=pt?'Preparando imagem…':'Preparando imagen…';try{
await document.fonts.ready;
const images=[...board.querySelectorAll('img')];
await Promise.all(images.map(img=>img.decode()));
const bounds=board.getBoundingClientRect();
const layers=await Promise.all(images.map(async img=>{
const response=await fetch(img.currentSrc||img.src);
if(!response.ok)throw Error('Crest download failed');
const data=await response.blob();
const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(data);});
const bitmap=new Image();bitmap.src=source;await bitmap.decode();
return {bitmap,rect:img.getBoundingClientRect()};
}));
const visibility=images.map(img=>img.style.visibility);
let canvas;
try{
images.forEach(img=>{img.style.visibility='hidden';});
canvas=await htmlToImage.toCanvas(board,{pixelRatio:Math.max(2,1080/board.offsetWidth),style:{opacity:'1',transform:'none'},backgroundColor:getComputedStyle(document.body).backgroundColor});
}finally{images.forEach((img,i)=>{img.style.visibility=visibility[i];});}
const ctx=canvas.getContext('2d');
const sx=canvas.width/bounds.width,sy=canvas.height/bounds.height;
for(const {bitmap,rect} of layers){
const scale=Math.min(rect.width/bitmap.naturalWidth,rect.height/bitmap.naturalHeight);
const w=bitmap.naturalWidth*scale,h=bitmap.naturalHeight*scale;
ctx.drawImage(bitmap,(rect.left-bounds.left+(rect.width-w)/2)*sx,(rect.top-bounds.top+(rect.height-h)/2)*sy,w*sx,h*sy);
}
const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
if(!blob)throw Error('Empty image');
file=new File([blob],'frontera-proximo-partido.png',{type:'image/png'});ig.disabled=false;save.disabled=false;status.textContent='';
}catch(e){status.textContent=pt?'Não foi possível preparar a imagem. Feche e abra Compartilhar para tentar novamente.':'No se pudo preparar la imagen. Cerrá y abrí Compartir para reintentar.';}finally{busy=false;}}
root.addEventListener('toggle',prepare);
ig.addEventListener('click',async()=>{try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});}else{download();status.textContent=pt?'Imagem baixada. Abra o Instagram e selecione-a para sua história ou publicação.':'Imagen descargada. Abrí Instagram y elegila para tu historia o publicación.';}}catch(e){if(e.name!=='AbortError'){download();status.textContent=pt?'Imagem baixada para compartilhar manualmente.':'Imagen descargada para compartir manualmente.';}}});
root.querySelector('[data-match-copy]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(url);status.textContent=pt?'Link copiado.':'Enlace copiado.';}catch{status.textContent=url;}});
root.querySelector('[data-match-whatsapp]').href='https://wa.me/?text='+encodeURIComponent(text+' '+url);
root.querySelector('[data-match-facebook]').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url);
})();