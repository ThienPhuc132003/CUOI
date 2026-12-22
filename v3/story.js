import {gsap,ScrollTrigger} from './gsap.js';

const $=s=>document.querySelector(s);
const guest=new URLSearchParams(location.hash.slice(1)).get('moi')?.trim();
if(guest) $('#guest').textContent=guest.slice(0,70);
const days=Math.ceil((Date.parse('2027-01-02T00:00:00+07:00')-Date.now())/86400000);
$('#clock').textContent=days>0 ? 'Còn '+days+' ngày đến lễ đính hôn' :
  days===0 ? 'Hôm nay là ngày vui của chúng mình!' : 'Cảm ơn bạn đã cùng chúng mình đón ngày vui.';

const calendar=$('#calendar'), save=$('.save'), google=$('#google');
const apple=$('#calendar [type="text/calendar"]'), hint=$('#calendar p:last-of-type');
const embedded=/; wv\)|Zalo|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
let showOptions=true;
google.href=save.href;
if(/Android/i.test(navigator.userAgent)){
  apple.remove();
  $('#calendar [download]').remove();
  // Signed-out Calendar links can lose the event on the product landing page.
  google.href='https://accounts.google.com/AccountChooser?continue='+encodeURIComponent(save.href);
  google.innerHTML='Lịch Google <span>Chọn tài khoản</span>';
  if(embedded){
    hint.textContent='Để thử mở lịch trên máy, hãy mở thiệp bằng Chrome hoặc Samsung Internet.';
  }else{
    hint.textContent='Nếu lịch chưa mở, hãy lưu qua Google. Để xem trong Lịch Samsung, bật đồng bộ với cùng tài khoản.';
    const app=google.cloneNode(true);
    app.removeAttribute('id');
    app.querySelector('span').textContent='Ứng dụng hoặc web';
    app.href='intent://calendar.google.com/calendar/render'+save.search+
      '#Intent;scheme=https;package=com.google.android.calendar;'+
      'S.browser_fallback_url='+encodeURIComponent(google.href)+';end';
    google.before(app);

    // Let Android resolve an event editor without targeting a specific package.
    const event=new URL(save.href).searchParams;
    const start=Date.parse($('#le time').dateTime);
    save.href='intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.dir/event;'+
      'B.allDay=true;l.beginTime='+start+';l.endTime='+(start+86400000)+
      ';S.title='+encodeURIComponent(event.get('text'))+
      ';S.eventLocation='+encodeURIComponent(event.get('location'))+
      ';S.description='+encodeURIComponent(event.get('details'))+';end';
    showOptions=false;
    let fallback;
    const cancelFallback=()=>clearTimeout(fallback);
    document.addEventListener('visibilitychange',cancelFallback);
    window.addEventListener('pagehide',cancelFallback);
    save.onclick=()=>{
      cancelFallback();
      fallback=setTimeout(()=>{
        if(!document.hidden && document.hasFocus() && !calendar.open) calendar.showModal?.();
      },1400);
    };
  }
}else if(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)){
  google.remove();
  save.href=apple.href;
  showOptions=embedded;
  hint.textContent='Mở bằng Safari, chọn Lịch Apple rồi nhấn Thêm để lưu ngày lễ.';
}
if(showOptions && calendar.showModal){
  save.setAttribute('aria-haspopup','dialog');
  save.onclick=e=>{
    e.preventDefault();
    calendar.showModal();
  };
}

const music=$('#music'), sound=$('#sound');
music.volume=.42;
sound.onclick=async()=>{
  $('output').textContent='';
  if(!music.paused) return music.pause();
  try {await music.play();}
  catch { $('output').textContent='Chưa phát được nhạc. Bạn thử lại nhé.'; }
};
for(const event of ['play','pause','error']){
  music.addEventListener(event,()=>{
    sound.setAttribute('aria-pressed',String(!music.paused));
    sound.title=music.paused?'Bật nhạc':'Tắt nhạc';
  });
}

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ignoreMobileResize:true});
const panels=[...document.querySelectorAll('.screen section')];
const links=[...document.querySelectorAll('nav a')];
let stops, pendingFocus;
for(const event of ['wheel','touchstart','keydown']){
  window.addEventListener(event,()=>pendingFocus=null,{passive:true});
}
function mark(index){
  links.forEach((a,i)=>{
    if(i===index) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  document.body.classList.toggle('end',index===panels.length-1);
}

for(const a of document.querySelectorAll('a[href^="#"]')){
  a.onclick=e=>{
    e.preventDefault();
    const target=$(a.hash);
    if(!stops){
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior:'instant'});
      return;
    }
    pendingFocus=target;
    window.scrollTo({top:stops[target.id],behavior:'smooth'});
  };
}

const media=gsap.matchMedia();
media.add('(prefers-reduced-motion: reduce)',()=>{
  panels.forEach((panel,i)=>{
    ScrollTrigger.create({trigger:panel,start:'top center',end:'bottom center',onToggle:s=>{if(s.isActive) mark(i);}});
  });
});

media.add('(prefers-reduced-motion: no-preference)',()=>{
  document.body.classList.add('film');
  const screen=$('.screen');
  const swing=gsap.timeline({repeat:-1,yoyo:true,defaults:{ease:'sine.inOut'}})
    .fromTo('.near',{rotation:-2.4},{rotation:2.4,duration:3.2},0)
    .fromTo('.far',{rotation:3},{rotation:-3,duration:3.2},0)
    .fromTo('.tassel',{rotation:-6},{rotation:6,duration:1.6,repeat:1,yoyo:true},0);
  gsap.from('.cover > *',{y:12,opacity:.65,duration:.75,stagger:.08,ease:'power2.out'});

  // One unit of film time is one viewport of native scroll. Short screens
  // get extra travel to read each scene before the next dissolve begins.
  const unit=Math.max(520,innerHeight);
  const portrait=matchMedia('(max-aspect-ratio:1/1),(max-width:720px)').matches;
  const extra=panels.map(p=>Math.max(0,p.offsetHeight-innerHeight)/unit);
  const coffee=1.32+extra[0], gate=coffee+1.55+extra[1];
  const lake=gate+1.52+extra[2], dusk=lake+1.45+extra[3], end=dusk+.92;
  const times=[0,coffee,gate,lake,dusk];
  stops=Object.fromEntries(panels.map((panel,i)=>[panel.id,times[i]*unit]));
  stops.le=end*unit;
  document.querySelector('main').style.setProperty('--travel',end*unit+'px');
  const petals=$('#petals');
  for(let i=0;i<(portrait?12:20);i++){
    const leaf=document.createElement('i');
    leaf.style.cssText=`left:${4+(i*37)%92}%;width:${5+i%6}px;animation-duration:${12+i%7}s;animation-delay:-${(i*.618%1)*(12+i%7)}s`;
    petals.append(leaf);
  }
  let active=-1;
  function sync(){
    const t=film.time();
    let index=0;
    while(index<times.length-1 && t>times[index+1]-.48) index++;
    if(index!==active){
      mark(index);
      panels.forEach((panel,i)=>panel.inert=i!==index);
      swing.paused(index!==0);
      active=index;
    }
    if(pendingFocus && !pendingFocus.inert && Math.abs(t*unit-stops[pendingFocus.id])<4){
      pendingFocus.focus({preventScroll:true});
      pendingFocus=null;
    }
  }

  const film=gsap.timeline({paused:true,defaults:{ease:'none'}});
  film.to(petals,{yPercent:-18,duration:end},0);
  for(let i=0;i<panels.length-1;i++){
    const start=times[i], next=times[i+1];
    if(extra[i]) film.to(panels[i],{y:-extra[i]*unit,duration:extra[i]},start);
    const fade=!portrait && panels[i+1].id==='hen' ? .23 : .63;
    film.fromTo(panels[i+1],{autoAlpha:0},{autoAlpha:1,duration:fade,ease:'sine.inOut'},next-.87)
        .set(panels[i],{visibility:'hidden'},next-.22);
  }

  // Follow the lantern into a pool of warm light, then pull back from the cups.
  const out=coffee-1.32;
  film.to('.scroll',{autoAlpha:0,duration:.16},0)
    .to('.garden',{scale:1.38,xPercent:-7,duration:1.15},out)
    .to('.far',{yPercent:58,xPercent:42,scale:1.36,duration:1.1},out)
    .to('.near',{scale:2.12,yPercent:-94,xPercent:-33,duration:1.13,ease:'power1.in'},out)
    .to('.cover',{yPercent:-26,opacity:0,duration:.46},out+.08)
    .to('.canopy',{yPercent:-95,rotation:12,duration:.82},out)
    .to('.bloom',{yPercent:-190,xPercent:-66,scale:portrait?1.55:2.2,duration:1.09},out)
    .to('.radiance',{scale:portrait?1.45:2.3,duration:1},out)
    .to('.flare',{opacity:.7,duration:.33,repeat:1,yoyo:true,ease:'sine.inOut'},coffee-.91)
    .from('figure',{scale:portrait?1.25:1.6,rotation:7,xPercent:8,duration:.89,ease:'power1.out'},coffee-.92)
    .from('.black',{xPercent:-98,rotation:-32,duration:.55,ease:'power2.out'},coffee-.65)
    .from('.amber',{xPercent:104,rotation:16,duration:.54,ease:'power2.out'},coffee-.53)
    .fromTo('.reflection',{xPercent:-80},{xPercent:90,duration:1.08},coffee-.56)
    .from('.memory > *',{opacity:0,y:35,duration:.3,stagger:.075},coffee-.49);

  // A close branch crosses the lens as the gate comes into focus.
  // 48 frames from the original Three.js bands, in eight columns.
  const rings=$('.rings'), state={frame:0};
  film.to('.memory',{opacity:0,y:-76,duration:.49},gate-1.18)
    .to('figure',{scale:1.23,rotation:-6,yPercent:-9,duration:1.11},gate-1.31)
    .fromTo('.sprig',{rotation:9,xPercent:32},{rotation:-23,xPercent:-128,yPercent:72,scale:portrait?2:3.1,duration:1.16},gate-1.38)
    .from('.gate',{scale:1.18,xPercent:-7,duration:.83},gate-.86)
    .fromTo('.rays',{rotation:-22},{rotation:12,duration:1.63},gate-.83)
    .from('.arch',{rotation:-15,scale:1.85,yPercent:-35,duration:1},gate-.91)
    .from('.vow',{opacity:0,y:70,duration:.45},gate-.55)
    .to(state,{frame:47,snap:'frame',duration:.93,ease:'power1.inOut',onUpdate(){
      rings.style.backgroundPosition=`${state.frame%8*100/7}% ${Math.floor(state.frame/8)*20}%`;
    }},gate-.72);

  // Push through the left arch and out onto the lake.
  film.to('.vow',{opacity:0,y:-48,duration:.39},lake-1.21)
    .to('.gate',{scale:portrait?1.85:2.85,xPercent:portrait?-5:18,duration:.99,ease:'power1.in'},lake-1.29)
    .to('.arch',{xPercent:80,yPercent:-130,duration:.76},lake-1.31)
    .to('.flare',{opacity:.43,duration:.34,repeat:1,yoyo:true,ease:'sine.inOut'},lake-.92)
    .fromTo('.lake',{scale:1.05},{scale:1.27,xPercent:4,duration:dusk-lake+.66},lake-.91)
    .fromTo('.skiff',{xPercent:-86,yPercent:-81,scale:.68},{xPercent:-12,scale:1.16,duration:dusk-lake+.65},lake-.9)
    .fromTo('.shore',{xPercent:62,yPercent:30},{xPercent:-18,yPercent:-24,scale:1.4,duration:dusk-lake+.55},lake-.81)
    .from('.together',{opacity:0,y:55,duration:.45},lake-.5)
    .to('.together',{opacity:0,y:-55,duration:.4},dusk-1.18)
    .to('.shade',{opacity:1,duration:.62},dusk-1.07);

  // The pair meet in moonlight and bank outwards to frame the invitation.
  const rise=innerHeight*(portrait ? .21 : .2);
  film.fromTo('.moon',{opacity:0,y:rise*1.36,scale:.45},
      {opacity:1,y:rise,scale:portrait?1.28:1.6,duration:.65,ease:'power2.out'},dusk-.77)
    .to('.moon',{y:0,scale:1,duration:.84,ease:'sine.inOut'},dusk+.08)
    .from('.lotus',{yPercent:85,rotation:-18,duration:1.2},end-1.2)
    .from('.invite',{opacity:0,y:portrait ? rise*.83 : 48,duration:.49,ease:'sine.inOut'},end-.49);
  for(const [i,creature] of ['.dragon','.phoenix'].entries()){
    const side=i?1:-1;
    film.fromTo(creature,{xPercent:side*114,y:rise*(i?-.5:1.7),scale:.56,rotation:side*24},
      {xPercent:portrait?0:-side*39,y:portrait?rise:rise*.36,scale:portrait?1:1.06,
       rotation:side*4,duration:.83,ease:'power2.out'},dusk-.75+i*.06)
      .to(creature,{xPercent:0,y:0,scale:1,rotation:0,duration:.76,ease:'sine.inOut'},dusk+.16);
  }
  if(portrait){
    film.from('.album',{scale:1.36,duration:.58},coffee-.95)
      .to('.album',{scale:1.38,duration:.7},gate-1.12)
      .from('.scene',{scale:1.38,duration:.6},gate-.84)
      .to('.scene',{scale:1.45,duration:.63},lake-1.18);
  }else{
    film.fromTo('#hen',{maskPosition:'0% 0%'},{maskPosition:'100% 0%',duration:.61,ease:'sine.inOut'},gate-.87);
  }
  film.eventCallback('onUpdate',sync);
  ScrollTrigger.create({start:0,end:()=>end*unit,animation:film,scrub:.24});
  sync();
  return ()=>{
    stops=pendingFocus=null;
    petals.replaceChildren();
    panels.forEach(panel=>panel.inert=false);
    document.body.classList.remove('film','end');
    screen.parentNode.style.removeProperty('--travel');
  };
});

let width=innerWidth, height=innerHeight, resizeTimer;
window.addEventListener('resize',()=>{
  if(!stops || (width===innerWidth && Math.abs(height-innerHeight)<160)) return;
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{
    const chapter=panels.find(p=>!p.inert);
    width=innerWidth;
    height=innerHeight;
    gsap.matchMediaRefresh();
    if(stops&&chapter) window.scrollTo(0,stops[chapter.id]);
  },180);
});
document.fonts.ready.then(()=>ScrollTrigger.refresh());
