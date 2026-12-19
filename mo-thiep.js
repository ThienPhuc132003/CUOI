const stage = document.querySelector('main');
const cover = document.querySelector('.cover');
const invitation = document.querySelector('article');
const openButton = document.getElementById('open');
const closeButton = document.getElementById('close');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function scatterGold() {
  for (let i = 0; i < 36; i++) {
    const petal = document.createElement('i');
    petal.className = 'petal';
    petal.style.left = '50%';
    petal.style.top = 22 + Math.random() * 56 + '%';
    stage.append(petal);
    const x = (i % 2 ? 1 : -1) * (18 + Math.random() * 39);
    const spin = Math.random() * 540;
    const flight = petal.animate([
      { opacity: 0, transform: 'scale(.1)' },
      { opacity: 1, transform: `translate(${x * .64}vw, -14vh) rotateY(${spin}deg) rotateZ(150deg)`, offset: .38 },
      { opacity: 0, transform: `translate(${x}vw, 35vh) rotateY(${spin + 360}deg) rotateZ(440deg) scale(.32)` }
    ], { delay: 280 + Math.random() * 500, duration: 1300 + Math.random() * 900, fill: 'both' });
    flight.onfinish = () => petal.remove();
  }
}

function reveal(open) {
  stage.querySelectorAll('.petal').forEach(petal => petal.remove());
  stage.classList.toggle('open', open);
  cover.inert = open;
  invitation.inert = !open;
  (open ? closeButton : openButton).focus({preventScroll: true});
  if (open && !reduced.matches) scatterGold();
}

openButton.onclick = () => reveal(true);
closeButton.onclick = () => reveal(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && cover.inert) reveal(false);
});
