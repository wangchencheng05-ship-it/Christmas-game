// Retained and adapted English mini-game collection from V5.
export function mountGames({onReward,onClose,onOpenChange,onFx}) {
  const $ = s => document.querySelector(s);
  const gameCanvas=$('#gameCanvas'), gctx=gameCanvas.getContext('2d');
  const gameModal=$('#gameModal'), gameSide=$('#gameSide'), gameStatus=$('#gameStatus'),gameProgress=$('#gameProgress');
  const safeStorage={getItem(k){try{return localStorage.getItem(k)}catch{return null}},setItem(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const state={cleanup:null,raf:null,openDay:null,progress:load(),wishes:JSON.parse(safeStorage.getItem('xmas-room-wishes')||'[]')};
  function load(){try{return Object.assign({completed:{},best:{}},JSON.parse(safeStorage.getItem('christmas-room-v5-progress')||'{}'))}catch{return {completed:{},best:{}}}}
  function saveProgress(){safeStorage.setItem('christmas-room-v5-progress',JSON.stringify(state.progress))}
  function completedCount(){return Object.keys(state.progress.completed).filter(k=>state.progress.completed[k]).length}
  function reward(day,label){if(!state.progress.completed[day]){state.progress.completed[day]=true;saveProgress();onReward(day,label)}}
  function toast(s){const t=document.createElement('div');t.className='toast';t.textContent=s;document.body.append(t);setTimeout(()=>t.remove(),2800)}
  function setStatus(s){gameStatus.textContent=s}
  function setProgress(v){gameProgress.style.width=Math.max(0,Math.min(100,v))+'%'}
  function burst(x,y,n=16,c='#ffe9b0'){onFx?.(n,c)}
  let pendingGameTimers=[];function gameDelay(fn,ms){const id=setTimeout(()=>{pendingGameTimers=pendingGameTimers.filter(x=>x!==id);fn()},ms);pendingGameTimers.push(id);return id}
  function clearGame(){pendingGameTimers.forEach(clearTimeout);pendingGameTimers=[];if(state.cleanup){try{state.cleanup()}catch(e){};}cancelAnimationFrame(state.raf);state.raf=null;state.cleanup=null;gameSide.innerHTML='';gctx.clearRect(0,0,700,420);setProgress(0)}
  function closeModal(){clearGame();gameModal.classList.remove('show');onOpenChange?.(false)}
  $('#closeModal').addEventListener('click',closeModal);gameModal.addEventListener('click',e=>{if(e.target===gameModal)closeModal()});
  function openDay(day){if(!dayGames[day])return;state.openDay=day;gameModal.classList.add('show');onOpenChange?.(true);const conf=dayGames[day];$('#gameTitle').textContent=`DAY ${day} · ${conf.title}`;$('#gameSubtitle').textContent=conf.subtitle;clearGame();conf.start();if(day!==14&&day!==25){const b=[...gameSide.querySelectorAll('button')].find(x=>x.textContent.trim()==='Start Game');b?.click()}}
  function sideCard(title,html){const d=document.createElement('div');d.className='sideCard';d.innerHTML=`<h4>${title}</h4>${html}`;gameSide.appendChild(d);return d}
  function actionButtons(buttons){const wrap=document.createElement('div');wrap.className='actions';buttons.forEach(({text,onClick,secondary})=>{const b=document.createElement('button');b.textContent=text;if(secondary)b.classList.add('secondary');b.onclick=()=>{if(['Start Game','Play Again','Reset'].includes(text)){if(state.cleanup){state.cleanup();state.cleanup=null}cancelAnimationFrame(state.raf);state.raf=null}onClick()};wrap.appendChild(b)});gameSide.appendChild(wrap);return wrap}
  function touchPad(keys){const card=sideCard('Touch Controls','<p>Tap these controls on mobile or use your keyboard.</p>');const row=document.createElement('div');row.className='actions';keys.forEach(([label,key])=>{const b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>{e.preventDefault();window.dispatchEvent(new KeyboardEvent('keydown',{key,code:key===' '?'Space':key,bubbles:true}))};b.onpointerup=e=>{e.preventDefault();window.dispatchEvent(new KeyboardEvent('keyup',{key,code:key===' '?'Space':key,bubbles:true}))};row.appendChild(b)});card.appendChild(row)}
  // --- day games configuration ---
  const dayGames = {
    13:{ title:'Ornament Slice', subtitle:'Slice 18 flying ornaments and sweets in 20 seconds.', start: gameSlice },
    14:{ title:'Make a Christmas Wish', subtitle:'Write a heartfelt wish and save it in your Christmas book.', start: gameWish },
    15:{ title:'Festive Blocks', subtitle:'Rotate, drop and clear three rows.', start: gameTetris },
    16:{ title:'Gingerbread Tower', subtitle:'Stack six gingerbread floors without toppling over.', start: gameStack },
    17:{ title:'Cosmic Sleigh Battle', subtitle:'Fly through a snowy starfield and defeat 25 foes.', start: gameShooter },
    18:{ title:'Catch the Snowflakes', subtitle:'Catch 20 falling snowflakes within 20 seconds.', start: gameCatch },
    19:{ title:'Christmas Memory', subtitle:'Find all eight pairs of festive cards.', start: gameMemory },
    20:{ title:'The Light Sequence', subtitle:'Repeat the glowing colour sequence for five rounds.', start: gameSimon },
    21:{ title:'Midnight Gift Train', subtitle:'Load five gift orders in exactly the right sequence.', start: gameTrain },
    22:{ title:'Snow Globe Secrets', subtitle:'Find eight secret treasures hidden in a snow globe.', start: gameHidden },
    23:{ title:'Snowy Maze', subtitle:'Guide a tiny star through the maze to a present.', start: gameMaze },
    24:{ title:'Toy Factory', subtitle:'Catch eighteen presents with the moving sorter.', start: gameSorter },
    25:{ title:'Christmas Grand Finale', subtitle:'Celebrate the Christmas lights with a spectacular finale.', start: gameFinale },
  };

  // ------- Game 13: Slice -------
  function gameSlice(){
    sideCard('How to Play', '<p>Slice <strong>18</strong> flying ornaments or sweets in 20 seconds. Tap or click to slice.</p>');
    actionButtons([{text:'Start Game', onClick:start},{text:'Play Again', secondary:true, onClick:start}]);
    let timer=20, score=0, items=[], running=false, raf, handlers=[], spawnTimer=null;
    function start(){
      if(state.cleanup) {state.cleanup(); state.cleanup=null;} handlers=[];
      items=[]; timer=20; score=0; running=true; setStatus('Tap the flying ornaments');
      const spawn=()=>{ if(!running)return; items.push({x:Math.random()*620+40,y:440,vx:(Math.random()-0.5)*2,vy:-6-Math.random()*2,r:16+Math.random()*10,type:Math.random()>.4?'ball':'candy',color:['#ff6767','#ffe173','#65d8ff','#ff9dc9'][Math.floor(Math.random()*4)]}); if(running) spawnTimer=setTimeout(spawn, 450); };
      spawn();
      let last=0;
      function frame(ts){
        if(!running) return; if(!last) last=ts; const dt=(ts-last)/16.67; last=ts;
        gctx.clearRect(0,0,700,420); drawBackdrop();
        items.forEach(it=>{ it.x+=it.vx*dt; it.y+=it.vy*dt; it.vy+=0.16*dt; drawItem(it); });
        items=items.filter(it=>it.y<470);
        drawHud(`Score ${score}`,`Time ${timer}`);
        if(score>=18){ win(); return; }
        raf=requestAnimationFrame(frame);
      }
      const click=e=>{
        if(!running) return;
        const rect=gameCanvas.getBoundingClientRect(); const x=(e.clientX-rect.left)*700/rect.width, y=(e.clientY-rect.top)*420/rect.height;
        for(let i=items.length-1;i>=0;i--){ const it=items[i]; const dx=x-it.x, dy=y-it.y; if(Math.hypot(dx,dy)<it.r){ score++; setProgress(score/18*100); burst(rect.left + it.x/700*rect.width, rect.top + it.y/420*rect.height, 10,it.color); items.splice(i,1); break; } }
      };
      gameCanvas.addEventListener('pointerdown',click); handlers.push(['pointerdown',click]);
      const t=setInterval(()=>{ timer--; if(timer<=0){ lose(); } },1000);
      function win(){ running=false; clearTimeout(spawnTimer); clearInterval(t); cancelAnimationFrame(raf); setStatus(`You did it! You sliced ${score} ornaments`); reward(13,'Ornament Slice'); }
      function lose(){ running=false; clearTimeout(spawnTimer); clearInterval(t); cancelAnimationFrame(raf); setStatus(`Time’s up! You sliced ${score}/18 ornaments`); }
      state.cleanup=()=>{running=false;clearTimeout(spawnTimer);handlers.forEach(([ev,fn])=>gameCanvas.removeEventListener(ev,fn));clearInterval(t);cancelAnimationFrame(raf);};
      raf=requestAnimationFrame(frame);
    }
  }
  function drawItem(it){
    gctx.save(); gctx.translate(it.x,it.y);
    if(it.type==='ball'){
      gctx.fillStyle=it.color; gctx.beginPath(); gctx.arc(0,0,it.r,0,Math.PI*2); gctx.fill();
      gctx.fillStyle='rgba(255,255,255,.55)'; gctx.beginPath(); gctx.arc(-it.r/3,-it.r/3,it.r/4,0,Math.PI*2); gctx.fill();
      gctx.strokeStyle='#ffe8a0'; gctx.beginPath(); gctx.moveTo(0,-it.r); gctx.lineTo(0,-it.r-10); gctx.stroke();
    } else {
      gctx.fillStyle='#fff'; gctx.fillRect(-4,-it.r-10,8,10);
      gctx.fillStyle='#d85f67'; gctx.beginPath(); gctx.moveTo(-it.r,0); gctx.lineTo(-it.r/2,-it.r/1.5); gctx.lineTo(it.r/2,-it.r/1.5); gctx.lineTo(it.r,0); gctx.lineTo(it.r/2,it.r/1.5); gctx.lineTo(-it.r/2,it.r/1.5); gctx.closePath(); gctx.fill();
    }
    gctx.restore();
  }

  // ------- Day 14: Wish -------
  function gameWish(){
    const card = sideCard('Your Christmas Wish', `<p>Write a wish and save it to your Wish Book. It stays in this browser.</p><textarea id="wishInput" rows="6" placeholder="For the coming year, I wish for peace and good things..."></textarea><div class="wishList" id="wishList"></div>`);
    const list=card.querySelector('#wishList');
    const render=()=>{ list.replaceChildren();state.wishes.slice(-6).reverse().forEach(w=>{const item=document.createElement('div');item.className='wishItem';item.textContent='✨ '+w;list.appendChild(item)}); };
    render();
    actionButtons([{text:'Save Wish', onClick:()=>{
      const txt=card.querySelector('#wishInput').value.trim(); if(!txt) return setStatus('Write your wish first.'); state.wishes.push(txt); safeStorage.setItem('xmas-room-wishes', JSON.stringify(state.wishes)); render(); setStatus('Your wish was saved!'); setProgress(100); reward(14,'Make a Christmas Wish');
    }},{text:'Off', secondary:true, onClick:closeModal}]);
    gctx.clearRect(0,0,700,420); drawBackdrop();
    gctx.fillStyle='#f6f0e3'; gctx.font='28px sans-serif'; gctx.fillText('Wish Wall', 280, 70);
    gctx.font='18px sans-serif'; gctx.fillStyle='#d9d0c1'; wrapText(gctx, 'Every little hope deserves a place to shine. Your wish is saved privately in this browser.', 110, 150, 480, 30);
    gctx.fillStyle='rgba(255,255,255,.06)'; gctx.fillRect(130,200,440,120);
    setStatus('Write and save a wish');
    state.cleanup=()=>{};
  }

  // ------- Day 15: Tetris -------
  function gameTetris(){
    sideCard('How to Play', '<p>Use ← → to move, ↑ to rotate, ↓ to drop faster. Clear <strong>3 rows</strong>.</p>');touchPad([['←','ArrowLeft'],['↻','ArrowUp'],['→','ArrowRight'],['↓','ArrowDown']]);
    actionButtons([{text:'Start Game', onClick:start},{text:'Play Again', secondary:true, onClick:start}]);
    const COLS=10,ROWS=18,SZ=22,OX=220,OY=12;
    const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
    const colors=['#ff6a6a','#ffd76f','#65d8ff','#9dffcb','#be9dff','#ffb774','#ffffff'];
    let board,piece,px,py,drop=0,lines=0,running=false;
    function reset(){ board=Array.from({length:ROWS},()=>Array(COLS).fill(0)); lines=0; spawn(); }
    function spawn(){ const idx=Math.floor(Math.random()*shapes.length); piece={m:shapes[idx],c:colors[idx]}; px=3; py=0; if(collide(px,py,piece.m)){ running=false; setStatus('Game over. Try again!'); } }
    function rotate(m){ return m[0].map((_,i)=>m.map(r=>r[i]).reverse()); }
    function collide(nx,ny,m){ for(let y=0;y<m.length;y++) for(let x=0;x<m[y].length;x++) if(m[y][x]){ const bx=nx+x, by=ny+y; if(bx<0||bx>=COLS||by>=ROWS||(by>=0&&board[by][bx])) return true; } return false; }
    function merge(){ for(let y=0;y<piece.m.length;y++) for(let x=0;x<piece.m[y].length;x++) if(piece.m[y][x]&&py+y>=0) board[py+y][px+x]=piece.c; clearLines(); spawn(); }
    function clearLines(){ for(let y=ROWS-1;y>=0;y--){ if(board[y].every(Boolean)){ board.splice(y,1); board.unshift(Array(COLS).fill(0)); lines++; y++; setProgress(lines/3*100); } } if(lines>=3){ running=false; reward(15,'Festive Blocks'); setStatus('Success! Three lines cleared.'); }}
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop();
      gctx.fillStyle='rgba(255,255,255,.07)'; gctx.fillRect(OX-10, OY-8, COLS*SZ+20, ROWS*SZ+16);
      for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){ gctx.strokeStyle='rgba(255,255,255,.08)'; gctx.strokeRect(OX+x*SZ,OY+y*SZ,SZ,SZ); if(board[y][x]){ gctx.fillStyle=board[y][x]; gctx.fillRect(OX+x*SZ+1,OY+y*SZ+1,SZ-2,SZ-2); } }
      for(let y=0;y<piece.m.length;y++) for(let x=0;x<piece.m[y].length;x++) if(piece.m[y][x]){ gctx.fillStyle=piece.c; gctx.fillRect(OX+(px+x)*SZ+1,OY+(py+y)*SZ+1,SZ-2,SZ-2); }
      drawHud(`Lines ${lines}/3`,'←→ Move  ↑ Rotate');
    }
    function step(ts){ if(!running) return; if(!drop) drop=ts; if(ts-drop>520){ drop=ts; if(!collide(px,py+1,piece.m)) py++; else merge(); } draw(); state.raf=requestAnimationFrame(step); }
    function key(e){ if(!running) return; if(e.key.startsWith('Arrow'))e.preventDefault(); if(e.key==='ArrowLeft'&&!collide(px-1,py,piece.m)) px--; else if(e.key==='ArrowRight'&&!collide(px+1,py,piece.m)) px++; else if(e.key==='ArrowDown'&&!collide(px,py+1,piece.m)) py++; else if(e.key==='ArrowUp'){ const r=rotate(piece.m); if(!collide(px,py,r)) piece.m=r; } draw(); }
    function start(){ running=true; drop=0; reset(); setStatus('Clear three lines to win'); draw(); window.addEventListener('keydown',key); state.cleanup=()=>{running=false;window.removeEventListener('keydown',key)}; state.raf=requestAnimationFrame(step); }
  }

  // ------- Day 16: Stack -------
  function gameStack(){
    sideCard('How to Play','<p>Tap or press Space to drop a moving house. Stack <strong>6 floors</strong>.</p>');
    actionButtons([{text:'Start Game',onClick:start},{text:'Play Again',secondary:true,onClick:start}]);
    let current, stack, running=false, dir=1;
    function reset(){ stack=[{x:220,w:260,y:370,color:'#d3a66b'}]; current={x:0,w:220,y:332,color:'#b94b4b'}; dir=1; }
    function start(){ reset(); running=true; setStatus('Tap to drop a floor'); window.addEventListener('keydown',key); gameCanvas.addEventListener('pointerdown',drop); state.cleanup=()=>{running=false;window.removeEventListener('keydown',key); gameCanvas.removeEventListener('pointerdown',drop)}; tick(); }
    function key(e){ if(e.code==='Space') drop(); }
    function drop(){ if(!running) return; const prev=stack[stack.length-1]; const overlap=Math.max(0, Math.min(current.x+current.w, prev.x+prev.w)-Math.max(current.x, prev.x)); if(overlap<36){ running=false; setStatus('The tower collapsed. Try again.'); return; } const nx=Math.max(current.x, prev.x); stack.push({x:nx,w:overlap,y:current.y,color:randomColor()}); setProgress((stack.length-1)/6*100); if(stack.length-1>=6){ running=false; reward(16,'Gingerbread Tower'); setStatus('Success! Your gingerbread tower is complete!'); return; } current={x:dir>0?0:700-overlap,w:overlap,y:370-(stack.length)*38,color:randomColor()}; dir*=-1; }
    function tick(){ if(!running) return; current.x += dir*3.6; if(current.x<0||current.x+current.w>700){ dir*=-1; current.x=Math.max(0,Math.min(700-current.w,current.x)); } draw(); state.raf=requestAnimationFrame(tick); }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); gctx.fillStyle='rgba(255,255,255,.08)'; gctx.fillRect(0,392,700,28); stack.forEach((b,i)=>drawHouse(b.x,b.y,b.w,32,b.color)); drawHouse(current.x,current.y,current.w,32,current.color,true); drawHud(`Floors ${stack.length-1}/6`,'Tap to drop'); }
    function drawHouse(x,y,w,h,c,ghost){ gctx.fillStyle=c; gctx.globalAlpha=ghost?.95:1; gctx.fillRect(x,y,w,h); gctx.fillStyle='#5d351f'; gctx.beginPath(); gctx.moveTo(x-6,y); gctx.lineTo(x+w/2,y-20); gctx.lineTo(x+w+6,y); gctx.closePath(); gctx.fill(); gctx.fillStyle='#ffefb6'; const winW=Math.max(14,w/8); for(let i=0;i<3;i++) gctx.fillRect(x+12+i*(winW+8), y+8, winW, 12); gctx.globalAlpha=1; }
    function randomColor(){ return ['#cb5d5d','#d4b06a','#7ea6d6','#94c6a3','#e9d2ae'][Math.floor(Math.random()*5)]; }
  }

  // ------- Day 17: Shooter -------
  function gameShooter(){
    sideCard('How to Play','<p>Move with arrow keys and shoot with Space. Defeat <strong>25</strong> enemies before three hits.</p>');touchPad([['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight'],['Fire',' ']]);
    actionButtons([{text:'Start Game',onClick:start},{text:'Play Again',secondary:true,onClick:start}]);
    let ship, bullets, enemies, keys, score, hp, running, enemyTimer;
    function start(){
      ship={x:350,y:370}; bullets=[]; enemies=[]; keys={}; score=0; hp=3; running=true; enemyTimer=0; setStatus('Defeat 25 enemies');
      window.addEventListener('keydown',kd); window.addEventListener('keyup',ku); state.cleanup=()=>{running=false;window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku)}; tick();
    }
    function kd(e){ keys[e.key]=true; if(e.code==='Space') bullets.push({x:ship.x,y:ship.y-16,vy:-8}); }
    function ku(e){ keys[e.key]=false; }
    function tick(){ if(!running)return; update(); draw(); if(score>=25){ running=false; reward(17,'Cosmic Battle'); setStatus('Victory! Christmas Eve is safe!'); return; } if(hp<=0){ running=false; setStatus('Your ship crashed. Try again.'); return; } state.raf=requestAnimationFrame(tick); }
    function update(){ if(keys['ArrowLeft']) ship.x-=5; if(keys['ArrowRight']) ship.x+=5; if(keys['ArrowUp']) ship.y-=4; if(keys['ArrowDown']) ship.y+=4; ship.x=Math.max(24,Math.min(676,ship.x)); ship.y=Math.max(40,Math.min(390,ship.y)); enemyTimer++; if(enemyTimer>28){ enemyTimer=0; enemies.push({x:40+Math.random()*620,y:-20,vy:1.8+Math.random()*1.8,hp:1}); }
      bullets.forEach(b=>b.y+=b.vy); bullets=bullets.filter(b=>b.y>-20);
      enemies.forEach(en=>en.y+=en.vy); enemies=enemies.filter(en=>en.y<460);
      enemies.forEach((en,ei)=>{ bullets.forEach((b,bi)=>{ if(Math.abs(b.x-en.x)<18 && Math.abs(b.y-en.y)<18){ enemies.splice(ei,1); bullets.splice(bi,1); score++; burst(ship.x, en.y, 10,'#ffe06d'); } }); if(Math.abs(ship.x-en.x)<22 && Math.abs(ship.y-en.y)<22){ hp--; en.y=999; } });
      setProgress(score/25*100);
    }
    function draw(){ gctx.clearRect(0,0,700,420); gctx.fillStyle='#071224'; gctx.fillRect(0,0,700,420); for(let i=0;i<90;i++){ const x=(i*73)%700, y=(i*137 + Date.now()/18)%420; gctx.fillStyle='rgba(255,255,255,.35)'; gctx.fillRect(x,y,2,2); }
      bullets.forEach(b=>{ gctx.fillStyle='#ffde86'; gctx.fillRect(b.x-2,b.y,4,12);});
      enemies.forEach(en=>{ gctx.fillStyle='#d15d68'; gctx.beginPath(); gctx.moveTo(en.x,en.y-12); gctx.lineTo(en.x-14,en.y+12); gctx.lineTo(en.x+14,en.y+12); gctx.closePath(); gctx.fill(); });
      gctx.fillStyle='#6dd7ff'; gctx.beginPath(); gctx.moveTo(ship.x,ship.y-18); gctx.lineTo(ship.x-16,ship.y+16); gctx.lineTo(ship.x,ship.y+8); gctx.lineTo(ship.x+16,ship.y+16); gctx.closePath(); gctx.fill();
      drawHud(`Score ${score}/25`,`HP ${hp}`);
    }
  }

  // ------- Day 18: Catch -------
  function gameCatch(){
    sideCard('How to Play','<p>Move your basket to catch <strong>20</strong> snowflakes in 20 seconds.</p>');
    actionButtons([{text:'Start Game',onClick:start},{text:'Play Again',secondary:true,onClick:start}]);
    let basket, items, score, timer, running;
    function start(){ basket={x:320}; items=[]; score=0; timer=20; running=true; setStatus('Move your finger or mouse to catch snowflakes'); gameCanvas.addEventListener('pointermove',move); const t=setInterval(()=>{timer--; if(timer<=0){end(false)}},1000); state.cleanup=()=>{running=false;gameCanvas.removeEventListener('pointermove',move); clearInterval(t)}; tick(); }
    function move(e){ const r=gameCanvas.getBoundingClientRect(); basket.x=((e.clientX-r.left)/r.width)*700-40; }
    function tick(){ if(!running)return; if(Math.random()<0.06) items.push({x:Math.random()*680,y:-10,vy:1.5+Math.random()*1.8,r:6+Math.random()*5}); items.forEach(it=>it.y+=it.vy); items=items.filter(it=>it.y<440);
      items.forEach((it,i)=>{ if(it.y>360 && it.x>basket.x && it.x<basket.x+80){ score++; items.splice(i,1); setProgress(score/20*100); }});
      draw(); if(score>=20) end(true); else state.raf=requestAnimationFrame(tick); }
    function end(win){ running=false; if(win){ reward(18,'Catch the Snowflakes'); setStatus('Lovely! You caught enough snowflakes.'); } else setStatus(`Time’s up! You caught ${score}/20 snowflakes`); }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); items.forEach(it=>{ gctx.strokeStyle='#fff'; gctx.beginPath(); for(let a=0;a<6;a++){ const ang=a*Math.PI/3; gctx.moveTo(it.x,it.y); gctx.lineTo(it.x+Math.cos(ang)*it.r,it.y+Math.sin(ang)*it.r); } gctx.stroke(); }); gctx.fillStyle='#b77a47'; gctx.fillRect(basket.x,372,80,18); gctx.strokeStyle='#f8e7c3'; gctx.beginPath(); gctx.moveTo(basket.x,372); gctx.quadraticCurveTo(basket.x+40,340,basket.x+80,372); gctx.stroke(); drawHud(`Caught ${score}/20`,`Time ${timer}`); }
  }

  // ------- Day 19: Memory -------
  function gameMemory(){
    sideCard('How to Play','<p>Flip the cards and match all <strong>8 pairs</strong>.</p>');
    actionButtons([{text:'Start Game',onClick:start},{text:'Reset',secondary:true,onClick:start}]);
    let cards=[],flipped=[],matched=0,locked=false;
    const icons=['🎄','🔔','⭐','🎁','🦌','🍪','🧸','🔮'];
    function start(){ cards=[...icons,...icons].sort(()=>Math.random()-.5).map((v,i)=>({v,open:false,done:false,x:120+(i%4)*120,y:60+Math.floor(i/4)*80})); flipped=[]; matched=0; locked=false; setProgress(0); setStatus('Find all the matching pairs'); draw(); gameCanvas.addEventListener('pointerdown',click); state.cleanup=()=>gameCanvas.removeEventListener('pointerdown',click); }
    function click(e){ if(locked)return; const r=gameCanvas.getBoundingClientRect(); const x=(e.clientX-r.left)*700/r.width,y=(e.clientY-r.top)*420/r.height; const c=cards.find(c=>x>c.x&&x<c.x+88&&y>c.y&&y<c.y+58&&!c.done&&!c.open); if(!c) return; c.open=true; flipped.push(c); draw(); if(flipped.length===2){ locked=true; gameDelay(()=>{ if(flipped[0].v===flipped[1].v){ flipped[0].done=flipped[1].done=true; matched++; setProgress(matched/8*100); if(matched>=8){ reward(19,'Christmas Memory'); setStatus('Wonderful! Every pair has been matched.'); } } else flipped.forEach(c=>c.open=false); flipped=[]; locked=false; draw(); },650); } }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); cards.forEach(c=>{ gctx.fillStyle=c.open||c.done?'#f4ead3':'#8d3040'; gctx.fillRect(c.x,c.y,88,58); gctx.strokeStyle='rgba(255,255,255,.15)'; gctx.strokeRect(c.x,c.y,88,58); if(c.open||c.done){ gctx.font='30px serif'; gctx.fillStyle='#3a2416'; gctx.fillText(c.v,c.x+28,c.y+38); } else { gctx.fillStyle='rgba(255,255,255,.65)'; gctx.fillText('?', c.x+36, c.y+38); } }); drawHud(`Pairs ${matched}/8`,'Remember the pictures'); }
  }

  // ------- Day 20: Simon -------
  function gameSimon(){
    sideCard('How to Play','<p>Watch the sequence of lights, then copy it. Complete <strong>5 rounds</strong>.</p>');
    const card=sideCard('Play Area','<div id="simonBtns" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px"></div>');
    const wrap=card.querySelector('#simonBtns');
    const cols=['#d95d5d','#4dbd77','#5ca8ff','#efc25a']; const names=['Red','Green','Blue','Gold'];
    cols.forEach((c,i)=>{ const b=document.createElement('button'); b.style.cssText=`height:70px;border:none;border-radius:18px;background:${c};cursor:pointer;color:white;font-weight:700;font-size:20px`; b.textContent=names[i]; b.addEventListener('click',()=>press(i)); wrap.appendChild(b);});
    actionButtons([{text:'Start Game',onClick:start},{text:'Reset',secondary:true,onClick:start}]);
    let seq=[],input=[],round=0,canInput=false;
    function start(){ seq=[]; input=[]; round=0; next(); }
    function next(){ round++; seq.push(Math.floor(Math.random()*4)); input=[]; canInput=false; setStatus(`Round ${round} · Watch the pattern`); showSeq(0); }
    function showSeq(i){ drawBoard(); if(i>=seq.length){ canInput=true; setStatus('Now repeat the pattern'); return; } flash(seq[i]); gameDelay(()=>showSeq(i+1), 700); }
    function flash(i){ const btn=wrap.children[i]; btn.animate([{filter:'brightness(1)'},{filter:'brightness(1.55)'},{filter:'brightness(1)'}],{duration:420}); }
    function press(i){ if(!canInput) return; flash(i); input.push(i); const idx=input.length-1; if(input[idx]!==seq[idx]){ canInput=false; setStatus('Wrong pattern. Try again!'); return; } setProgress((round-1 + input.length/seq.length)/5*100); if(input.length===seq.length){ if(round>=5){ reward(20,'The Light Sequence'); setStatus('Success! You mastered all the lights.'); canInput=false; } else { canInput=false; gameDelay(next,600); } } }
    function drawBoard(){ gctx.clearRect(0,0,700,420); drawBackdrop(); gctx.fillStyle='#f6edd4'; gctx.font='32px sans-serif'; gctx.fillText('Light Memory', 240, 70); gctx.font='18px sans-serif'; gctx.fillStyle='#d8d0be'; gctx.fillText('Watch the flashing buttons, then repeat their order.', 165, 120); drawHud(`Round ${round}/5`,'Memory mode'); }
    drawBoard(); state.cleanup=()=>{};
  }

  // ------- Day 21: Train -------
  function gameTrain(){
    const orderSets=[['🎁','⭐','🍪'],['🔔','🎁','🧸'],['🍭','⭐','🎁'],['🧸','🍪','🔔'],['⭐','🍭','🎁']];
    const card=sideCard('How to Play','<p>Load the gifts in the right sequence. Complete <strong>5 orders</strong>.</p><div id="trainOrder"></div><div id="trainItems" class="actions"></div>');
    const orderEl=card.querySelector('#trainOrder'); const itemsEl=card.querySelector('#trainItems');
    actionButtons([{text:'Start Game',onClick:start}]);
    const icons=['🎁','⭐','🍪','🔔','🧸','🍭']; let round=0,order=[],pos=0;
    function render(){ orderEl.innerHTML=`<p>Order: ${order.map((x,i)=>`<span style="padding:6px 8px;border-radius:8px;background:${i<pos?'rgba(82,188,117,.35)':'rgba(255,255,255,.06)'}">${x}</span>`).join(' ')}</p>`; itemsEl.innerHTML=''; icons.forEach(ic=>{ const b=document.createElement('button'); b.textContent=ic; b.addEventListener('click',()=>pick(ic)); itemsEl.appendChild(b); }); draw(); }
    function start(){ round=0; next(); }
    function next(){ if(round>=5){ reward(21,'Midnight Gift Train'); setStatus('All presents delivered on time!'); return; } order = orderSets[round]; pos=0; round++; setStatus(`Round ${round} · Load in order`); setProgress((round-1)/5*100); render(); }
    function pick(ic){ if(ic===order[pos]){ pos++; render(); if(pos===order.length){ setProgress((round)/5*100); gameDelay(next,450); } } else setStatus('Not quite! Look at the order again.'); }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); gctx.fillStyle='#71401f'; gctx.fillRect(50,320,600,8); for(let i=0;i<10;i++) gctx.fillRect(70+i*56,328,16,18); gctx.fillStyle='#d34d4d'; gctx.fillRect(150,240,90,60); gctx.fillStyle='#ffd76f'; gctx.fillRect(248,255,68,45); gctx.fillStyle='#4aa0d8'; gctx.fillRect(324,260,60,40); gctx.fillStyle='#0f1820'; [170,216,280,350,390].forEach(x=>{gctx.beginPath(); gctx.arc(x,312,18,0,Math.PI*2); gctx.fill();}); drawHud(`Round ${round}/5`,'Load gifts in order'); }
    draw(); state.cleanup=()=>{};
  }

  // ------- Day 22: Hidden -------
  function gameHidden(){
    sideCard('How to Play','<p>Find <strong>8</strong> hidden glimmers inside the snow globe. Tap each one.</p>');
    actionButtons([{text:'Start Game',onClick:start},{text:'Reset',secondary:true,onClick:start}]);
    let objs=[];
    function start(){
      objs=[]; for(let i=0;i<8;i++) objs.push({x:140+Math.random()*420,y:120+Math.random()*190,r:8+Math.random()*7,found:false}); setStatus('Search for eight hidden sparkles'); setProgress(0); draw(); gameCanvas.addEventListener('pointerdown',click); state.cleanup=()=>gameCanvas.removeEventListener('pointerdown',click);
    }
    function click(e){ const r=gameCanvas.getBoundingClientRect(); const x=(e.clientX-r.left)*700/r.width,y=(e.clientY-r.top)*420/r.height; objs.forEach(o=>{ if(!o.found && Math.hypot(x-o.x,y-o.y)<o.r+8){ o.found=true; setProgress(objs.filter(o=>o.found).length/8*100); burst(r.left+x/700*r.width,r.top+y/420*r.height,12,'#fff'); }}); draw(); if(objs.every(o=>o.found)){ reward(22,'Snow Globe Secrets'); setStatus('You found every secret sparkle!'); } }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); gctx.strokeStyle='#d2e0ff'; gctx.lineWidth=6; gctx.beginPath(); gctx.arc(350,195,140,0,Math.PI*2); gctx.stroke(); gctx.fillStyle='rgba(157,219,255,.08)'; gctx.fill(); gctx.fillStyle='#e9f6ff'; gctx.fillRect(280,330,140,16); gctx.fillStyle='#704f35'; gctx.fillRect(250,346,200,22); objs.forEach((o,idx)=>{ if(o.found){ gctx.fillStyle='#ffe396'; gctx.beginPath(); gctx.arc(o.x,o.y,o.r,0,Math.PI*2); gctx.fill(); } else { gctx.fillStyle='rgba(255,255,255,.16)'; gctx.beginPath(); gctx.arc(o.x,o.y,o.r,0,Math.PI*2); gctx.fill(); } }); drawHud(`Found ${objs.filter(o=>o.found).length}/8`,'Tap the faint glimmers'); }
  }

  // ------- Day 23: Maze -------
  function gameMaze(){
    sideCard('How to Play','<p>Use arrow keys to guide the little star to its present.</p>');touchPad([['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight']]);
    actionButtons([{text:'Start Game',onClick:start},{text:'Reset',secondary:true,onClick:start}]);
    const map=[
      '####################',
      '#S   #      #     G#',
      '# ## # #### # ######',
      '# ## #    # #      #',
      '#    #### # ###### #',
      '####      #      # #',
      '#    ##########  # #',
      '# #            #   #',
      '# ################# #',
      '#                  #',
      '####################'
    ];
    let pos={x:1,y:1}; const cell=30, ox=50, oy=45;
    function start(){ pos={x:1,y:1}; draw(); setStatus('Navigate the star through the maze'); window.addEventListener('keydown',key); state.cleanup=()=>window.removeEventListener('keydown',key); }
    function key(e){ const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}; if(!dirs[e.key]) return; const [dx,dy]=dirs[e.key]; const nx=pos.x+dx, ny=pos.y+dy; if(map[ny][nx] !== '#'){ pos={x:nx,y:ny}; draw(); if(map[ny][nx]==='G'){ reward(23,'Snowy Maze'); setStatus('The present is yours!'); } } }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); for(let y=0;y<map.length;y++) for(let x=0;x<map[y].length;x++){ const ch=map[y][x]; if(ch==='#'){ gctx.fillStyle='#395b4d'; gctx.fillRect(ox+x*cell,oy+y*cell,cell,cell);} else { gctx.fillStyle='rgba(255,255,255,.03)'; gctx.fillRect(ox+x*cell,oy+y*cell,cell,cell);} if(ch==='G'){ gctx.fillStyle='#c43a49'; gctx.fillRect(ox+x*cell+4,oy+y*cell+4,cell-8,cell-8); } }
      gctx.fillStyle='#ffed9b'; gctx.beginPath(); gctx.arc(ox+pos.x*cell+15,oy+pos.y*cell+15,10,0,Math.PI*2); gctx.fill(); drawHud('Maze','Reach the red gift'); }
  }

  // ------- Day 24: Sorter -------
  function gameSorter(){
    touchPad([['←','ArrowLeft'],['→','ArrowRight']]);
    sideCard('How to Play','<p>Move the sorter left and right to catch <strong>18</strong> falling gifts.</p>');
    actionButtons([{text:'Start Game',onClick:start},{text:'Play Again',secondary:true,onClick:start}]);
    let belt, items, score, running;
    function start(){ belt=350; items=[]; score=0; running=true; setStatus('Move the sorter with the arrow keys'); window.addEventListener('keydown',key); state.cleanup=()=>{running=false;window.removeEventListener('keydown',key)}; tick(); }
    function key(e){ if(e.key==='ArrowLeft') belt-=60; if(e.key==='ArrowRight') belt+=60; belt=Math.max(110,Math.min(590,belt)); }
    function tick(){ if(!running) return; if(Math.random()<0.05) items.push({x:[160,280,400,520][Math.floor(Math.random()*4)],y:-20,c:['#d95d5d','#60d6ff','#efc25a'][Math.floor(Math.random()*3)]}); items.forEach(it=>it.y+=3); items.forEach((it,i)=>{ if(it.y>340){ const target = it.x<220?160:it.x<340?280:it.x<460?400:520; if(Math.abs(belt-target)<30) score++; items.splice(i,1); setProgress(score/18*100); } }); if(score>=18){ running=false; reward(24,'Toy Factory'); setStatus('The gift factory is running perfectly!'); return; } draw(); state.raf=requestAnimationFrame(tick); }
    function draw(){ gctx.clearRect(0,0,700,420); drawBackdrop(); [160,280,400,520].forEach((x,i)=>{ gctx.fillStyle=['#7b1f29','#1f4967','#8a6a18','#345d3f'][i]; gctx.fillRect(x-38,360,76,46); }); items.forEach(it=>{ gctx.fillStyle=it.c; gctx.fillRect(it.x-20,it.y,40,32); gctx.fillStyle='rgba(255,255,255,.6)'; gctx.fillRect(it.x-3,it.y,6,32); gctx.fillRect(it.x-20,it.y+12,40,6); }); gctx.fillStyle='#f4ead3'; gctx.fillRect(belt-48,330,96,16); gctx.fillStyle='#b47a3b'; gctx.fillRect(belt-12,300,24,36); drawHud(`Score ${score}/18`,'Use left / right to move'); }
  }

  // ------- Day 25: Finale -------
  function gameFinale(){
    sideCard('The Grand Finale','<p>Start the grand lighting ceremony, then claim your final Christmas star.</p>');
    actionButtons([{text:'Begin Celebration',onClick:start},{text:'Off',secondary:true,onClick:closeModal}]);
    function start(){
      let t=0; setStatus('Let the celebration begin...');
      function animate(){ t++; gctx.clearRect(0,0,700,420); drawBackdrop();
        const glow=50+Math.sin(t/8)*10; gctx.fillStyle=`rgba(255,220,150,.16)`; gctx.beginPath(); gctx.arc(350,210,glow*3,0,Math.PI*2); gctx.fill();
        for(let i=0;i<12;i++){ const ang=i*Math.PI/6 + t*.04; const x=350+Math.cos(ang)*140, y=210+Math.sin(ang)*110; gctx.fillStyle=['#ff646b','#ffe16f','#67d0ff','#fff'][i%4]; gctx.beginPath(); gctx.arc(x,y,10+Math.sin(t/9+i)*3,0,Math.PI*2); gctx.fill(); }
        gctx.fillStyle='#fff7d8'; gctx.font='42px serif'; gctx.fillText('Merry Christmas', 175, 190); gctx.font='20px sans-serif'; gctx.fillText(`You have lit ${completedCount()} / 13 stars`, 245, 230);
        drawHud('Finale','The whole room comes to life');
        if(t%8===0) burst(window.innerWidth*(0.35+Math.random()*0.3), window.innerHeight*(0.22+Math.random()*0.3), 16);
        if(t<220) state.raf=requestAnimationFrame(animate); else { reward(25,'Christmas Grand Finale'); setStatus('Grand finale complete!'); }
      }
      animate();
    }
    gctx.clearRect(0,0,700,420); drawBackdrop(); gctx.fillStyle='#f6edd5'; gctx.font='34px serif'; gctx.fillText('Final Christmas Celebration', 150, 120); gctx.font='18px sans-serif'; gctx.fillStyle='#e5d7ba'; wrapText(gctx, 'Begin the celebration and watch the magical Christmas room come to life.', 120, 190, 470, 30); state.cleanup=()=>{};
  }

  // ------- Helpers -------
  function drawBackdrop(){
    gctx.fillStyle='#0b1724'; gctx.fillRect(0,0,700,420);
    gctx.fillStyle='rgba(255,255,255,.04)'; for(let i=0;i<30;i++) gctx.fillRect((i*97)%700,(i*53)%420,2,2);
    gctx.fillStyle='#80563a'; gctx.fillRect(0,380,700,40);
    gctx.fillStyle='rgba(255,210,140,.12)'; gctx.beginPath(); gctx.ellipse(350,390,260,40,0,0,Math.PI*2); gctx.fill();
  }
  function drawHud(left,right){
    gctx.fillStyle='rgba(0,0,0,.35)'; gctx.fillRect(18,16,180,34); gctx.fillRect(510,16,172,34);
    gctx.fillStyle='#fff'; gctx.font='16px sans-serif'; gctx.fillText(left,30,38); gctx.fillText(right,526,38);
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight){
    const words=text.split(''); let line='';
    for(let n=0;n<words.length;n++){
      const testLine=line+words[n]; const metrics=ctx.measureText(testLine); const testWidth=metrics.width;
      if(testWidth>maxWidth && n>0){ ctx.fillText(line,x,y); line=words[n]; y+=lineHeight; } else line=testLine;
    }
    ctx.fillText(line,x,y);
  }


 return {openDay,closeModal,getDayGames:()=>dayGames,completed:()=>state.progress.completed,completedCount};
}
