const $ = selector => document.querySelector(selector);
const guest = new URLSearchParams(location.hash.slice(1)).get('moi')?.trim();
if (guest) document.querySelectorAll('[data-guest]').forEach(node => node.textContent = guest.slice(0, 70));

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
function play() {
  music.play().catch(() => sound.setAttribute('aria-label', 'Thử bật lại nhạc'));
}
let decided = false;
sound.onclick = () => {
  decided = true;
  if (music.paused) play();
  else music.pause();
};
for (const event of ['play', 'pause']) {
  music.addEventListener(event, () => {
    sound.setAttribute('aria-pressed', String(!music.paused));
    sound.setAttribute('aria-label', music.paused ? 'Bật nhạc' : 'Tắt nhạc');
  });
}
$('#open').addEventListener('click', () => {
  if (!decided) play();
  decided = true;
});

const opening = $('.opening'), stage = $('.stage'), letter = $('#duyen');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const link of document.querySelectorAll('.shortcut, footer a')) {
  link.onclick = event => {
    event.preventDefault();
    $(link.hash).scrollIntoView();
  };
}
new IntersectionObserver(([entry]) => {
  $('.shortcut').style.visibility = entry.isIntersecting ? 'hidden' : '';
}, {threshold: .18}).observe($('#le'));
const fits = () => stage.offsetHeight <= innerHeight + 1 && letter.offsetHeight <= innerHeight + 1;
async function animate() {
  const {gsap, ScrollTrigger} = await import('./vendor.js');
  gsap.registerPlugin(ScrollTrigger);
  const {mount} = await import('./long-phung.js');
  let fly;
  try { fly = mount(stage); } catch { stage.classList.remove('rendered'); }
  for (let i = 0; i < 65; i++) {
    const dot = document.createElement('i');
    const size = 1 + 3 * Math.random();
    dot.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*100}%;top:${Math.random()*96}%;--rate:${3+Math.random()*5}s;animation-delay:-${Math.random()*8}s`;
    $('.dust').append(dot);
  }
  const mm = gsap.matchMedia();
  const petals = $('.petals');
  for (let i = 0; i < 15; i++) {
    const petal = document.createElement('i');
    petals.append(petal);
    const side = i % 2 ? 1 : -1;
    petal.style.left = (side > 0 ? 92 : 3) + Math.random()*5 + '%';
    const duration = 7+i*.43;
    const drift = gsap.timeline({repeat:-1,paused:true})
      .to(petal,{y:()=>letter.offsetHeight*1.15, x:side * -22, duration, ease:'none',
        rotationX:320+i*21,rotationY:270+8*i,rotationZ:250+i*16})
      .to(petal,{xPercent:side * -295,z:i%3*65,duration:duration/4,ease:'sine.inOut',yoyo:true,repeat:3},0);
    drift.progress((i*.618)%1);
    ScrollTrigger.create({trigger:opening,start:'35% top',end:'bottom top',
      onToggle:self=>drift.paused(!self.isActive)});
  }
  mm.add('(min-height: 540px)', () => {
    if (!fits()) return;
    document.body.classList.add('cinema');
    const tl = gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
      trigger:opening,start:'top top',end:'bottom bottom',scrub:true,
      onUpdate:self => {
        const p = self.progress;
        fly?.(Math.min(1,p*1.4));
        stage.inert = p > .55;
        letter.inert = p < .55;
      }
    }});
    tl.to('.title',{autoAlpha:0,scale:1.24,yPercent:-8,duration:.32},0)
      .to('.halo',{opacity:0,scale:1.72,rotation:21,duration:.5},0)
      .to('.scroll,.rim',{autoAlpha:0,duration:.13},0)
      .to('.stage .hills',{scale:1.32,yPercent:93,duration:.53},0)
      .to('.stage .mist',{xPercent:-22,opacity:0,duration:.45},0)
      .to('.dust',{scale:2.3,opacity:0,duration:.6},0)
      .to('.stage canvas,.still',{opacity:0,duration:.28},.4)
      .to('.backdrop div:first-child',{rotationY:-96,duration:.7,ease:'power1.inOut'},.19)
      .to('.backdrop div:last-child',{rotationY:96,duration:.7,ease:'power1.inOut'},.19)
      .from('.silk-art',{scale:1.14,duration:.82},.18)
      .from('.silk .branch',{rotation:-14,yPercent:-45,duration:.6},.4)
      .from('.verse',{y:58,opacity:0,duration:.45},.53)
      .from('.verse h2',{clipPath:'inset(0 100% 0 0)',duration:.27},.73)
      .from('.silk .flower',{yPercent:60,rotation:12,duration:.5},.5)
      .set(stage,{visibility:'hidden'},.99);
    let travel;
    const stop = () => travel?.kill();
    const show = e => {
      e.preventDefault();
      stop();
      const pos = {y:scrollY};
      travel = gsap.to(pos,{y:opening.offsetTop + opening.offsetHeight - stage.offsetHeight,
        duration:1.85,ease:'power1.inOut',
        onUpdate:()=>window.scrollTo({top:pos.y,behavior:'instant'}),
        onComplete:()=>letter.focus({preventScroll:true})});
    };
    const interrupts=['wheel','touchstart','pointerdown','keydown'];
    interrupts.forEach(type=>window.addEventListener(type,stop,{passive:true}));
    const links = stage.querySelectorAll('a');
    links.forEach(a => a.addEventListener('click',show));
    return () => {
      stop();
      interrupts.forEach(type=>window.removeEventListener(type,stop));
      document.body.classList.remove('cinema');
      links.forEach(a => a.removeEventListener('click',show));
      stage.inert = letter.inert = false;
      fly?.(0);
    };
  });
  const shift = (target,from,to,trigger=target) => gsap.fromTo(target,from,{...to,ease:'none',
    scrollTrigger:{trigger,start:'top bottom',end:'bottom top',scrub:true}});
  shift('.gallery .branch',{yPercent:-14,rotation:8},{yPercent:30,rotation:-6},'.gallery');
  document.querySelectorAll('figure').forEach((fig,i) => {
    shift(fig,{rotationY:(i-1)*16,yPercent:10+i*4},{rotationY:(1-i)*12,yPercent:-8-i*4});
    shift(fig.firstElementChild,{backgroundSize:'385% 109%'},{backgroundSize:'354% 100%'},fig);
  });
  shift('.ceremony .mist',{xPercent:-14},{xPercent:17},'#le');
  shift('.ceremony .flower',{yPercent:35},{yPercent:-12},'#le');
  shift('.ceremony .hills',{yPercent:38},{yPercent:-4},'#le');
  gsap.from('.sheet',{rotationX:-32,y:60,scrollTrigger:{trigger:'#le',start:'top bottom',end:'top 12%',scrub:true}});
  gsap.from('.end-crest span',{x:i=>i?100:-100,opacity:0,scrollTrigger:{trigger:'footer',start:'top bottom',end:'top 68%',scrub:true}});
  ScrollTrigger.refresh();
}
if (!reduced.matches) animate();
reduced.addEventListener('change', () => location.reload());
