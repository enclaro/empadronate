// The keyboard can pan the visual viewport independently of resizing it.
// Align the existing chat with the visible rectangle, never with a pinch zoom.
const viewport = window.visualViewport;
let viewportFrame = 0;
function syncCityViewport() {
  viewportFrame = 0;
  if (viewport && (viewport.scale !== 1 || viewport.height <= 0)) return;
  const height = viewport?.height || innerHeight;
  const top = Math.max(0, Math.min(viewport?.offsetTop || 0, innerHeight - height));
  document.body.style.paddingTop = top && !chat.hidden ? top + 'px' : '';
  chat.style.setProperty('--screen', height + 'px');
  if (stage !== 'place') return;
  const input = by('town'), results = by('results');
  if (!input || !results) return;
  // Reserve space once, before matches arrive. Keep it during blur so a tap
  // cannot move its own target between pointerdown and click.
  if (document.activeElement === input || results.style.height) {
    const room = chat.clientHeight - input.offsetHeight - 56;
    const size = Math.max(54, Math.min(250, height * .32, room));
    results.style.height = results.style.maxHeight = size + 'px';
  }
  chat.scrollTop = chat.scrollHeight;
  // On very short landscape keyboards leave the attribution reachable below.
  const delta = input.getBoundingClientRect().top - chat.getBoundingClientRect().top;
  if (delta < 0) chat.scrollTop += delta;
}
function queueCityViewport() {
  if (!viewportFrame) viewportFrame = requestAnimationFrame(syncCityViewport);
}
viewport?.addEventListener('resize', queueCityViewport);
viewport?.addEventListener('scroll', queueCityViewport);
window.addEventListener('resize', queueCityViewport);
