// 인터랙션 조정 — S1 비율은 0~1, 시간은 밀리초입니다.
const MOTION = {
  chile: { x: .594, y: .575 }, zoom: 3, zoomStart: .55, zoomEnd: .78, photoEnd: .92, rise: 24,
  introEnd: .44, satelliteSwap: [.51,.59], satelliteExit: [.65,.69],
  groundFade: [.69,.78], groundSwap: [.83,.88], lastCaption: [.93,.98],
  closetWait: 7000, closetHint: 7000, waterStep: 520, slide: 1100, introHold: 100, hintAuto: 5000,
  loadingTick: 380, loadingCycles: 3, responseStep: 3000
};
const chapters = Object.fromEntries([...document.querySelectorAll('main > section')].map(section => [section.id, section]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const view = name => document.querySelector('[data-view="'+name+'"]');
const ease = (value,start,end) => {
  const t = Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
};
function animate(element,frames,duration,delay=0) {
  if (!reducedMotion.matches) element.animate(frames,{duration,delay,easing:'cubic-bezier(.45,0,.25,1)',fill:'backwards'});
}
function showView(section, name, fade = section !== chapters.world) {
  const current = section.querySelector('.frame:not([hidden])');
  const next = section.querySelector('[data-view="' + name + '"]');
  if (!next || next === current) return;
  if (section === chapters.question && name.startsWith('question:')) {
    fadeView(section,name,1000);
    return;
  }
  const hadFocus = current.contains(document.activeElement);
  current.getAnimations().forEach(a => a.cancel());
  current.hidden = true;
  next.hidden = false;
  updateHints();
  if (fade) animate(next, [{opacity: 0}, {opacity: 1}], 800);
  if (hadFocus) {
    next.tabIndex = -1;
    next.focus({preventScroll: true});
  }
}
// 선택한 응답에 이어 스크롤 위치에 맞춰 다음 문장을 표시합니다.
let answer;
let introTimer;
let introPassed = scrollY > chapters.question.offsetTop;
let responseTimer;
let questionReadyTimer;
let purchaseEntranceTimer;
let purchaseEntered = false;
function playQuestion(action) {
  if (answer) return;
  answer = action;
  const sequence = [answer, 'unknown', 'discarded', 'explore'];
  let index = 0;
  const next = () => {
    showView(chapters.question, 'question:' + sequence[index++], false);
    if (index < sequence.length) responseTimer = setTimeout(next, MOTION.responseStep);
    else responseTimer = undefined;
  };
  next();
}

const intro = chapters.intro;
const earth = intro.querySelector('.earth');
const titles = [...intro.querySelectorAll('.earth-caption')];
const captions = [...intro.querySelectorAll('.desert-caption')];
const satellite = intro.querySelector('.satellite');
const ground = intro.querySelector('.ground');
const alertSpot = intro.querySelector('.alert-location');
const finale = chapters.finale;
const finalEarth = finale.querySelector('.earth');
const finalLandfill = finale.querySelector('.final-landfill');
const finalMidLandfill = finale.querySelector('.final-mid-landfill');
const finalCaption = finale.querySelector('.final-caption');
const finalScene = finale.querySelector('.finale-scene');
function paintFinale(p) {
  const progress=reducedMotion.matches?1:ease(p,.08,.92);
  const photoSwap=ease(p,.12,.42);
  const spaceSwap=ease(p,.42,.72);
  finalEarth.style.transformOrigin='center center';
  finalEarth.style.transform='scale('+(3.8-2.8*progress)+')';
  finalEarth.style.opacity=spaceSwap;
  finalScene.style.setProperty('--space-opacity',spaceSwap);
  finalLandfill.style.opacity=1-photoSwap;
  finalMidLandfill.style.opacity=photoSwap*(1-spaceSwap);
  finalCaption.style.opacity=ease(p,.86,.97);
}
function paintIntro(p) {
  const m=MOTION;
  const opening=p/m.introEnd;
  const z=ease(opening,m.zoomStart,m.photoEnd);
  const scale=reducedMotion.matches?1:1+(m.zoom-1)*z;
  const layout=earth.parentNode;
  const x=layout.clientWidth/2-earth.offsetLeft-earth.offsetWidth*m.chile.x;
  const y=layout.clientHeight/2-earth.offsetTop-earth.offsetHeight*m.chile.y;
  earth.style.transformOrigin=(100*m.chile.x)+'% '+(100*m.chile.y)+'%';
  earth.style.transform='translate('+x*z+'px,'+y*z+'px) scale('+scale+')';
  const photo=ease(opening,m.zoomEnd,m.photoEnd);
  earth.style.opacity=1-photo;
  titles.forEach((el,i)=>{
    const fadeIn=i?ease(opening,(i-1)*.17+.08,(i-1)*.17+.17):1;
    el.style.opacity=fadeIn*(1-ease(opening,i*.17+.08,i===2?m.zoomStart:i*.17+.17));
  });
  satellite.style.opacity=photo;
  const landscape=ease(p,...m.groundFade);
  ground.style.opacity=landscape;
  const first=ease(opening,m.photoEnd,1), swap=ease(p,...m.satelliteSwap);
  const exit=ease(p,...m.satelliteExit), second=ease(p,...m.groundSwap), last=ease(p,...m.lastCaption);
  alertSpot.style.opacity=photo*(1-landscape);
  // 위성 원본 좌표를 cover 배율로 환산해 세로 화면에서도 표시점을 사진에 고정합니다.
  if(satellite.naturalWidth){
    const ratio=Math.max(satellite.clientWidth/satellite.naturalWidth,satellite.clientHeight/satellite.naturalHeight);
    const anchor=parseFloat(getComputedStyle(satellite).objectPosition)/100;
    alertSpot.style.width=(.273*satellite.naturalWidth*ratio)+'px';
    alertSpot.style.left=(satellite.clientWidth*anchor+(.434-anchor)*satellite.naturalWidth*ratio)+'px';
    alertSpot.style.top=(satellite.clientHeight/2-.125*satellite.naturalHeight*ratio)+'px';
  }
  // 각 글 상자는 사라진 뒤 짧은 빈 구간을 두고 다음 글이 나타납니다.
  const fades=[[null,[.50,.54]],[[.58,.62],[.66,.70]],[[.74,.78],[.82,.85]],[[.89,.92],[.94,.97]],[[.95,.975],[.985,.998]]];
  captions.forEach((el,i)=>{
    const [inRange,outRange]=fades[i];
    const enter=inRange?ease(p,...inRange):first;
    const leave=outRange?ease(p,...outRange):0;
    el.style.opacity=enter*(1-leave);
    el.style.transform='translateY('+m.rise*(1-enter)+'px)';
  });
}
const snapScenes = ['world', 'wardrobe', 'purchases', 'ecosystem', 'solutions', 'finale'].map(id => chapters[id]);
const hintTimers = new Map();
document.querySelectorAll('.overlay-hint').forEach(hint => hint.classList.add('timed-hint'));
function updateHints() {
  for (const hint of document.querySelectorAll('.timed-hint:not(.dismissed):not(.hint-visible)')) {
    const scene = hint.closest('.viewport, section');
    const frame = hint.closest('.frame');
    const rect = scene.getBoundingClientRect();
    const visible = !frame?.hidden && rect.height > 0 &&
      Math.min(rect.bottom, innerHeight) - Math.max(rect.top,0) >= innerHeight * .65;
    if (!visible) {
      clearTimeout(hintTimers.get(hint));
      hintTimers.delete(hint);
    } else if (!hintTimers.has(hint)) {
      hintTimers.set(hint, setTimeout(() => {
        hintTimers.delete(hint);
        const bounds = scene.getBoundingClientRect();
        if (!frame?.hidden && Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0) >= innerHeight*.65)
          hint.classList.add('hint-visible');
      }, 180));
    }
  }
}
let snapActive = false;
let previousScroll = scrollY;
function snapTo(target) {
  if (snapActive) return;
  const start = scrollY;
  const time = performance.now();
  snapActive = true;
  function move(now) {
    const progress = reducedMotion.matches ? 1 : Math.min(1, (now - time) / 390);
    scrollTo({top: start + (target-start) * ease(progress,0,1), behavior:'instant'});
    if (progress < 1) requestAnimationFrame(move);
    else {
      previousScroll = scrollY;
      snapActive = false;
      updateScroll();
    }
  }
  requestAnimationFrame(move);
}

function paintSnapScenes(height) {
  const position = scrollY;
  const forward = position > previousScroll;
  if (!snapActive && forward) {
    for (const scene of snapScenes) {
      const top = scene.getBoundingClientRect().top;
      if (top <= height * .75 && top + position - previousScroll > height * .75) {
        snapTo(position + top);
        break;
      }
    }
  }
  previousScroll = position;

}

function updateScroll(){
  const height = intro.querySelector('.viewport').clientHeight;
  const section = chapters.question;
  const viewport = section.querySelector('.viewport');
  const top = section.getBoundingClientRect().top;
  const travel = intro.offsetHeight - height;
  const progress = Math.max(0, Math.min(1, -intro.getBoundingClientRect().top / travel));
  paintIntro(progress);
  const finaleTravel = finale.offsetHeight - finale.querySelector('.viewport').clientHeight;
  const finaleProgress = finaleTravel > 0
    ? Math.max(0, Math.min(1, -finale.getBoundingClientRect().top / finaleTravel))
    : 0;
  paintFinale(finaleProgress);
  if (progress < .985) {
    clearTimeout(introTimer);
    introTimer = undefined;
    introPassed = false;
    const questionFrame = view('question');
    questionFrame.classList.remove('question-visible','question-ready');
    clearTimeout(questionReadyTimer);
  }
  if (!introPassed && progress >= .999) {
    if (top < 1) scrollTo({top: scrollY + top - 1, behavior: 'instant'});
    if (!introTimer) introTimer = setTimeout(async () => {
      introTimer = undefined;
      introPassed = true;
      snapTo(scrollY + section.getBoundingClientRect().top);
    }, MOTION.introHold);
  }
  viewport.style.opacity = introPassed ? 1 : 0;
  viewport.inert = !introPassed;
  const questionFrame = view('question');
  if (introPassed && !questionFrame.classList.contains('question-visible')) {
    questionFrame.classList.add('question-visible');
    clearTimeout(questionReadyTimer);
    questionReadyTimer = setTimeout(() => questionFrame.classList.add('question-ready'), 1000);
  }
  if (answer && top > height * .5) {
    clearTimeout(responseTimer);
    responseTimer = undefined;
    answer = undefined;
    showView(section, 'question', false);
  }
  if (responseTimer && top < -height * .23 && !snapActive) {
    scrollTo({top: scrollY + top + height * .23, behavior:'instant'});
    previousScroll = scrollY;
    return;
  }
  paintSnapScenes(height);
  updateHints();
  if (!purchaseEntered) {
    const purchaseRect = chapters.purchases.getBoundingClientRect();
    if (Math.min(purchaseRect.bottom,innerHeight)-Math.max(purchaseRect.top,0) >= innerHeight*.65) {
      purchaseEntered = true;
      const purchaseFrame = view('purchase');
      purchaseFrame.classList.add('purchase-question-visible');
      purchaseEntranceTimer = setTimeout(() => purchaseFrame.classList.add('purchase-form-visible'), 1000);
    }
  }
}
let queued=false;
function schedule(){
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;updateScroll();});
}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
addEventListener('load',schedule);
updateScroll();

// S3·S6·S7 — 상세 상자를 하나의 레이어로 묶어 위에서 아래로 엽니다.
function preparePanel(frame){
  const panel=frame.querySelector('.panel');
  const group=document.createElement('div');
  group.className='panel-content';
  for(const el of [...frame.children].slice([...frame.children].indexOf(panel))){
    if(!el.matches('button') && !(frame.closest('#solutions') && parseFloat(el.style.left)<30)) group.append(el);
  }
  frame.append(group);
  return group;
}
const percent=(el,key)=>parseFloat(el.style[key]);
for(const frame of chapters.world.querySelectorAll('.frame')){
  const parts=[...frame.children].filter(el=>el.matches('img[src*="worldmap"],.map-pin'));
  if(!parts.length)continue;
  const wrap=document.createElement('div');wrap.className='map-world';
  parts[0].before(wrap);wrap.append(...parts);
}
async function zoomMap(frame, pin) {
  const world = frame.querySelector('.map-world');
  const detail = frame.querySelector('.panel-content');
  const connector = frame.querySelector('.map-connector');
  const panel = detail.querySelector('.panel');
  const x = percent(pin, 'left') + percent(pin, 'width') / 2;
  const y = percent(pin, 'top') + percent(pin, 'height') / 2;
  const panelWidth = percent(panel, 'width');
  const panelLeft = x < 50 ? 44 : 5;
  const targetX = x < 50 ? 31 : 69;
  const targetY = 50;
  detail.style.translate = (panelLeft - percent(panel, 'left')) + '% 0';
  const line = connector.querySelector('line');
  line.setAttribute('x1', targetX);
  line.setAttribute('y1', targetY);
  line.setAttribute('x2', x < 50 ? panelLeft : panelLeft + panelWidth);
  line.setAttribute('y2', Math.max(percent(panel, 'top'), Math.min(targetY, percent(panel, 'top') + percent(panel, 'height'))));
  world.getAnimations().forEach(animation => animation.cancel());
  world.style.transformOrigin = x + '% ' + y + '%';
  // 세계 지도는 원래 크기를 유지해 전체화면에서 남북 경계가 잘리지 않도록 합니다.
  const transform = 'translate(' + (targetX-x) + '%,' + (targetY-y) + '%) scale(2.4)';
  const overlay = [detail, connector];
  overlay.forEach(el => el.style.visibility = 'hidden');
  world.style.transform = transform;
  if (!reducedMotion.matches) {
    const zoom = world.animate([{transform:'none'}, {transform}], {duration:1400,easing:'cubic-bezier(.45,0,.25,1)'});
    await zoom.finished.catch(() => {});
    if (zoom.playState !== 'finished' || frame.hidden) return;
  }
  overlay.forEach(el => {
    el.style.visibility = '';
    animate(el, [{opacity:0},{opacity:1}], 550);
  });
}
function dismissHint(hint){
  hint.classList.add('dismissed');
  const frame=hint.closest('.frame');
  if(frame&&frame.dataset.view==='map')frame.classList.add('pins-on');
}
for(const frame of document.querySelectorAll('#world .frame:has(.panel),#solutions .frame:has(.panel),#ecosystem .frame:has(.panel)')){
  const group=preparePanel(frame);
  if(!frame.closest('#world'))continue;
  const pin=frame.querySelector('[data-action="country-'+frame.dataset.view.split(':')[1]+'"]');
  const box=group.querySelector('.panel'), labels=group.querySelectorAll('.size-18');
  const x=percent(pin,'left')+percent(pin,'width')/2,y=percent(pin,'top')+percent(pin,'height')/2;
  const px=Math.min(Math.max(x,percent(box,'left')),percent(box,'left')+percent(box,'width'));
  const py=Math.min(Math.max(y,percent(box,'top')),percent(box,'top')+percent(box,'height'));
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'line');
  svg.classList.add('map-connector');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
  for(const [key,value] of Object.entries({x1:x,y1:y,x2:px,y2:py,stroke:'white','stroke-width':1.5,'vector-effect':'non-scaling-stroke'}))line.setAttribute(key,value);
  svg.append(line);frame.insertBefore(svg,group);
  const panelLeft=percent(box,'left'), panelWidth=percent(box,'width');
  const padding=percent(labels[0],'left')-panelLeft;
  const firstRowTop=percent(labels[0],'top');
  const valueLeft=panelLeft+panelWidth*.22;
  const valueRight=panelLeft+panelWidth-padding;
  const rowStep=Math.max(3.4,(percent(labels[2],'top')-percent(labels[0],'top'))*1.55);
  box.style.height=(percent(box,'height')+rowStep*1.2)+'%';
  labels.forEach((label,index)=>{
    const row=Math.floor(index/2);
    label.style.top=(firstRowTop+row*rowStep)+'%';
    label.style.lineHeight='1.2';
    label.style.whiteSpace='normal';
    if(index%2===0){
      label.style.left=(panelLeft+padding)+'%';
      label.style.width=(valueLeft-panelLeft-padding-1.8)+'%';
      label.style.textAlign='left';
    }else{
      label.style.left=valueLeft+'%';
      label.style.width=(valueRight-valueLeft)+'%';
      label.style.maxWidth=(valueRight-valueLeft)+'%';
      label.style.textAlign='left';
      label.classList.add('map-value');
    }
  });
  const divider=document.createElement('i');divider.className='map-divider';
  divider.style.left=(valueLeft-1.1)+'%';divider.style.top=firstRowTop+'%';
  divider.style.height=(rowStep*2.55)+'%';group.append(divider);
}

const openCloset=view('closet:open');
const garments=[...openCloset.querySelectorAll('.garment-hit')];
function addImage(button,src){
  const img=new Image();img.alt='';img.src='images/'+src+'.png';button.prepend(img);
}
garments.forEach((button, index) => {
  addImage(button, ['4-3_shirt_clean', '4-4_blouse_clean', '4-5_jeans_clean'][index]);
});
for(const button of document.querySelectorAll('#solutions [data-view="solutions"] .role-hit')){
  const icon=button.previousElementSibling;
  if(!icon?.matches('img.artwork'))continue;
  const enter=()=>icon.classList.add('role-hover');
  const leave=()=>icon.classList.remove('role-hover');
  button.addEventListener('pointerenter',enter);
  button.addEventListener('pointerleave',leave);
  button.addEventListener('focus',enter);
  button.addEventListener('blur',leave);
}

const ecoHitLayout=[
  {top:8.0556,height:21.8144},
  {top:30.3704,height:23.7592},
  {top:54.6296,height:38.3333}
];
for(const [i,b] of [...view('ecosystem').querySelectorAll('.eco-hit')].entries()){
  const detail=view('ecosystem:'+i),layer=detail.querySelector('.dim-screen + img');
  const originalEarthLeft=32.9115;
  const detailOrigin=detail.querySelector('.dim-screen');
  b.style.left=(percent(layer,'left')+originalEarthLeft-percent(detailOrigin,'left'))+'%';
  b.style.width=layer.style.width;
  const originalTop=percent(layer,'top'),originalHeight=percent(layer,'height');
  const layout=ecoHitLayout[i];
  b.style.top=layout.top+'%';
  b.style.height=layout.height+'%';
  addImage(b,['6-1_air','6-2_soil','6-3_ocean'][i]);
  const overlay=b.querySelector('img');
  overlay.style.position='absolute';
  overlay.style.left='0';
  overlay.style.top=((originalTop-layout.top)/layout.height*100)+'%';
  overlay.style.width='100%';
  overlay.style.height=(originalHeight/layout.height*100)+'%';
  overlay.style.objectFit='fill';
}
let opened=false;
function fadeView(section,name,duration=700){
  const current=section.querySelector('.frame:not([hidden])');
  const next=view(name);
  if(!current||!next||current===next)return;
  if(reducedMotion.matches){current.hidden=true;next.hidden=false;updateHints();return;}
  next.hidden=false;
  next.style.opacity='0';
  next.style.zIndex='2';
  current.style.opacity='1';
  current.style.zIndex='1';
  current.inert=true;
  const token=Symbol(name);
  section._fadeToken=token;
  current.animate([{opacity:1},{opacity:0}],{duration,easing:'ease',fill:'forwards'});
  next.animate([{opacity:0},{opacity:1}],{duration,easing:'ease',fill:'forwards'});
  updateHints();
  setTimeout(()=>{
    if(section._fadeToken!==token)return;
    current.hidden=true;current.inert=false;current.style.opacity='';current.style.zIndex='';
    next.style.opacity='';next.style.zIndex='';
    updateHints();
  },duration+30);
}
function openWardrobe(){
  fadeView(chapters.wardrobe,'closet:open');
  opened=true;
  updateHints();
}
function moveFrom(el,source,duration){
  const end=el.getBoundingClientRect();
  const dx=source.left+source.width/2-end.left-end.width/2,dy=source.top+source.height/2-end.top-end.height/2;
  animate(el,[{transform:'translate('+dx+'px,'+dy+'px) scale('+source.width/end.width+','+source.height/end.height+')'},{transform:'none'}],duration);
}
for (const frame of chapters.wardrobe.querySelectorAll('.frame[data-view^="closet:"]')) {
  if (frame.dataset.view === 'closet:open') continue;
  const viewPart=frame.dataset.view.split(':')[1];
  const garmentIndex=parseInt(viewPart,10);
  const title=[...frame.querySelectorAll('.size-60')].find(el=>parseFloat(el.style.left)<50);
  const english=frame.querySelector('.size-24');
  if(title){title.style.left='18.5%';title.style.top='84.3%';}
  if(english){
    english.style.left=garmentIndex===1?'32.5%':'29.3%';
    english.style.top='87.8%';
  }
  const pointer=frame.querySelector('.callout-line');
  if(pointer){
    pointer.style.left='32%';
    pointer.style.width='17.7%';
    pointer.style.translate='5px 0';
  }
  if(frame.dataset.view.endsWith('-time')){
    frame.querySelectorAll('.copy').forEach(label => {
      if (parseFloat(label.style.left) >= 77) label.classList.add('duration-value');
    });
    const rules=[...frame.querySelectorAll('.rule')];
    rules.forEach((rule,index)=>{
      const previous=rules[index-1];
      if(index===rules.length-1||(previous&&Math.abs(parseFloat(rule.style.top)-parseFloat(previous.style.top))<.5))rule.remove();
    });
  }
}
function garmentDetails(key,button){
  const start=button.getBoundingClientRect();
  const pickedFromCloset=button.matches('.garment-hit');
  openCloset.classList.add('closet-dimmed');
  const frame=view('closet:'+key);
  frame.classList.remove('wardrobe-panel-revealed');
  if(pickedFromCloset){
    frame.classList.remove('wardrobe-left-ready');
    frame.classList.add('wardrobe-panel-pending');
  }else{
    frame.classList.remove('wardrobe-panel-pending');
    frame.classList.add('wardrobe-left-ready');
  }
  const revealItems=[...frame.children].filter(el=>
    el.matches('.outline,.callout-line,.detail-exit') || parseFloat(el.style.left)>=50
  );
  revealItems.forEach(el=>el.classList.add('wardrobe-panel-part'));
  frame.querySelectorAll('.size-60,.size-24').forEach(el=>{
    if(parseFloat(el.style.left)<50)el.classList.add('wardrobe-left-label','wardrobe-label-fixed');
  });
  showView(chapters.wardrobe,frame.dataset.view,false);
  if(pickedFromCloset){
    moveFrom(frame.querySelector('.outline + img'),start,MOTION.slide);
    if(reducedMotion.matches)frame.classList.add('wardrobe-left-ready');
  }else frame.classList.add('wardrobe-left-ready');

  const labels=frame.querySelectorAll('.size-28');
  const waterMarks=[...frame.querySelectorAll('.water-mark')];
  const groups=[
    [frame.querySelector('img[src$="water1.png"]')],
    [labels[0]],
    [frame.querySelector('img[src$="water2.png"]')],
    [labels[1]],
    [waterMarks[1]],
    [...frame.querySelectorAll('img[src$="water3.png"]')],
    waterMarks.filter((_,index)=>index!==1),
    [frame.querySelector('.size-36')]
  ];
  const revealDelay=reducedMotion.matches?0:(pickedFromCloset?MOTION.slide+350:260);
  if(pickedFromCloset&&!reducedMotion.matches){
    setTimeout(()=>{
      if(!frame.hidden)frame.classList.add('wardrobe-left-ready');
    },MOTION.slide);
  }
  setTimeout(()=>{
    if(frame.hidden)return;
    frame.classList.remove('wardrobe-panel-pending');
    frame.classList.add('wardrobe-panel-revealed');
    if(!pickedFromCloset)return;
    groups.forEach((elements,i)=>{
      for(const el of elements.filter(Boolean))animate(el,[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],700,(i+1)*MOTION.waterStep);
    });
  },revealDelay);
}
function openDetail(section,name,i){
  const base=view(name),frame=view(name+':'+i);
  const original=name==='ecosystem'?base.querySelectorAll('.eco-hit')[i]:base.querySelectorAll('img')[i];
  const start=original.getBoundingClientRect();
  showView(section,frame.dataset.view);
  if(name==='ecosystem'){
    // 전체 단면 이미지와 오버레이를 따로 이동시키면 같은 이미지가 두 장 겹쳐 보입니다.
    // 상세 화면은 한 장만 고정해 보여주고, 선택 영역의 시각 라벨만 좌우로 움직입니다.
    const selected=frame.querySelector('[data-action="eco-back"]');
    if(selected)selected.animate(
      [{translate:'0 0'},{translate:'8px 0'},{translate:'0 0'}],
      {duration:900,iterations:3,easing:'ease-in-out'}
    );
  }else{
    moveFrom(frame.firstElementChild,start,MOTION.slide);
  }
}
const baseViews={world:'map',wardrobe:'closet:open',ecosystem:'ecosystem',solutions:'solutions'};
for (const section of [chapters.ecosystem]) {
  for (const frame of section.querySelectorAll('.frame[data-view*=":"]')) {
    if (frame.dataset.view === 'closet:open') continue;
    const exit=document.createElement('button');
    exit.type='button';exit.className='placed detail-exit';exit.textContent='×';
    exit.setAttribute('aria-label','나가기');exit.dataset.action='exit-detail';
    exit.style.cssText='left:94%;top:4%;width:4%;height:7%';
    frame.append(exit);
  }
}
for (const frame of chapters.wardrobe.querySelectorAll('.frame[data-view^="closet:"]')) {
  if (frame.dataset.view === 'closet:open') continue;
  const exit=document.createElement('button');
  exit.type='button';exit.className='placed detail-exit';exit.textContent='×';
  exit.setAttribute('aria-label','나가기');exit.dataset.action='exit-detail';
  exit.style.cssText='left:94%;top:4%;width:4%;height:7%';
  frame.append(exit);
}
// 상세 패널의 닫기 버튼을 해당 패널의 우측 상단 모서리에 고정합니다.
for (const exit of document.querySelectorAll('.frame .detail-exit')) {
  const frame = exit.closest('.frame');
  const box = frame?.querySelector('.panel, .outline');
  if (!box) continue;
  const centerX = percent(box,'left') + percent(box,'width');
  const centerY = percent(box,'top');
  exit.style.left = (centerX - percent(exit,'width') / 2) + '%';
  exit.style.top = (centerY - percent(exit,'height') / 2) + '%';
}
for (const frame of chapters.wardrobe.querySelectorAll('.frame[data-view$="-time"]')) {
  const base=view(frame.dataset.view.replace(/-time$/,''));
  const titles=frame.querySelectorAll('.size-60');
  const baseTitles=base?.querySelectorAll('.size-60');
  const english=frame.querySelector('.size-24');
  const baseEnglish=base?.querySelector('.size-24');
  if(titles.length>1&&baseTitles?.length>1){
    titles[titles.length-1].style.left=baseTitles[baseTitles.length-1].style.left;
    titles[titles.length-1].style.top=baseTitles[baseTitles.length-1].style.top;
  }
  if(english&&baseEnglish){
    english.style.left=baseEnglish.style.left;
    english.style.top=baseEnglish.style.top;
  }
  [...frame.querySelectorAll('.size-60,.size-24')].forEach(el=>{
    if(parseFloat(el.style.left)<50)el.classList.add('wardrobe-left-label','wardrobe-label-fixed');
  });
  const pointer=frame.querySelector('.callout-line');
  if(pointer){pointer.style.left='32%';pointer.style.width='17.7%';}
}
// 물 사용량과 분해 소요시간을 텍스트 패널 안의 두 탭으로 전환합니다.
for (const key of ['0','1','2']) {
  for (const isTime of [false,true]) {
    const frame = view('closet:' + key + (isTime ? '-time' : ''));
    for (const [mode,label,left] of [
      ['water','물 사용량',52],
      ['time','분해 소요 시간',74.3]
    ]) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'placed garment-tab';
      tab.dataset.action = 'garment-tab-' + mode + '-' + key;
      tab.textContent = label;
      tab.setAttribute('aria-pressed',String(isTime === (mode === 'time')));
      tab.style.cssText = 'left:' + left + '%;top:10.2%;width:19.8%;height:7.2%';
      frame.append(tab);
    }
  }
}
// 상세 글을 닫을 때 왼쪽 사진이 처음 있던 자리로 되돌아갑니다.
function backTo(section){
  const current=section.querySelector('.frame:not([hidden])');
  const index=Number(current.dataset.view.split(':')[1]);
  const base=view(baseViews[section.id]);
  const isEco=section===chapters.ecosystem;
  const target=isEco?base.querySelectorAll('.eco-hit')[index]:base.querySelectorAll('img')[index];
  const sourceElement=isEco?current.querySelector('.dim-screen + img'):current.firstElementChild;
  const source=sourceElement.getBoundingClientRect();
  showView(section,baseViews[section.id]);
  moveFrom(target,source,MOTION.slide);
}
async function closeMap() {
  const section = chapters.world;
  const current = section.querySelector('.frame:not([hidden])');
  if (current.dataset.view === 'map') return;
  const world = current.querySelector('.map-world');
  current.querySelectorAll('.panel-content,.map-connector').forEach(el => el.style.visibility = 'hidden');
  if (!reducedMotion.matches) {
    const zoom = world.animate([{transform:getComputedStyle(world).transform},{transform:'none'}],
      {duration:600,easing:'ease-in-out',fill:'forwards'});
    await zoom.finished.catch(() => {});
    if (zoom.playState !== 'finished' || current.hidden) return;
  }
  showView(section,'map');
}
function activeHint(section){return [...section.querySelectorAll('.overlay-hint:not(.dismissed):not([hidden])')].find(el=>el.getClientRects().length && el.classList.contains('hint-visible'));}
document.addEventListener('click',event=>{
  const section=event.target.closest('section') || [...Object.values(chapters)].find(s=>{const b=s.getBoundingClientRect();return b.height&&event.clientY>=b.top&&event.clientY<b.bottom;});
  if(!section)return;
  const clickedAction=event.target.closest('[data-action]')?.dataset.action;
  if(clickedAction==='exit-detail'){
    if(section===chapters.world)closeMap();
    else if(section===chapters.wardrobe)fadeView(section,'closet:open',500);
    else backTo(section);
    return;
  }
  const hint=activeHint(section);
  const actionTarget=event.target.closest('[data-action]');
  const action=actionTarget?.dataset.action || '';
  if(hint){
    if(!hint.contains(event.target))dismissHint(hint);
    const firstClickTarget=(section===chapters.ecosystem&&action.startsWith('eco-'))||(section===chapters.solutions&&action.startsWith('role-'))||(section===chapters.wardrobe&&action.startsWith('garment-'));
    if(!action.startsWith('country-')&&!firstClickTarget)return;
  }
  const button=actionTarget;
  if(action==='yes'||action==='no'){
    playQuestion(action);
  }else if(action==='map'){
    // 마지막 질문의 '예'는 다음 장면(세계지도)으로 부드럽게 넘어갑니다.
    snapTo(scrollY + chapters.world.getBoundingClientRect().top);
  }else if(action==='open')openWardrobe();
  else if(action.startsWith('garment-tab-')){
    const [, , mode, key] = action.split('-');
    const target = mode === 'time' ? key + '-time' : key;
    const current = section.querySelector('.frame:not([hidden])');
    if(current?.dataset.view !== 'closet:' + target)garmentDetails(target,button);
  }
  else if(action.startsWith('garment-'))garmentDetails(action.slice(8),button);
  else if(action.startsWith('country-')){
    const next=view('map:'+action.slice(8));
    showView(section,'map:'+action.slice(8));
    zoomMap(next,button);
  }
  else if(action==='eco-back'||action==='role-back')backTo(section);
  else if(action.startsWith('eco-'))openDetail(section,'ecosystem',action.slice(4));
  else if(action.startsWith('role-'))openDetail(section,'solutions',action.slice(5));
  else if(section.id in baseViews && !button){
    const current=section.querySelector('.frame:not([hidden])');
    if(section === chapters.world) closeMap();
    else if(current.dataset.view.includes(':') && current!==openCloset)showView(section,baseViews[section.id]);
  }
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const section=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('section');
  if(!section)return;
  const hint=activeHint(section);
  if(hint)dismissHint(hint);
  else if(section === chapters.world) closeMap();
  else if(section.id in baseViews && (section!==chapters.wardrobe||opened))showView(section,baseViews[section.id]);
});
function fillReceipt(counts) {
  const prices=[35000,27000,6000], months=[5,6,3];
  const format=value=>value.toLocaleString('ko-KR');
  const purchaseRows=[...chapters.receipt.querySelectorAll('.purchase-row')];
  const timeRows=[...chapters.receipt.querySelectorAll('.decomposition-row')];
  counts.forEach((count,i)=>{
    purchaseRows[i].querySelector('[data-count]').textContent=format(count);
    purchaseRows[i].querySelector('[data-subtotal]').textContent=format(prices[i]*count)+'원';
    timeRows[i].querySelector('[data-time-count]').textContent=format(count);
    timeRows[i].querySelector('[data-time-subtotal]').textContent=format(months[i]*count)+'개월';
  });
  const total=counts.reduce((sum,n,i)=>sum+n*prices[i],0);
  const totalMonths=counts.reduce((sum,n,i)=>sum+n*months[i],0);
  chapters.receipt.querySelector('[data-receipt-total]').textContent=format(total)+'원';
  chapters.receipt.querySelector('[data-receipt-time-total]').textContent=(totalMonths/12).toFixed(2)+'년';
}const form=document.querySelector('#purchase-form');
const inputs=[...form.querySelectorAll('input')];
const complete=form.querySelector('button');
function validate(){complete.hidden=!inputs.every(el=>el.value!==''&&el.validity.valid);}
form.addEventListener('input',validate);addEventListener('pageshow',validate);validate();
let calculating=false;
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(calculating||!form.checkValidity())return;
  calculating=true;
  fillReceipt(inputs.map(el=>el.valueAsNumber));
  showView(chapters.purchases,'purchase:loading');
  const status=view('purchase:loading').querySelector('p');
  let tick=0;status.textContent='계산 중.';
  const timer=setInterval(()=>{
    tick++;
    if(tick<MOTION.loadingCycles*3){status.textContent='계산 중'+'.'.repeat(1+tick%3);return;}
    clearInterval(timer);calculating=false;
    // 같은 S5 위치에 영수증을 펼칩니다. 다음 생태계 장면까지는 일반 스크롤입니다.
    chapters.receipt.hidden=false;
    chapters.receipt.classList.remove('receipt-printed','receipt-printing');
    const startReceiptPrint=()=>{
      chapters.receipt.classList.add('receipt-printing');
      setTimeout(()=>chapters.receipt.classList.add('receipt-printed'),7600);
    };
    if('IntersectionObserver' in window){
      const printObserver=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){startReceiptPrint();printObserver.disconnect();}
      },{threshold:.08});
      printObserver.observe(chapters.receipt);
    }else startReceiptPrint();
    chapters.purchases.hidden=true;
  },MOTION.loadingTick);
});

/* 주석 선택 지원: 화면 요소를 역할별 DOM 대상으로 식별하고, 가상 선/화살표도 실제 노드로 제공합니다. */
(function enableElementAnnotations(){
  const style=document.createElement('style');
  style.id='annotation-target-styles';
  style.textContent=`
    .arrow::after,.map-pin::before,.map-pin::after,.alert-location::after,
    .callout-line::before,.callout-line::after,
    #receipt .receipt-paper::after,#receipt .printer-shell::before { content:none !important; display:none !important; }
    .arrow-mark { display:block; width:1.6cqw; height:1.6cqw; margin:auto; border-top:.14cqw solid white; border-right:.14cqw solid white; transform:rotate(45deg); }
    .arrow.back .arrow-mark { transform:rotate(-135deg); }
    #wardrobe .arrow .arrow-mark { animation:arrow-nudge 1.5s ease-in-out infinite; }
    .map-pin-glow { position:absolute; inset:-70%; border-radius:50%; background:radial-gradient(circle,#ff2a2aaa,transparent 65%); animation:alert-flash .9s ease-in-out infinite alternate; pointer-events:auto; }
    .map-pin-dot { position:absolute; inset:31%; background:white; border:.14cqw solid #f43839; border-radius:50%; box-shadow:0 0 .7cqw .19cqw #ef1717; transition:transform 1s var(--ease); }
    .map-pin:is(:hover,:focus-visible) .map-pin-dot { transform:scale(1.45); }
    #world .frame[data-view="map"]:not(.pins-on) .map-pin-glow { display:block; }
    #world .frame[data-view="map"]:not(.pins-on) .map-pin-dot { border-width:.42cqw; box-sizing:border-box; }
    .callout-segment { position:absolute; top:0; height:max(.5px,.064cqw); background:#aaa; pointer-events:auto; }
    .callout-segment.horizontal { right:0; width:55%; }
    .callout-segment.diagonal { right:55%; width:64%; transform-origin:right center; transform:rotate(-45deg); }
    #ecosystem .callout-segment { display:none; }
    #ecosystem .callout-line { background:#aaa; clip-path:polygon(0 99%,45% 0,100% 0,100% 2%,45% 2%,0 100%); }
    .alert-ring { display:block; width:100%; height:100%; box-sizing:border-box; border:clamp(12px,1.95vmin,24px) solid #ff2626; border-radius:50%; box-shadow:0 0 16px #ff2626e0,0 0 38px 10px #ff262680,inset 0 0 15px #ff262680; animation:atacama-alert 333ms ease-in-out infinite alternate; pointer-events:auto; }
    .receipt-scanline-layer { position:absolute; inset:0; pointer-events:none; opacity:.15; background:repeating-linear-gradient(0deg,transparent 0 5px,#000 6px); mix-blend-mode:multiply; }
    .printer-inset { position:absolute; left:6%; right:6%; top:10px; height:19px; border-radius:4px; background:linear-gradient(#090a0b,#313436 45%,#080909); box-shadow:inset 0 2px 3px #fff5; }
    .annotation-target-stroke { cursor:crosshair; }
    @media(prefers-reduced-motion:reduce){ #wardrobe .arrow .arrow-mark{animation:none;} }
  `;
  document.head.append(style);

  const counters=new Map();
  const slug=value=>String(value||'').normalize('NFKD').replace(/[^a-zA-Z0-9가-힣_-]+/g,'-').replace(/^-|-$/g,'').slice(0,38).toLowerCase();
  function typeOf(el){
    const tag=el.tagName.toLowerCase(), cls=typeof el.className==='string'?el.className:'';
    if(tag==='button'||tag==='input'||tag==='select'||tag==='textarea')return 'button';
    if(tag==='img'||tag==='svg'||tag==='picture'||el.getAttribute('role')==='img')return 'image';
    if(/callout-line|outline|stroke|rule|separator|divider|connector|arrow-mark|alert-ring|printer-inset/.test(cls))return 'stroke';
    if(/panel|hint-band|hint|caption|textbox|text-box/.test(cls))return 'text-box';
    if(/^(h[1-6]|p|label|output|blockquote|dt|dd)$/.test(tag)||/copy|title|caption|label|text/.test(cls))return 'text';
    if(/^(section|article|aside|main|nav|header|footer)$/.test(tag))return 'section';
    return 'element';
  }
  function labelOf(el,type){
    const direct=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.nodeValue).join(' ').replace(/\s+/g,' ').trim();
    return (el.getAttribute('aria-label')||el.getAttribute('alt')||direct||el.getAttribute('data-action')||el.classList?.[0]||el.tagName.toLowerCase()).slice(0,90);
  }
  function anchorOf(el){
    const section=el.closest('section[id]')?.id||'page';
    const viewName=el.closest('[data-view]')?.getAttribute('data-view');
    return slug(viewName||section)||'page';
  }
  function annotate(el){
    if(!(el instanceof Element)||el.hasAttribute('data-annotation-id'))return;
    const type=typeOf(el), label=labelOf(el,type), base=anchorOf(el)+'.'+type+'.'+(slug(label)||'item');
    const n=(counters.get(base)||0)+1;counters.set(base,n);
    el.dataset.annotationId=base+'.'+n;
    el.dataset.annotationType=type;
    el.dataset.annotationLabel=label;
    el.dataset.annotationSelectable='true';
    if(type==='stroke')el.classList.add('annotation-target-stroke');
  }
  function annotateTree(root){
    if(root instanceof Element){annotate(root);root.querySelectorAll('*').forEach(annotate);return;}
    root.querySelectorAll('main, main *').forEach(annotate);
  }
  function addSpan(parent,className,label){
    const classes=className.split(' ');
    if([...parent.children].some(child=>classes.every(name=>child.classList.contains(name))))return;
    const span=document.createElement('span');
    span.className=className;span.setAttribute('aria-hidden','true');
    span.dataset.annotationLabel=label;
    parent.append(span);
  }
  function addVisualTargets(root=document){
    root.querySelectorAll('.arrow').forEach(el=>addSpan(el,'arrow-mark','화살표 stroke'));
    root.querySelectorAll('.map-pin').forEach(el=>{
      addSpan(el,'map-pin-glow','지도 위치 발광');
      addSpan(el,'map-pin-dot','지도 위치 점');
    });
    root.querySelectorAll('.callout-line').forEach(el=>{
      if(el.closest('#ecosystem'))return;
      addSpan(el,'callout-segment horizontal','연결선 가로 stroke');
      addSpan(el,'callout-segment diagonal','연결선 대각 stroke');
    });
    root.querySelectorAll('.alert-location').forEach(el=>addSpan(el,'alert-ring','아타카마 경고 링 stroke'));
    root.querySelectorAll('#receipt .receipt-paper').forEach(el=>addSpan(el,'receipt-scanline-layer','영수증 스캔 라인 질감'));
    root.querySelectorAll('#receipt .printer-shell').forEach(el=>addSpan(el,'printer-inset','프린터 상단 stroke/장식'));
  }

  addVisualTargets();
  annotateTree(document.querySelector('main'));
  const observer=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes){
      if(!(node instanceof Element))continue;
      addVisualTargets(node);
      annotateTree(node);
    }
  });
  observer.observe(document.querySelector('main'),{childList:true,subtree:true});
})();
