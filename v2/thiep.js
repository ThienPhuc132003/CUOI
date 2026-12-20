const $ = selector => document.querySelector(selector);
function updateGuest() {
  const name = new URLSearchParams(location.hash.slice(1)).get('moi')?.trim().slice(0, 70);
  document.querySelectorAll('[data-guest]').forEach(node => node.textContent = name || 'Quý khách');
  $('.guest').classList.toggle('long', name?.length > 23);
}
updateGuest();
window.addEventListener('hashchange', updateGuest);

const clock = $('#clock');
const wedding = Date.parse('2027-01-02T00:00:00+07:00');
function tick() {
  const seconds = Math.floor((wedding - Date.now()) / 1000);
  if (seconds <= 0) {
    clock.textContent = seconds > -86400 ? 'Hôm nay là ngày đính hôn của chúng mình!' : 'Cảm ơn bạn đã cùng chúng mình đón ngày vui.';
    return;
  }
  const values = [seconds / 86400, seconds / 3600 % 24, seconds / 60 % 60, seconds % 60];
  clock.querySelectorAll('b').forEach((node, i) => node.textContent = String(Math.floor(values[i])).padStart(2, '0'));
  setTimeout(tick, 1000);
}
tick();

const music = $('#music'), sound = $('#sound');
music.volume = .46;
let decided = false, noteTimer;
async function play() {
  try {
    await music.play();
  } catch (error) {
    if (error.name === 'AbortError') return;
    $('#audio-note').textContent = 'Chưa phát được nhạc. Chạm nốt nhạc để thử lại.';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => $('#audio-note').textContent = '', 4000);
  }
}
sound.onclick = () => {
  decided = true;
  if (music.paused) play();
  else music.pause();
};
for (const event of ['playing', 'pause', 'error']) {
  music.addEventListener(event, () => {
    const active = !music.paused && !music.error;
    sound.setAttribute('aria-pressed', String(active));
    sound.title = active ? 'Tắt nhạc' : 'Bật nhạc';
    if (active) $('#audio-note').textContent = '';
  });
}

const opening = $('.opening'), stage = $('.stage'), letter = $('#duyen');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let travel, openScene;
function stop() { travel?.kill(); }
function jump(target) {
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.onclick = event => {
    event.preventDefault();
    stop();
    if (link.id === 'open' && !decided) {
      decided = true;
      play();
    }
    if (link.hash === '#duyen' && openScene) openScene();
    else jump($(link.hash));
  };
}
window.addEventListener('wheel',stop,{passive:true});
window.addEventListener('touchmove',stop,{passive:true});
window.addEventListener('keydown',e=>{
  if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) stop();
});
new IntersectionObserver(([entry]) => {
  $('.shortcut').style.visibility = entry.intersectionRatio > .18 ? 'hidden' : '';
}, {threshold: .18}).observe($('#le'));

// The three paintings share one image. Fetch it just before the gallery enters view.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('loaded');
  observer.disconnect();
}, {rootMargin:'50% 0px'}).observe($('.gallery'));

// Preserve the invitation when rotating between a sticky cover and normal scrolling.
let lastHeight = stage.offsetHeight;
let showingLetter = false;
function rememberSection() {
  if (stage.offsetHeight === lastHeight) {
    showingLetter = scrollY >= lastHeight*.85 && scrollY < lastHeight*1.3;
  }
}
window.addEventListener('scroll', rememberSection, {passive:true});
window.addEventListener('resize', () => {
  const height = stage.offsetHeight;
  if (height === lastHeight) return;
  lastHeight = height;
  if (!showingLetter) return;
  stop();
  requestAnimationFrame(() => window.scrollTo({top:stage.offsetHeight,behavior:'instant'}));
});

async function animate() {
  const {gsap, ScrollTrigger} = await import('./vendor.js');
  gsap.registerPlugin(ScrollTrigger);
  let fly, progress = 0, onScreen = false, started = false;
  async function startModel() {
    if (started || !onScreen || reduced.matches || progress > .12) return;
    started = true;
    try {
      const {mount} = await import('./long-phung.js');
      fly = mount(stage, reduced, Math.min(1,progress*1.4), onScreen);
    } catch { stage.classList.remove('rendered'); }
  }
  const update = p => {
    progress = p;
    if (!started && p < .12) startModel();
    fly?.(Math.min(1,p*1.4));
    if (stage.inert !== (p > .5)) stage.inert = p > .5;
    if (letter.inert !== (p <= .5)) letter.inert = p <= .5;
  };

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => {
    if (stage.offsetHeight > innerHeight + 1 || letter.offsetHeight > innerHeight + 1) return;
    document.body.classList.add('cinema');
    const tl = gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
      trigger:opening,start:'top top',end:()=>'+='+stage.offsetHeight,scrub:true,
      onUpdate:self=>update(self.progress)
    }});
    tl.to('.title',{autoAlpha:0,scale:1.09,yPercent:-5,duration:.32},0)
      .to('.halo',{opacity:0,scale:1.48,rotation:16,duration:.42},0)
      .to('.scroll,.rim',{autoAlpha:0,duration:.12},0)
      .to('.stage .hills',{scale:1.18,yPercent:96,duration:.42},0)
      .to('.stage .mist',{xPercent:-18,opacity:0,duration:.36},0)
      .to('.dust',{scale:1.6,opacity:0,duration:.48},0)
      .to('.stage canvas,.still',{opacity:0,duration:.24},.34)
      .to('.backdrop',{'--edge':1,duration:.14},.1)
      .to('.backdrop div:first-child',{rotationY:-96,duration:.61,ease:'power1.inOut'},.11)
      .to('.backdrop div:last-child',{rotationY:96,duration:.61,ease:'power1.inOut'},.11)
      .from('.silk-art',{scale:1.09,duration:.81},.19)
      .from('.silk .branch',{rotation:-10,yPercent:-40,duration:.55},.41)
      .from('.verse',{y:28,opacity:0,duration:.35},.31)
      .from('.verse h2',{autoAlpha:0,y:16,duration:.31},.45)
      .from('.silk .flower',{yPercent:46,rotation:9,duration:.44},.49)
      .set(stage,{visibility:'hidden'},.73);
    update(tl.scrollTrigger.progress);
    openScene = () => {
      const pos = {y:scrollY};
      travel = gsap.to(pos,{y:stage.offsetHeight,duration:1.6,ease:'power1.inOut',
        onUpdate:()=>window.scrollTo({top:pos.y,behavior:'instant'}),
        onComplete:()=>letter.focus({preventScroll:true})});
    };
    return () => {
      stop();
      openScene = null;
      document.body.classList.remove('cinema');
      update(0);
      letter.inert = false;
    };
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const dust = $('.dust'), petals = $('.petals');
    for (let i = 0; i < 36; i++) {
      const dot = document.createElement('i');
      const size = 1 + 2.6 * Math.random();
      dot.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*100}%;top:${Math.random()*96}%;--rate:${3+Math.random()*5}s;animation-delay:-${Math.random()*8}s`;
      dust.append(dot);
    }
    const drifts = [];
    for (let i = 0; i < 10; i++) {
      const petal = document.createElement('i');
      petals.append(petal);
      const side = i % 2 ? 1 : -1;
      petal.style.left = (side > 0 ? 94 : 1) + Math.random()*4 + '%';
      const duration = 7+i*.43;
      const drift = gsap.timeline({repeat:-1,paused:true})
        .to(petal,{y:()=>letter.offsetHeight*1.15,x:side * -10,duration,ease:'none',
          rotationX:320+i*21,rotationY:270+8*i,rotationZ:250+i*16})
        .to(petal,{xPercent:side * -138,z:i%3*42,duration:duration/4,ease:'sine.inOut',yoyo:true,repeat:3},0);
      drifts.push(drift.progress((i*.618)%1));
    }
    ScrollTrigger.create({trigger:opening,start:'35% top',end:'bottom top',
      onToggle:self=>drifts.forEach(drift=>drift.paused(!self.isActive))});
    const shift = (target,from,to,trigger=target) => gsap.fromTo(target,from,{...to,ease:'none',
      scrollTrigger:{trigger,start:'top bottom',end:'bottom top',scrub:true}});
    shift('.gallery .branch',{yPercent:-14,rotation:8},{yPercent:25,rotation:-6},'.gallery');
    document.querySelectorAll('figure').forEach((fig,i) => {
      shift(fig,{rotationY:(i-1)*10,yPercent:6+i*3},{rotationY:(1-i)*10,yPercent:-5-i*3});
      shift(fig.querySelector('span'),{scale:1.105},{scale:1},fig);
    });
    shift('.ceremony .mist',{xPercent:-14},{xPercent:17},'#le');
    shift('.ceremony .flower',{yPercent:35},{yPercent:-12},'#le');
    shift('.ceremony .hills',{yPercent:38},{yPercent:-4},'#le');
    gsap.from('.sheet',{rotationX:-20,y:44,scrollTrigger:{trigger:'#le',start:'top bottom',end:'top 12%',scrub:true}});
    gsap.from('.end-crest span',{x:i=>i?80:-80,opacity:0,scrollTrigger:{trigger:'footer',start:'top bottom',end:'top 68%',scrub:true}});
    return () => {
      dust.replaceChildren();
      petals.replaceChildren();
    };
  });
  ScrollTrigger.refresh();
  // Paint the cover and enable the links before constructing the meshes.
  const start = () => {
    reduced.addEventListener('change',startModel);
    new IntersectionObserver(([entry])=>{
      onScreen = entry.intersectionRatio > 0;
      startModel();
      fly?.(Math.min(1,progress*1.4), onScreen);
      stage.classList.toggle('paused', !onScreen || progress >= .7);
    },{threshold:.001}).observe(stage);
  };
  if ('requestIdleCallback' in window) requestIdleCallback(start,{timeout:800});
  else requestAnimationFrame(start);
}
if (!reduced.matches) animate();
else reduced.addEventListener('change',animate,{once:true});
