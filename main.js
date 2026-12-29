const {app,BrowserWindow,Menu,ipcMain}=require('electron');
const path=require('path');
const fs=require('fs');
/* temas v0.4: o renderer salva a escolha em localStorage (aplica sem flash)
   e avisa via preload/IPC; aqui guardamos em userData pra splash, icone e
   fundo da janela ja nascerem no tema salvo. */
const TEMAS={
  normal:{bg:'#14101f',icone:'dragonpunch_icone.png'},
  dragonblue:{bg:'#050e1d',icone:'dragonpunch_icone_blue.png'},
  yellow:{bg:'#0a0a0a',icone:'dragonpunch_icone_yellow.png'}};
function arquivoTema(){return path.join(app.getPath('userData'),'dragonpunch-tema.txt');}
function temaSalvo(){
  if(process.env.TEMA&&TEMAS[process.env.TEMA])return process.env.TEMA;
  try{const t=fs.readFileSync(arquivoTema(),'utf8').trim();
    if(TEMAS[t])return t;}catch(e){}
  return 'normal';}
ipcMain.on('dragonpunch-tema',(e,tema)=>{
  if(!TEMAS[tema])return;
  try{fs.writeFileSync(arquivoTema(),tema);}catch(err){}});
function criarJanela(tema){
  const win=new BrowserWindow({width:1440,height:920,minWidth:1000,minHeight:640,
    title:'DragonPunch — Editor de Personagens e Cenários',
    icon:path.join(__dirname,'editor',TEMAS[tema].icone),
    autoHideMenuBar:true,backgroundColor:TEMAS[tema].bg,show:false,
    webPreferences:{contextIsolation:true,nodeIntegration:false,
      preload:path.join(__dirname,'preload.js')}});
  win.loadFile(path.join(__dirname,'editor','index.html'),
    {query:{aba:process.env.ABA||'',menu:process.env.MENU||'',
            abrirMenu:process.env.ABRIRMENU||'',tema:process.env.TEMA||'',demo:process.env.DEMO||''}});
  return win;
}
app.whenReady().then(()=>{
  const tema=temaSalvo();
  const shot=process.argv.includes('--screenshot');
  const win=criarJanela(tema);
  let splash=null;
  if(!shot){
    splash=new BrowserWindow({width:900,height:675,frame:false,resizable:false,alwaysOnTop:true,
      title:'DragonPunch',backgroundColor:TEMAS[tema].bg,
      webPreferences:{contextIsolation:true,nodeIntegration:false}});
    splash.loadFile(path.join(__dirname,'splash.html'),{query:{tema}});
  }
  win.once('ready-to-show',()=>{
    const mostrar=()=>{ if(splash&&!splash.isDestroyed())splash.close(); win.show(); };
    if(shot) mostrar(); else setTimeout(mostrar,1800);
  });
  if(shot){
    win.webContents.once('did-finish-load',async()=>{
      await new Promise(r=>setTimeout(r,2500));
      const img=await win.webContents.capturePage();
      require('fs').writeFileSync(process.env.SHOT||'previa.png',img.toPNG());
      console.log('SCREENSHOT_OK');app.quit();
    });
  }
  app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)criarJanela(temaSalvo()).show();});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
