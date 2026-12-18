import json, yaml, re, functools, subprocess, hashlib
from pathlib import Path
cfg=json.loads(Path('_tools/idiomas.json').read_text())
state=Path('_tools/estado.json')
st=json.loads(state.read_text()) if state.exists() else {'base':'93279150f908ae3128ea2fb5194f1e5e8013f3d3','docs':{}}
def old(p):
    return subprocess.run(['git','show',st['base']+':'+str(p)],text=True,capture_output=True).stdout
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
@functools.cache
def engine():
    from transformers import M2M100Tokenizer,M2M100ForConditionalGeneration
    m='facebook/m2m100_418M'
    return M2M100Tokenizer.from_pretrained(m,src_lang='es'),M2M100ForConditionalGeneration.from_pretrained(m).eval()
@functools.cache
def trans(s):
    if not re.search('[a-zA-ZÀ-ÿ]',s):return s
    if len(s)>320:
        i=s.rfind(' ',0,320)
        if i<1:raise ValueError('Revisar texto extenso')
        return trans(s[:i])+' '+trans(s[i+1:])
    tok,m=engine()
    ids=m.generate(**tok(s,return_tensors='pt'),forced_bos_token_id=tok.get_lang_id('pt'),max_new_tokens=400,num_beams=3)
    y=tok.decode(ids[0],skip_special_tokens=True).strip()
    if not y or len(ids[0])>=401:raise ValueError('Traducción incompleta')
    return y.upper() if s.isupper() else y
terms={k.lower():v for k,v in cfg['glosario'].items()}
pattern=re.compile(r'(\{\{.*?\}\}|\{%.*?%\}|<[^>]+>|https?://\S+|!?\[.*?\]\(.*?\)|\d+(?:[./:-]\d+)*|\n+|[*_#]+|'+ '|'.join(map(re.escape,sorted(terms,key=len,reverse=True)))+r')',re.I)
def prose(x):
    out=[]
    for i,t in enumerate(pattern.split(x)):
        if i%2:out.append(terms.get(t.lower(),t))
        elif t.strip():out.append(t.replace(t.strip(),trans(t.strip()),1))
        else:out.append(t)
    return ''.join(out)
keep='id fecha hora estadio rival nombre name slug artist image imagen portada logo autor author audio url enlace link archivo escudo_rival competencia lugar marcador goles diferencia ultimos anio video src'.split()
def merge(x,b,y,k=''):
    if x==b and y is not None:return y
    if isinstance(x,dict):
        b=b or {}
        y=y or {}
        return {**y,**{a:merge(v,b.get(a),y.get(a),a) for a,v in x.items()}}
    if isinstance(x,list):
        b=b or []
        y=y or []
        key=next((a for a in ['id','slug','nombre','image','imagen'] if all(isinstance(z,dict) and z.get(a) for z in x+b+y) and len({z[a] for z in x})==len(x)),None)
        def match(rows,v,i):
            if key:return next((z for z in rows if z[key]==v[key]),None)
            return rows[i] if i<len(rows) else None
        return [merge(v,match(b,v,i),match(y,v,i),k) for i,v in enumerate(x)]
    if not isinstance(x,str) or k in keep or x.startswith(('/','http','mailto:')):return x
    return prose(x)
def main():
    if not cfg['activo']:return
    for p in Path('_data').glob('*.json'):
        q=p.parent/'pt'/p.name
        if not q.exists() or p.stem in cfg['bloqueados']:continue
        prev=old(p)
        if prev==p.read_text():continue
        if (str(q) in st.get('json',{}) and st['json'][str(q)]!=sha(q)) or (str(q) not in st.get('json',{}) and old(q)!=q.read_text()):
            print('Conservada edición manual',q);continue
        data=merge(json.loads(p.read_text()),json.loads(prev or 'null'),json.loads(q.read_text()))
        q.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        st.setdefault('json',{})[str(q)]=sha(q)
    for folder in ['_posts','_comunicados']:
        for p in Path(folder).glob('*.md'):
            if p.name=='README.md' or old(p)==p.read_text() or str(p) in cfg['bloqueados']:continue
            article=folder=='_posts'
            q=Path('pt/articulos' if article else '_comunicados_pt')/p.name
            if q.exists() and sha(q)!=st['docs'].get(str(q)):
                print('Conservado documento manual',q);continue
            _,h,body=re.split(r'(?m)^---[ \t]*$',p.read_text(),maxsplit=2)
            meta=yaml.safe_load(h)
            if not meta.get('published',article):
                if q.exists():q.unlink()
                continue
            for key in ['title','description']:
                if meta.get(key):meta[key]=prose(meta[key])
            meta.pop('permalink',None)
            meta.update(lang='pt-BR',layout='noticia' if article else 'comunicado-pt')
            if article:meta['origen_es']=p.name
            q.parent.mkdir(parents=True,exist_ok=True)
            q.write_text('---\n'+yaml.safe_dump(meta,allow_unicode=True)+'---\n\n'+prose(body.strip())+'\n')
            st['docs'][str(q)]=sha(q)
    for path,h in list(st['docs'].items()):
        q=Path(path)
        src=Path('_posts' if path.startswith('pt/') else '_comunicados')/q.name
        if not src.exists() and q.exists() and sha(q)==h and str(src) not in cfg['bloqueados']:
            q.unlink()
            del st['docs'][path]
    st['base']=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
    state.write_text(json.dumps(st,indent=2)+'\n')
if __name__=='__main__':main()
