;(() => {
  const endpoint = '__COUNT_URL__';
  const optedOut = () => navigator.globalPrivacyControl ||
    [navigator.doNotTrack, navigator.msDoNotTrack, window.doNotTrack].some(v => /^(1|yes)$/i.test(v));
  if (location.origin !== 'https://empadronate.com' || window.top !== window.self || optedOut() ||
      !/^https:\/\/[^/?#@]+\/v1\/count$/.test(endpoint)) return;

  function count(body) {
    try {
      if (optedOut()) return;
      fetch(endpoint, {
        method: 'POST', headers: {'Content-Type': 'text/plain'}, body,
        credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true, redirect: 'error'
      }).catch(() => {});
    } catch { /* Metrics must never interrupt the guide. */ }
  }

  function source() {
    const tag = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    if (['x', 'whatsapp', 'instagram', 'facebook', 'google', 'direct', 'other'].includes(tag)) return tag;
    if (tag === 'twitter') return 'x';
    if (!document.referrer) return 'direct';
    try {
      const host = new URL(document.referrer).hostname;
      const from = domain => host === domain || host.endsWith('.' + domain);
      if (from('x.com') || from('twitter.com') || from('t.co')) return 'x';
      if (from('whatsapp.com') || from('wa.me')) return 'whatsapp';
      if (from('instagram.com')) return 'instagram';
      if (from('facebook.com') || from('fb.com')) return 'facebook';
      if (/(^|\.)google\.(com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/.test(host)) return 'google';
    } catch { /* Unknown referrer. */ }
    return 'other';
  }

  count('e:visit');
  count('source:' + source());

  // Only forward actions call send. Back and restart rebuild controls directly.
  const sendGuide = send;
  send = function (event, page, text, reply, key) {
    const from = stage;
    const result = sendGuide.apply(this, arguments);
    if (from === stage || stage !== page) return result;
    if (page === 'question') count('e:start');
    else if (page === 'postal') count('e:postal');
    else if (page === 'instructions') count('e:roll');
    else if (page === 'place' && key === 'vote') count('e:where');
    else if (from === 'question' || from === 'check') {
      if (key === 'argentina') count('e:dni_change');
      if (key === 'abroad_same') count('e:dni_current');
    }
    return result;
  };

  // Catalogue labels only. Legacy entries include the state or country in
  // the label; world entries must additionally match their administrative ID.
  const buckets = new Map([
    ['San Francisco, CA', ['US.CA', 'san_francisco']],
    ['Seattle, WA', ['US.WA', 'seattle']],
    ['Los Ángeles, CA', ['US.CA', 'los_angeles']],
    ['Miami, FL', ['US.FL', 'miami']],
    ['Nueva York, NY', ['US.NY', 'new_york']],
    ['New York, NY', ['US.NY', 'new_york']],
    ['Madrid, España', ['ES.29', 'madrid']],
    ['Barcelona, España', ['ES.56', 'barcelona']],
    ['Londres, Reino Unido', ['GB.ENG', 'london']],
    ['London, Reino Unido', ['GB.ENG', 'london']],
    ['París, Francia', ['FR.11', 'paris']],
    ['Berlín, Alemania', ['DE.16', 'berlin']],
    ['Bruselas, Bélgica', ['BE.BRU', 'brussels']],
    ['Brussels, Bélgica', ['BE.BRU', 'brussels']],
    ['Sídney, Australia', ['AU.02', 'sydney']],
    ['Sydney, Australia', ['AU.02', 'sydney']],
    ['Roma, Italia', ['IT.07', 'rome']],
    ['Rome, Italia', ['IT.07', 'rome']],
    ['Toronto, Canadá', ['CA.08', 'toronto']],
    ['Montevideo, Uruguay', ['UY.10', 'montevideo']],
    ['Santiago, Chile', ['CL.12', 'santiago']],
    ['Santiago de Chile, Chile', ['CL.12', 'santiago']]
  ]);
  function cityBucket(place) {
    const entry = buckets.get(place.label);
    if (!entry || place.isArea) return 'other';
    if (place.cc && entry[0] !== place.cc + '.' + place.admin) return 'other';
    if (place.code && entry[0] !== 'US.' + place.code) return 'other';
    return entry[1];
  }

  // pick commits area synchronously, before the delayed reply. Never use
  // the input, the nearest-office suggestion or the rendered conversation.
  const pickGuide = pick;
  pick = function (place, motion) {
    const selecting = stage === 'place';
    const result = pickGuide.call(this, place, motion);
    if (selecting && stage === 'typing') {
      count('city:' + cityBucket(place));
      const office = area && offices.find(o => o.id === area.id);
      if (office) count('office:' + office.id);
      else if (place.cc !== 'AR') count('e:unresolved');
    }
    return result;
  };

  dock.addEventListener('click', event => {
    const a = event.target.closest('a');
    if (!a) return;
    const route = area && routes[area.id];
    if (a.protocol === 'mailto:') count(route?.kind === 'email' ? 'e:mail_booking' : 'e:mail_inquiry');
    else if (a.hasAttribute('download') && stage === 'postal') count('e:calendar');
    else if (a.href === requestPost) count('e:petition');
    else if (a.href === links.dir) count('e:directory');
    else if (a.href === links.turnos || (stage === 'foreign' &&
      ['direct', 'portal'].includes(route?.kind) && a.getAttribute('href') === (route.booking || route.source))) {
      count('e:appointment');
    }
  });
})();
