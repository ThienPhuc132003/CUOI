import {gsap,ScrollTrigger} from '../v2/vendor.js';
import {mount} from '../v2/long-phung.js';
import {bands,petals} from './objects.js';

const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const guest=new URLSearchParams(location.hash.slice(1)).get('moi')?.trim();
if(guest) $('#guest').textContent=guest.slice(0,70);
const days=Math.ceil((Date.parse('2027-01-02T00:00:00+07:00')-Date.now())/86400000);
$('#clock').textContent=days>0 ? 'Còn '+days+' ngày đến lễ đính hôn' :
  days===0 ? 'Hôm nay là ngày vui của chúng mình!' : 'Cảm ơn bạn đã cùng chúng mình đón ngày vui.';

for(const link of document.querySelectorAll('a[href^="#"]')){
  link.onclick=e=>{
    e.preventDefault();
    const section=$(link.hash);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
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
for(const link of document.querySelectorAll('nav a')){
  ScrollTrigger.create({trigger:link.hash,start:'top center',end:'bottom center',onToggle:self=>{
    if(self.isActive) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }});
}
ScrollTrigger.create({trigger:'#anh',start:'top 8%',end:'bottom 8%',toggleClass:{targets:'body',className:'paper'}});
ScrollTrigger.create({trigger:'#le',start:'top 15%',end:'bottom top',toggleClass:{targets:'body',className:'end'}});

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
  gsap.from('.cover > *',{y:16,opacity:0,duration:1,stagger:.11,ease:'power2.out'});
  gsap.to('.near',{rotation:2.3,duration:3.4,yoyo:true,repeat:-1,ease:'sine.inOut',startAt:{rotation:-2.3}});
  gsap.to('.far',{rotation:-3,duration:2.8,yoyo:true,repeat:-1,ease:'sine.inOut',startAt:{rotation:3}});
  gsap.to('.tassel',{rotation:5,duration:1.85,yoyo:true,repeat:-1,ease:'sine.inOut',startAt:{rotation:-5}});
  function scene(trigger,start='top bottom',end='bottom top'){
    return gsap.timeline({defaults:{ease:'none',duration:1},scrollTrigger:{trigger,start,end,scrub:.45}});
  }
  scene('#bia','top top')
    .to('.garden',{scale:1.3,yPercent:9},0)
    .to('.far',{yPercent:44,xPercent:20,scale:1.3},0)
    .to('.near',{yPercent:-50,xPercent:-15,scale:1.52},0)
    .to('.radiance',{scale:1.85,opacity:0},0)
    .to('.canopy',{yPercent:-85,rotation:12},0)
    .to('.bloom',{yPercent:-115,scale:1.43},0)
    .to('.scroll',{autoAlpha:0,duration:.14},0)
    .to('.cover',{yPercent:-28,opacity:0,duration:.65},.14);
  scene('#anh')
    .fromTo('figure',{rotation:-13,rotationY:17,yPercent:22},{rotation:3,rotationY:-6,yPercent:-12},0)
    .fromTo('.sprig',{yPercent:-24},{yPercent:22,rotation:12},0)
    .from('.black',{xPercent:-110,rotation:-30,duration:.29,ease:'power2.out'},.06)
    .from('.amber',{xPercent:105,rotation:12,duration:.29,ease:'power2.out'},.11)
    .fromTo('.reflection',{xPercent:-90},{xPercent:85,duration:.54},.24)
    .from('.thread path',{strokeDasharray:1,strokeDashoffset:1,duration:.8},0)
    .from('.memory > *',{opacity:0,y:38,stagger:.05,duration:.24},.07);
  scene('#hen')
    .fromTo('.gate',{scale:1},{scale:1.38},0)
    .fromTo('.rays',{rotation:-14},{rotation:18},0)
    .from('.vow > :not(.rings)',{opacity:0,y:36,stagger:.035,duration:.2},.11)
    .to('.arch',{scale:1.4,yPercent:-36},0)
    .to('.glow',{opacity:.3},0);
  scene('#le','top bottom','top top')
    .from('.invite',{opacity:.2,y:56},0)
    .from('.lotus',{yPercent:80,rotation:-18},0);
});

let drawBands, fly, progress=0, approach=.55;
const onView=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.target.id==='hen'){
      if(entry.isIntersecting&&!drawBands) drawBands=bands($('.rings canvas'));
      drawBands?.(progress);
    }else{
      if(entry.isIntersecting&&!fly) fly=mount($('.legends'),reduced,approach,true);
      fly?.(approach,entry.isIntersecting);
    }
  }
},{rootMargin:'100px'});
onView.observe($('#hen'));
onView.observe($('#le'));
ScrollTrigger.create({trigger:'#le',start:'top bottom',end:'top 12%',onUpdate:self=>{
  approach=.55*(1-self.progress);
  fly?.(approach);
}});
ScrollTrigger.create({trigger:'#hen',start:'top 80%',end:'bottom bottom',onUpdate:self=>{
  progress=self.progress;
  drawBands?.(progress);
}});
if(!reduced.matches) petals($('#petals'),reduced);
document.fonts.ready.then(()=>ScrollTrigger.refresh());
