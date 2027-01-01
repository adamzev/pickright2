// Checks for the Level Maker, sharing, scores and moving blocks (npm run test:checks).
// Each case gets its own jsdom browser: no network, no real saves.
// They began as the ones that came with the code review of 2026-12-25.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { JSDOM } = require('jsdom')
const read = file => fs.readFileSync(path.join(__dirname,'..','docs',file),'utf8')
const html = read('blockdash.html')
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(([,name]) => [name,read(name)])
const noop = () => {}
const rows = (cells=[], width=40) => {
  const g = Array.from({length:12},(_,y)=>Array(width).fill(y===11?'g':'.'))
  g[10][2]='P'
  for (const [x,y,ch] of cells) g[y][x]=ch
  return g.map(r=>r.join(''))
}
const level = (cells,extra={}) => ({name:'Demo',rows:rows(cells),...extra})
const wait = () => new Promise(r=>setTimeout(r,10))
function boot(w) {
  const errors=[]
  w.addEventListener('error', e=>{errors.push(e.message);e.preventDefault()})
  Object.assign(w,{TextEncoder,TextDecoder,BD_NO_TITLE:true,BD_NO_LEARN:true,scrollTo:noop,scrollBy:noop,
    alert:noop,confirm:()=>true,requestAnimationFrame:()=>1,cancelAnimationFrame:noop,
    fetch:async()=>{throw Error('offline')},CompressionStream:undefined})
  w.HTMLElement.prototype.scrollIntoView=noop
  w.HTMLElement.prototype.animate=()=>({cancel:noop,finish:noop})
  w.HTMLMediaElement.prototype.play=()=>Promise.resolve()
  w.HTMLMediaElement.prototype.pause=noop
  w.HTMLCanvasElement.prototype.toDataURL=()=> 'data:,'
  w.HTMLCanvasElement.prototype.getContext=function(){
    const pixels=(_x,_y,width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)})
    const grad=()=>({addColorStop:noop})
    return this.ctx ||= new Proxy({canvas:this,measureText:s=>({width:String(s).length*7}),
      getImageData:pixels,createImageData:(a,b)=>pixels(0,0,a,b),getLineDash:()=>[],
      createLinearGradient:grad,createRadialGradient:grad},{get:(o,k)=>k in o?o[k]:noop})
  }
  for(const [name,code] of scripts) w.eval(code+'\n//# sourceURL='+name)
  const g=w.BDGame, doc=w.document
  const click=(text,selector='button')=>{
    const el=[...doc.querySelectorAll(selector)].find(b=>b.textContent.trim()===text)
    assert(el,'Control missing: '+text)
    el.click()
  }
  const edit=l=>{g.saveLevels([l]);g.showMenu();click('✏ Edit','.my-level button')}
  const saved=()=>g.loadLevels()[0]
  const tap=(x,y)=>{
    const c=doc.querySelector('#editor-canvas')
    c.getBoundingClientRect=()=>({top:0,left:0,width:c.width,height:c.height})
    for(const type of ['pointerdown','pointerup']) c.dispatchEvent(new w.MouseEvent(type,
      {bubbles:true,clientX:(x+0.5)*36,clientY:(y+0.5)*36}))
  }
  // Observe the same state and helpers that the game hands to physics.
  const physics=w.BDPlayPhysics
  let state
  w.BDPlayPhysics=(s,p,b)=>{state={s,p,b};return physics(s,p,b)}
  const play=(l,chain)=>{g.showPlay(l,g.showMenu,false,chain);return state}
  return {w,g,doc,errors,click,edit,saved,tap,play}
}
const cases=[]
const check=(name,test)=>cases.push([name,test])
// known and put off: reported, but doesn't fail the run
const later=(name,test)=>cases.push([name,test,true])
for(const button of ['− Shorter','+ Deeper']) check(button+' then Undo restores all layers',({edit,click,saved})=>{
  const art=['.'.repeat(39)+'d',...Array(11).fill('.'.repeat(40))]
  const original=level([[39,0,'d']],{front:art,back:art})
  edit(original);click(button);click('↶ Undo')
  for(const k of ['rows','front','back']) assert.equal(saved()[k]?.[0]?.[39],'d','Lost tile in '+k)
})
check('Foreground decoration preserves dialogue',({edit,click,tap,saved})=>{
  edit(level([[5,7,'K']],{notes:{'5,7':'Hello'}}));click('🌿 Foreground: off')
  click('Piston','.pal-item');tap(5,7)
  assert.equal(saved().notes?.['5,7'],'Hello')
})
check('Higher from foreground moves linked teleports',({edit,click,saved,errors})=>{
  edit(level([[5,9,'ƌ'],[8,9,'ƌ']],{notes:{'5,9':'8,9','8,9':'5,9'}}))
  click('🌿 Foreground: off');click('+ Higher')
  assert.equal(errors.length,0,errors.join(', '))
  assert.equal(saved().notes?.['5,13'],'8,13')
  assert.equal(saved().notes?.['8,13'],'5,13')
})
check('Undo restores a Normal-only save point',({edit,click,tap,saved})=>{
  edit(level([[5,7,'C']],{notes:{'5,7':4}}))
  click('Save point','.pal-item');tap(5,7);click('↶ Undo')
  assert.equal(saved().notes?.['5,7'],4)
})
check('Fill floor respects mode selection or refuses to fill',({edit,click,tap,saved})=>{
  edit(level([]));click('Save point','.pal-item')
  for(const mode of ['Easy','Noob','Hard'])click(mode)
  tap(5,7);assert.equal(saved().notes?.['5,7'],4)
  click('Fill floor')
  for(const [x,ch] of [...saved().rows[11]].entries())if(ch==='C')assert.equal(saved().notes?.[x+',11'],4)
})
check('Pushed Mega diamond and dialogue keep their properties',({play,w})=>{
  const {s,p}=play(level([[5,8,'ȁ'],[6,8,'Ɨ'],[7,8,'ǿ'],[8,8,w.BDArt.MEGA.d],[9,8,'K']],{notes:{'9,8':'Hello'}}))
  const row=s.grid[8],x=row.indexOf('d'),y=row.indexOf('K')
  assert(x>=0 && y>=0)
  assert.equal(p.megaTimes(x,8),2,'Diamond lost its multiplier')
  assert.equal(p.notes[y+',8'],'Hello')
})
check('Arena 2 has a touch control for feeding its flying cat',({play})=>{
  const {s,p}=play(level([[5,10,'G'],[18,10,'G']],{notes:{'18,10':2},arena2:rows([[4,10,'ȋ'],[6,10,'Ƶ']],22)}))
  p.enterBoss(18,10);s.fish=1;s.state='run';p.flyCatStep(1/120)
  assert.equal(s.flyCats.length,1)
  assert(p.fishBtn?.isConnected && p.fishBtn.style.display!=='none','No Throw button')
})
check('Custom level title cannot award the secret boss badge',({play,w,g})=>{
  const {p}=play(level([[4,10,'E']],{name:'???',sid:'00000000000000aa'}))
  p.win();p.stop();g.showMenu()
  assert.equal(w.BDBadges.has('glitch'),false)
})
// (needs a change in pickright2-backend first, or it turns the extra art away)
later('Sharing includes art used only in backgrounds and mini blocks',async({w,g,click})=>{
  const a=w.BDArt
  const bg=a.addBackground('Test',Array(64*36).fill('#123456'))
  const mini=a.addBlock('Test diamond','d'), normal=a.addBlock('Test rock','s')
  assert(bg && mini && normal)
  let body
  w.BDRobot.form=()=>({send:async(_m,_url,b)=>{body=b;return {status:503,body:{}}}})
  w.BDShare.showShare(level([[8,10,normal]],{bg,tinyMinis:{'4,8':mini}}))
  click('🌍 Send to the moderators')
  await wait()
  assert(body,'No submission captured')
  const art=await g.decodeArt(body.art)
  assert(art[normal],'Missing ordinary block')
  assert(art[bg] && art[mini],'Missing custom background or mini block')
})
check('Offline removal keeps the local owner record',async({w,click})=>{
  w.localStorage.blockdash_shared_v1=JSON.stringify([{id:'abc',owner:'fake',name:'Demo'}])
  w.BDRobot.preview=()=>false
  w.BDRobot.call=async()=>({status:0,body:{}})
  w.BDShare.showShare(level([]));click('Take it down');await wait()
  assert.equal(JSON.parse(w.localStorage.blockdash_shared_v1)[0]?.owner,'fake')
})
check('A second level with the same name is a new submission',({w,doc})=>{
  w.localStorage.blockdash_shared_v1=JSON.stringify([{id:'abc',owner:'fake',name:'Demo',sid:'a'}])
  w.BDShare.showShare(level([],{sid:'b'}))
  assert(!doc.querySelector('h2').textContent.includes('Send a new version'),'Unrelated level selected for replacement')
})
check('Back after an automatic transition leaves a usable screen',async({w,g,doc,play,click})=>{
  w.BDEffects.set(false)
  const {p}=play(level([]),{i:0,count:2,carried:0,playNext:()=>g.showPlay(level([[7,10,'ƿ']],{name:'Second'}),g.showMenu,false)})
  p.goStraightOn(true)
  await wait()
  assert(doc.querySelector('.flash-warning'),'Expected a warning')
  click('← Back','.flash-warning button')
  await wait()
  assert(!doc.querySelector('#play-canvas') || doc.querySelector('.play-msg button') || doc.querySelector('.play-pause:not([hidden])'),
    'Still on the stopped play screen without a completion or pause menu')
})

// ---- settings in the arenas ----
const ARENA=()=>rows([[5,9,'ǿ'],[7,9,'K'],[9,9,'O']],22)
check('Settings made in an arena are saved, shared and played there',({w,g,doc,edit,click,tap,saved,play})=>{
  edit(level([[5,7,'K'],[8,10,'G']],{notes:{'5,7':'Level words'},arena:rows([],22)}))
  doc.querySelector('.place-group').querySelector('button').click()
  click('Piston','.pal-item')
  const face=[...doc.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value==='U'&&o.textContent.includes('Up')))
  face.value='U';face.onchange()
  tap(5,7)
  assert.equal(saved().notes['5,7'],'Level words')
  assert.equal(saved().notes['arena:5,7'],'U')
  const back=g.normalizeLevel(g.decodeLevel(g.encodeLevel(saved())),'x')
  assert.equal(back.notes['arena:5,7'],'U')
  const {p}=play(saved())
  assert.equal(p.notes['5,7'],'Level words')
  p.enterBoss(8,10)
  assert.equal(p.notes['5,7'],'U')
  p.reset();assert.equal(p.notes['5,7'],'U','Lost after a respawn')
  p.reset(true);assert.equal(p.notes['5,7'],'Level words','The level lost its own')
})
check('A second boss arena has its own settings',({play})=>{
  const {p}=play(level([[5,10,'G'],[18,10,'G']],{notes:{'18,10':2,'arena:7,9':'One','arena2:7,9':'Two'},arena:ARENA(),arena2:ARENA()}))
  p.enterBoss(18,10);assert.equal(p.notes['7,9'],'Two')
})
check('Leaving the Box and the Sift brings the level\'s settings back',({play})=>{
  const {s,p}=play(level([[5,8,'K']],{notes:{'5,8':'Home','box:7,9':'In the box','sift:7,9':'In the Sift'},box:ARENA(),sift:ARENA()}))
  p.startBox(5,9);assert.equal(p.notes['7,9'],'In the box')
  p.leaveBox(false);assert.equal(p.notes['5,8'],'Home');assert.equal(p.notes['7,9'],undefined)
  p.startSift(5,9);assert.equal(p.notes['7,9'],'In the Sift')
  p.leaveSift(false);assert.equal(p.notes['5,8'],'Home')
})
check('Making the level taller from the background, then Undo, keeps settings',({edit,click,saved,errors})=>{
  edit(level([[5,7,'K']],{notes:{'5,7':'Hello'}}))
  click('🖼 Background: off');click('+ Higher');assert.equal(saved().notes['5,11'],'Hello')
  click('↶ Undo');assert.equal(saved().notes['5,7'],'Hello');assert.equal(errors.length,0)
})
check('Linking teleports can be undone',({edit,click,tap,saved})=>{
  edit(level([[5,9,'ƌ'],[8,9,'ƌ']]))
  click('🔗 Link');tap(5,9);tap(8,9);assert.equal(saved().notes?.['5,9'],'8,9')
  click('↶ Undo');assert.equal(saved().notes?.['5,9'],undefined)
})
// ---- New area and Cool fall in the arenas ----
const COOL='\u0225',NEW='\u0226'
check('A New area in an arena has its own name, and a Dialog\'s words stay a Dialog\'s',({doc,edit,tap,saved})=>{
  edit(level([[5,7,NEW],[8,10,'G']],{notes:{'5,7':'Level place'},arena:rows([],22)}))
  doc.querySelector('.place-group').querySelector('button').click()
  const pick=name=>[...doc.querySelectorAll('.pal-item')].find(b=>b.textContent.trim()===name).click()
  const type=words=>{const i=[...doc.querySelectorAll('input')].find(i=>/place called|should it say/.test(i.placeholder));i.value=words;i.oninput()}
  pick('New area');tap(5,7);type('Boss den')
  assert.equal(saved().notes['arena:5,7'],'Boss den')
  assert.equal(saved().notes['5,7'],'Level place')
})
check('New area shows the arena\'s name, and a Cool fall lasts into the arena and past a respawn',({play})=>{
  const arena=rows([],22).map((r,y)=>y===10?'..P'+NEW+r.slice(4):r)
  const {s,p}=play(level([[8,10,'G']],{notes:{'3,10':'Level place','arena:3,10':'Boss den'},arena}))
  s.coolFall=true;p.enterBoss(8,10)
  assert.equal(s.coolFall,true)
  s.state='run';s.player.x=3;s.player.y=10.1
  for(let i=0;i<5&&s.state==='run';i++)p.update(1/60)
  assert.equal(s.state,'area');assert.equal(s.area.name,'Boss den')
  p.reset();assert.equal(s.coolFall,true)
  p.reset(true);assert.equal(s.coolFall,false)
})
check('A Cat friend keeps what it says and your answers, follows you once you touch it, and stays past a save point',({doc,edit,tap,saved,play})=>{
  edit(level([]))
  ;[...doc.querySelectorAll('.pal-item')].find(b=>b.textContent.trim()==='Cat friend').click()
  tap(5,10)
  const boxes=()=>[...doc.querySelectorAll('.dialog-row .cat-form input')]
  const type=(i,words)=>{boxes()[i].value=words;boxes()[i].oninput()}
  assert.equal(doc.querySelectorAll('.dialog-row .cat-pair:not([hidden])').length,1)
  type(0,'Hi, I am Bob');type(1,'Who are you?');type(2,'A cat')
  assert.equal(doc.querySelectorAll('.dialog-row .cat-pair:not([hidden])').length,2)
  type(0,'');assert.equal(saved().notes['5,10'],'Meow!\nWho are you?\nA cat')
  type(0,'Hi, I am Bob');assert.equal(saved().notes['5,10'],'Hi, I am Bob\nWho are you?\nA cat')
  const {s,p}=play(saved()), button=doc.querySelector('.talk-btn')
  assert.equal(button.hidden,true);assert.equal(p.friend.open(),false)
  s.player.x=5;p.update(1/60);p.friend.step()
  assert.equal(s.grid[10][5],'.');assert.equal(button.hidden,false)
  assert.equal(p.friend.open(),true)
  assert.equal(doc.querySelector('.cat-says p').textContent,'Hi, I am Bob')
  doc.querySelector('.cat-answers button').click();assert.equal(doc.querySelector('.cat-says p').textContent,'A cat')
  p.friend.key({key:'Escape',preventDefault(){}});assert.equal(doc.querySelector('.cat-talk'),null)
  p.reset();assert.equal(s.catTalk,null);assert.equal(s.grid[10][5],'\u0240')
  s.checkpoint={x:8,y:10,score:0,megas:0,rods:0,pearls:0,eyes:0,grid:s.grid,looks:{},notes:{},catTalk:'Hi'}
  p.reset();assert.equal(s.catTalk,'Hi')
})
check('A Far Away button keeps the code you pick, and only the right one opens the closest Far Away door, even past a save point',({w,g,doc,edit,tap,saved,play})=>{
  edit(level([[14,10,'\u0244'],[25,10,'\u0244']]))
  ;[...doc.querySelectorAll('.pal-item')].find(b=>b.textContent.trim()==='Far Away button').click()
  tap(5,10)
  const sign=i=>doc.querySelectorAll('.dialog-row .far-sign')[i-1].click()
  assert.equal(saved().notes['5,10'],'123')
  sign(7);sign(3);assert.equal(saved().notes['5,10'],'73')
  for(let i=0;i<9;i++)sign(1)
  assert.equal(saved().notes['5,10'],'731111111','No more than nine')
  ;[...doc.querySelectorAll('.dialog-row button')].find(b=>b.textContent==='Clear').click()
  assert.equal(saved().notes['5,10'],'731111111');sign(7);sign(3);assert.equal(saved().notes['5,10'],'73')
  assert.equal(g.normalizeLevel(g.decodeLevel(g.encodeLevel(saved()))).notes['5,10'],'73')
  assert.equal(g.normalizeLevel({...saved(),notes:{'5,10':'<b>'}}).notes?.['5,10'],undefined)
  const {s,p}=play(saved()), panel=()=>doc.querySelector('.far-code'), click=i=>panel().querySelectorAll('.far-sign')[i-1].click()
  let later=null;const real=w.setTimeout;w.setTimeout=(f)=>{later=f;return 1}
  const timers=()=>{const f=later;later=null;f&&f()}
  try{
    s.player.x=5;p.update(1/60);assert(panel(),'Touching it opens the panel')
    assert.equal(panel().querySelectorAll('.far-picked .far-slot').length,2)
    click(3);click(7);timers();assert(panel());assert.equal(s.grid[10][14],'\u0244')
    ;[...panel().querySelectorAll('button')].find(b=>b.textContent==='Leave').click();assert.equal(panel(),null)
    p.update(1/60);assert.equal(panel(),null,'It opened again while you were still on it')
    s.player.x=8;p.update(1/60);s.player.x=5;p.update(1/60);assert(panel(),'You can come back to it')
    click(7);click(3);timers();assert.equal(panel(),null)
    assert.equal(s.grid[10][14],'/\u0244');assert.equal(s.grid[10][25],'\u0244');assert.equal(s.grid[10][5],'\u0245')
    p.saveHere(8,10);p.reset();assert.equal(s.grid[10][14],'/\u0244');assert.equal(s.grid[10][5],'\u0245')
  }finally{w.setTimeout=real}
})
check('A level keeps its Finish screen, in saves, codes and play, and only that level goes dark',({w,g,doc,edit,saved,play})=>{
  edit(level([]))
  const pick=[...doc.querySelectorAll('select')].find(s=>s.getAttribute('aria-label')==='Finish screen')
  assert.equal(pick.value,'');assert.equal(saved().finish,undefined)
  pick.value='dark';pick.onchange();assert.equal(saved().finish,'dark')
  assert.equal(g.normalizeLevel(g.decodeLevel(g.encodeLevel(saved()))).finish,'dark')
  assert.equal(g.normalizeLevel(level([],{finish:'<b>'})).finish,undefined)
  const dark=()=>!!doc.querySelector('.play-msg.finish-dark .overlay-msg')
  let {p}=play(saved());p.win();assert.equal(dark(),true)
  ;({p}=play(level([])));p.win();assert.equal(dark(),false);assert(doc.querySelector('.play-msg .overlay-msg'))
})
check('New area is only offered where its name can be kept',({doc,edit,click})=>{
  edit(level([]))
  const shown=()=>[...doc.querySelectorAll('.pal-item')].find(b=>b.textContent.trim()==='New area').style.display!=='none'
  const place=name=>[...doc.querySelectorAll('.place-group button')].find(b=>b.textContent.includes(name)).click()
  assert(shown())
  place('Tiny arena');assert(!shown(),'Offered in the Tiny arena')
  place('Tiny arena');click('🖼 Background: off');assert(!shown(),'Offered in the background')
})
// ---- drawing ----
check('A fast drag leaves no gaps, and saves once',({w,g,doc,edit,saved,click})=>{
  edit(level([]));click('Stone','.pal-item')
  const c=doc.querySelector('#editor-canvas')
  c.getBoundingClientRect=()=>({top:0,left:0,width:c.width,height:c.height})
  let writes=0;const set=w.Storage.prototype.setItem
  w.Storage.prototype.setItem=function(k,v){if(k==='blockdash_levels_v1')writes++;return set.call(this,k,v)}
  const send=(type,x)=>c.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:(x+0.5)*36,clientY:5.5*36}))
  send('pointerdown',2);send('pointermove',21);g.showMenu() // (leaving in the middle still saves)
  assert.equal(saved().rows[5].slice(2,22),'s'.repeat(20));assert.equal(writes,1)
})
check('A picture of a level leaves the phone layout alone',({w,g})=>{
  let calls=0
  w.BDPhone.enter=w.BDPhone.leave=()=>{calls++}
  g.drawOffPage(g.builtinLevels()[0],true)
  assert.equal(calls,0)
})
// ---- pistons ----
const pushRow=(block,extra)=>level([[5,8,'ȁ'],[6,8,'Ɨ'],[7,8,'ǿ'],[8,8,block]],extra)
check('Obsidian and Reinforced deepslate can\'t be pushed; stone can',({play})=>{
  for(const [block,moves] of [['s',true],['\ue002',false],['\uea0a',false],['\u01f7',false]]){
    const {s,p}=play(pushRow(block))
    assert.equal(s.grid[8][8]==='Ȁ',moves,block.charCodeAt(0).toString(16));p.stop()
  }
})
check('Play again puts pushed blocks\' settings back where they were built',({play})=>{
  const {s,p}=play(pushRow('K',{notes:{'8,8':'Hi'}}))
  assert.equal(p.notes['9,8'],'Hi')
  p.reset(true);assert.equal(s.startNotes['8,8'],'Hi');assert.equal(p.notes['9,8'],'Hi')
})
// ---- scores ----
check('Old scores move to a level\'s id only when its name is the only one',({w,g})=>{
  const a='00000000000000aa',b='00000000000000bb',c='00000000000000cc'
  w.localStorage.removeItem('blockdash_best_by_id')
  g.saveLevels([level([],{sid:a,name:'One'}),level([],{sid:b,name:'Twin'}),level([],{sid:c,name:'Twin'})])
  w.localStorage.blockdash_best_v1=JSON.stringify({'m:One':7,'m:Twin':9,'b:overworld':3})
  g.showMenu()
  assert.deepEqual(JSON.parse(w.localStorage.blockdash_best_v1),{'m:One':7,'m:Twin':9,'b:overworld':3,['s:'+a]:7})
})
// ---- sharing ----
check('An older share with the same name asks first',({w,doc,click})=>{
  w.localStorage.blockdash_shared_v1=JSON.stringify([{id:'abc',owner:'fake',name:'Demo'}])
  w.BDShare.showShare(level([],{sid:'b'}))
  click('No, it\'s a different level');assert(doc.querySelector('h2').textContent.startsWith('Share '))
  w.BDShare.showShare(level([],{sid:'b'}));click('Yes, send a new version')
  assert(doc.querySelector('h2').textContent.includes('Send a new version'))
  assert.equal(JSON.parse(w.localStorage.blockdash_shared_v1)[0].sid,'b')
})
check('A takedown that half works keeps what\'s left, and a retry finishes it',async({w,click})=>{
  w.localStorage.blockdash_shared_v1=JSON.stringify([{id:'abc',owner:'fake',name:'Demo',pending:'new'}])
  w.BDRobot.preview=()=>false
  let down=true
  w.BDRobot.call=async(m,url)=>m==='GET'?{status:0,body:{}}:{status:url.endsWith('abc')&&down?500:200,body:{}}
  const left=()=>JSON.parse(w.localStorage.blockdash_shared_v1)
  w.BDShare.showShare(level([]));click('Take it down');await wait()
  assert.deepEqual(left(),[{id:'abc',owner:'fake',name:'Demo'}])
  down=false;click('Take it down');await wait();assert.deepEqual(left(),[])
})
async function run(){
  let failed=0
  for(const [name,test,putOff] of cases){
    const {window:w}=new JSDOM(html,{url:'http://localhost:8765/blockdash.html?edit',runScripts:'outside-only'})
    try{
      const env=boot(w)
      await test(env)
      assert.equal(env.errors.length,0,env.errors.join(', '))
      console.log('PASS',name)
      if(putOff) console.log('  (it was put off: it can be an ordinary check now)')
    }catch(e){
      if(putOff){console.log('LATER',name);continue}
      failed++;console.error('FAIL',name,'\n ',e.message)}
    finally{w.close()}
  }
  console.log(failed+' of '+cases.length+' checks failed')
  if(failed)process.exitCode=1
}
run().catch(e=>{console.error(e);process.exitCode=1})
