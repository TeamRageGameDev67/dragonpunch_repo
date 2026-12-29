'use strict';
/* Editor HAMOOPIG — personagens e cenários p/ Mega Drive (SGDK).
   Sem dependências. Dados: frames (PNG dataURL), animações com tempo por
   frame (ticks 60fps), pivô nos pés, hurtbox/hitbox, cenário com recorte. */
const $=id=>document.getElementById(id);
const PROPS_PADRAO={vida:100,velocidade:10,forca:10,especialNome:'Rei Gun',
  especialComando:'meia-lua-frente',especialBotao:'X/Y soco',especialChao:true,paletaP2:null};
let S={charName:'Yusuke',frames:[],animations:[],selFrame:null,selAnim:0,modo:'hurt',
       props:{...PROPS_PADRAO},corSel:null,parte:null,
       sheet:null,sheetName:'',musica:null,efeitos:[],tracker:null,cenario:{name:'Raizen Stage',src:null,img:null,cropW:320,offX:0,offY:0,fog:true}};
/* Checklist do personagem completo: nome OpenBOR, estado HAMOOPIG, apelidos */
const CHECKLIST=[
 ['idle','Idle / guarda',100],['walk','Walk pra frente',420],['backwalk','Walk pra trás',410],
 ['run','Dash pra frente',472],['backdash','Dash pra trás',471],['duck','Agachado',200],
 ['jump','Pulo',300],['land','Aterrissagem',609],
 ['attack1','Soco fraco',101],['attack2','Soco forte',102],
 ['attack3','Chute fraco',104],['attack4','Chute forte',105],
 ['duckattack1','Soco agachado',201],['duckattack2','Chute agachado',204],
 ['duckattack','Rasteira',205],['jumpattack1','Soco aéreo',301],['jumpattack2','Chute aéreo',304],
 ['guard','Defesa em pé',107],['duckguard','Defesa agachada',207],
 ['pain','Levando golpe (pain)',501],['fall','Queda',550],['rise','Levantar',552],
 ['win','Vitória',610],['freespecial','Especial',700],['projectile','Projétil do especial',701]
].map(([id,label,state])=>({id,label,state}));
const GOLPES=new Set([101,102,104,105,151,152,154,155,201,202,204,205,301,304,700,701]);
const imgCache={};
function imgDe(src){return new Promise(res=>{if(imgCache[src])return res(imgCache[src]);
  const i=new Image();i.onload=()=>{imgCache[src]=i;res(i)};i.src=src;});}
function framePorId(id){return S.frames.find(f=>f.id===id)}
let seq=1;
function novoId(base){let id=(base||'frame').replace(/[^a-z0-9_]/gi,'_').toLowerCase();
  while(framePorId(id))id=id+'_'+(seq++);return id;}
function baixar(nome,href){const a=document.createElement('a');a.href=href;a.download=nome;a.click();}
function baixarTexto(nome,txt){baixar(nome,URL.createObjectURL(new Blob([txt],{type:'text/plain'})));}

/* v0.4.2: menu superior fixo — mede a barra de menus pra aba grudar logo
   abaixo dela (top exato, sem vão nem sobreposição em qualquer resolução) */
function medirMenubar(){const m=$('menubar');if(!m)return;
  document.documentElement.style.setProperty('--altura-menubar',m.offsetHeight+'px');}
medirMenubar();window.addEventListener('resize',medirMenubar);
if(window.ResizeObserver)new ResizeObserver(medirMenubar).observe($('menubar'));

/* ---------- abas ---------- */
function aba(qual){[['tabPers','secPers'],['tabCen','secCen'],['tabMus','secMus'],['tabSfx','secSfx'],['tabExp','secExp']].forEach(([t,s])=>{
  $(t).classList.toggle('ativo',t===qual);$(s).classList.toggle('oculto',t!==qual);});
  if(qual==='tabCen')desenharCenario();}
$('tabPers').onclick=()=>aba('tabPers');$('tabCen').onclick=()=>aba('tabCen');$('tabMus').onclick=()=>aba('tabMus');$('tabSfx').onclick=()=>aba('tabSfx');$('tabExp').onclick=()=>aba('tabExp');

/* ---------- carregar exemplo / estado ---------- */
function carregarDados(d){
  S.charName=d.character||'Personagem';$('charName').value=S.charName;
  S.frames=d.frames.map(f=>({...f,pivot:{...f.pivot},hurt:f.hurt?{...f.hurt}:null,hit:f.hit?{...f.hit}:null}));
  S.animations=d.animations.map(a=>({name:a.name,state:a.state,frames:a.frames.map(x=>({...x}))}));
  S.selFrame=S.frames.length?S.frames[0].id:null;S.selAnim=0;
  S.props={...PROPS_PADRAO,...(d.props||{})};aplicarPropsUI();
  if(d.scenario){S.cenario={...S.cenario,...d.scenario,img:null};
    $('cenNome').value=S.cenario.name;$('cenTam').value=String(S.cenario.cropW||320);
    $('chkNevoa').checked=!!S.cenario.fog;
    if(S.cenario.src)imgDe(S.cenario.src).then(i=>{S.cenario.img=i;ajustarSlidersCen();desenharCenario();});}
  S.musica=d.musica||null;S.efeitos=d.efeitos||[];S.tracker=d.tracker||null;
  if(window.aplicarAudioProjeto)aplicarAudioProjeto();
  renderTudo();
}
function projetoJSON(){return{format:'dragonpunch-projeto/2',character:S.charName,props:S.props,
  frames:S.frames,animations:S.animations,musica:S.musica,efeitos:S.efeitos,tracker:S.tracker,
  scenario:{name:S.cenario.name,src:S.cenario.src,cropW:S.cenario.cropW,offX:S.cenario.offX,offY:S.cenario.offY,fog:S.cenario.fog}};}
let historico=[],restaurando=false;
function salvar(){const proj=projetoJSON();
  const leve=JSON.parse(JSON.stringify(proj,(k,v)=>
    (k==='src'&&typeof v==='string'&&v.startsWith('data:audio')&&v.length>150000)?'':v));
  const txt=JSON.stringify(leve);
  if(!restaurando&&historico[historico.length-1]!==txt){
    historico.push(txt);if(historico.length>40)historico.shift();}
  try{localStorage.setItem('editor-hamoopig',txt);}catch(e){}}
function desfazer(){if(historico.length<2)return alert('Nada pra desfazer.');
  historico.pop();restaurando=true;
  try{carregarDados(JSON.parse(historico[historico.length-1]));}finally{restaurando=false;}
  salvar();}
$('btnDesfazer').onclick=desfazer;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();desfazer();}});
function aplicarPropsUI(){const p=S.props;
  $('propVida').value=p.vida;$('propVelocidade').value=p.velocidade;$('propForca').value=p.forca;
  $('propEspecialNome').value=p.especialNome;$('propEspecialComando').value=p.especialComando;
  $('propEspecialBotao').value=p.especialBotao;$('propEspecialChao').checked=!!p.especialChao;
  renderPaletaP2();}
[['propVida','vida','int'],['propVelocidade','velocidade','int'],['propForca','forca','int'],
 ['propEspecialNome','especialNome'],['propEspecialComando','especialComando'],
 ['propEspecialBotao','especialBotao'],['propEspecialChao','especialChao','check']
].forEach(([id,campo,tipo])=>{$(id).oninput=e=>{
  S.props[campo]=tipo==='int'?parseInt(e.target.value)||0:tipo==='check'?e.target.checked:e.target.value;
  salvar();};});
$('btnExemplo').onclick=()=>carregarDados(window.EXEMPLO_YUSUKE);
$('btnLimpar').onclick=()=>{if(confirm('Limpar frames e animações?')){S.frames=[];S.animations=[];S.selFrame=null;renderTudo();}};
$('charName').oninput=e=>{S.charName=e.target.value;salvar();};

/* ---------- sheet: importar e fatiar ---------- */
function ligarDrop(dropId,fileId,fn){const d=$(dropId),f=$(fileId);
  d.onclick=()=>f.click();f.onchange=()=>{if(f.files[0])fn(f.files[0]);};
  d.ondragover=e=>{e.preventDefault();d.classList.add('sobre');};
  d.ondragleave=()=>d.classList.remove('sobre');
  d.ondrop=e=>{e.preventDefault();d.classList.remove('sobre');
    const arq=e.dataTransfer.files[0];if(arq)fn(arq);};}
function hexRGB(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
function removerChroma(img,corHex,tol){const c=document.createElement('canvas');
  c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);
  const im=x.getImageData(0,0,c.width,c.height),d=im.data,[cr,cg,cb]=hexRGB(corHex);
  for(let p=0;p<d.length;p+=4){const dist=Math.max(Math.abs(d[p]-cr),Math.abs(d[p+1]-cg),Math.abs(d[p+2]-cb));
    if(dist<=tol)d[p+3]=0;}
  x.putImageData(im,0,0);return c;}
async function sheetComChroma(img){if(!$('chkChroma').checked)return img;
  const c=removerChroma(img,$('chromaCor').value,+$('chromaTol').value||0);
  return imgDe(c.toDataURL('image/png'));}
ligarDrop('dropSheet','fileSheet',arq=>{const r=new FileReader();
  r.onload=()=>imgDe(r.result).then(async i0=>{const i=await sheetComChroma(i0);
    S.sheet=i;S.sheetName=arq.name;desenharSheet();
    $('sheetInfo').textContent=`${arq.name} — ${i.width}×${i.height}px`+
      ($('chkChroma').checked?' · fundo removido por chroma':'')+'. Fatie pela grade ou arraste um recorte.';});
  r.readAsDataURL(arq);});
$('btnChromaSheet').onclick=async()=>{if(!S.sheet)return alert('Importe uma sheet primeiro.');
  const c=removerChroma(S.sheet,$('chromaCor').value,+$('chromaTol').value||0);
  S.sheet=await imgDe(c.toDataURL('image/png'));desenharSheet();
  $('sheetInfo').textContent='Chroma aplicado na sheet atual. Frames já recortados não mudam.';};
function desenharSheet(recorte){const c=$('sheetCanvas'),x=c.getContext('2d');
  if(!S.sheet){x.clearRect(0,0,c.width,c.height);return;}
  const esc=Math.min(c.width/S.sheet.width,1.5);c.height=Math.max(60,S.sheet.height*esc);
  x.imageSmoothingEnabled=false;x.clearRect(0,0,c.width,c.height);
  x.drawImage(S.sheet,0,0,S.sheet.width*esc,S.sheet.height*esc);
  const cw=+$('cellW').value||112,ch=+$('cellH').value||120;
  x.strokeStyle='#ffb30088';x.lineWidth=1;
  for(let gx=0;gx<S.sheet.width;gx+=cw){x.beginPath();x.moveTo(gx*esc,0);x.lineTo(gx*esc,c.height);x.stroke();}
  for(let gy=0;gy<S.sheet.height;gy+=ch){x.beginPath();x.moveTo(0,gy*esc);x.lineTo(c.width,gy*esc);x.stroke();}
  if(recorte){x.strokeStyle='#69f0ae';x.lineWidth=2;
    x.strokeRect(recorte.x*esc,recorte.y*esc,recorte.w*esc,recorte.h*esc);}
  c._esc=esc;}
$('cellW').oninput=$('cellH').oninput=()=>desenharSheet();
function recortarParaFrame(sx,sy,w,h,nome){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  c.getContext('2d').drawImage(S.sheet,sx,sy,w,h,0,0,w,h);
  const f={id:novoId(nome||'frame'),name:nome||'frame',src:c.toDataURL('image/png'),w,h,
    pivot:{x:Math.round(w/2),y:h-6},hurt:{x:Math.round(w*0.32),y:Math.round(h*0.13),
    w:Math.round(w*0.36),h:Math.round(h*0.82)},hit:null};
  S.frames.push(f);S.selFrame=f.id;return f;}
$('btnFatiar').onclick=()=>{if(!S.sheet)return alert('Importe uma sheet primeiro.');
  const cw=+$('cellW').value,ch=+$('cellH').value;let n=0;
  for(let y=0;y+ch<=S.sheet.height;y+=ch)for(let x=0;x+cw<=S.sheet.width;x+=cw)
    {recortarParaFrame(x,y,cw,ch,'frame_'+(++n));}
  renderTudo();};
let dragSheet=null;
$('sheetCanvas').addEventListener('pointerdown',e=>{if(!S.sheet)return;
  const r=e.target.getBoundingClientRect(),esc=e.target._esc||1;
  dragSheet={x:(e.clientX-r.left)*(e.target.width/r.width)/esc,
             y:(e.clientY-r.top)*(e.target.height/r.height)/esc};});
$('sheetCanvas').addEventListener('pointermove',e=>{if(!dragSheet||!S.sheet)return;
  const r=e.target.getBoundingClientRect(),esc=e.target._esc||1;
  const x=(e.clientX-r.left)*(e.target.width/r.width)/esc,y=(e.clientY-r.top)*(e.target.height/r.height)/esc;
  desenharSheet({x:Math.min(dragSheet.x,x),y:Math.min(dragSheet.y,y),
                 w:Math.abs(x-dragSheet.x),h:Math.abs(y-dragSheet.y)});});
$('sheetCanvas').addEventListener('pointerup',e=>{if(!dragSheet||!S.sheet)return;
  const r=e.target.getBoundingClientRect(),esc=e.target._esc||1;
  const x=(e.clientX-r.left)*(e.target.width/r.width)/esc,y=(e.clientY-r.top)*(e.target.height/r.height)/esc;
  const cw=+$('cellW').value,ch=+$('cellH').value;
  if(Math.abs(x-dragSheet.x)<4&&Math.abs(y-dragSheet.y)<4){ /* clique: célula da grade */
    recortarParaFrame(Math.floor(x/cw)*cw,Math.floor(y/ch)*ch,cw,ch,'frame');}
  else{const sx=Math.max(0,Math.round(Math.min(dragSheet.x,x))),sy=Math.max(0,Math.round(Math.min(dragSheet.y,y)));
    const w=Math.min(S.sheet.width-sx,Math.round(Math.abs(x-dragSheet.x))),
          h=Math.min(S.sheet.height-sy,Math.round(Math.abs(y-dragSheet.y)));
    if(w>=8&&h>=8)recortarParaFrame(sx,sy,w,h,'recorte');}
  dragSheet=null;desenharSheet();renderTudo();});

/* ---------- frames: lista ---------- */
function renderFrames(){const t=$('thumbs');t.innerHTML='';
  const a=S.animations[S.selAnim];
  const modoAnim=S.dockModo!=='todos'&&a;
  $('dockAnim').classList.toggle('ativo',!!modoAnim);
  $('dockTodos').classList.toggle('ativo',!modoAnim);
  $('frameCount').textContent=modoAnim
    ?`— ${a.name} · ${a.frames.length} frames em ordem`:`(${S.frames.length})`;
  $('dockDica').innerHTML=modoAnim
    ?'Ordem da animação, da esquerda pra direita. <b>Arraste pra reordenar</b>; clique pra ver/editar.'
    :'Clique num frame pra ver/editar. <b>Arraste</b> até uma animação acima (ou duplo clique) pra adicionar.';
  const itens=modoAnim?a.frames.map((x,i)=>({f:framePorId(x.frame),i})).filter(x=>x.f)
                      :S.frames.map(f=>({f,i:null}));
  if(modoAnim&&!itens.length)t.innerHTML='<span class="pequeno">Animação vazia — alterne pra "Todos os frames" e arraste frames pra cá.</span>';
  itens.forEach(({f,i})=>{const d=document.createElement('div');
    d.className='thumb'+(f.id===S.selFrame?' sel':'');
    d.innerHTML=(i!==null?`<span class="num">${i+1}</span>`:'')+
      `<img src="${f.src}"><span title="${f.name}">${f.name}</span>`;
    d.title=modoAnim?`Frame ${i+1} de ${a.name} · arraste pra reordenar`
                    :'Clique: selecionar · Arraste pra uma animação (ou duplo clique) pra adicionar';
    d.draggable=true;
    d.ondragstart=e=>{e.dataTransfer.setData('text/dragonpunch-frame',f.id);
      if(i!==null)e.dataTransfer.setData('text/dragonpunch-ordem',String(i));
      e.dataTransfer.effectAllowed='copyMove';};
    if(modoAnim){
      d.ondragover=e=>{if(e.dataTransfer.types.includes('text/dragonpunch-ordem')){
        e.preventDefault();d.classList.add('sobreDrop');}};
      d.ondragleave=()=>d.classList.remove('sobreDrop');
      d.ondrop=e=>{e.preventDefault();d.classList.remove('sobreDrop');
        const de=parseInt(e.dataTransfer.getData('text/dragonpunch-ordem'));
        if(isNaN(de)||de===i)return;
        const[movido]=a.frames.splice(de,1);a.frames.splice(i,0,movido);
        renderFrames();renderAnims();salvar();};}
    d.onclick=()=>{S.selFrame=f.id;renderFrames();desenharFrame();};
    d.ondblclick=()=>{const an=S.animations[S.selAnim];
      if(!an)return alert('Crie/selecione uma animação primeiro.');
      an.frames.push({frame:f.id,dur:6});renderFrames();renderAnims();renderChecklist();salvar();};
    t.appendChild(d);});}
$('dockAnim').onclick=()=>{S.dockModo='anim';renderFrames();};
$('dockTodos').onclick=()=>{S.dockModo='todos';renderFrames();};
/* v0.4.1: dock compacto — alça pra redimensionar + recolher/expandir (salvo) */
(function(){const dock=$('dockFrames');if(!dock)return;
  const aplicar=h=>{h=Math.max(36,Math.min(150,h));
    dock.style.setProperty('--thumb-h',h+'px');
    try{localStorage.setItem('dragonpunch-dock-h',h);}catch(e){}};
  try{const h=parseInt(localStorage.getItem('dragonpunch-dock-h'));
    if(h)aplicar(h);
    if(localStorage.getItem('dragonpunch-dock-recolhido')==='1'){
      dock.classList.add('recolhido');$('dockRecolher').textContent='▴';}}catch(e){}
  $('dockRecolher').onclick=()=>{const r=dock.classList.toggle('recolhido');
    $('dockRecolher').textContent=r?'▴':'▾';
    try{localStorage.setItem('dragonpunch-dock-recolhido',r?'1':'0');}catch(e){}};
  $('dockAlca').addEventListener('pointerdown',e=>{
    if(dock.classList.contains('recolhido'))return;
    e.preventDefault();const y0=e.clientY;
    const h0=parseInt(getComputedStyle(dock).getPropertyValue('--thumb-h'))||48;
    const mover=ev=>aplicar(h0+(y0-ev.clientY));
    const soltar=()=>{removeEventListener('pointermove',mover);
      removeEventListener('pointerup',soltar);};
    addEventListener('pointermove',mover);addEventListener('pointerup',soltar);});
})();
$('btnAddAnim').onclick=()=>{const a=S.animations[S.selAnim];
  if(!a)return alert('Crie/selecione uma animação primeiro (checklist ou lista abaixo).');
  if(!S.selFrame)return alert('Selecione um frame primeiro.');
  a.frames.push({frame:S.selFrame,dur:6});renderAnims();renderChecklist();salvar();};
$('btnDupFrame').onclick=()=>{const f=framePorId(S.selFrame);if(!f)return;
  const c=JSON.parse(JSON.stringify(f));c.id=novoId(f.name+'_copia');c.name=c.id;
  S.frames.push(c);S.selFrame=c.id;renderTudo();};
$('btnDelFrame').onclick=()=>{if(!S.selFrame)return;
  S.frames=S.frames.filter(f=>f.id!==S.selFrame);
  S.animations.forEach(a=>a.frames=a.frames.filter(x=>x.frame!==S.selFrame));
  S.selFrame=S.frames.length?S.frames[0].id:null;renderTudo();};
$('btnSemHit').onclick=()=>{const f=framePorId(S.selFrame);if(f){f.hit=null;desenharFrame();salvar();}};

/* ---------- frame: pivô e caixas ---------- */
document.querySelectorAll('.modo').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.modo').forEach(x=>x.classList.remove('ativo'));
  b.classList.add('ativo');S.modo=b.dataset.modo;});
function desenharFrame(){const c=$('frameCanvas'),x=c.getContext('2d'),f=framePorId(S.selFrame);
  x.clearRect(0,0,c.width,c.height);
  if(!f){$('frameInfo').textContent='Nenhum frame selecionado.';return;}
  const esc=Math.min(c.width/f.w,c.height/f.h);c._esc=esc;c._f=f;
  x.imageSmoothingEnabled=false;
  imgDe(f.src).then(i=>{x.clearRect(0,0,c.width,c.height);
    x.drawImage(i,0,0,f.w*esc,f.h*esc);
    const caixa=(b,cor,rot)=>{if(!b)return;x.strokeStyle=cor;x.lineWidth=2;
      x.strokeRect(b.x*esc,b.y*esc,b.w*esc,b.h*esc);
      x.fillStyle=cor;x.font='bold 11px sans-serif';x.fillText(rot,b.x*esc+3,b.y*esc+13);};
    caixa(f.hurt,'#40c4ff','BBOX');caixa(f.hit,'#ff5252','ATTACK');
    x.strokeStyle='#ffb300';x.lineWidth=2;
    x.beginPath();x.moveTo(f.pivot.x*esc-9,f.pivot.y*esc);x.lineTo(f.pivot.x*esc+9,f.pivot.y*esc);
    x.moveTo(f.pivot.x*esc,f.pivot.y*esc-9);x.lineTo(f.pivot.x*esc,f.pivot.y*esc+9);x.stroke();
    x.fillStyle='#ffb300';x.font='bold 11px sans-serif';
    x.fillText('offset',f.pivot.x*esc+11,f.pivot.y*esc+4);});
  $('frameInfo').textContent=`${f.name} — ${f.w}×${f.h}px · offset (${f.pivot.x},${f.pivot.y})`+
    (f.w%8||f.h%8?' · ⚠️ canvas não é múltiplo de 8':' · canvas múltiplo de 8 ✓');}
let dragCaixa=null;
function posFrame(e){const c=$('frameCanvas'),r=c.getBoundingClientRect(),esc=c._esc||1;
  return{x:Math.round((e.clientX-r.left)*(c.width/r.width)/esc),
         y:Math.round((e.clientY-r.top)*(c.height/r.height)/esc)};}
$('frameCanvas').addEventListener('pointerdown',e=>{const f=framePorId(S.selFrame);if(!f)return;
  if(modoParte){tratarParte(e,false);return;}
  const p=posFrame(e);
  if(S.modo==='pivo'){f.pivot={x:Math.max(0,Math.min(f.w,p.x)),y:Math.max(0,Math.min(f.h,p.y))};
    desenharFrame();salvar();return;}
  dragCaixa=p;});
$('frameCanvas').addEventListener('pointermove',e=>{const f=framePorId(S.selFrame);
  if(!f||!dragCaixa)return;const p=posFrame(e);
  const b={x:Math.min(dragCaixa.x,p.x),y:Math.min(dragCaixa.y,p.y),
           w:Math.abs(p.x-dragCaixa.x),h:Math.abs(p.y-dragCaixa.y)};
  if(S.modo==='hurt')f.hurt=b;else f.hit=b;desenharFrame();});
$('frameCanvas').addEventListener('pointerup',e=>{
  if(modoParte==='recortar'&&dragParte){tratarParte(e,true);return;}
  dragCaixa=null;salvar();});

/* ---------- animações ---------- */
$('btnNovaAnim').onclick=()=>{const nome=$('novaAnimNome').value.trim()||'Animação '+(S.animations.length+1);
  const estado=parseInt($('novaAnimEstado').value)||100;
  S.animations.push({name:nome,state:estado,frames:[]});
  S.selAnim=S.animations.length-1;$('novaAnimNome').value='';renderAnims();salvar();};
function renderAnims(){const L=$('animList');L.innerHTML='';
  S.animations.forEach((a,ai)=>{const d=document.createElement('div');
    d.className='animItem'+(ai===S.selAnim?' sel':'');
    const total=a.frames.reduce((s,x)=>s+x.dur,0);
    d.innerHTML=`<div class="linha"><strong>${a.name}</strong>
      <span class="pequeno">estado HAMOOPIG</span><input type="number" value="${a.state}" style="width:70px" data-estado>
      <span class="pequeno">${a.frames.length} frames · delay total ${total} ticks (${(total/60).toFixed(2)}s)</span>
      <button data-sel>${ai===S.selAnim?'● selecionada':'selecionar'}</button>
      <button data-add>+ frame</button><button data-dup>⧉ duplicar</button><button data-del>excluir</button></div>
      <div class="timeline"></div>`;
    d.querySelector('[data-sel]').onclick=()=>{S.selAnim=ai;renderAnims();renderFrames();};
    d.querySelector('[data-estado]').onchange=e=>{a.state=parseInt(e.target.value)||100;salvar();};
    d.querySelector('[data-add]').onclick=()=>{if(!S.selFrame)return alert('Selecione um frame.');
      a.frames.push({frame:S.selFrame,dur:6});S.selAnim=ai;renderAnims();salvar();};
    d.querySelector('[data-dup]').onclick=()=>{
      const c=JSON.parse(JSON.stringify(a));c.name=a.name+'_copia';
      S.animations.splice(ai+1,0,c);S.selAnim=ai+1;renderAnims();renderChecklist();salvar();};
    d.querySelector('[data-del]').onclick=()=>{S.animations.splice(ai,1);
      S.selAnim=Math.max(0,S.selAnim-1);renderAnims();salvar();};
    d.ondragover=e=>{if(e.dataTransfer.types.includes('text/dragonpunch-frame')){
      e.preventDefault();d.classList.add('sobreDrop');}};
    d.ondragleave=()=>d.classList.remove('sobreDrop');
    d.ondrop=e=>{e.preventDefault();d.classList.remove('sobreDrop');
      const fid=e.dataTransfer.getData('text/dragonpunch-frame');
      if(framePorId(fid)){a.frames.push({frame:fid,dur:6});S.selAnim=ai;
        renderAnims();renderChecklist();salvar();}};
    const tl=d.querySelector('.timeline');
    a.frames.forEach((x,xi)=>{const f=framePorId(x.frame);if(!f)return;
      const t=document.createElement('div');t.className='tlFrame';
      t.innerHTML=`<img src="${f.src}" title="${f.name}"><br>
        <input type="number" min="1" max="120" value="${x.dur}" title="delay (ticks a 60fps)"><br>
        <button title="mover p/ esquerda">◀</button><button title="remover">✕</button><button title="mover p/ direita">▶</button>`;
      const [bE,bX,bD]=t.querySelectorAll('button');
      t.querySelector('input').onchange=e=>{x.dur=Math.max(1,parseInt(e.target.value)||6);renderAnims();salvar();};
      bX.onclick=()=>{a.frames.splice(xi,1);renderAnims();salvar();};
      bE.onclick=()=>{if(xi>0){[a.frames[xi-1],a.frames[xi]]=[a.frames[xi],a.frames[xi-1]];renderAnims();salvar();}};
      bD.onclick=()=>{if(xi<a.frames.length-1){[a.frames[xi+1],a.frames[xi]]=[a.frames[xi],a.frames[xi+1]];renderAnims();salvar();}};
      tl.appendChild(t);});
    L.appendChild(d);});}

/* ---------- pré-visualização ---------- */
let tocando=false,playTimer=null;
function desenharPreview(f){const c=$('previewCanvas'),x=c.getContext('2d');
  x.imageSmoothingEnabled=false;x.fillStyle='#191233';x.fillRect(0,0,320,224);
  x.fillStyle='#2c1e52';x.fillRect(0,196,320,28);
  x.strokeStyle='#ffb300';x.beginPath();x.moveTo(0,196.5);x.lineTo(320,196.5);x.stroke();
  if(!f)return;imgDe(f.src).then(i=>{const px=160-f.pivot.x,py=196-f.pivot.y;
    x.save();if($('chkEspelho').checked){x.translate(320,0);x.scale(-1,1);}
    x.drawImage(i,px,py);
    if($('chkCaixas').checked){const caixa=(b,cor)=>{if(!b)return;
      x.strokeStyle=cor;x.lineWidth=1;x.strokeRect(px+b.x+.5,py+b.y+.5,b.w,b.h);};
      caixa(f.hurt,'#40c4ff');caixa(f.hit,'#ff5252');}
    x.restore();});}
/* v0.4.2: loop da pré-visualização ligável/desligável (pedido do igor).
   Ligado repete; desligado toca uma vez e para no último frame. */
let loopPreview=localStorage.getItem('dragonpunch-loop-preview')!=='0';
function aplicarLoopPreview(){const b=$('btnLoop');if(!b)return;
  b.textContent=loopPreview?'🔁 Loop: ligado':'➡ Loop: desligado';
  b.classList.toggle('ativo',loopPreview);b.setAttribute('aria-pressed',String(loopPreview));}
$('btnLoop').onclick=()=>{loopPreview=!loopPreview;
  localStorage.setItem('dragonpunch-loop-preview',loopPreview?'1':'0');aplicarLoopPreview();};
aplicarLoopPreview();
function pararPreview(){tocando=false;clearTimeout(playTimer);$('btnPlay').textContent='▶ Tocar animação';}
$('btnPlay').onclick=()=>{const a=S.animations[S.selAnim];
  if(tocando){pararPreview();return;}
  if(!a||!a.frames.length)return alert('A animação selecionada está vazia.');
  tocando=true;$('btnPlay').textContent='⏸ Parar';let i=0;
  const passo=()=>{if(!tocando)return;
    if(i>=a.frames.length){if(!loopPreview){pararPreview();return;}i=0;}
    const x=a.frames[i];desenharPreview(framePorId(x.frame));i++;
    playTimer=setTimeout(passo,x.dur*1000/60);};passo();};

/* ---------- paleta ---------- */
function snap9(v){return Math.round(v/36.43)*36.43|0;}
async function analisarPaleta(){const cores=new Map();
  for(const f of S.frames){const i=await imgDe(f.src);
    const c=document.createElement('canvas');c.width=f.w;c.height=f.h;
    const x=c.getContext('2d');x.drawImage(i,0,0);
    const d=x.getImageData(0,0,f.w,f.h).data;
    for(let p=0;p<d.length;p+=4){if(d[p+3]<128)continue;
      const k=[snap9(d[p]),snap9(d[p+1]),snap9(d[p+2])].join(',');
      cores.set(k,(cores.get(k)||0)+1);}}
  const lista=[...cores.entries()].sort((a,b)=>b[1]-a[1]);
  $('paleta').innerHTML=lista.slice(0,64).map(([k])=>
    `<div class="sw${S.corSel===k?' sel':''}" data-cor="${k}" title="rgb(${k}) — clique pra selecionar e trocar" style="background:rgb(${k})"></div>`).join('');
  $('paleta').querySelectorAll('.sw').forEach(sw=>sw.onclick=()=>{S.corSel=sw.dataset.cor;
    $('recolorInfo').textContent=`Cor selecionada: rgb(${S.corSel}). Escolha a cor nova e troque no frame ou em todos.`;
    analisarPaleta();});
  const n=lista.length,av=$('paletaAviso');
  av.className='aviso '+(n<=15?'ok':'ruim');
  av.textContent=n<=15?`✓ ${n} cores — dentro do limite de 15 do Mega Drive.`
    :`⚠️ ${n} cores — passou de 15! Reduza a paleta da sheet antes de exportar pra ROM.`;
  return lista;}

/* ---------- checklist / validação ---------- */
function animDoCheck(item){return S.animations.findIndex(a=>a.state===item.state&&a.frames.length)
  >=0?S.animations.findIndex(a=>a.state===item.state&&a.frames.length)
  :S.animations.findIndex(a=>a.name.toLowerCase().startsWith(item.id)&&a.frames.length);}
function renderChecklist(){const ok=CHECKLIST.filter(i=>animDoCheck(i)>=0).length;
  const pct=Math.round(ok/CHECKLIST.length*100);
  $('checkResumo').textContent=`${pct}% (${ok}/${CHECKLIST.length})`;
  $('checkBarra').style.width=pct+'%';
  $('checkList').innerHTML='';
  CHECKLIST.forEach(item=>{const ai=animDoCheck(item),b=document.createElement('button');
    b.className='checkItem '+(ai>=0?'ok':'falta');
    b.innerHTML=`${ai>=0?'✅':'⬜'} ${item.label}<small>${item.id} · estado ${item.state}${ai>=0?' · '+S.animations[ai].frames.length+' frames':' · faltando — clique pra criar'}</small>`;
    b.onclick=()=>{if(ai>=0){S.selAnim=ai;renderAnims();renderChecklist();
        desenharPreview(framePorId(S.animations[ai].frames[0].frame));}
      else{S.animations.push({name:item.id,state:item.state,frames:[]});
        S.selAnim=S.animations.length-1;renderAnims();renderChecklist();salvar();}};
    $('checkList').appendChild(b);});}
async function conferirPersonagem(){const erros=[],avisos=[];
  const faltando=CHECKLIST.filter(i=>animDoCheck(i)<0);
  if(faltando.length)avisos.push(`Animações faltando (${faltando.length}): `+
    faltando.map(i=>`${i.label} [${i.id}/${i.state}]`).join(', '));
  const estados=new Map();
  S.animations.forEach(a=>{if(estados.has(a.state)&&a.frames.length)
      avisos.push(`Estado ${a.state} repetido: "${estados.get(a.state)}" e "${a.name}".`);
    estados.set(a.state,a.name);
    if(!a.frames.length)avisos.push(`Animação "${a.name}" (estado ${a.state}) está vazia.`);
    a.frames.forEach((x,i)=>{if(!framePorId(x.frame))erros.push(`"${a.name}" frame ${i+1}: frame não existe.`);
      if(!x.dur||x.dur<1)erros.push(`"${a.name}" frame ${i+1}: sem delay válido.`);
      const f=framePorId(x.frame);
      if(f&&GOLPES.has(a.state)&&!f.hit&&i===a.frames.length-1)
        avisos.push(`Golpe "${a.name}" (estado ${a.state}): nenhum frame de impacto com attackbox no fim — confira se o frame ativo tem attackbox.`);});});
  for(const f of S.frames){
    if(f.w%8||f.h%8)avisos.push(`Frame "${f.name}": canvas ${f.w}×${f.h} não é múltiplo de 8.`);
    if(!f.pivot||f.pivot.x<0||f.pivot.x>f.w||f.pivot.y<0||f.pivot.y>f.h)
      erros.push(`Frame "${f.name}": offset/pivô fora do canvas.`);
    if(!f.hurt)avisos.push(`Frame "${f.name}": sem bbox (hurtbox).`);
    [f.hurt,f.hit].forEach((b,bi)=>{if(b&&(b.x<0||b.y<0||b.x+b.w>f.w||b.y+b.h>f.h))
      erros.push(`Frame "${f.name}": ${bi?'attackbox':'bbox'} fora do canvas.`);});
    const i=await imgDe(f.src),c=document.createElement('canvas');c.width=f.w;c.height=f.h;
    const x=c.getContext('2d');x.drawImage(i,0,0);
    const d=x.getImageData(0,0,f.w,f.h).data;let minX=f.w,maxX=-1,minY=f.h,maxY=-1;
    for(let py=0;py<f.h;py++)for(let px=0;px<f.w;px++)
      if(d[(py*f.w+px)*4+3]>=128){minX=Math.min(minX,px);maxX=Math.max(maxX,px);
        minY=Math.min(minY,py);maxY=Math.max(maxY,py);}
    if(maxX<0)erros.push(`Frame "${f.name}": totalmente transparente.`);
    else if(minX===0||minY===0||maxX===f.w-1||maxY===f.h-1)
      avisos.push(`Frame "${f.name}": desenho encosta na borda do canvas (pode estar cortado).`);}
  const cores=await analisarPaleta();
  if(cores.length>15)erros.push(`Paleta com ${cores.length} cores — limite do lutador é 15.`);
  const p=S.props;
  if(!(p.vida>0))erros.push('Propriedade vida precisa ser maior que zero.');
  if(!(p.velocidade>0))erros.push('Propriedade velocidade precisa ser maior que zero.');
  const ok=CHECKLIST.length-faltando.length;
  const rel=`RELATÓRIO — ${S.charName}\nPersonagem completo: ${ok}/${CHECKLIST.length} animações (${Math.round(ok/CHECKLIST.length*100)}%) · ${S.frames.length} frames · ${cores.length} cores\n`+
    `\n❌ Erros (${erros.length}):\n`+(erros.length?erros.map(e=>'• '+e).join('\n'):'• nenhum')+
    `\n\n⚠️ Avisos (${avisos.length}):\n`+(avisos.length?avisos.map(e=>'• '+e).join('\n'):'• nenhum')+
    (erros.length?'':'\n\n✅ Sem erros — pronto pra exportar.');
  const r=$('relatorio');r.classList.remove('oculto');r.textContent=rel;
  r.className='aviso relatorio '+(erros.length?'ruim':'ok');return rel;}
$('btnConferir').onclick=()=>conferirPersonagem();

/* ---------- ferramentas de sprites existentes ---------- */
function novoFrameDeCanvas(c,base,sufixo,escala){escala=escala||1;
  const caixa=b=>b?{x:Math.round(b.x*escala),y:Math.round(b.y*escala),
    w:Math.round(b.w*escala),h:Math.round(b.h*escala)}:null;
  const f={id:novoId(base.name+'_'+sufixo),name:base.name+'_'+sufixo,
    src:c.toDataURL('image/png'),w:c.width,h:c.height,
    pivot:{x:Math.round(base.pivot.x*escala),y:Math.round(base.pivot.y*escala)},
    hurt:caixa(base.hurt),hit:caixa(base.hit)};
  S.frames.push(f);S.selFrame=f.id;renderTudo();return f;}
$('btnEspelhar').onclick=async()=>{const f=framePorId(S.selFrame);if(!f)return;
  const i=await imgDe(f.src),c=document.createElement('canvas');c.width=f.w;c.height=f.h;
  const x=c.getContext('2d');x.translate(f.w,0);x.scale(-1,1);x.drawImage(i,0,0);
  const esp=b=>b?{x:f.w-b.x-b.w,y:b.y,w:b.w,h:b.h}:null;
  const nf=novoFrameDeCanvas(c,f,'espelhado');
  nf.pivot={x:f.w-f.pivot.x,y:f.pivot.y};nf.hurt=esp(f.hurt);nf.hit=esp(f.hit);
  renderTudo();};
function scale3x(d,w,h){const out=new Uint8ClampedArray(w*3*h*3*4);
  const px=(x,y)=>{x=Math.max(0,Math.min(w-1,x));y=Math.max(0,Math.min(h-1,y));
    const p=(y*w+x)*4;return[d[p],d[p+1],d[p+2],d[p+3]];};
  const eq=(a,b)=>a[3]<128&&b[3]<128||Math.abs(a[0]-b[0])<8&&Math.abs(a[1]-b[1])<8&&Math.abs(a[2]-b[2])<8&&Math.abs(a[3]-b[3])<8;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const A=px(x,y-1),B=px(x-1,y),C=px(x,y),D=px(x+1,y),E=px(x,y+1);
    let r=[C,C,C,C,C,C,C,C,C];
    if(!eq(B,D)&&!eq(A,E)){r=[eq(B,A)?B:C,eq(B,A)&&!eq(C,D)?B: eq(A,D)&&!eq(C,B)?D:C,eq(A,D)?D:C,
      eq(B,A)&&!eq(C,E)?B: eq(B,E)&&!eq(C,A)?B:C,C,eq(A,D)&&!eq(C,E)?D: eq(D,E)&&!eq(C,A)?D:C,
      eq(B,E)?B:C,eq(B,E)&&!eq(C,D)?B: eq(D,E)&&!eq(C,B)?D:C,eq(D,E)?D:C];}
    for(let j=0;j<9;j++){const ox=x*3+j%3,oy=y*3+(j/3|0),p=(oy*w*3+ox)*4;
      out[p]=r[j][0];out[p+1]=r[j][1];out[p+2]=r[j][2];out[p+3]=r[j][3];}}
  return out;}
$('btnAmpliar').onclick=async()=>{const f=framePorId(S.selFrame);if(!f)return;
  const i=await imgDe(f.src),src=document.createElement('canvas');src.width=f.w;src.height=f.h;
  const sx=src.getContext('2d');sx.drawImage(i,0,0);
  const grande=scale3x(sx.getImageData(0,0,f.w,f.h).data,f.w,f.h);
  const w2=Math.ceil(f.w*1.5/8)*8,h2=Math.ceil(f.h*1.5/8)*8;
  const c=document.createElement('canvas');c.width=w2;c.height=h2;
  const x=c.getContext('2d'),im=x.createImageData(w2,h2);
  const offX=Math.round((w2-f.w*1.5)/2),offY=h2-Math.round(f.h*1.5);
  for(let y=0;y<Math.round(f.h*1.5);y++)for(let xx=0;xx<Math.round(f.w*1.5);xx++){
    /* redução 2x por maioria sobre o Scale3x (método documentado do projeto) */
    const cont=new Map();
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
      const gx=Math.min(f.w*3-1,xx*2+dx),gy=Math.min(f.h*3-1,y*2+dy),p=(gy*f.w*3+gx)*4;
      const k=[grande[p],grande[p+1],grande[p+2],grande[p+3]].join(',');
      cont.set(k,(cont.get(k)||0)+1);}
    const melhor=[...cont.entries()].sort((a,b)=>b[1]-a[1])[0][0].split(',').map(Number);
    const p=((y+offY)*w2+xx+offX)*4;
    im.data[p]=melhor[0];im.data[p+1]=melhor[1];im.data[p+2]=melhor[2];im.data[p+3]=melhor[3];}
  x.putImageData(im,0,0);
  const nf=novoFrameDeCanvas(c,f,'ampliado15',1.5);
  nf.pivot={x:Math.round(f.pivot.x*1.5)+offX,y:Math.round(f.pivot.y*1.5)+offY};
  [nf.hurt,nf.hit].forEach(b=>{if(b){b.x+=offX;b.y+=offY;}});
  renderTudo();};
let modoParte=null,dragParte=null;
$('btnRecortarParte').onclick=()=>{modoParte='recortar';
  $('parteInfo').textContent='Arraste sobre o frame selecionado pra recortar o pedaço.';};
$('btnColarParte').onclick=()=>{if(!S.parte)return alert('Recorte um pedaço primeiro.');
  modoParte='colar';
  $('parteInfo').textContent='Clique no frame-base onde o centro do pedaço entra. Nasce um frame composto novo.';};
async function tratarParte(e,arrastou){const f=framePorId(S.selFrame);if(!f||!modoParte)return false;
  const p=posFrame(e);
  if(modoParte==='recortar'){
    if(!dragParte){dragParte=p;return true;}
    if(!arrastou)return true;
    const x0=Math.max(0,Math.min(dragParte.x,p.x)),y0=Math.max(0,Math.min(dragParte.y,p.y));
    const w=Math.min(f.w-x0,Math.abs(p.x-dragParte.x)),h=Math.min(f.h-y0,Math.abs(p.y-dragParte.y));
    dragParte=null;modoParte=null;
    if(w<2||h<2){$('parteInfo').textContent='Pedaço pequeno demais — tente de novo.';return true;}
    const i=await imgDe(f.src),c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(i,x0,y0,w,h,0,0,w,h);
    S.parte={src:c.toDataURL('image/png'),w,h,origem:f.name};
    $('partePreview').src=S.parte.src;
    $('parteInfo').textContent=`Pedaço ${w}×${h} de "${f.name}" guardado. Selecione o frame-base e clique em Colar pedaço.`;
    return true;}
  if(modoParte==='colar'&&!arrastou){modoParte=null;
    const i=await imgDe(f.src),parte=await imgDe(S.parte.src);
    const c=document.createElement('canvas');c.width=f.w;c.height=f.h;
    const x=c.getContext('2d');x.drawImage(i,0,0);
    x.drawImage(parte,Math.round(p.x-S.parte.w/2),Math.round(p.y-S.parte.h/2));
    novoFrameDeCanvas(c,f,'composto');
    $('parteInfo').textContent='Frame composto criado a partir dos sprites existentes.';
    return true;}
  return false;}
async function recolorFrame(f,deHex,paraHex){const i=await imgDe(f.src);
  const c=document.createElement('canvas');c.width=f.w;c.height=f.h;
  const x=c.getContext('2d');x.drawImage(i,0,0);
  const im=x.getImageData(0,0,f.w,f.h),d=im.data;
  const de=deHex.split(',').map(Number),para=hexRGB(paraHex);
  for(let p=0;p<d.length;p+=4){if(d[p+3]<128)continue;
    if(snap9(d[p])===de[0]&&snap9(d[p+1])===de[1]&&snap9(d[p+2])===de[2]){
      d[p]=para[0];d[p+1]=para[1];d[p+2]=para[2];}}
  x.putImageData(im,0,0);f.src=c.toDataURL('image/png');}
$('btnRecolorFrame').onclick=async()=>{const f=framePorId(S.selFrame);
  if(!f||!S.corSel)return alert('Clique numa cor da paleta primeiro.');
  await recolorFrame(f,S.corSel,$('recolorNova').value);S.corSel=null;renderTudo();};
$('btnRecolorTodos').onclick=async()=>{if(!S.corSel)return alert('Clique numa cor da paleta primeiro.');
  for(const f of S.frames)await recolorFrame(f,S.corSel,$('recolorNova').value);
  S.corSel=null;renderTudo();};
function girarMatiz(rgb,graus){const[r,g,b]=rgb.map(v=>v/255);
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
  if(mx===mn)return rgb;
  const d=mx-mn,s=l>.5?d/(2-mx-mn):d/(mx+mn);
  let h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+graus+360)%360;
  const c=(1-Math.abs(2*l-1))*s,x2=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const t=h<60?[c,x2,0]:h<120?[x2,c,0]:h<180?[0,c,x2]:h<240?[0,x2,c]:h<300?[x2,0,c]:[c,0,x2];
  return t.map(v=>snap9(Math.round((v+m)*255)));}
function renderPaletaP2(){const el=$('paletaP2');if(!el)return;
  const p2=S.props.paletaP2;
  el.innerHTML=p2?Object.values(p2).map(k=>
    `<div class="sw" title="P2 rgb(${k})" style="background:rgb(${k})"></div>`).join('')
    :'<span class="pequeno">Paleta P2 ainda não criada.</span>';}
$('btnPaletaP2').onclick=async()=>{const cores=await analisarPaleta();
  S.props.paletaP2={};
  cores.forEach(([k])=>{S.props.paletaP2[k]=girarMatiz(k.split(',').map(Number),120).join(',');});
  renderPaletaP2();salvar();
  $('recolorInfo').textContent='Paleta P2 criada girando o matiz das cores (mirror match). Ajuste cores individuais com o recolor se quiser.';};
$('btnAplicarP2').onclick=async()=>{const f=framePorId(S.selFrame);
  if(!f)return;if(!S.props.paletaP2)return alert('Crie a paleta P2 primeiro.');
  const copia=JSON.parse(JSON.stringify(f));
  copia.id=novoId(f.name+'_p2');copia.name=copia.id;S.frames.push(copia);
  for(const[de,para]of Object.entries(S.props.paletaP2)){
    const hex='#'+para.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join('');
    await recolorFrame(copia,de,hex);}
  S.selFrame=copia.id;renderTudo();};

/* ---------- cenário ---------- */
ligarDrop('dropCen','fileCen',arq=>{const r=new FileReader();
  r.onload=()=>{S.cenario.src=r.result;S.cenario.name=arq.name.replace(/\.[^.]+$/,'');
    $('cenNome').value=S.cenario.name;
    imgDe(r.result).then(i=>{S.cenario.img=i;S.cenario.offX=0;S.cenario.offY=0;
      ajustarSlidersCen();desenharCenario();salvar();});};
  r.readAsDataURL(arq);});
$('btnCenExemplo').onclick=()=>{const d=window.EXEMPLO_YUSUKE.scenario;
  S.cenario={...S.cenario,...d,img:null};$('cenNome').value=d.name;
  imgDe(d.src).then(i=>{S.cenario.img=i;ajustarSlidersCen();desenharCenario();});};
function ajustarSlidersCen(){const i=S.cenario.img;if(!i)return;
  $('cenOffX').max=Math.max(0,i.width-S.cenario.cropW);
  $('cenOffY').max=Math.max(0,i.height-224);
  $('cenOffX').value=S.cenario.offX;$('cenOffY').value=S.cenario.offY;}
$('cenTam').onchange=e=>{S.cenario.cropW=+e.target.value;ajustarSlidersCen();desenharCenario();salvar();};
$('cenOffX').oninput=e=>{S.cenario.offX=+e.target.value;desenharCenario();};
$('cenOffY').oninput=e=>{S.cenario.offY=+e.target.value;desenharCenario();};
$('cenNome').oninput=e=>{S.cenario.name=e.target.value;salvar();};
$('chkNevoa').onchange=e=>{S.cenario.fog=e.target.checked;desenharCenario();salvar();};
$('chkLutador').onchange=()=>desenharCenario();
let nevoaT=0,nevoaTimer=null;
function desenharCenario(){const c=$('cenarioCanvas'),x=c.getContext('2d'),cen=S.cenario;
  x.imageSmoothingEnabled=false;x.fillStyle='#000';x.fillRect(0,0,320,224);
  $('cenOffXVal').textContent='('+cen.offX+'px)';$('cenOffYVal').textContent='('+cen.offY+'px)';
  if(cen.img){const vistaX=Math.min(cen.offX,Math.max(0,cen.cropW-320));
    x.drawImage(cen.img,cen.offX+vistaX,cen.offY,320,224,0,0,320,224);}
  const f=S.frames[0];
  if($('chkLutador').checked&&f)imgDe(f.src).then(i=>{
    x.drawImage(i,90-f.pivot.x,208-f.pivot.y);
    x.save();x.translate(320,0);x.scale(-1,1);x.globalAlpha=.55;
    x.drawImage(i,90-f.pivot.x,208-f.pivot.y);x.restore();desenharNevoa(x);});
  else desenharNevoa(x);
  analisarCoresCenario();
  clearInterval(nevoaTimer);
  if(cen.fog)nevoaTimer=setInterval(()=>{nevoaT+=1;desenharCenarioFrame();},90);}
function desenharCenarioFrame(){ /* só névoa animada, sem reanalisar cores */
  const c=$('cenarioCanvas'),x=c.getContext('2d'),cen=S.cenario;
  if(!cen.img)return;x.imageSmoothingEnabled=false;
  const vistaX=Math.min(cen.offX,Math.max(0,cen.cropW-320));
  x.drawImage(cen.img,cen.offX+vistaX,cen.offY,320,224,0,0,320,224);
  const f=S.frames[0];
  if($('chkLutador').checked&&f&&imgCache[f.src]){const i=imgCache[f.src];
    x.drawImage(i,90-f.pivot.x,208-f.pivot.y);
    x.save();x.translate(320,0);x.scale(-1,1);x.globalAlpha=.55;
    x.drawImage(i,90-f.pivot.x,208-f.pivot.y);x.restore();}
  desenharNevoa(x);}
function desenharNevoa(x){if(!S.cenario.fog)return;
  const camada=(y0,y1,vel,alpha)=>{x.fillStyle=`rgba(200,200,230,${alpha})`;
    for(let px=0;px<320;px+=2)for(let py=y0;py<y1;py+=2){
      const onda=Math.sin((px+nevoaT*vel)/46)+Math.sin((px-nevoaT*vel*.6)/23+py/18);
      const densidade=(py-y0)/(y1-y0)*.9+onda*.28;
      if(((px+py)/2)%2===0&&densidade>.55)x.fillRect(px,py,2,2);}};
  camada(150,196,1.2,.5);camada(182,224,2.4,.65);}
let dragCen=null;
$('cenarioCanvas').addEventListener('pointerdown',e=>{dragCen={x:e.clientX,y:e.clientY,
  ox:S.cenario.offX,oy:S.cenario.offY};});
$('cenarioCanvas').addEventListener('pointermove',e=>{if(!dragCen||!S.cenario.img)return;
  const r=e.target.getBoundingClientRect(),esc=320/r.width;
  S.cenario.offX=Math.max(0,Math.min(+$('cenOffX').max,dragCen.ox-(e.clientX-dragCen.x)*esc));
  S.cenario.offY=Math.max(0,Math.min(+$('cenOffY').max,dragCen.oy-(e.clientY-dragCen.y)*esc));
  ajustarSlidersCen();desenharCenarioFrame();});
$('cenarioCanvas').addEventListener('pointerup',()=>{dragCen=null;salvar();});
async function analisarCoresCenario(){const cen=S.cenario,av=$('cenAviso');
  if(!cen.img){av.textContent='Importe um cenário.';return;}
  const c=document.createElement('canvas');c.width=cen.cropW;c.height=224;
  const x=c.getContext('2d');x.drawImage(cen.img,cen.offX,cen.offY,cen.cropW,224,0,0,cen.cropW,224);
  const d=x.getImageData(0,0,cen.cropW,224).data,cores=new Set();
  for(let p=0;p<d.length;p+=4)cores.add([snap9(d[p]),snap9(d[p+1]),snap9(d[p+2])].join(','));
  const n=cores.size;
  av.className='aviso '+(n<=30?'ok':'ruim');
  av.textContent=n<=15?`✓ ${n} cores no recorte — cabe numa paleta (PAL0).`
    :n<=30?`✓ ${n} cores — cabe em 2 paletas do Mega Drive.`
    :`⚠️ ${n} cores — quantize pra no máximo 30 antes de ir pra ROM.`;}

/* ---------- exportar / importar ---------- */
function slug(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'personagem';}
$('expJson').onclick=()=>{baixarTexto(slug(S.charName)+'_projeto_dragonpunch.json',
  JSON.stringify(projetoJSON(),null,2));
  $('expAviso').textContent='Projeto completo salvo: propriedades, frames (PNG embutidos), animações e cenário. Abra de volta em Importar.';};
$('expFrames').onclick=()=>{S.frames.forEach((f,i)=>
  setTimeout(()=>baixar(slug(S.charName)+'_'+f.id+'.png',f.src),i*250));
  $('expAviso').textContent='Baixando '+S.frames.length+' frames PNG...';};
async function tiraDaAnimacao(a){const frames=a.frames.map(x=>framePorId(x.frame)).filter(Boolean);
  if(!frames.length)return null;
  const w=Math.max(...frames.map(f=>f.w)),h=Math.max(...frames.map(f=>f.h));
  const c=document.createElement('canvas');c.width=w*frames.length;c.height=h;
  const x=c.getContext('2d');
  for(let i=0;i<frames.length;i++){const im=await imgDe(frames[i].src);
    x.drawImage(im,i*w+(frames[i].pivot.x?Math.round(w/2)-frames[i].pivot.x:0),
                h-frames[i].h);}
  return{canvas:c,w,h,n:frames.length};}
$('expTiras').onclick=async()=>{let i=0;
  for(const a of S.animations){const t=await tiraDaAnimacao(a);if(!t)continue;
    const nome=`${slug(S.charName)}_${a.state}_${slug(a.name)}.png`;
    setTimeout(()=>baixar(nome,t.canvas.toDataURL('image/png')),i++*300);}
  $('expAviso').textContent='Baixando tiras das animações (canvas uniforme, pivô alinhado)...';};
$('expRes').onclick=async()=>{const nome=slug(S.charName);
  let res='# Gerado pelo DragonPunch — cole em res/sprite.res\n',h=
  '/* Gerado pelo DragonPunch: tempos (ticks 60fps), pivô e caixas.\n'+
  '   Ligue cada estado na FSM da HAMOOPIG usando estes dados. */\n'+
  `#define ${nome}_VIDA ${S.props.vida}\n#define ${nome}_VELOCIDADE ${S.props.velocidade}\n`+
  `#define ${nome}_FORCA ${S.props.forca}\n`+
  `// especial "${S.props.especialNome}": comando ${S.props.especialComando} + ${S.props.especialBotao}`+
  (S.props.especialChao?' (so no chao)':'')+'\n'+
  (S.props.paletaP2?'// paleta P2: '+Object.entries(S.props.paletaP2).map(([a,b])=>a+'->'+b).join(' ')+'\n':'');
  for(const a of S.animations){const t=await tiraDaAnimacao(a);if(!t)continue;
    res+=`SPRITE spr_${nome}_${a.state} "sprite/${nome}/${a.state}.png" ${t.w/8} ${t.h/8} FAST 0\n`;
    h+=`\n// ${a.name} (estado ${a.state}) — ${a.frames.length} frames\n`;
    h+=`static const u8 ${nome}_${a.state}_tempos[] = {${a.frames.map(x=>x.dur).join(', ')}};\n`;
    a.frames.forEach((x,i)=>{const f=framePorId(x.frame);if(!f)return;
      h+=`//  frame ${i} ${f.name}: pivo(${f.pivot.x},${f.pivot.y})`+
        (f.hurt?` hurt(${f.hurt.x},${f.hurt.y},${f.hurt.w},${f.hurt.h})`:'')+
        (f.hit?` hit(${f.hit.x},${f.hit.y},${f.hit.w},${f.hit.h})`:'')+'\n';});}
  baixarTexto(nome+'_sprite.res',res);
  setTimeout(()=>baixarTexto(nome+'_dados.h',h),300);
  $('expAviso').textContent='Exportado: linhas SPRITE p/ rescomp + dados de tempo/pivô/caixas. '+
    'Pra ROM completa com a FSM gerada, use Executar → Exportar ROM pra testes.';};
$('expCenPng').onclick=()=>{const cen=S.cenario;if(!cen.img)return alert('Sem cenário.');
  const c=document.createElement('canvas');c.width=cen.cropW;c.height=224;
  c.getContext('2d').drawImage(cen.img,cen.offX,cen.offY,cen.cropW,224,0,0,cen.cropW,224);
  baixar(slug(cen.name)+'_'+cen.cropW+'x224.png',c.toDataURL('image/png'));};
$('expCenJson').onclick=()=>baixarTexto(slug(S.cenario.name)+'_cenario.json',JSON.stringify(
  {format:'editor-hamoopig-cenario/1',name:S.cenario.name,cropW:S.cenario.cropW,cropH:224,
   offX:S.cenario.offX,offY:S.cenario.offY,fog:S.cenario.fog},null,2));
$('fileJson').onchange=e=>{const arq=e.target.files[0];if(!arq)return;
  arq.text().then(t=>{try{carregarDados(JSON.parse(t));aba('tabPers');}
    catch(err){alert('JSON inválido: '+err.message);}});};

/* ---------- início ---------- */
function renderTudo(){renderFrames();renderAnims();renderChecklist();desenharFrame();desenharSheet();
  desenharPreview(framePorId(S.selFrame));analisarPaleta();salvar();}
(function inicio(){let salvo=null;
  try{salvo=JSON.parse(localStorage.getItem('editor-hamoopig'));}catch(e){}
  if(salvo&&salvo.frames&&salvo.frames.length)carregarDados(salvo);
  else carregarDados(window.EXEMPLO_YUSUKE);
  const q=new URLSearchParams(location.search);
  if(q.get('aba')==='cenario')aba('tabCen');
  if(q.get('aba')==='exportar')aba('tabExp');
  if(q.get('aba')==='musica')aba('tabMus');
  if(q.get('aba')==='efeitos')aba('tabSfx');})();

/* ---------- barra de menus ---------- */
let futuro=[];
const _desfazerBase=desfazer;
desfazer=function(){if(historico.length<2)return alert('Nada pra desfazer.');
  futuro.push(historico[historico.length-1]);_desfazerBase();};
function refazer(){if(!futuro.length)return alert('Nada pra refazer.');
  const txt=futuro.pop();historico.push(txt);restaurando=true;
  try{carregarDados(JSON.parse(txt));}finally{restaurando=false;}salvar();}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();refazer();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('expJson').click();}});
document.querySelectorAll('.menu>button').forEach(b=>b.onclick=e=>{
  const m=b.parentElement,aberto=m.classList.contains('aberto');
  document.querySelectorAll('.menu').forEach(x=>x.classList.remove('aberto'));
  if(!aberto)m.classList.add('aberto');e.stopPropagation();});
document.addEventListener('click',()=>
  document.querySelectorAll('.menu').forEach(x=>x.classList.remove('aberto')));
async function tilesUnicos(img,sx,sy,w,h){const c=document.createElement('canvas');
  c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,sx,sy,w,h,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,set=new Set();
  for(let ty=0;ty<h/8;ty++)for(let tx=0;tx<w/8;tx++){let k='';
    for(let py=0;py<8;py++)for(let px=0;px<8;px++){
      const p=((ty*8+py)*w+tx*8+px)*4;
      k+=d[p+3]<128?'_':[snap9(d[p]),snap9(d[p+1]),snap9(d[p+2])].join('.')+';';}
    set.add(k);}
  return set.size;}
async function abrirVdp(){$('modalVdp').classList.remove('oculto');
  const c=$('vdpCanvas'),x=c.getContext('2d');x.imageSmoothingEnabled=false;
  x.fillStyle='#000';x.fillRect(0,0,320,224);
  const cen=S.cenario;
  if(cen.img)x.drawImage(cen.img,cen.offX,cen.offY,320,224,0,0,320,224);
  const idle=S.animations.find(a=>a.state===100)||S.animations[0];
  const f=idle&&framePorId(idle.frames[0].frame);
  if(f){const i=await imgDe(f.src);
    x.drawImage(i,90-f.pivot.x,208-f.pivot.y);
    x.save();x.translate(320,0);x.scale(-1,1);x.drawImage(i,90-f.pivot.x,208-f.pivot.y);x.restore();}
  desenharNevoa(x);
  const cores=await analisarPaleta();
  const tilesFrame=f?Math.ceil(f.w/8)*Math.ceil(f.h/8):0;
  let tilesCen=0;
  if(cen.img)tilesCen=await tilesUnicos(cen.img,cen.offX,cen.offY,Math.min(cen.cropW,cen.img.width-cen.offX),224);
  const vram=(tilesFrame*2+tilesCen+94)*32/1024;
  $('vdpInfo').textContent=
`Tela: 320×224 (H40) · cenário ${cen.cropW}×224${cen.fog?' · névoa ligada (94 tiles, ~2,9 KB)':''}
PAL0 cenário · PAL1 HUD/efeitos/névoa · PAL2 ${S.charName} P1 · PAL3 P2 (mirror)
Paleta do lutador: ${cores.length}/15 cores${cores.length>15?' ⚠️ ACIMA DO LIMITE':''}${S.props.paletaP2?' · paleta P2 criada ✓':' · paleta P2 ainda não criada'}
Tiles do frame atual: ${tilesFrame} (${(tilesFrame*32/1024).toFixed(1)} KB) × 2 lutadores
Tiles únicos do cenário: ${tilesCen} (${(tilesCen*32/1024).toFixed(1)} KB)
VRAM estimada (cenário + 2 lutadores + névoa): ~${vram.toFixed(1)} KB de 64 KB ${vram>56?'⚠️ apertado!':'✓ folga boa'}
Frames totais do personagem: ${S.frames.length} (ROM, não VRAM — só o frame atual sobe pra VRAM)`;}
let lutaTimer=null;
async function abrirLuta(){$('modalLuta').classList.remove('oculto');
  const idle=S.animations.find(a=>a.state===100)||S.animations[0];
  if(!idle||!idle.frames.length)return;
  let i=0;const passo=async()=>{const c=$('lutaCanvas'),x=c.getContext('2d');
    x.imageSmoothingEnabled=false;x.fillStyle='#000';x.fillRect(0,0,320,224);
    const cen=S.cenario;
    if(cen.img)x.drawImage(cen.img,cen.offX,cen.offY,320,224,0,0,320,224);
    const f=framePorId(idle.frames[i%idle.frames.length].frame);
    if(f){const im=await imgDe(f.src);
      x.drawImage(im,90-f.pivot.x,208-f.pivot.y);
      x.save();x.translate(320,0);x.scale(-1,1);x.globalAlpha=.92;
      x.drawImage(im,90-f.pivot.x,208-f.pivot.y);x.restore();}
    desenharNevoa(x);nevoaT+=2;i++;
    lutaTimer=setTimeout(passo,idle.frames[(i-1)%idle.frames.length].dur*1000/60);};
  passo();}
const ACOES={
 novo:()=>{if(confirm('Novo projeto? Frames e animações atuais serão limpos (dá pra desfazer).')){
   S.frames=[];S.animations=[];S.selFrame=null;S.props={...PROPS_PADRAO};
   aplicarPropsUI();renderTudo();}},
 abrir:()=>$('fileJson').click(),
 salvar:()=>$('expJson').click(),
 exemplo:()=>carregarDados(window.EXEMPLO_YUSUKE),
 desfazer:()=>desfazer(), refazer:()=>refazer(),
 dupFrame:()=>$('btnDupFrame').click(),
 dupAnim:()=>{const a=S.animations[S.selAnim];if(!a)return;
   const c=JSON.parse(JSON.stringify(a));c.name=a.name+'_copia';
   S.animations.splice(S.selAnim+1,0,c);S.selAnim++;renderAnims();renderFrames();salvar();},
 espelhar:()=>$('btnEspelhar').click(),
 conferir:()=>{aba('tabPers');conferirPersonagem();},
 vdp:()=>abrirVdp(), vdpPaletas:()=>abrirVdp(),
 expProjeto:()=>$('expJson').click(), expFrames:()=>$('expFrames').click(),
 expTiras:()=>$('expTiras').click(), expRes:()=>$('expRes').click(),
 expCenario:()=>$('expCenPng').click(),
 manual:()=>window.open('MANUAL_DRAGONPUNCH.pdf','_blank'),
 previaAnim:()=>{aba('tabPers');if(!tocando)$('btnPlay').click();},
 previaLuta:()=>abrirLuta(),
 compilar:()=>alert('Compilar ROM liga quando o editor gerar a FSM automaticamente. Por enquanto: Exportar → Recursos SGDK.')
};
/* ATALHOS exibidos nos submenus */
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  const mapa={n:'novo',o:'abrir',e:'expProjeto',m:'espelhar'};
  if(ctrl&&e.shiftKey&&k==='d'){e.preventDefault();ACOES.dupAnim();}
  else if(ctrl&&e.shiftKey&&k==='v'){e.preventDefault();ACOES.vdp();}
  else if(ctrl&&k==='d'){e.preventDefault();ACOES.dupFrame();}
  else if(ctrl&&mapa[k]){e.preventDefault();ACOES[mapa[k]]();}
  else if(e.key==='F5'){e.preventDefault();ACOES.previaLuta();}
  else if(e.key==='F6'){e.preventDefault();ACOES.previaAnim();}
  else if(e.key==='F7'){e.preventDefault();ACOES.conferir();}});
document.querySelectorAll('[data-acao]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.menu').forEach(x=>x.classList.remove('aberto'));
  const fn=ACOES[b.dataset.acao];if(fn)fn();});
$('vdpFechar').onclick=()=>$('modalVdp').classList.add('oculto');
$('lutaFechar').onclick=()=>{$('modalLuta').classList.add('oculto');clearTimeout(lutaTimer);};
(function(){const q=new URLSearchParams(location.search);
  if(q.get('menu')==='vdp')setTimeout(abrirVdp,600);
  if(q.get('menu')==='luta')setTimeout(()=>abrirLuta(),600);
  const m=q.get('abrirMenu');
  if(m){const el=document.querySelector(`.menu[data-menu="${m}"]`);
    if(el)setTimeout(()=>el.classList.add('aberto'),400);}})();

/* ---------- temas v0.4: Normal / DragonBlue / Yellow Dragon ---------- */
const TEMAS={normal:{icone:'dragonpunch_icone.png'},
  dragonblue:{icone:'dragonpunch_icone_blue.png'},
  yellow:{icone:'dragonpunch_icone_yellow.png'}};
function aplicarTema(nome,persistir=true){
  if(!TEMAS[nome])nome='normal';
  document.documentElement.dataset.tema=nome;
  const logo=$('logoTema');if(logo)logo.src=TEMAS[nome].icone;
  const fav=$('favicon');if(fav)fav.href=TEMAS[nome].icone;
  document.querySelectorAll('[data-tema-opcao]').forEach(b=>{
    b.querySelector('.check').textContent=b.dataset.temaOpcao===nome?'✓':'';});
  if(persistir){try{localStorage.setItem('dragonpunch-tema',nome);}catch(e){}
    /* no Electron, avisa o processo principal pra splash/janela acompanharem */
    if(window.dragonpunchTema)window.dragonpunchTema.salvar(nome);}
  return nome;}
document.querySelectorAll('[data-tema-opcao]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.menu').forEach(x=>x.classList.remove('aberto'));
  aplicarTema(b.dataset.temaOpcao);});
/* aplica o tema que o script anti-flash ja pos no <html> (icone + check) */
aplicarTema(document.documentElement.dataset.tema||'normal',
  !new URLSearchParams(location.search).get('tema'));

/* ---------- luta jogavel (previa antes de exportar) ---------- */
const EST={idle:100,walk:420,backwalk:410,run:472,backdash:471,duck:200,jump:300,land:609,
  socoFraco:101,socoForte:102,chuteFraco:104,chuteForte:105,duckSoco:201,duckChute:204,
  rasteira:205,airSoco:301,airChute:304,guard:107,duckGuard:207,pain:501,fall:550,rise:552,
  win:610,especial:700,projetil:701};
const DANO={101:5,102:9,104:6,105:10,201:5,204:7,205:8,301:6,304:8,700:0,701:13};
const LOOP_EST=new Set([100,420,410,200,107,207,701]);
function animPorEstado(estado){return S.animations.find(a=>a.state===estado&&a.frames.length)||null;}
let luta=null;
function novoLutador(x,dir){return{x,y:208,vy:0,dir,vida:S.props.vida||100,estado:100,anim:null,
  frame:0,tick:0,noChao:true,acertou:false,projetilLancado:false,guardAte:0,iaProx:0,iaAcao:null,
  dashAte:0,hitstop:0};}
function trocarEstado(L,estado){const a=animPorEstado(estado)||animPorEstado(100);
  if(!a)return;
  /* v0.4.2 bug do igor: andando, entradaP1/iaP2 chamam trocarEstado(walk)
     todo frame e isso zerava frame/tick — Yusuke deslizava estatico no
     frame 1. Trocar pro estado em que ja esta e no-op (pain/queda reiniciam). */
  if(L.anim===a&&L.estado===a.state&&![501,550].includes(a.state))return;
  L.anim=a;L.estado=a.state;L.frame=0;L.tick=0;L.acertou=false;L.projetilLancado=false;}
function frameAtual(L){if(!L.anim)return null;
  const x=L.anim.frames[Math.min(L.frame,L.anim.frames.length-1)];return framePorId(x.frame);}
function caixaMundo(L,caixa){if(!caixa)return null;
  const f=frameAtual(L);if(!f)return null;
  const dx=caixa.x-f.pivot.x,dy=caixa.y-f.pivot.y;
  return L.dir>0?{x:L.x+dx,y:L.y+dy,w:caixa.w,h:caixa.h}
                :{x:L.x-dx-caixa.w,y:L.y+dy,w:caixa.w,h:caixa.h};}
function hurtMundo(L){const f=frameAtual(L);
  return caixaMundo(L,(f&&f.hurt)||{x:20,y:10,w:60,h:100})||
    {x:L.x-18,y:L.y-105,w:36,h:105};}
function colide(a,b){return a&&b&&a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function tocarEfeitoEstado(estado){const e=(S.efeitos||[]).find(e=>e.estado===estado&&e.src);
  if(!e)return;try{const a=new Audio(e.src);a.volume=Math.min(1,(e.volume??80)/100);a.play();}catch(err){}}
function iniciarLuta(){luta={p1:novoLutador(90,1),p2:novoLutador(230,-1),projeteis:[],
  teclas:{},histDir:[],tempo:0,fim:false,camX:0,ultimoToque:{}};
  trocarEstado(luta.p1,100);trocarEstado(luta.p2,100);}
function avancarAnim(L){if(!L.anim)return true;
  const dur=L.anim.frames[L.frame].dur||6;
  if(++L.tick<dur)return false;L.tick=0;
  if(L.frame<L.anim.frames.length-1){L.frame++;return false;}
  if(LOOP_EST.has(L.estado)){L.frame=0;return false;}
  return true;}
function aplicarDano(atacante,defensor,dano,derruba){
  const defendendo=defensor.noChao&&defensor.tempoGuard>0&&!derruba;
  if(defendendo){defensor.vida=Math.max(0,defensor.vida-1);
    defensor.x+=atacante.dir*4;tocarEfeitoEstado(107);return;}
  defensor.vida=Math.max(0,defensor.vida-dano);
  defensor.x+=atacante.dir*(derruba?14:6);
  tocarEfeitoEstado(501);
  if(defensor.vida<=0||derruba){defensor.vy=defensor.noChao?-4.5:defensor.vy;
    defensor.noChao=false;trocarEstado(defensor,550);}
  else trocarEstado(defensor,501);
  if(defensor.vida<=0&&!luta.fim){luta.fim=true;
    setTimeout(()=>{if(luta)trocarEstado(atacante,610);tocarEfeitoEstado(610);},900);}}
function tentarGolpe(L,estado){if(luta.fim)return;
  if([501,550,552].includes(L.estado))return;
  if(!L.noChao&&![301,304].includes(estado))return;
  trocarEstado(L,estado);tocarEfeitoEstado(estado);}
function especial(L){if(S.props.especialChao&&!L.noChao)return;
  tentarGolpe(L,700);}
function entradaP1(){const t=luta.teclas,p1=luta.p1,p2=luta.p2;
  const ocupado=[101,102,104,105,201,204,205,301,304,700,501,550,552,610].includes(p1.estado)
    &&!( !p1.noChao&&[301,304].includes(p1.estado));
  p1.tempoGuard=0;
  if(luta.fim||ocupado)return;
  const frente=p1.dir>0?t.direita:t.esquerda, tras=p1.dir>0?t.esquerda:t.direita;
  if(p1.noChao&&tras&&(p2.estado!==100||luta.projeteis.some(pr=>pr.dono===p2)))p1.tempoGuard=2;
  if(t.baixo&&p1.noChao){trocarEstado(p1,p1.tempoGuard?207:200);return;}
  if(t.cima&&p1.noChao){p1.vy=-8.2;p1.noChao=false;trocarEstado(p1,300);
    p1.vx=(t.direita?1.6:0)-(t.esquerda?1.6:0);tocarEfeitoEstado(300);return;}
  if(p1.noChao&&(t.esquerda||t.direita)){
    const dirMov=t.direita?1:-1, vel=(S.props.velocidade||10)*0.16;
    const dash=luta.tempo<p1.dashAte;
    p1.x+=dirMov*vel*(dash?2.3:1);
    trocarEstado(p1,dash?(dirMov===p1.dir?472:471):(dirMov===p1.dir?420:410));return;}
  if(p1.noChao&&p1.estado!==100)trocarEstado(p1,100);}
function iaP2(){const p1=luta.p1,p2=luta.p2;p2.tempoGuard=0;
  if(luta.fim||!$('lutaIA').checked)return;
  if([501,550,552,610].includes(p2.estado))return;
  const dist=p1.x-p2.x, adist=Math.abs(dist);
  const ocupado=[101,102,104,105,201,204,205,301,304,700].includes(p2.estado);
  if(ocupado)return;
  if(luta.projeteis.some(pr=>pr.dono===p1)&&adist<130&&Math.random()<0.5){
    if(Math.random()<0.5){p2.vy=-8.2;p2.noChao=false;p2.vx=0;trocarEstado(p2,300);}
    else p2.tempoGuard=30;return;}
  if(p2.tempoGuard>0){trocarEstado(p2,107);return;}
  if(luta.tempo<p2.iaProx){ /* continua andando */ }
  else{p2.iaProx=luta.tempo+18+Math.random()*30;
    const r=Math.random();
    if(adist>64)p2.iaAcao=r<0.12?'especial':'aproximar';
    else if(r<0.55)p2.iaAcao=['soco','chute','forte'][Math.floor(Math.random()*3)];
    else if(r<0.7)p2.iaAcao='guard';
    else if(r<0.82)p2.iaAcao='recuar';
    else p2.iaAcao='aproximar';}
  const vel=(S.props.velocidade||10)*0.15;
  if(p2.iaAcao==='aproximar'&&adist>46){p2.x+=Math.sign(dist)*vel;trocarEstado(p2,420);}
  else if(p2.iaAcao==='recuar'){p2.x-=Math.sign(dist)*vel;trocarEstado(p2,410);}
  else if(p2.iaAcao==='guard'){p2.tempoGuard=24;trocarEstado(p2,107);}
  else if(p2.iaAcao==='soco'){tentarGolpe(p2,101);p2.iaAcao=null;}
  else if(p2.iaAcao==='chute'){tentarGolpe(p2,104);p2.iaAcao=null;}
  else if(p2.iaAcao==='forte'){tentarGolpe(p2,Math.random()<0.5?102:105);p2.iaAcao=null;}
  else if(p2.iaAcao==='especial'&&adist>90){especial(p2);p2.iaAcao=null;}
  else if(p2.noChao&&p2.estado!==100)trocarEstado(p2,100);}
function fisicaLutador(L,outro){if(!L.noChao){L.y+=L.vy;L.vy+=0.55;L.x+=(L.vx||0);
    if(L.y>=208){L.y=208;L.vy=0;L.noChao=true;L.vx=0;
      if(L.estado===550)trocarEstado(L,L.vida>0?552:550);
      else if(!luta.fim)trocarEstado(L,animPorEstado(609)?609:100);}}
  L.x=Math.max(24,Math.min((S.cenario.cropW||320)-24,L.x));
  if(L.noChao&&outro.noChao&&Math.abs(L.x-outro.x)<34)
    L.x=outro.x+Math.sign(L.x-outro.x||1)*34;
  if(!luta.fim&&L.noChao&&![501,550,552].includes(L.estado))
    L.dir=outro.x>=L.x?1:-1;}
function checarGolpe(atacante,defensor){if(atacante.acertou)return;
  const f=frameAtual(atacante);if(!f||!f.hit)return;
  if(colide(caixaMundo(atacante,f.hit),hurtMundo(defensor))){
    atacante.acertou=true;
    const dano=Math.round((DANO[atacante.estado]||6)*(S.props.forca||10)/10);
    aplicarDano(atacante,defensor,dano,[102,105,205].includes(atacante.estado));}}
function passoLuta(){if(!luta)return;luta.tempo++;
  const{p1,p2}=luta;
  if(luta.demo)roteiroDemo();
  entradaP1();iaP2();
  [p1,p2].forEach(L=>{const fim=avancarAnim(L);
    if(fim){if(L.estado===552||L.estado===609)trocarEstado(L,100);
      else if(L.estado===550&&L.vida>0&&L.noChao)trocarEstado(L,552);
      else if(![550,610].includes(L.estado)&&L.noChao)trocarEstado(L,100);}});
  fisicaLutador(p1,p2);fisicaLutador(p2,p1);
  checarGolpe(p1,p2);checarGolpe(p2,p1);
  [p1,p2].forEach(L=>{if(L.estado===700&&!L.projetilLancado&&L.frame>=1){
    L.projetilLancado=true;const a=animPorEstado(701);
    if(a)luta.projeteis.push({x:L.x+L.dir*34,y:L.y-72,dir:L.dir,dono:L,anim:a,frame:0,tick:0});}});
  luta.projeteis=luta.projeteis.filter(pr=>{pr.x+=pr.dir*3.4;
    if(++pr.tick>=(pr.anim.frames[pr.frame].dur||5)){pr.tick=0;
      pr.frame=(pr.frame+1)%pr.anim.frames.length;}
    const alvo=pr.dono===p1?p2:p1;
    const caixa={x:pr.x-14,y:pr.y-14,w:28,h:28};
    if(colide(caixa,hurtMundo(alvo))){aplicarDano(pr.dono,alvo,
      Math.round(13*(S.props.forca||10)/10),true);return false;}
    return pr.x>-30&&pr.x<(S.cenario.cropW||320)+30;});
  const meio=(p1.x+p2.x)/2;
  luta.camX=Math.max(0,Math.min((S.cenario.cropW||320)-320,meio-160));
  nevoaT+=1.6;desenharLuta();}
function desenharLutador(x,L,camX,espelhoPaleta){const f=frameAtual(L);if(!f)return;
  const im=imgCache[f.src];if(!im){imgDe(f.src);return;}
  x.save();if(espelhoPaleta)x.filter='hue-rotate(135deg) saturate(1.15)';
  if(L.dir>0)x.drawImage(im,L.x-camX-f.pivot.x,L.y-f.pivot.y);
  else{x.translate(L.x-camX,0);x.scale(-1,1);
    x.drawImage(im,-f.pivot.x,L.y-f.pivot.y);}
  x.restore();
  if($('lutaCaixas').checked){const h=hurtMundo(L);
    x.strokeStyle='#40c4ff';x.strokeRect(h.x-camX,h.y,h.w,h.h);
    if(f.hit){const hb=caixaMundo(L,f.hit);
      x.strokeStyle='#ff5252';x.strokeRect(hb.x-camX,hb.y,hb.w,hb.h);}}}
function barraVida(x,px,py,w,vida,max,dir,nome){x.fillStyle='rgba(0,0,0,.65)';
  x.fillRect(px-2,py-2,w+4,13);const frac=Math.max(0,vida/max);
  x.fillStyle=frac>0.35?'#ffd400':'#ff5252';
  const bw=Math.round(w*frac);
  x.fillRect(dir>0?px:px+w-bw,py,bw,9);
  x.fillStyle='#fff';x.font='bold 8px monospace';
  x.textAlign=dir>0?'left':'right';x.fillText(nome.toUpperCase(),dir>0?px:px+w,py+22);}
function desenharLuta(){const c=$('lutaCanvas'),x=c.getContext('2d');
  x.imageSmoothingEnabled=false;x.fillStyle='#000';x.fillRect(0,0,320,224);
  const cen=S.cenario;
  if(cen.img)x.drawImage(cen.img,cen.offX+luta.camX,cen.offY,320,224,0,0,320,224);
  desenharLutador(x,luta.p2,luta.camX,true);
  desenharLutador(x,luta.p1,luta.camX,false);
  luta.projeteis.forEach(pr=>{const f=framePorId(pr.anim.frames[pr.frame].frame);
    if(!f||!imgCache[f.src]){if(f)imgDe(f.src);return;}
    x.save();if(pr.dir<0){x.translate(pr.x-luta.camX,0);x.scale(-1,1);
      x.drawImage(imgCache[f.src],-f.pivot.x,pr.y-f.pivot.y);}
    else x.drawImage(imgCache[f.src],pr.x-luta.camX-f.pivot.x,pr.y-f.pivot.y);
    x.restore();});
  desenharNevoa(x);
  const max=S.props.vida||100;
  barraVida(x,10,10,132,luta.p1.vida,max,1,S.charName);
  barraVida(x,178,10,132,luta.p2.vida,max,-1,S.charName+' P2');
  x.fillStyle='#fff';x.font='bold 11px monospace';x.textAlign='center';
  x.fillText('VS',160,20);
  if(luta.fim){x.font='bold 30px monospace';x.fillStyle='#ffd400';
    x.strokeStyle='#000';x.lineWidth=4;x.strokeText('K.O.!',160,110);
    x.fillText('K.O.!',160,110);
    x.font='bold 10px monospace';x.fillStyle='#fff';
    x.fillText('aperte R pra lutar de novo',160,128);}}
let lutaRAF=null,lutaAcum=0,lutaUltimo=0;
function loopLuta(ts){if(!luta||$('modalLuta').classList.contains('oculto')){lutaRAF=null;return;}
  if(!lutaUltimo)lutaUltimo=ts;lutaAcum+=ts-lutaUltimo;lutaUltimo=ts;
  while(lutaAcum>=1000/60){passoLuta();lutaAcum-=1000/60;}
  lutaRAF=requestAnimationFrame(loopLuta);}
function abrirLutaJogavel(demo){$('modalLuta').classList.remove('oculto');
  iniciarLuta();luta.demo=!!demo;
  if(demo){luta.p1.x=118;luta.p2.x=196;}
  lutaUltimo=0;lutaAcum=0;
  if(!lutaRAF)lutaRAF=requestAnimationFrame(loopLuta);
  setTimeout(()=>$('lutaCanvas').focus(),50);}
function fecharLuta(){$('modalLuta').classList.add('oculto');luta=null;}
/* roteiro automatico so pra previa/screenshot (demo=1) */
function roteiroDemo(){const t=luta.tempo,p1=luta.p1;
  luta.teclas={};
  if(t<22)luta.teclas.direita=true;
  if(t===28)tentarGolpe(p1,102);
  if(t===62)tentarGolpe(p1,105);
  if(t===96)especial(p1);
  if(t>150&&t<180)luta.teclas.direita=true;
  if(t===190)tentarGolpe(p1,101);}
document.addEventListener('keydown',e=>{
  if(!luta||$('modalLuta').classList.contains('oculto'))return;
  const k=e.key.toLowerCase();
  const mapa={arrowleft:'esquerda',arrowright:'direita',arrowup:'cima',arrowdown:'baixo'};
  if(mapa[k]||['a','s','d','f','g','r',' '].includes(k))e.preventDefault();
  if(mapa[k]){const dir=mapa[k];
    if(!luta.teclas[dir]){const agora=luta.tempo;
      if((dir==='esquerda'||dir==='direita')&&agora-(luta.ultimoToque[dir]||-99)<16)
        luta.p1.dashAte=agora+20;
      luta.ultimoToque[dir]=agora;
      luta.histDir.push({dir:dir==='esquerda'?(luta.p1.dir>0?'tras':'frente'):
        dir==='direita'?(luta.p1.dir>0?'frente':'tras'):dir,t:agora});
      luta.histDir=luta.histDir.filter(h=>agora-h.t<50);}
    luta.teclas[dir]=true;return;}
  if(e.repeat)return;
  const p1=luta.p1,agachado=luta.teclas.baixo&&p1.noChao;
  if(k==='r'){const demo=luta.demo;iniciarLuta();luta.demo=demo;return;}
  if(k==='g'){especial(p1);return;}
  if(k==='a'||k==='s'){ /* soco: meia-lua antes? */
    const h=luta.histDir.map(x=>x.dir).join(',');
    if(p1.noChao&&/(baixo,frente|baixo,tras,frente|frente)$/.test(h)&&h.includes('baixo'))
      {especial(p1);luta.histDir=[];return;}
    tentarGolpe(p1,!p1.noChao?301:agachado?201:(k==='a'?101:102));}
  if(k==='d')tentarGolpe(p1,!p1.noChao?304:agachado?204:104);
  if(k==='f')tentarGolpe(p1,!p1.noChao?304:agachado?205:105);});
document.addEventListener('keyup',e=>{if(!luta)return;
  const mapa={arrowleft:'esquerda',arrowright:'direita',arrowup:'cima',arrowdown:'baixo'};
  const dir=mapa[e.key.toLowerCase()];if(dir)luta.teclas[dir]=false;});
$('lutaFechar').onclick=fecharLuta;
$('lutaReiniciar').onclick=()=>{const demo=luta&&luta.demo;iniciarLuta();luta.demo=demo;};
abrirLuta=function(){abrirLutaJogavel(new URLSearchParams(location.search).get('demo')==='1');};

/* ---------- utilidades binarias (zip store + wav) ---------- */
const CRC_TABELA=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;
  for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(bytes){let c=0xFFFFFFFF;
  for(let i=0;i<bytes.length;i++)c=CRC_TABELA[(c^bytes[i])&0xFF]^(c>>>8);
  return (c^0xFFFFFFFF)>>>0;}
function zipStore(arquivos){ /* [{nome, dados:Uint8Array}] sem compressao */
  const enc=new TextEncoder();let total=0;const partes=[],central=[];
  arquivos.forEach(a=>{const nome=enc.encode(a.nome),crc=crc32(a.dados);
    const cab=new DataView(new ArrayBuffer(30));
    cab.setUint32(0,0x04034b50,true);cab.setUint16(4,20,true);
    cab.setUint16(8,0,true);cab.setUint32(14,crc,true);
    cab.setUint32(18,a.dados.length,true);cab.setUint32(22,a.dados.length,true);
    cab.setUint16(26,nome.length,true);
    partes.push(new Uint8Array(cab.buffer),nome,a.dados);
    const cen=new DataView(new ArrayBuffer(46));
    cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);
    cen.setUint32(16,crc,true);cen.setUint32(20,a.dados.length,true);
    cen.setUint32(24,a.dados.length,true);cen.setUint16(28,nome.length,true);
    cen.setUint32(42,total,true);
    central.push(new Uint8Array(cen.buffer),nome);
    total+=30+nome.length+a.dados.length;});
  const fim=new DataView(new ArrayBuffer(22));
  fim.setUint32(0,0x06054b50,true);fim.setUint16(8,arquivos.length,true);
  fim.setUint16(10,arquivos.length,true);
  fim.setUint32(12,central.reduce((s,p)=>s+p.length,0),true);
  fim.setUint32(16,total,true);
  return new Blob([...partes,...central,new Uint8Array(fim.buffer)],
    {type:'application/zip'});}
function dataUrlParaBytes(src){const b64=src.split(',')[1]||'';
  const bin=atob(b64),out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out;}
function bytesParaDataUrl(bytes,tipo){let bin='';
  for(let i=0;i<bytes.length;i+=8192)
    bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
  return 'data:'+tipo+';base64,'+btoa(bin);}
function wavDeBuffer(buf){ /* AudioBuffer -> WAV 16-bit mono 22050 (amostra p/ XGM) */
  const taxa=22050,canal=buf.getChannelData(0);
  const passo=buf.sampleRate/taxa,n=Math.floor(canal.length/passo);
  const out=new DataView(new ArrayBuffer(44+n*2));
  const txt=(o,s)=>{for(let i=0;i<s.length;i++)out.setUint8(o+i,s.charCodeAt(i));};
  txt(0,'RIFF');out.setUint32(4,36+n*2,true);txt(8,'WAVEfmt ');
  out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
  out.setUint32(24,taxa,true);out.setUint32(28,taxa*2,true);
  out.setUint16(32,2,true);out.setUint16(34,16,true);txt(36,'data');
  out.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,canal[Math.floor(i*passo)]));
    out.setInt16(44+i*2,v*32767,true);}
  return new Uint8Array(out.buffer);}

/* ---------- musica: importar, loop, volume ---------- */
let audioCtx=null;
function ctxAudio(){if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx;}
/* decode sem abrir dispositivo de audio (forma de onda, conversao) */
function decodificarAudio(bytes){const off=new OfflineAudioContext(1,22050,22050);
  return off.decodeAudioData(bytes.buffer.slice(0));}
async function bytesDaMusica(){if(!S.musica||!S.musica.src)return new Uint8Array(0);
  if(S.musica.src.startsWith('data:'))return dataUrlParaBytes(S.musica.src);
  const r=await fetch(S.musica.src);return new Uint8Array(await r.arrayBuffer());}
function musicaPadrao(){return window.EXEMPLO_MUSICA?{...window.EXEMPLO_MUSICA}:null;}
async function desenharOnda(){const c=$('musOnda'),x=c.getContext('2d');
  x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--inset')||'#171129';
  x.fillRect(0,0,c.width,c.height);
  if(!S.musica||!S.musica.src)return;
  if(S.musica.onda){const acc=getComputedStyle(document.documentElement)
      .getPropertyValue('--acc').trim()||'#ffb300';x.fillStyle=acc;
    S.musica.onda.forEach((pico,i)=>{const px=i/S.musica.onda.length*c.width;
      const h=Math.max(2,pico*c.height);x.fillRect(px,(c.height-h)/2,2,h);});
    const dur=S.musica.loopFim||65.45;x.fillStyle='#69f0ae';
    [S.musica.loopInicio,S.musica.loopFim].forEach(t=>{
      if(t!=null)x.fillRect(t/dur*c.width-1,0,2,c.height);});
    $('musInfo').textContent=`${S.musica.nome} — loop `+
      `${(+S.musica.loopInicio||0).toFixed(2)}s → ${(+S.musica.loopFim||dur).toFixed(2)}s`;
    return;}
  try{const buf=await decodificarAudio(await bytesDaMusica());
    const canal=buf.getChannelData(0),acc=getComputedStyle(document.documentElement)
      .getPropertyValue('--acc').trim()||'#ffb300';
    x.fillStyle=acc;
    for(let px=0;px<c.width;px++){const ini=Math.floor(px/c.width*canal.length);
      const fim=Math.floor((px+1)/c.width*canal.length);let pico=0;
      for(let i=ini;i<fim;i+=Math.max(1,(fim-ini)>>6))pico=Math.max(pico,Math.abs(canal[i]));
      const h=Math.max(2,pico*c.height);x.fillRect(px,(c.height-h)/2,1,h);}
    const dur=buf.duration;
    x.fillStyle='#69f0ae';
    [S.musica.loopInicio,S.musica.loopFim].forEach(t=>{
      if(t!=null)x.fillRect(t/dur*c.width-1,0,2,c.height);});
    $('musInfo').textContent=`${S.musica.nome} — ${dur.toFixed(1)}s · loop `+
      `${(+S.musica.loopInicio||0).toFixed(2)}s → ${(+S.musica.loopFim||dur).toFixed(2)}s`;
  }catch(e){$('musInfo').textContent=S.musica.nome;}}
function aplicarMusicaUI(){if(!S.musica)S.musica=musicaPadrao();
  if(!S.musica)return;
  if(!S.musica.src&&window.EXEMPLO_MUSICA&&S.musica.nome===window.EXEMPLO_MUSICA.nome)
    S.musica.src=window.EXEMPLO_MUSICA.src;
  $('musNome').value=S.musica.nome||'';
  $('musLoopIni').value=S.musica.loopInicio??0;
  $('musLoopFim').value=S.musica.loopFim??'';
  $('musVolume').value=S.musica.volume??80;
  $('musVolVal').textContent=($('musVolume').value)+'%';
  $('musPlayer').volume=($('musVolume').value)/100;
  /* audio grande so carrega ao abrir a aba Musica (abertura leve) */
  if(!$('secMus').classList.contains('oculto'))garantirMusicaCarregada();}
let musicaCarregada=false;
function garantirMusicaCarregada(){if(musicaCarregada||!S.musica)return;
  musicaCarregada=true;
  $('musPlayer').src=S.musica.src&&S.musica.src.startsWith('data:')
    ?URL.createObjectURL(new Blob([dataUrlParaBytes(S.musica.src)]))
    :(S.musica.src||'');
  desenharOnda();}
$('tabMus').addEventListener('click',()=>setTimeout(garantirMusicaCarregada,30));
ligarDrop('dropMus','fileMus',arq=>{const r=new FileReader();
  r.onload=()=>{musicaCarregada=false;S.musica={nome:arq.name.replace(/\.[^.]+$/,''),arquivo:arq.name,
    src:r.result,loopInicio:0,loopFim:null,volume:80};
    aplicarMusicaUI();salvar();
    $('musPlayer').onloadedmetadata=()=>{if(S.musica.loopFim==null){
      S.musica.loopFim=+$('musPlayer').duration.toFixed(2);aplicarMusicaUI();salvar();}};};
  r.readAsDataURL(arq);});
[['musNome','nome'],['musLoopIni','loopInicio','num'],['musLoopFim','loopFim','num'],
 ['musVolume','volume','num']].forEach(([id,campo,tipo])=>{
  $(id).oninput=e=>{if(!S.musica)return;
    S.musica[campo]=tipo==='num'?parseFloat(e.target.value)||0:e.target.value;
    $('musPlayer').volume=(S.musica.volume??80)/100;
    $('musVolVal').textContent=(S.musica.volume??80)+'%';salvar();if(musicaCarregada)desenharOnda();};});
$('musMarcaIni').onclick=()=>{S.musica.loopInicio=+$('musPlayer').currentTime.toFixed(2);
  aplicarMusicaUI();salvar();};
$('musMarcaFim').onclick=()=>{S.musica.loopFim=+$('musPlayer').currentTime.toFixed(2);
  aplicarMusicaUI();salvar();};
let musLoopTimer=null;
$('musTocarLoop').onclick=()=>{garantirMusicaCarregada();const p=$('musPlayer');
  p.currentTime=S.musica.loopInicio||0;p.play();
  clearInterval(musLoopTimer);
  musLoopTimer=setInterval(()=>{const fim=S.musica.loopFim||p.duration;
    if(fim&&p.currentTime>=fim)p.currentTime=S.musica.loopInicio||0;},120);};
$('musParar').onclick=()=>{$('musPlayer').pause();clearInterval(musLoopTimer);};
$('musExemplo').onclick=()=>{musicaCarregada=false;S.musica=musicaPadrao();aplicarMusicaUI();salvar();};
$('musExportar').onclick=async()=>{if(!S.musica||!S.musica.src)return alert('Sem música.');
  baixar(S.musica.arquivo||(slug(S.musica.nome)+'.mp3'),
    URL.createObjectURL(new Blob([await bytesDaMusica()])));
  setTimeout(()=>baixarTexto(slug(S.musica.nome)+'_musica.json',JSON.stringify(
    {format:'dragonpunch-musica/1',nome:S.musica.nome,arquivo:S.musica.arquivo,
     loopInicio:S.musica.loopInicio,loopFim:S.musica.loopFim,volume:S.musica.volume,
     nota:'Mega Drive toca musica via driver XGM (tracker FM/PSG). Converter esta faixa pra XGM (Furnace/DefleMask) e o proximo passo; loop/volume ja vao marcados aqui.'},
    null,2)),300);};

/* ---------- tracker leve FM/PSG ---------- */
const NOTAS_NOMES=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
let canalTracker='fm';
function trackerPadrao(){const vazio=()=>Array.from({length:32},()=>Array(12).fill(0));
  const t={bpm:132,fm:vazio(),psg:vazio(),bat:vazio()};
  /* riff sombrio de exemplo em Mi frigio (passo, nota) */
  [[0,4],[2,4],[4,5],[6,4],[8,2],[10,4],[12,7],[14,5],
   [16,4],[18,4],[20,5],[22,4],[24,9],[26,7],[28,5],[30,4]
  ].forEach(([p,n])=>t.fm[p][n]=1);
  [0,8,16,24].forEach(p=>t.psg[p][4]=1);
  [4,12,20,28].forEach(p=>t.psg[p][2]=1);
  for(let p=0;p<32;p+=2)t.bat[p][11]=1;
  [4,12,20,28].forEach(p=>t.bat[p][0]=1);
  return t;}
function desenharTracker(passoAtual=-1){const c=$('trackerCanvas'),x=c.getContext('2d');
  if(!S.tracker)S.tracker=trackerPadrao();
  const cw=c.width/32,ch=c.height/12,estilo=getComputedStyle(document.documentElement);
  x.fillStyle=estilo.getPropertyValue('--inset').trim()||'#171129';
  x.fillRect(0,0,c.width,c.height);
  const cores={fm:estilo.getPropertyValue('--acc').trim()||'#ffb300',
    psg:'#40c4ff',bat:'#ff5252'};
  for(let p=0;p<32;p++)for(let n=0;n<12;n++){
    const y=(11-n)*ch;
    x.strokeStyle='rgba(255,255,255,.08)';x.strokeRect(p*cw,y,cw,ch);
    if(p%4===0){x.fillStyle='rgba(255,255,255,.05)';x.fillRect(p*cw,0,cw,c.height);}
    ['psg','bat','fm'].forEach(canal=>{if(S.tracker[canal][p][n]){
      x.fillStyle=cores[canal];
      x.globalAlpha=canal===canalTracker?1:0.45;
      x.fillRect(p*cw+2,y+2,cw-4,ch-4);x.globalAlpha=1;}});}
  if(passoAtual>=0){x.fillStyle='rgba(255,255,255,.18)';
    x.fillRect(passoAtual*cw,0,cw,c.height);}
  x.fillStyle='rgba(255,255,255,.55)';x.font='9px monospace';
  NOTAS_NOMES.forEach((nome,n)=>x.fillText(nome,2,(11-n)*ch+10));}
document.querySelectorAll('.canalTracker').forEach(b=>b.onclick=()=>{
  canalTracker=b.dataset.canal;
  document.querySelectorAll('.canalTracker').forEach(x=>
    x.classList.toggle('ativo',x===b));desenharTracker();});
$('trackerCanvas').addEventListener('pointerdown',e=>{
  if(!S.tracker)S.tracker=trackerPadrao();
  const r=e.target.getBoundingClientRect();
  const p=Math.floor((e.clientX-r.left)/r.width*32);
  const n=11-Math.floor((e.clientY-r.top)/r.height*12);
  if(p<0||p>31||n<0||n>11)return;
  S.tracker[canalTracker][p][n]=S.tracker[canalTracker][p][n]?0:1;
  desenharTracker();salvar();
  if(S.tracker[canalTracker][p][n])tocarNotaTracker(canalTracker,n,ctxAudio(),0,0.22);});
$('trackerBpm').oninput=e=>{if(S.tracker)S.tracker.bpm=parseInt(e.target.value)||132;salvar();};
$('trackerLimpar').onclick=()=>{S.tracker[canalTracker]=
  Array.from({length:32},()=>Array(12).fill(0));desenharTracker();salvar();};
function freqNota(n,oitava){return 440*Math.pow(2,(n-9)/12+(oitava-4));}
function tocarNotaTracker(canal,n,ctx,quando,dur,destino){
  const saida=destino||ctx.destination,t=ctx.currentTime+quando;
  const g=ctx.createGain();g.connect(saida);
  if(canal==='bat'){const len=ctx.sampleRate*(n<6?0.16:0.05);
    const buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
    const fonte=ctx.createBufferSource();fonte.buffer=buf;
    const filtro=ctx.createBiquadFilter();
    filtro.type=n<6?'lowpass':'highpass';filtro.frequency.value=n<6?180:6000;
    g.gain.setValueAtTime(n<6?0.9:0.35,t);
    fonte.connect(filtro);filtro.connect(g);fonte.start(t);return;}
  const osc=ctx.createOscillator(),f=freqNota(n,canal==='fm'?5:3);
  osc.frequency.value=f;
  if(canal==='fm'){osc.type='sine';
    const mod=ctx.createOscillator(),mg=ctx.createGain();
    mod.frequency.value=f*2;mg.gain.setValueAtTime(f*1.8,t);
    mg.gain.exponentialRampToValueAtTime(f*0.2,t+dur);
    mod.connect(mg);mg.connect(osc.frequency);mod.start(t);mod.stop(t+dur+0.05);
    g.gain.setValueAtTime(0.32,t);}
  else{osc.type='square';g.gain.setValueAtTime(0.16,t);}
  g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  osc.connect(g);osc.start(t);osc.stop(t+dur+0.05);}
let trackerTimer=null;
$('trackerTocar').onclick=()=>{if(trackerTimer){clearInterval(trackerTimer);
    trackerTimer=null;$('trackerTocar').textContent='▶ Tocar tracker';
    desenharTracker();return;}
  const ctx=ctxAudio();let passo=0;
  $('trackerTocar').textContent='⏸ Parar tracker';
  const durPasso=60/(S.tracker.bpm||132)/2; /* colcheias */
  const toca=()=>{['fm','psg','bat'].forEach(canal=>{
      for(let n=0;n<12;n++)if(S.tracker[canal][passo][n])
        tocarNotaTracker(canal,n,ctx,0,durPasso*0.95);});
    desenharTracker(passo);passo=(passo+1)%32;};
  toca();trackerTimer=setInterval(toca,durPasso*1000);};
$('trackerWav').onclick=async()=>{const bpm=S.tracker.bpm||132;
  const durPasso=60/bpm/2,durTotal=durPasso*32+0.3;
  const off=new OfflineAudioContext(1,Math.ceil(22050*durTotal),22050);
  for(let p=0;p<32;p++)['fm','psg','bat'].forEach(canal=>{
    for(let n=0;n<12;n++)if(S.tracker[canal][p][n])
      tocarNotaTracker(canal,n,off,p*durPasso,durPasso*0.95,off.destination);});
  const buf=await off.startRendering();
  baixar('tracker_dragonpunch.wav',
    bytesParaDataUrl(wavDeBuffer(buf),'audio/wav'));};
$('trackerNotas').onclick=()=>{const bpm=S.tracker.bpm||132;
  baixarTexto('tracker_dragonpunch.json',JSON.stringify(
    {format:'dragonpunch-tracker/1',bpm,passos:32,notas:NOTAS_NOMES,
     canais:{fm:S.tracker.fm,psg:S.tracker.psg,bat:S.tracker.bat},
     nota:'Notas do tracker leve. Pra virar musica XGM no Mega Drive: transcrever no Furnace/DefleMask (YM2612+SN76489) e exportar XGM pro SGDK.'},null,2));
  let h=`/* Tracker DragonPunch — ${bpm} BPM, 32 passos (colcheias), 12 notas/oitava.\n`+
    '   1 = nota ligada no passo. Base pra transcrever pra XGM (Furnace). */\n';
  ['fm','psg','bat'].forEach(canal=>{
    h+=`static const u8 tracker_${canal}[32][12] = {\n`;
    S.tracker[canal].forEach(linha=>h+='  {'+linha.join(',')+'},\n');
    h+='};\n';});
  setTimeout(()=>baixarTexto('tracker_dragonpunch.h',h),300);};

/* ---------- efeitos sonoros: sintese, importar, associar ---------- */
const SINTESES={
  soco:{nome:'Soco (whoosh)',estado:101,dur:0.18},
  chute:{nome:'Chute (whoosh grave)',estado:104,dur:0.24},
  impacto:{nome:'Impacto',estado:501,dur:0.28},
  defesa:{nome:'Defesa (tick)',estado:107,dur:0.10},
  charge:{nome:'Charge do especial',estado:700,dur:0.55},
  especial:{nome:'Especial (disparo)',estado:701,dur:0.45},
  pulo:{nome:'Pulo',estado:300,dur:0.20},
  ko:{nome:'K.O.',estado:610,dur:0.80}};
async function sintetizarEfeito(tipo){const cfg=SINTESES[tipo];
  const off=new OfflineAudioContext(1,Math.ceil(22050*cfg.dur),22050);
  const t0=0.01,g=off.createGain();g.connect(off.destination);
  const ruido=(fIni,fFim,vol,tipoFiltro='bandpass')=>{
    const len=off.length,buf=off.createBuffer(1,len,22050),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    const fonte=off.createBufferSource();fonte.buffer=buf;
    const filtro=off.createBiquadFilter();filtro.type=tipoFiltro;filtro.Q.value=1.2;
    filtro.frequency.setValueAtTime(fIni,t0);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(40,fFim),t0+cfg.dur*0.9);
    const ng=off.createGain();ng.gain.setValueAtTime(0,t0);
    ng.gain.linearRampToValueAtTime(vol,t0+cfg.dur*0.3);
    ng.gain.exponentialRampToValueAtTime(0.001,t0+cfg.dur);
    fonte.connect(filtro);filtro.connect(ng);ng.connect(g);fonte.start(t0);};
  const tom=(fIni,fFim,vol,forma='sine',atraso=0,dur=cfg.dur)=>{
    const osc=off.createOscillator();osc.type=forma;
    osc.frequency.setValueAtTime(fIni,t0+atraso);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30,fFim),t0+atraso+dur);
    const og=off.createGain();og.gain.setValueAtTime(vol,t0+atraso);
    og.gain.exponentialRampToValueAtTime(0.001,t0+atraso+dur);
    osc.connect(og);og.connect(g);osc.start(t0+atraso);osc.stop(t0+atraso+dur+0.05);};
  if(tipo==='soco')ruido(900,2400,0.8);
  else if(tipo==='chute')ruido(500,1500,0.9);
  else if(tipo==='impacto'){tom(160,45,1.0);ruido(1200,200,0.7,'lowpass');}
  else if(tipo==='defesa'){tom(2200,1800,0.35,'square',0,0.06);ruido(4000,3000,0.25,'highpass');}
  else if(tipo==='charge'){tom(220,1320,0.5,'sawtooth');tom(440,2640,0.22,'square');}
  else if(tipo==='especial'){tom(1400,180,0.7,'sawtooth');ruido(2600,300,0.8);}
  else if(tipo==='pulo')tom(300,700,0.4,'sine');
  else if(tipo==='ko'){tom(392,392,0.6,'square',0,0.18);tom(523,523,0.6,'square',0.18,0.18);
    tom(784,784,0.7,'square',0.36,0.4);tom(120,40,0.9,'sine',0,0.5);}
  const buf=await off.startRendering();
  return bytesParaDataUrl(wavDeBuffer(buf),'audio/wav');}
async function efeitosExemplo(){const lista=[];
  for(const tipo of Object.keys(SINTESES))
    lista.push({id:'ex_'+tipo,nome:SINTESES[tipo].nome,estado:SINTESES[tipo].estado,
      volume:85,src:await sintetizarEfeito(tipo)});
  return lista;}
function renderEfeitos(){$('sfxCount').textContent=
    `— ${(S.efeitos||[]).length} efeito(s)`;
  const lista=$('sfxLista');lista.innerHTML='';
  (S.efeitos||[]).forEach((e,i)=>{const div=document.createElement('div');
    div.className='animItem';
    const opcoes=CHECKLIST.map(c=>
      `<option value="${c.state}" ${c.state===e.estado?'selected':''}>${c.label} (${c.state})</option>`).join('');
    div.innerHTML=`<div class="linha"><strong style="flex:1">${e.nome}</strong>
      <button data-ouvir="${i}">▶ Ouvir</button>
      <button data-excluir="${i}">🗑</button></div>
      <label>Toca no estado</label>
      <select data-estado="${i}">${opcoes}</select>
      <label>Volume ${e.volume??85}%</label>
      <input type="range" min="0" max="100" value="${e.volume??85}" data-volume="${i}">`;
    lista.appendChild(div);});
  lista.querySelectorAll('[data-ouvir]').forEach(b=>b.onclick=()=>{
    const e=S.efeitos[+b.dataset.ouvir];if(!e.src)return;
    const a=new Audio(e.src);a.volume=(e.volume??85)/100;a.play();});
  lista.querySelectorAll('[data-excluir]').forEach(b=>b.onclick=()=>{
    S.efeitos.splice(+b.dataset.excluir,1);renderEfeitos();salvar();});
  lista.querySelectorAll('[data-estado]').forEach(sel=>sel.onchange=()=>{
    S.efeitos[+sel.dataset.estado].estado=parseInt(sel.value);salvar();});
  lista.querySelectorAll('[data-volume]').forEach(r=>r.oninput=()=>{
    S.efeitos[+r.dataset.volume].volume=parseInt(r.value);salvar();});}
document.querySelectorAll('[data-sintese]').forEach(b=>b.onclick=async()=>{
  const tipo=b.dataset.sintese;
  S.efeitos.push({id:'sfx_'+Date.now(),nome:SINTESES[tipo].nome,
    estado:SINTESES[tipo].estado,volume:85,src:await sintetizarEfeito(tipo)});
  renderEfeitos();salvar();});
ligarDrop('dropSfx','fileSfx',arq=>{const r=new FileReader();
  r.onload=()=>{S.efeitos.push({id:'sfx_'+Date.now(),
    nome:arq.name.replace(/\.[^.]+$/,''),estado:501,volume:85,src:r.result});
    renderEfeitos();salvar();};
  r.readAsDataURL(arq);});
$('sfxExemplos').onclick=async()=>{S.efeitos=await efeitosExemplo();
  renderEfeitos();salvar();};
$('sfxExportar').onclick=async()=>{if(!S.efeitos.length)return alert('Sem efeitos.');
  const arquivos=[];
  for(const e of S.efeitos){if(!e.src)continue;
    arquivos.push({nome:slug(e.nome)+'_estado'+e.estado+'.wav',
      dados:await efeitoParaWavBytes(e)});}
  arquivos.push({nome:'efeitos.json',dados:new TextEncoder().encode(JSON.stringify(
    {format:'dragonpunch-efeitos/1',efeitos:S.efeitos.map(e=>
      ({nome:e.nome,estado:e.estado,volume:e.volume}))},null,2))});
  baixar('efeitos_dragonpunch.zip',
    URL.createObjectURL(zipStore(arquivos)));};
/* converte qualquer audio importado pra WAV mono 22050 (formato do XGM) */
async function efeitoParaWavBytes(e){
  if(e.src.startsWith('data:audio/wav')||e.src.startsWith('data:audio/x-wav'))
    return dataUrlParaBytes(e.src);
  const buf=await decodificarAudio(dataUrlParaBytes(e.src));
  return wavDeBuffer(buf);}
window.aplicarAudioProjeto=function(){
  if(!S.tracker)S.tracker=trackerPadrao();
  $('trackerBpm').value=S.tracker.bpm||132;
  aplicarMusicaUI();desenharTracker();renderEfeitos();
  if(!S.efeitos||!S.efeitos.length)
    efeitosExemplo().then(lista=>{if(!S.efeitos.length){S.efeitos=lista;
      renderEfeitos();salvar();}});
  else if(S.efeitos.some(e=>!e.src&&e.id.startsWith('ex_')))
    efeitosExemplo().then(lista=>{S.efeitos.forEach(e=>{
      if(!e.src){const ex=lista.find(x=>x.id===e.id);if(ex)e.src=ex.src;}});
      renderEfeitos();});};

/* audio do projeto carregado (exemplo se for a primeira vez) */
aplicarAudioProjeto();

/* ---------- exportar ROM pra testes (projeto SGDK completo) ---------- */
function quantizarCanvas(canvas,maxCores){ /* paleta <=15 + transparente (indice 0) */
  const x=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const d=x.getImageData(0,0,w,h).data,freq=new Map();
  for(let p=0;p<d.length;p+=4){if(d[p+3]<128)continue;
    const k=[snap9(d[p]),snap9(d[p+1]),snap9(d[p+2])].join(',');
    freq.set(k,(freq.get(k)||0)+1);}
  const paleta=[[0,0,0],...[...freq.entries()].sort((a,b)=>b[1]-a[1])
    .slice(0,maxCores).map(([k])=>k.split(',').map(Number))];
  const indices=new Uint8Array(w*h),cache=new Map();
  for(let i=0,p=0;p<d.length;p+=4,i++){
    if(d[p+3]<128){indices[i]=0;continue;}
    const cor=[snap9(d[p]),snap9(d[p+1]),snap9(d[p+2])],k=cor.join(',');
    if(!cache.has(k)){let melhor=1,dist=1e12;
      for(let j=1;j<paleta.length;j++){const dd=(cor[0]-paleta[j][0])**2+
        (cor[1]-paleta[j][1])**2+(cor[2]-paleta[j][2])**2;
        if(dd<dist){dist=dd;melhor=j;}}
      cache.set(k,melhor);}
    indices[i]=cache.get(k);}
  return{w,h,paleta,indices};}
async function pngIndexado(q){ /* PNG cor indexada (tipo 3) pro rescomp */
  const chunk=(tipo,dados)=>{const out=new Uint8Array(12+dados.length);
    const dv=new DataView(out.buffer);dv.setUint32(0,dados.length);
    for(let i=0;i<4;i++)out[4+i]=tipo.charCodeAt(i);
    out.set(dados,8);dv.setUint32(8+dados.length,crc32(out.subarray(4,8+dados.length)));
    return out;};
  const ihdr=new DataView(new ArrayBuffer(13));
  ihdr.setUint32(0,q.w);ihdr.setUint32(4,q.h);
  ihdr.setUint8(8,8);ihdr.setUint8(9,3);
  const plte=new Uint8Array(q.paleta.length*3);
  q.paleta.forEach((c,i)=>plte.set(c,i*3));
  const trns=new Uint8Array(q.paleta.length);trns.fill(255);trns[0]=0;
  const cru=new Uint8Array((q.w+1)*q.h);
  for(let y=0;y<q.h;y++)cru.set(q.indices.subarray(y*q.w,(y+1)*q.w),y*(q.w+1)+1);
  const fluxo=new CompressionStream('deflate');
  const idat=new Uint8Array(await new Response(
    new Blob([cru]).stream().pipeThrough(fluxo)).arrayBuffer());
  const assinatura=new Uint8Array([137,80,78,71,13,10,26,10]);
  const partes=[assinatura,chunk('IHDR',new Uint8Array(ihdr.buffer)),
    chunk('PLTE',plte),chunk('tRNS',trns),chunk('IDAT',idat),
    chunk('IEND',new Uint8Array(0))];
  const total=partes.reduce((s,p)=>s+p.length,0),out=new Uint8Array(total);
  let pos=0;partes.forEach(p=>{out.set(p,pos);pos+=p.length;});
  return out;}
async function tiraRom(a){ /* tira com canvas multiplo de 8 + dados dos frames */
  const frames=a.frames.map(x=>framePorId(x.frame)).filter(Boolean);
  if(!frames.length)return null;
  const w0=Math.max(...frames.map(f=>f.w)),h0=Math.max(...frames.map(f=>f.h));
  const w=Math.ceil(w0/8)*8,h=Math.ceil(h0/8)*8;
  const c=document.createElement('canvas');c.width=w*frames.length;c.height=h;
  const x=c.getContext('2d');const dados=[];
  for(let i=0;i<frames.length;i++){const f=frames[i],im=await imgDe(f.src);
    const dx=Math.round(w/2)-f.pivot.x,dy=h-f.h;
    x.drawImage(im,i*w+dx,dy);
    const hurt=f.hurt||{x:Math.round(f.w*0.32),y:Math.round(f.h*0.13),
      w:Math.round(f.w*0.36),h:Math.round(f.h*0.82)};
    dados.push({dur:a.frames[i].dur||6,px:Math.round(w/2),py:dy+f.pivot.y,
      hurt:{x:hurt.x+dx,y:hurt.y+dy,w:hurt.w,h:hurt.h},
      hit:f.hit?{x:f.hit.x+dx,y:f.hit.y+dy,w:f.hit.w,h:f.hit.h}:null});}
  return{canvas:c,w,h,n:frames.length,dados};}
function codigoPersonagemH(nome,anims){let h=
`/* Gerado pelo DragonPunch v0.4 — dados do personagem ${S.charName}.
   Estados, delays (ticks 60fps), pivo nos pes, bbox e attackbox
   exatamente como editados no editor (fluxo OpenBOR). */
#ifndef _PERSONAGEM_H_
#define _PERSONAGEM_H_
#define ${nome.toUpperCase()}_VIDA ${S.props.vida}
#define ${nome.toUpperCase()}_VELOCIDADE ${S.props.velocidade}
#define ${nome.toUpperCase()}_FORCA ${S.props.forca}
/* especial "${S.props.especialNome}": ${S.props.especialComando} + ${S.props.especialBotao}${S.props.especialChao?' (so no chao)':''} */
typedef struct { u8 dur; s16 px, py;
  s16 hx, hy; u16 hw, hh;          /* bbox (hurtbox) */
  s16 ax, ay; u16 aw, ah; u8 temHit; /* attackbox */
} FrameDP;
typedef struct { u16 estado; const SpriteDefinition *spr;
  u8 nFrames; u8 loop; u8 dano; u16 largura, altura;
  const FrameDP *frames;
} AnimDP;
`;
  anims.forEach(({a,t})=>{h+=`\nstatic const FrameDP frames_${a.state}[] = {\n`;
    t.dados.forEach(d=>{h+=`  {${d.dur}, ${d.px}, ${d.py}, `+
      `${d.hurt.x}, ${d.hurt.y}, ${d.hurt.w}, ${d.hurt.h}, `+
      (d.hit?`${d.hit.x}, ${d.hit.y}, ${d.hit.w}, ${d.hit.h}, 1`:'0, 0, 0, 0, 0')+'},\n';});
    h+='};\n';});
  h+=`\nstatic const AnimDP animacoes[] = {\n`;
  anims.forEach(({a,t})=>{h+=`  {${a.state}, &spr_${nome}_${a.state}, ${t.n}, `+
    `${LOOP_EST.has(a.state)?1:0}, ${DANO[a.state]||0}, ${t.w}, ${t.h}, frames_${a.state}},\n`;});
  h+=`};\n#define N_ANIMACOES ${anims.length}\n#endif\n`;
  return h;}
function codigoMainC(nome,sfx){return `/* Gerado pelo DragonPunch v0.4 — ROM de teste do personagem ${S.charName}.
   FSM gerada a partir das animacoes/delays/caixas/props do editor.
   P1: direcional anda/pula/agacha (segurar pra tras defende),
   A soco fraco, B chute fraco, C soco forte, X chute forte,
   especial: meia-lua pra frente + A/C, ou botao Z. P2: espelho com IA simples.
   Compile com SGDK (Docker) — veja o LEIA-ME do pacote. */
#include <genesis.h>
#include "sprite.h"
#include "gfx.h"
${sfx.length?'#include "sound.h"\n':''}#include "personagem.h"

#define CHAO_Y 208
typedef struct {
    Sprite *spr; s16 x, y, vy, vx; s8 dir;
    const AnimDP *anim; u8 frame, tick, noChao, acertou, lancou;
    s16 vida; u16 iaProx; u8 iaAcao, guard;
} Lutador;
static Lutador p1, p2;
static Sprite *sprProjetil = NULL;
static s16 projX, projY; static s8 projDir; static Lutador *projDono;
static u8 projFrame, projTick;
static u16 tempo = 0;
${sfx.length?`typedef struct { u16 estado; u8 id; const u8 *amostra; u32 tamanho; } SfxDP;
static const SfxDP sfxs[] = {
${sfx.map((e,i)=>`    {${e.estado}, ${64+i}, sfx_${slug(e.nome)}, sizeof(sfx_${slug(e.nome)})},`).join('\n')}
};
static void tocarSfx(u16 estado) {
    u16 i; for (i = 0; i < ${sfx.length}; i++)
        if (sfxs[i].estado == estado) {
            XGM_startPlayPCM(sfxs[i].id, 1, SOUND_PCM_CH2); return; }
}`:'static void tocarSfx(u16 estado) { (void)estado; }'}

static const AnimDP *procurarAnim(u16 estado) {
    u16 i; for (i = 0; i < N_ANIMACOES; i++)
        if (animacoes[i].estado == estado) return &animacoes[i];
    return &animacoes[0];
}
static void trocarEstado(Lutador *L, u16 estado) {
    const AnimDP *a = procurarAnim(estado);
    /* v0.4.2: andando, a entrada chama trocarEstado(walk) todo frame;
       sem esta trava frame/tick zeravam e o lutador deslizava estatico
       no frame 1. Mesmo estado = no-op (pain/queda reiniciam). */
    if (L->anim == a && estado != 501 && estado != 550) return;
    L->anim = a; L->frame = 0; L->tick = 0;
    L->acertou = FALSE; L->lancou = FALSE;
    SPR_setFrame(L->spr, 0);
}
static u16 estadoAtual(Lutador *L) { return L->anim->estado; }
static bool ocupado(Lutador *L) {
    u16 e = estadoAtual(L);
    return e == 101 || e == 102 || e == 104 || e == 105 || e == 201 ||
           e == 204 || e == 205 || e == 301 || e == 304 || e == 700 ||
           e == 501 || e == 550 || e == 552 || e == 610;
}
static void caixaMundo(Lutador *L, s16 cx, s16 cy, u16 cw, u16 ch,
                       s16 *ox, s16 *oy) {
    const FrameDP *f = &L->anim->frames[L->frame];
    s16 dx = cx - f->px, dy = cy - f->py;
    *ox = (L->dir > 0) ? L->x + dx : L->x - dx - (s16)cw;
    *oy = L->y + dy;
}
static bool colide(s16 ax, s16 ay, u16 aw, u16 ah,
                   s16 bx, s16 by, u16 bw, u16 bh) {
    return ax < bx + (s16)bw && ax + (s16)aw > bx &&
           ay < by + (s16)bh && ay + (s16)ah > by;
}
static void aplicarDano(Lutador *atacante, Lutador *defensor, s16 dano, bool derruba) {
    if (defensor->guard && defensor->noChao && !derruba) {
        defensor->vida -= 1; defensor->x += atacante->dir * 4;
        tocarSfx(107);
    } else {
        defensor->vida -= dano;
        defensor->x += atacante->dir * (derruba ? 14 : 6);
        tocarSfx(501);
        if (defensor->vida <= 0 || derruba) {
            if (defensor->noChao) { defensor->vy = -5; defensor->noChao = FALSE; }
            trocarEstado(defensor, 550);
        } else trocarEstado(defensor, 501);
    }
    if (defensor->vida < 0) defensor->vida = 0;
}
static void tentarGolpe(Lutador *L, u16 estado) {
    if (ocupado(L)) return;
    trocarEstado(L, estado); tocarSfx(estado);
}
static void especial(Lutador *L) {
    ${S.props.especialChao?'if (!L->noChao) return;':''}
    tentarGolpe(L, 700);
}
static bool avancarAnim(Lutador *L) {
    if (++L->tick < L->anim->frames[L->frame].dur) return FALSE;
    L->tick = 0;
    if (L->frame < L->anim->nFrames - 1) {
        L->frame++; SPR_setFrame(L->spr, L->frame); return FALSE;
    }
    if (L->anim->loop) { L->frame = 0; SPR_setFrame(L->spr, 0); return FALSE; }
    return TRUE;
}
static void fisica(Lutador *L, Lutador *outro) {
    if (!L->noChao) {
        L->y += L->vy; L->x += L->vx;
        if (tempo % 2 == 0) L->vy += 1;
        if (L->y >= CHAO_Y) {
            L->y = CHAO_Y; L->vy = 0; L->vx = 0; L->noChao = TRUE;
            if (estadoAtual(L) == 550 && L->vida > 0) trocarEstado(L, 552);
            else if (L->vida > 0) trocarEstado(L, 100);
        }
    }
    if (L->x < 24) L->x = 24;
    if (L->x > ${S.cenario.cropW||320} - 24) L->x = ${S.cenario.cropW||320} - 24;
    if (L->noChao && outro->noChao && abs(L->x - outro->x) < 34)
        L->x = outro->x + (L->x >= outro->x ? 34 : -34);
    if (L->noChao && L->vida > 0 && estadoAtual(L) != 501 &&
        estadoAtual(L) != 550 && estadoAtual(L) != 552)
        L->dir = (outro->x >= L->x) ? 1 : -1;
}
static void checarGolpe(Lutador *atacante, Lutador *defensor) {
    const FrameDP *f = &atacante->anim->frames[atacante->frame];
    const FrameDP *fd = &defensor->anim->frames[defensor->frame];
    s16 ax, ay, bx, by;
    if (atacante->acertou || !f->temHit) return;
    caixaMundo(atacante, f->ax, f->ay, f->aw, f->ah, &ax, &ay);
    caixaMundo(defensor, fd->hx, fd->hy, fd->hw, fd->hh, &bx, &by);
    if (colide(ax, ay, f->aw, f->ah, bx, by, fd->hw, fd->hh)) {
        u16 e = estadoAtual(atacante);
        atacante->acertou = TRUE;
        aplicarDano(atacante, defensor,
            (s16)(atacante->anim->dano * ${nome.toUpperCase()}_FORCA / 10),
            e == 102 || e == 105 || e == 205);
    }
}
static void desenharLutador(Lutador *L, s16 camX) {
    const FrameDP *f = &L->anim->frames[L->frame];
    s16 sx = (L->dir > 0) ? L->x - camX - f->px
                          : L->x - camX - ((s16)L->anim->largura - f->px);
    SPR_setHFlip(L->spr, L->dir < 0);
    SPR_setPosition(L->spr, sx, L->y - f->py);
}
static void hud(void) {
    char linha[41]; u16 i, n1, n2;
    n1 = (u16)(p1.vida * 16 / ${nome.toUpperCase()}_VIDA);
    n2 = (u16)(p2.vida * 16 / ${nome.toUpperCase()}_VIDA);
    for (i = 0; i < 40; i++) linha[i] = ' ';
    linha[40] = 0;
    for (i = 0; i < n1 && i < 16; i++) linha[1 + i] = '#';
    for (i = 0; i < n2 && i < 16; i++) linha[38 - i] = '#';
    linha[19] = 'V'; linha[20] = 'S';
    VDP_drawText(linha, 0, 1);
    VDP_drawText("${S.charName.toUpperCase().slice(0,16)}", 1, 2);
    VDP_drawText("P2", 36, 2);
}
static void entradaP1(u16 joy, u16 joyAntes) {
    u16 apertou = joy & ~joyAntes;
    bool frente = (p1.dir > 0) ? (joy & BUTTON_RIGHT) : (joy & BUTTON_LEFT);
    bool tras = (p1.dir > 0) ? (joy & BUTTON_LEFT) : (joy & BUTTON_RIGHT);
    static u16 hist[8]; static u8 histN = 0; u16 i; bool meiaLua = FALSE;
    p1.guard = FALSE;
    if (apertou & (BUTTON_DOWN | BUTTON_LEFT | BUTTON_RIGHT)) {
        if (histN < 8) hist[histN++] = apertou;
        else { for (i = 1; i < 8; i++) hist[i-1] = hist[i]; hist[7] = apertou; }
    }
    for (i = 0; i + 1 < histN; i++)
        if ((hist[i] & BUTTON_DOWN) && (hist[i+1] & (p1.dir > 0 ? BUTTON_RIGHT : BUTTON_LEFT)))
            meiaLua = TRUE;
    if (p1.vida <= 0 || ocupado(&p1)) return;
    if (apertou & BUTTON_Z) { especial(&p1); return; }
    if ((apertou & (BUTTON_A | BUTTON_C)) && meiaLua && p1.noChao) {
        histN = 0; especial(&p1); return;
    }
    if (!p1.noChao) {
        if (apertou & (BUTTON_A | BUTTON_C)) tentarGolpe(&p1, 301);
        else if (apertou & (BUTTON_B | BUTTON_X)) tentarGolpe(&p1, 304);
        return;
    }
    if (joy & BUTTON_DOWN) {
        p1.guard = tras;
        if (apertou & BUTTON_A) tentarGolpe(&p1, 201);
        else if (apertou & BUTTON_B) tentarGolpe(&p1, 204);
        else if (apertou & BUTTON_X) tentarGolpe(&p1, 205);
        else trocarEstado(&p1, tras ? 207 : 200);
        return;
    }
    if (apertou & BUTTON_UP) {
        p1.vy = -9; p1.noChao = FALSE;
        p1.vx = (joy & BUTTON_RIGHT) ? 2 : (joy & BUTTON_LEFT) ? -2 : 0;
        trocarEstado(&p1, 300); tocarSfx(300); return;
    }
    if (apertou & BUTTON_A) { tentarGolpe(&p1, 101); return; }
    if (apertou & BUTTON_C) { tentarGolpe(&p1, 102); return; }
    if (apertou & BUTTON_B) { tentarGolpe(&p1, 104); return; }
    if (apertou & BUTTON_X) { tentarGolpe(&p1, 105); return; }
    if (frente || tras) {
        s16 vel = ${nome.toUpperCase()}_VELOCIDADE / 6; if (vel < 1) vel = 1;
        p1.x += frente ? p1.dir * vel : -p1.dir * vel;
        p1.guard = tras && estadoAtual(&p2) != 100;
        trocarEstado(&p1, frente ? 420 : 410);
    } else if (estadoAtual(&p1) != 100) trocarEstado(&p1, 100);
}
static void iaP2(void) {
    s16 dist = p1.x - p2.x, adist = abs(dist);
    p2.guard = FALSE;
    if (p2.vida <= 0 || ocupado(&p2)) return;
    if (sprProjetil && projDono == &p1 && adist < 130 && (random() % 2)) {
        p2.guard = TRUE; trocarEstado(&p2, 107); return;
    }
    if (tempo >= p2.iaProx) {
        u16 r = random() % 100;
        p2.iaProx = tempo + 18 + (random() % 30);
        if (adist > 64) p2.iaAcao = (r < 12) ? 6 : 1;
        else if (r < 55) p2.iaAcao = 2 + (random() % 3);
        else if (r < 70) p2.iaAcao = 5;
        else if (r < 82) p2.iaAcao = 7;
        else p2.iaAcao = 1;
    }
    if (p2.iaAcao == 1 && adist > 46) {
        p2.x += (dist > 0 ? 1 : -1) * (${nome.toUpperCase()}_VELOCIDADE / 6 + 1);
        trocarEstado(&p2, 420);
    } else if (p2.iaAcao == 7) {
        p2.x -= (dist > 0 ? 1 : -1) * (${nome.toUpperCase()}_VELOCIDADE / 6 + 1);
        trocarEstado(&p2, 410);
    } else if (p2.iaAcao == 5) { p2.guard = TRUE; trocarEstado(&p2, 107); }
    else if (p2.iaAcao == 2) { tentarGolpe(&p2, 101); p2.iaAcao = 0; }
    else if (p2.iaAcao == 3) { tentarGolpe(&p2, 104); p2.iaAcao = 0; }
    else if (p2.iaAcao == 4) { tentarGolpe(&p2, (random() % 2) ? 102 : 105); p2.iaAcao = 0; }
    else if (p2.iaAcao == 6 && adist > 90) { especial(&p2); p2.iaAcao = 0; }
    else if (p2.noChao && estadoAtual(&p2) != 100) trocarEstado(&p2, 100);
}
int main(bool hardReset) {
    u16 joyAntes = 0;
    (void)hardReset;
    VDP_setScreenWidth320();
    VDP_setScreenHeight224();
    JOY_init();
    JOY_setSupport(PORT_1, JOY_SUPPORT_6BTN);
    SPR_init();
${sfx.length?'    XGM_loadDriver(TRUE);\n':''}    VDP_drawImageEx(BG_B, &gfx_cenario,
        TILE_ATTR_FULL(PAL0, FALSE, FALSE, FALSE, TILE_USER_INDEX), 0, 0, TRUE, DMA);
    PAL_setPalette(PAL2, procurarAnim(100)->spr->palette->data, DMA);
    {   /* P2 espelho: mesma paleta com vermelho/azul trocados */
        u16 pal[16]; u16 i;
        for (i = 0; i < 16; i++) {
            u16 c = procurarAnim(100)->spr->palette->data[i];
            pal[i] = (c & 0x00E0) | ((c & 0x000E) << 8) | ((c & 0x0E00) >> 8);
        }
        PAL_setPalette(PAL3, pal, DMA);
    }
    PAL_setColor(31, 0x0EEE);
    VDP_setTextPalette(PAL1);
${sfx.length?`    { u16 i; for (i = 0; i < ${sfx.length}; i++)
        XGM_setPCM(sfxs[i].id, sfxs[i].amostra, sfxs[i].tamanho); }\n`:''}
    memset(&p1, 0, sizeof(p1)); memset(&p2, 0, sizeof(p2));
    p1.x = 90; p1.y = CHAO_Y; p1.dir = 1; p1.noChao = TRUE;
    p1.vida = ${nome.toUpperCase()}_VIDA;
    p2.x = 230; p2.y = CHAO_Y; p2.dir = -1; p2.noChao = TRUE;
    p2.vida = ${nome.toUpperCase()}_VIDA;
    p1.anim = procurarAnim(100); p2.anim = procurarAnim(100);
    p1.spr = SPR_addSprite(p1.anim->spr, 0, 0, TILE_ATTR(PAL2, TRUE, FALSE, FALSE));
    p2.spr = SPR_addSprite(p2.anim->spr, 0, 0, TILE_ATTR(PAL3, TRUE, FALSE, TRUE));
    hud();
    while (TRUE) {
        u16 joy = JOY_readJoypad(JOY_1);
        s16 camX;
        tempo++;
        entradaP1(joy, joyAntes); joyAntes = joy;
        iaP2();
        if (avancarAnim(&p1) && p1.noChao && p1.vida > 0) trocarEstado(&p1, 100);
        if (avancarAnim(&p2) && p2.noChao && p2.vida > 0) trocarEstado(&p2, 100);
        fisica(&p1, &p2); fisica(&p2, &p1);
        checarGolpe(&p1, &p2); checarGolpe(&p2, &p1);
        /* troca o sprite quando o estado muda de animacao */
        {   static const AnimDP *ult1 = NULL, *ult2 = NULL;
            if (ult1 != p1.anim) { ult1 = p1.anim;
                SPR_setDefinition(p1.spr, p1.anim->spr); SPR_setFrame(p1.spr, p1.frame); }
            if (ult2 != p2.anim) { ult2 = p2.anim;
                SPR_setDefinition(p2.spr, p2.anim->spr); SPR_setFrame(p2.spr, p2.frame); }
        }
        /* projetil do especial */
        {   Lutador *donos[2]; u16 i;
            donos[0] = &p1; donos[1] = &p2;
            for (i = 0; i < 2; i++) {
                Lutador *L = donos[i];
                if (estadoAtual(L) == 700 && !L->lancou && L->frame >= 1 &&
                    !sprProjetil) {
                    const AnimDP *pa = procurarAnim(701);
                    if (pa->estado == 701) {
                        L->lancou = TRUE; projDono = L; projDir = L->dir;
                        projX = L->x + L->dir * 34; projY = L->y - 72;
                        projFrame = 0; projTick = 0;
                        sprProjetil = SPR_addSprite(pa->spr, 0, 0,
                            TILE_ATTR(L == &p1 ? PAL2 : PAL3, TRUE, FALSE, projDir < 0));
                        tocarSfx(701);
                    }
                }
            }
        }
        camX = (p1.x + p2.x) / 2 - 160;
        if (camX < 0) camX = 0;
        if (camX > ${Math.max(0,(S.cenario.cropW||320)-320)}) camX = ${Math.max(0,(S.cenario.cropW||320)-320)};
        VDP_setHorizontalScroll(BG_B, -camX);
        if (sprProjetil) {
            const AnimDP *pa = procurarAnim(701);
            const FrameDP *pf = &pa->frames[projFrame];
            Lutador *alvo = (projDono == &p1) ? &p2 : &p1;
            const FrameDP *fd = &alvo->anim->frames[alvo->frame];
            s16 bx, by;
            projX += projDir * 3;
            if (++projTick >= pf->dur) { projTick = 0;
                projFrame = (projFrame + 1) % pa->nFrames;
                SPR_setFrame(sprProjetil, projFrame); }
            SPR_setPosition(sprProjetil,
                projDir > 0 ? projX - camX - pf->px
                            : projX - camX - ((s16)pa->largura - pf->px),
                projY - pf->py);
            caixaMundo(alvo, fd->hx, fd->hy, fd->hw, fd->hh, &bx, &by);
            if (colide(projX - 14, projY - 14, 28, 28, bx, by, fd->hw, fd->hh)) {
                aplicarDano(projDono, alvo, 13 * ${nome.toUpperCase()}_FORCA / 10, TRUE);
                SPR_releaseSprite(sprProjetil); sprProjetil = NULL;
            } else if (projX < -30 || projX > ${(S.cenario.cropW||320)+30}) {
                SPR_releaseSprite(sprProjetil); sprProjetil = NULL;
            }
        }
        desenharLutador(&p2, camX);
        desenharLutador(&p1, camX);
        if ((tempo & 7) == 0) hud();
        if (p1.vida <= 0 || p2.vida <= 0)
            VDP_drawText("K.O.!", 18, 12);
        SPR_update();
        SYS_doVBlankProcess();
    }
    return 0;
}
`;}
async function gerarPacoteRom(){ /* retorna {blob, arquivos:[nomes]} */
  if(!S.animations.length)throw new Error('Sem animações pra exportar.');
  const nome=slug(S.charName),enc=new TextEncoder(),arquivos=[];
  const add=(n,dados)=>arquivos.push({nome:n,
    dados:typeof dados==='string'?enc.encode(dados):dados});
  const anims=[];
  let spriteRes='# Gerado pelo DragonPunch v0.4\n';
  for(const a of S.animations){const t=await tiraRom(a);if(!t)continue;
    anims.push({a,t});
    add(`res/sprite/${nome}/${a.state}.png`,
      await pngIndexado(quantizarCanvas(t.canvas,15)));
    spriteRes+=`SPRITE spr_${nome}_${a.state} "sprite/${nome}/${a.state}.png" ${t.w/8} ${t.h/8} FAST 0\n`;}
  add('res/sprite.res',spriteRes);
  /* cenario */
  const cen=S.cenario;let gfxRes='# Gerado pelo DragonPunch v0.4\n';
  if(cen.img){const c=document.createElement('canvas');
    c.width=cen.cropW;c.height=224;
    c.getContext('2d').drawImage(cen.img,cen.offX,cen.offY,cen.cropW,224,0,0,cen.cropW,224);
    add('res/gfx/cenario.png',await pngIndexado(quantizarCanvas(c,15)));
    gfxRes+='IMAGE gfx_cenario "gfx/cenario.png" BEST\n';}
  add('res/gfx.res',gfxRes);
  /* efeitos sonoros -> XGM PCM de verdade */
  const sfx=(S.efeitos||[]).filter(e=>e.src);
  let soundRes='# Gerado pelo DragonPunch v0.4 - efeitos via driver XGM\n';
  for(const e of sfx){add(`res/sfx/${slug(e.nome)}.wav`,await efeitoParaWavBytes(e));
    soundRes+=`WAV sfx_${slug(e.nome)} "sfx/${slug(e.nome)}.wav" XGM\n`;}
  add('res/sound.res',soundRes);
  add('src/personagem.h',codigoPersonagemH(nome,anims));
  add('src/main.c',codigoMainC(nome,sfx));
  /* musica + tracker (conversao XGM e o proximo passo, documentado) */
  if(S.musica&&S.musica.src){
    add('musica/'+(S.musica.arquivo||(slug(S.musica.nome)+'.mp3')),
      await bytesDaMusica());
    add('musica/musica.json',JSON.stringify({nome:S.musica.nome,
      arquivo:S.musica.arquivo,loopInicio:S.musica.loopInicio,
      loopFim:S.musica.loopFim,volume:S.musica.volume},null,2));}
  if(S.tracker)add('musica/tracker_dragonpunch.json',JSON.stringify(
    {format:'dragonpunch-tracker/1',bpm:S.tracker.bpm,
     canais:{fm:S.tracker.fm,psg:S.tracker.psg,bat:S.tracker.bat}},null,2));
  add('projeto_dragonpunch.json',JSON.stringify(projetoJSON(),null,2));
  add('Makefile',`# DragonPunch v0.4 — compila a ROM de teste com SGDK via Docker
SGDK_VERSION := 2.11
DOCKER_IMAGE := registry.gitlab.com/doragasu/docker-sgdk:v$(SGDK_VERSION)
compile:
\tdocker run --rm -v "$(PWD)":/workdir -w /workdir $(DOCKER_IMAGE)
clean:
\trm -rf out/* build/* src/boot/*
`);
  add('compilar.bat',`@echo off
rem DragonPunch v0.4 — compila a ROM de teste (precisa do Docker Desktop aberto)
docker run --rm -v "%cd%:/workdir" -w /workdir registry.gitlab.com/doragasu/docker-sgdk:v2.11
echo.
echo Pronto: a ROM sai em out\\rom.bin — abra no RetroArch/BlastEm.
pause
`);
  add('LEIA-ME_ROM.txt',`DragonPunch v0.4 — ROM DE TESTE do personagem ${S.charName}
============================================================

O QUE JA SAI PRONTO DESTE PACOTE
- src/main.c: FSM gerada das animacoes/delays/bbox/attackbox/props do editor
  (andar, pular, agachar, socos/chutes, defesa, pain, queda, especial
  ${S.props.especialNome} com projetil, P2 espelho com IA simples, HUD de vida).
- res/: tiras dos sprites quantizadas pra paleta do Mega Drive (15 cores),
  cenario recortado ${cen.cropW}x224, efeitos sonoros WAV ligados no driver XGM
  (tocam nos estados associados na aba Efeitos Sonoros).
- musica/: a faixa do projeto com loop/volume marcados + notas do tracker.
- projeto_dragonpunch.json: backup reimportavel no DragonPunch.

O QUE EXIGE TOOLCHAIN (honesto)
O DragonPunch nao compila o .bin sozinho: compilar exige o SGDK.
Jeito mais facil no Windows:
  1. Instale o Docker Desktop (gratis) e deixe ele aberto.
  2. Extraia este zip numa pasta e rode compilar.bat (duplo clique).
  3. A ROM sai em out\\rom.bin — abra no RetroArch (core BlastEm) ou BlastEm.
Sem Docker: instale o SGDK 2.11 e rode "make -f %GDK%\\makefile.gen".
Controles na ROM: direcional anda/pula/agacha (segurar pra tras defende),
A soco fraco, B chute fraco, C soco forte, X chute forte,
especial: meia-lua pra frente + A/C, ou botao Z.

MUSICA NA ROM
O Mega Drive toca musica pelo driver XGM (tracker FM/PSG), nao mp3.
A faixa vai em musica/ com loop marcado; converter pra XGM (Furnace/
DefleMask, YM2612+SN76489) e o proximo passo do DragonPunch.
Os efeitos sonoros, esses sim, ja tocam na ROM via XGM PCM.
A nevoa do cenario aparece na previa jogavel do editor; na ROM de teste
ela ainda nao entra (proximo passo).
`);
  return{blob:zipStore(arquivos),arquivos:arquivos.map(a=>a.nome)};}
async function exportarRom(){try{
    $('expAviso').textContent='Gerando pacote da ROM (sprites, código, cenário, sons)…';
    const{pacote,arquivos}={pacote:await gerarPacoteRom()};
    baixar(slug(S.charName)+'_rom_teste_sgdk.zip',URL.createObjectURL(pacote.blob));
    $('expAviso').textContent=`Pacote da ROM gerado com ${pacote.arquivos.length} arquivos: `+
      'código C com a FSM, recursos SGDK, cenário, efeitos XGM e instruções. '+
      'Extraia e rode compilar.bat (Docker) pra sair o out/rom.bin.';
  }catch(e){alert('Erro ao gerar a ROM: '+e.message);}}
$('expRom').onclick=exportarRom;
ACOES.exportarRom=()=>{aba('tabExp');exportarRom();};
window.dragonPunch={gerarPacoteRom,aplicarTema,abrirLutaJogavel};
