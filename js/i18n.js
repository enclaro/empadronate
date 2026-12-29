// Bind the original copies, not a translated DOM snapshot. Detached replies and
// controls are collected normally; toggling never repeats a user action.
const pair = (es, en) => ({es, en});
const local = value => typeof value === 'string' ? value : value[language];
const copies = new WeakMap();
function bind(element, value, key = 'textContent') {
  if (typeof value !== 'string') {
    if (!copies.has(element)) copies.set(element, new Map());
    copies.get(element).set(key, value);
    element.dataset.localize = '';
  }
  element[key] = local(value);
}
function labelOf(button) {
  return copies.get(button)?.get('textContent') ?? button.textContent;
}
function bindPage() {
  const text = (id, en) => bind(by(id), pair(by(id).textContent, en));
  text('back', 'Back');
  text('headline', 'Vote from abroad');
  text('start', 'Get started');
  text('independent', 'Independent guide');
  text('privacy', 'Privacy & sources');
  text('shareTitle', 'Share the guide');
  text('closeShare', 'Close');
  text('waCopy', 'Copy for WhatsApp');
  text('igSave', 'Download Instagram story');
  bind(by('privacy'), pair('/privacidad.html', '/privacidad.html?lang=en'), 'href');
  bind(by('brand'), pair('Empadronate, volver al inicio', 'Empadronate, back to start'), 'ariaLabel');
  bind(by('atlas'), pair('Volver a conectar las ciudades con la Argentina', 'Reconnect the cities to Argentina'), 'ariaLabel');
  bind(by('atlas'), pair('Reproducir conexiones', 'Replay connections'), 'title');
  bind(chat, pair('Guía paso a paso', 'Step-by-step guide'), 'ariaLabel');
  const title = pair(document.title, 'Empadronate · Vote from abroad · Argentina 2027');
  const description = document.querySelector('meta[name=description]');
  const summary = pair(description.content, 'Independent guide for Argentines abroad. Check your ID address, find your consulate and learn how to check where to vote.');
  languageSwitch(() => {
    const atBottom = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 2;
    document.title = local(title);
    description.content = local(summary);
    for (const element of document.querySelectorAll('[data-localize]')) {
      for (const [key, value] of copies.get(element)) element[key] = local(value);
    }
    clock();
    if (atBottom) chat.scrollTop = chat.scrollHeight;
  });
}
