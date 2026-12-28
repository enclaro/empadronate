// The URL is the only language preference. Never serialize any guide answers.
const languageFromUrl = () => new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'es';
let language = languageFromUrl();
function languageSwitch(render) {
  const group = document.querySelector('.languages');
  function update() {
    language = languageFromUrl();
    document.documentElement.lang = language === 'en' ? 'en' : 'es-AR';
    group.setAttribute('aria-label', language === 'en' ? 'Language' : 'Idioma');
    for (const button of group.children) button.setAttribute('aria-pressed', button.lang === language);
    render(language);
  }
  for (const button of group.children) button.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set('lang', button.lang);
    history.replaceState(history.state, '', url);
    update();
  };
  window.addEventListener('popstate', update);
  update();
}
