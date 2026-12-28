(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const data = window.scrapbook;
  const pages = data.pages;
  const hasLetter = !!data.letter.trim();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const alt = {
    "01":"Together in a café mirror", "02":"Cheek to shoulder", "03":"Outside together in the daylight",
    "04":"Smiling against a shoulder", "05":"Leaning together in the mirror", "06":"Drinks under city lights",
    "07":"A smile under the lights", "08":"Resting on a shoulder by the wooden wall",
    "09":"A late-night video call, asleep on one side and watching on the other",
    "10":"A selfie under a bright light", "11":"A close-up together at night",
    "12":"A little pink star on her cheek", "13":"A candid photo together", "14":"Sitting together under the flowers"
  };
  let active = "intro", index = 0, timer = 0, running = false, dragging = false, animation, zoomAnimation;
  let sealTimer, toastTimer, lastTouch = 0, heartBeat = 0;
  const song = $("song"), viewer = $("viewer"), letter = $("letter");
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const src = page => 'photos/'+page.photo+'.webp';
  const anim = (el,frames,options) => {
    if (reduced.matches || !el.animate) return null;
    return el.animate(frames, options);
  };
  const imageFor = page => {
    const pic = new Image();
    pic.alt = alt[page.photo] || "Scrapbook photo";
    pic.draggable = false;
    pic.src = src(page);
    return pic;
  };
  const pad = n => String(n).padStart(2,"0");
  $("date").textContent = data.date;
  $("envelope").hidden = !hasLetter;
  $("letterBody").textContent = data.letter;
  $("signature").textContent = data.signature;
  $("endingTitle").textContent = hasLetter ? "A letter for you" : "One Month of Us";
  $("lastAction").innerHTML = hasLetter ? icon('mail')+"Open letter" : icon('book')+"Play again";

  // Tiny paper confetti around the edges, away from the pictures.
  [[6,19,20],[19,10,11],[84,14,19],[92,30,12],[10,37,11],[3,56,18],[92,62,24],[13,80,19],[84,86,13],[23,92,9],[74,7,10],[67,94,16],[4,90,8],[96,80,11],[28,26,9]].forEach(([x,y,s],i)=>{
    $("drift").insertAdjacentHTML('beforeend',icon(i%3===1?'star':i%4===0?'sketch':'heart'));
    const e=$("drift").lastElementChild;
    e.style.cssText="left:"+x+"%;top:"+y+"%;width:"+s+"px;height:"+s+"px;--a:"+(i%3===1?.66:.38)+";--speed:"+(3+i%4)+"s;--r:"+(i%2?12:-32)+"deg;--start:-"+i*.71+"s";
  });
  function burst(x,y,n=12) {
    if (reduced.matches) return;
    const host = $("hearts");
    const colors = ['#e04462','#faa5a3','#d32140','#ecaf3e','#f86e81'];
    for(let i=0;i<n;i++) {
      host.insertAdjacentHTML('beforeend', icon(i%5===1?'star':'heart'));
      const h=host.lastElementChild, size=10+Math.random()*17, dx=(Math.random()-.5)*190, dy=55+Math.random()*135;
      Object.assign(h.style,{left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px',color:colors[i%5]});
      const a=anim(h,[
        {transform:'translate(0,0) scale(.3)',opacity:0},
        {opacity:1,offset:.16},
        {transform:'translate('+dx+'px,'+(-dy)+'px) rotate('+(dx*.6)+'deg) scale(1)',opacity:0}
      ],{duration:720+Math.random()*600,delay:i*19,easing:'cubic-bezier(.16,.6,.4,1)'});
      if(a) a.onfinish=()=>h.remove();else h.remove();
    }
  }
  function pop(el,amount) {
    const box=el.getBoundingClientRect();
    burst(box.left+box.width*.5,box.top+box.height*.35,amount);
  }
  all('[data-pal]').forEach(pal=>pal.onclick=()=>{
    const left=pal.dataset.pal==='theo';
    const sticker=pal.querySelector('.sticker');
    anim(sticker,[{transform:'rotate(0)'},{transform:'translateY(-18%) rotate('+(left?10:-10)+'deg) scale(1.08)'},{transform:'translateY(1%) scale(1.06,.93)'},{transform:'translateY(-5%) rotate(-4deg)'},{transform:'none'}],{duration:690,easing:'ease-in-out'});
    pop(pal,10);
    const t=Date.now();
    if(t-heartBeat<2400 && lastTouch!==pal.dataset.pal){
      const pair=all('#'+active+' .pal');
      pair.forEach((el,i)=>anim(el,[{translate:'0'},{translate:(i?-14:14)+'% -12%'},{translate:'0'}],{duration:740,easing:'ease-in-out'}));
      const b=pal.getBoundingClientRect();burst(innerWidth/2,b.top+20,25);
    }
    lastTouch=pal.dataset.pal;heartBeat=t;
  });
  // Keep one track and one preference across the cover, photo viewer and letter.
  const musicKey = 'one-month-of-us:music-off';
  const musicButton = $("musicButton");
  for (const dialog of [viewer, letter]) {
    const button = musicButton.cloneNode(true);
    button.removeAttribute("id");
    dialog.querySelector(".close").after(button);
  }
  const controls = all(".song-control");
  function syncMusic() {
    for (const button of controls) {
      button.setAttribute("aria-pressed", String(!song.paused));
      button.setAttribute("aria-label", song.paused ? "Play Sailor Song" : "Pause Sailor Song");
    }
  }
  function stopWaiting() {
    document.removeEventListener("click", firstTap, true);
  }
  async function playMusic(button) {
    try {
      await song.play();
      if (button && !song.paused) pop(button, 4);
    } catch (error) {
      // A blocked load is expected on phones. A quick pause also cancels play().
      if (button && error.name !== "AbortError") {
        $("status").textContent = "Couldn’t play the song. Tap the music note to retry.";
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => $("status").textContent = "", 2900);
      }
    }
    syncMusic();
  }
  function firstTap(event) {
    if (!event.isTrusted || musicButton.contains(event.target)) return;
    stopWaiting();
    if (song.paused) playMusic();
  }
  song.onplaying = stopWaiting;
  song.onplay = song.onpause = song.onerror = syncMusic;
  controls.forEach(button => button.onclick = () => {
    stopWaiting();
    const turnOff = !song.paused;
    if (turnOff) song.pause();
    else playMusic(button);
    syncMusic();
    try { sessionStorage.setItem(musicKey, turnOff ? "yes" : "no"); } catch {}
  });
  let mutedByChoice = false;
  try { mutedByChoice = sessionStorage.getItem(musicKey) === "yes"; } catch {}
  if (!mutedByChoice) {
    document.addEventListener("click", firstTap, true);
    playMusic();
  }
  // A playful opening sequence. Nothing typed, stored or sent.
  const cards = all("#intro .question");
  const notes = $("intro").querySelector(".notes");
  const stamps = all(".stepHearts svg");
  let card = 0, tries = 0;
  function presentCard() {
    notes.dataset.card = card;
    cards.forEach((el,i) => el.hidden = i !== card);
    stamps.forEach((el,i) => el.classList.toggle("filled",i <= card));
    if (card > 0) {
      window.scrollTo(0,0);
      cards[card].querySelector("h2").focus({preventScroll:true});
    }
    anim($("introNote"), [
      {opacity:0,transform:"translateY(18px) scale(.9) rotate(-3deg)"},
      {opacity:1,transform:"translateY(0) scale(1) rotate(0)"}
    ], {duration:390,easing:"cubic-bezier(.22,.79,.33,1.21)"});
    if (card >= 3) pop(notes.querySelector(".between"),card === 3 ? 32 : 15);
  }
  function reply(button, text) {
    const message = cards[card].querySelector(".reply");
    message.textContent = text;
    anim(message,[{opacity:.3,scale:.89},{opacity:1,scale:1}],{duration:260});
    anim(button,[{translate:"-4px"},{translate:"5px"},{translate:"-3px"},{translate:"0"}],{duration:220});
  }
  all("#intro [data-next]").forEach(button => button.onclick = () => {
    if (active !== "intro" || !cards[card].contains(button)) return;
    if (card === cards.length-1) {
      show("cover");
      revealCover();
      return;
    }
    card++;
    presentCard();
  });
  $("notHer").onclick = () => reply($("notHer"),"Psst… para kay Rheanna ’to!");
  all("#intro .calendar:not([data-next])").forEach(button => button.onclick = () => {
    reply(button,button === cards[1].querySelector(".calendar") ? "Two days later, mahbaby!" : "Two days earlier, mahbaby!");
  });
  const teasing = ["Are you sure?", "Sure na sure?", "As in, final answer na?", "Kahit konti lang?", "Baka napindot lang?", "Last na… sure ka?", "Isa pa nga, mahbaby!"];
  $("loveNo").onclick = () => {
    reply($("loveNo"),teasing[tries % teasing.length]);
    tries++;
    const positions = ["9px -13px","-7px 13px","10px 10px","-6px -10px"];
    if (!reduced.matches) $("loveNo").style.transform = "translate("+positions[(tries-1)%positions.length].replace(" ",",")+")";
    $("loveYes").style.scale = 1 + Math.min(tries,5)*.04;
    anim(notes.querySelector(".theo"),[{rotate:"0deg"},{rotate:"-13deg"},{rotate:"0deg"}],{duration:420});
  };
  presentCard();
  function show(name){
    clearTimeout(sealTimer);
    $("envelope").classList.remove('unsealed');
    stop();
    active=name;
    all('.view').forEach(e=>e.hidden=(e.id!==name));
    $("home").hidden=name==='cover';
    $("gridButton").hidden=name==='cover'||name==='contact';
    $("mailButton").hidden=!hasLetter||name==='end'||name==='cover';
    $("coverLetter").hidden=!hasLetter||name!=='cover';
    window.scrollTo(0,0);
    const view=$(name);
    anim(view,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
    view.tabIndex=-1;
    view.focus({preventScroll:true});
    if(name==='contact') all('.tile').forEach((t,i)=>anim(t,[{opacity:0,translate:'0 18px'},{opacity:1,translate:'0'}],{duration:300,delay:i*35,fill:'backwards'}));
    if(name==='end')setTimeout(()=>{if(active==='end')pop($("endingTitle"),26)},200);
  }
  const thumbs=[], tiles=[];
  pages.forEach((page,i)=>{
    for(const wall of [false,true]){
      const btn=document.createElement('button');
      btn.setAttribute('aria-label','View photo '+(i+1));
      const im=imageFor(page);
      if(wall){btn.className='tile';btn.innerHTML='<span class="tape"></span>';}
      btn.append(im);
      btn.onclick=()=>openPage(i);
      $(wall?'tiles':'roll').append(btn);
      (wall?tiles:thumbs).push(btn);
    }
  });
  // Preserve the source photo for full view. The two call windows share a single original.
  function mountPhoto(frame,p) {
    const pairs={"03":"04","06":"07","07":"06","08":"14","13":"08","14":"13"};
    const pic=imageFor(p);
    frame.className='photo'+p.photo;
    frame.replaceChildren();
    if(p.photo==="09"){
      frame.classList.add('call');
      frame.innerHTML='<span class="crescent"></span><span class="pane sleep"></span><span class="pane watch"></span>'+icon("sketch");
      frame.querySelector('svg').classList.add("love");
      frame.querySelector('.sleep').append(pic);
      const other=imageFor(p);other.alt="";frame.querySelector('.watch').append(other);
      [[81,6,4],[63,30,2],[91,37,4],[6,77,4],[24,85,6],[37,90,3],[74,36,3],[16,91,2],[8,9,3]].forEach(([x,y,s],i)=>{
        frame.insertAdjacentHTML("beforeend",icon("star"));
        const e=frame.lastChild;e.classList.add("sky");
        e.style.cssText="left:"+x+"%;top:"+y+"%;width:"+s+"%;height:"+s+"%;animation-delay:-"+(i*.42)+"s";
      });
    }else if(pairs[p.photo]){
      frame.classList.add('montage');pic.className="primary";
      const other=imageFor({photo:pairs[p.photo]});other.alt="";other.className="secondary";
      frame.append(pic,other);frame.insertAdjacentHTML("beforeend",icon('sketch')+icon('star'));frame.lastChild.classList.add('accent');
      anim(other,[{opacity:0,scale:.6,translate:'0 30px'},{opacity:1,scale:1,translate:'0'}],{delay:220,duration:380,easing:'ease-out',fill:'backwards'});
    }else{
      const wash=imageFor(p);wash.alt="";wash.className="wash";
      frame.append(wash,pic);
    }
    return pic;
  }
  function toss(dir,distance=0) {
    if(viewer.open || reduced.matches || !document.body.animate) return;
    const ghost=$("page").cloneNode(true);
    ghost.removeAttribute("id");ghost.className='leaving';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
    ghost.querySelectorAll('[id]').forEach(el=>{el.classList.add('clone-'+el.id);el.removeAttribute('id')});
    $("deck").append(ghost);
    const leaving=anim(ghost,[{transform:'translateX('+distance+'px) rotate('+distance*.03+'deg)'},{opacity:0,transform:'translateX('+(-dir*126)+'%) rotate('+(-dir*24)+'deg)'}],{duration:370,easing:'cubic-bezier(.25,.52,.47,1)'});
    if(leaving)leaving.onfinish=()=>ghost.remove();else ghost.remove();
  }
  function render(dir=0){
    const p=pages[index];
    const count=pad(index+1)+' / '+pad(pages.length);
    $("count").textContent=$("fullCount").textContent=count;
    $("pageTitle").textContent=p.title;
    $("pageNote").textContent=p.note;
    $("writing").hidden=!p.title.trim()&&!p.note.trim();
    $("back").disabled=index===0;
    $("forward").textContent=index===pages.length-1?(hasLetter?'Letter':'Finish'):'Next';
    const frame=$("frame"),pic=mountPhoto(frame,p);
    frame.parentNode.setAttribute("aria-label","View full photo "+(index+1)+" of "+pages.length);
    thumbs.forEach((b,i)=>{[b,tiles[i]].forEach(el=>el.setAttribute('aria-current',i===index?'true':'false'))});
    const btn=thumbs[index],roll=$("roll");
    roll.scrollTo({left:btn.offsetLeft-roll.offsetLeft-(roll.clientWidth-btn.offsetWidth)/2,behavior:dir&&!reduced.matches?'smooth':'instant'});
    animation?.cancel();zoomAnimation?.cancel();
    if(!viewer.open)animation=anim($("page"),[{transform:'translateX('+((dir||1)*25)+'%) rotate('+((dir||1)*9)+'deg) scale(.91)',opacity:.2},{transform:'translateX(0) rotate(0) scale(1)',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.82,.26,1)'});
    if(running)zoomAnimation=anim(pic,[{transform:'scale(1)'},{transform:'scale(1.032)'}],{duration:5450,easing:'ease-in-out',fill:'forwards'});
    if(viewer.open)renderFull();
    if(!viewer.open && scrollY>20)window.scrollTo(0,0);
  }
  function openPage(i){
    const direction=i<index?-1:1;
    if(active!=='reader')show('reader');
    stop();index=i;render(direction);
  }
  function step(by,distance=0){
    if(index+by<0)return;
    if(index+by>=pages.length){show('end');return;}
    toss(by,distance);index+=by;render(by);
  }
  function stop(){
    running=false;clearTimeout(timer);zoomAnimation?.cancel();
    $("auto").setAttribute('aria-pressed','false');
    $("auto").setAttribute('aria-label','Play slideshow');
    $("auto").innerHTML=icon('play');
  }
  function autoplay(){
    running=true;
    $("auto").setAttribute('aria-pressed','true');
    $("auto").setAttribute('aria-label','Pause slideshow');
    $("auto").innerHTML=icon('pause');
    render();
    function schedule(){
      const text=pages[index].note;
      timer=setTimeout(()=>{
        if(!running)return;
        if(!document.hidden&&!dragging){
          // Long entries pause for manual reading, even during a slideshow.
          if($("page").getBoundingClientRect().bottom>innerHeight){stop();return;}
          step(1);
        }
        if(running)schedule();
      },5400+Math.min(16000,text.length*45));
    }
    schedule();
  }
  $("auto").onclick=()=>running?stop():autoplay();
  $("home").onclick=()=>show('cover');
  $("gridButton").onclick=()=>show('contact');
  $("resume").onclick=()=>openPage(index);
  $("openBook").onclick=()=>{pop($("openBook"));openPage(0)};
  all('.print').forEach(b=>b.onclick=()=>openPage(Math.max(0,pages.findIndex(p=>p.photo===b.dataset.photo))));
  $("back").onclick=()=>{stop();step(-1)};
  $("forward").onclick=()=>{stop();step(1)};
  $("returnPage").onclick=()=>openPage(index);
  $("mailButton").onclick=()=>show('end');
  function showLetter(){
    letter.showModal();
    letter.scrollTop=0;
  }
  $("coverLetter").onclick=showLetter;
  function readOrReplay(){
    if(!hasLetter){openPage(0);autoplay();return;}
    if($("envelope").classList.contains("unsealed"))return;
    $("envelope").classList.add("unsealed");pop($("envelope"),17);
    sealTimer=setTimeout(showLetter,reduced.matches?0:520);
  }
  $("lastAction").onclick=$("envelope").onclick=readOrReplay;
  $("fold").onclick=()=>letter.close();
  letter.onclose=()=>$("envelope").classList.remove('unsealed');
  function renderFull(){
    const im=imageFor(pages[index]);
    viewer.querySelector('.full').replaceChildren(im);
    anim(im,[{opacity:.2,scale:.96},{opacity:1,scale:1}],{duration:280});
  }
  $("enlarge").onclick=()=>{stop();viewer.showModal();renderFull()};
  function moveFull(dir){index=(index+dir+pages.length)%pages.length;render(dir)}
  all('[data-step]').forEach(b=>b.onclick=()=>moveFull(Number(b.dataset.step)));
  [viewer,letter].forEach(d=>{
    d.querySelector('.close').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
  });
  // The browser keeps vertical scrolling and pinch zoom. Only a clear horizontal
  // movement turns a page. Tapping a photo still opens the uncropped original.
  function swipes(surface,card,move){
    let start=null, dx=0, tracking=false, blockClick=false;
    const reset=()=>{start=null;dx=0;tracking=dragging=false;card.style.transform=''};
    surface.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0){reset();return}
      start={x:e.clientX,y:e.clientY};blockClick=false;
    });
    surface.addEventListener('pointermove',e=>{
      if(!start||!e.isPrimary)return;
      dx=e.clientX-start.x;
      const dy=e.clientY-start.y;
      if(!tracking && Math.abs(dy)>Math.max(8,Math.abs(dx))){reset();return}
      if(!tracking && Math.abs(dx)>9){
        tracking=dragging=true;blockClick=true;stop();animation?.cancel();
        surface.setPointerCapture(e.pointerId);
      }
      if(tracking&&!reduced.matches)card.style.transform='translateX('+dx*.8+'px) rotate('+dx*.025+'deg)';
    });
    surface.addEventListener('pointerup',()=>{
      if(!start)return;
      const turn=tracking&&Math.abs(dx)>Math.min(68,surface.clientWidth*.135),by=dx<0?1:-1;
      const distance=dx*.8;reset();if(turn)move(by,distance);
    });
    surface.addEventListener('pointercancel',reset);
    surface.addEventListener('click',e=>{if(blockClick){blockClick=false;e.preventDefault();e.stopPropagation()}},true);
  }
  swipes($("deck"),$("page"),step);
  swipes(viewer.querySelector('.full'),viewer.querySelector('.full'),moveFull);
  document.addEventListener('keydown',e=>{
    if(letter.open||active==='intro')return;
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      const dir=e.key==='ArrowRight'?1:-1;
      if(viewer.open)moveFull(dir);
      else if(active==='reader'){stop();step(dir)}
    }
    if(e.key==='Escape'&&!viewer.open&&active!=='cover')active==='contact'?openPage(index):show('cover');
  });
  function revealCover() {
    if (reduced.matches) return;
    all('.print').forEach((el,i)=>anim(el,[{opacity:0,scale:.8,translate:'0 22px'},{opacity:1,scale:1,translate:'0'}],{duration:550,delay:[160,250,30][i],fill:'backwards',easing:'cubic-bezier(.2,.9,.32,1.18)'}));
    all('#cover .pal').forEach((el,i)=>anim(el,[{opacity:0,scale:.65,translate:'0 22px'},{opacity:1,scale:1,translate:'0'}],{duration:490,delay:390+105*i,fill:'backwards',easing:'cubic-bezier(.2,.9,.32,1.24)'}));
  }
})();
