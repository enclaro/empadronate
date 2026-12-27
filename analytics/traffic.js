;(() => {
  const dnt = [navigator.doNotTrack, navigator.msDoNotTrack, window.doNotTrack].some(v => /^(1|yes)$/i.test(v));
  if (location.origin !== 'https://empadronate.com' || dnt || navigator.globalPrivacyControl || window.top !== window.self) return;
  try {
    // The script separately includes document.referrer, outside beforeSend.
    // Count only bare web origins or no referrer in this layer.
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.protocol !== 'https:' || ref.href !== ref.origin + '/' ||
          !['t.co','x.com','twitter.com','www.google.com','google.com','www.google.com.ar','www.facebook.com','l.facebook.com','www.instagram.com','l.instagram.com','web.whatsapp.com','wa.me'].includes(ref.host)) return;
    }
    if (localStorage.getItem('__va_attribution')) return;
    window.vaq = [['beforeSend', event => event.type === 'pageview' ? {type:'pageview',url:'https://empadronate.com/'} : null]];
    const script = document.createElement('script');
    script.src = '/_vercel/insights/script.js';
    script.referrerPolicy = 'no-referrer';
    script.async = true;
    document.head.append(script);
  } catch { /* The guide works without measurement. */ }
})();
