function mountDni(card) {
  const button = document.createElement('button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const id = `dni-${crypto.getRandomValues(new Uint32Array(3)).join('-')}`;
  const description = pair('En el dorso, DOMICILIO está arriba de LUGAR DE NACIMIENTO.',
    'On the back, DOMICILIO (address) is above LUGAR DE NACIMIENTO (place of birth).');
  button.type = 'button';
  button.dataset.dniCard = '';
  if (!motion.matches) {
    bind(button, pair('Repetir el giro del DNI. ' + description.es, 'Replay the DNI flip. ' + description.en), 'ariaLabel');
    bind(button, pair('Repetir el giro del DNI', 'Replay the DNI flip'), 'title');
  }

  const face = (side, fields) => `
    <span data-dni-face="${side}"><svg viewBox="0 0 320 202" focusable="false" fill="#153757">
     <defs><linearGradient id="${id}-${side}" x2=".93" y2="1"><stop stop-color="${side==='front'?'#d5f3f7':'#f1e5ee'}"/><stop offset=".5" stop-color="#fcfaf0"/><stop offset="1" stop-color="#b7e9f3"/></linearGradient></defs>
     <rect width="320" height="202" fill="url(#${id}-${side})"/>
     ${fields}</svg></span>`;
  const portrait = `<path fill="#57758d" d="M0 29Q0 21 12 16Q17 14 16 11C6 2 11 -16 21 -16S36 2 26 11Q25 14 30 16Q42 21 42 29Z"/>`;
  const sun = `<g transform="translate(201 96)" fill="#f2c25c" opacity=".65">${Array.from({length:24},(_,i)=>`<path transform="rotate(${i*15})" d="M-2 -22 Q3 -36 0 -${i%2?53:46} Q-4 -33 2 -22Z"/>`).join('')}<circle r="21"/></g>`;
  const bands = Array.from({length:6},(_,i)=>`<path transform="translate(0 ${i*6})" d="M-8 162Q65 125 136 161T327 146" stroke="#fff" stroke-width="2" fill="none" opacity=".64"/>`).join('');
  button.innerHTML = `<span class="dni08-lift" aria-hidden="true"><span class="dni08-turn">
   ${face('front', `
     <path fill="#a0e1ee" d="M0 0h320v29H118L85 17H0Z"/><path d="M0 14h320" stroke="white" stroke-width="10" opacity=".8"/>
     <text x="10" y="17" font-size="11">ARGENTINA</text><text x="106" y="18" textLength="203" lengthAdjust="spacingAndGlyphs" font-size="10.7" fill="#196090">DOCUMENTO NACIONAL DE IDENTIDAD</text>
     ${sun}<path d="M0 153L112 128 151 159 185 139 218 156 273 123 320 149V202H0Z" fill="#aed9ed"/>
     <path d="M0 175L58 150 130 179 169 168 219 185 275 152 320 170V202H0Z" fill="#90c8e2"/>${bands}
     <path d="M9 66Q4 48 20 45Q38 26 52 35Q69 26 83 42Q103 43 98 66V146Q99 166 83 164L55 172 30 165Q9 168 9 148Z" fill="#edf8f6" stroke="#63c6d5" stroke-width="6"/>
     <g transform="translate(15 102) scale(1.82)">${portrait}</g>
     <text x="53" y="187" text-anchor="middle" font-size="16" fill="#fff">★ ★ ★</text>
     <g font-size="10.5"><text x="115" y="46">Apellido</text><text x="115" y="73">Nombre</text><text x="115" y="105">Nacionalidad</text><text x="115" y="129">Documento</text></g>
     <path d="M118 55h78m8 0h18M118 82h47m8 0h30M118 114h38M118 140h54" fill="none" stroke="#355676" stroke-width="5.6" stroke-linecap="round"/>
     <path d="M265 44l10 8 11-5 6 9-12 10-2 14-10 13-4 14 7 8-10 1-7-12 2-20-1-10 6-12-2-8Z" fill="#8ccae5" stroke="#f0d084" stroke-width="2"/>
     <rect x="222" y="168" width="86" height="23" rx="6" fill="#fff" opacity=".9"/><text x="265" y="184" font-size="13" text-anchor="middle">EJEMPLO</text>`)}
   ${face('back', `
     <path fill="#96d8ea" d="M-4 102Q40 134 118 112T322 98V202H0Z"/>${bands}
     <path fill="#84bfda" d="M9 118V41L20 12l8 29v71h19v9Z"/><path fill="#f9faf6" d="M17 39h4v72h-4z"/>
     <g transform="translate(39 79) scale(.62)" opacity=".65">${portrait}</g>
     <g class="dni08-mark"><rect x="78" y="8" width="154" height="49" rx="7" stroke="#c58e1c" stroke-width="1.6" fill="#ffe48d"/></g>
     <text x="86" y="30" font-size="19.5">DOMICILIO</text><path d="M89 43h79m10 0h35" stroke="#73592b" stroke-linecap="round" stroke-width="5"/>
     <path class="dni08-arrow" d="M279 32h-36m10-10-10 10 10 10" fill="none" stroke="#9e6106" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/>
     <text x="85" y="75" font-size="12" fill="#475974">Lugar de nacimiento</text>
     <path d="M88 85h61m9 0h17M19 130h43m26 0h31m33 0h39" stroke="#6887a1" stroke-linecap="round" stroke-width="4.8"/>
     <path d="M265 88q-16-18-34-13 6 14 28 20l8 15 6-16q20-6 28-22-19 0-36 16Z" fill="#419baf" opacity=".6"/>
     <rect y="146" width="320" height="56" fill="#f6fcfa" opacity=".79"/><g stroke="#a1bbc4" stroke-linecap="round" stroke-width="5"><path d="M18 161h152m-152 12h178m-178 12h122"/></g><text x="233" y="179" font-size="13">EJEMPLO</text>`)}
   </span></span>`;
  function play() {
    if (motion.matches) {
      button.dataset.phase = 'back';
      button.disabled = true;
      button.removeAttribute('title');
      bind(button, description, 'ariaLabel');
      return;
    }
    button.dataset.phase = 'front';
  }
  button.addEventListener('animationstart', event => {
    if (event.animationName === 'dni08-lift') button.dataset.phase = 'flip';
  });
  button.addEventListener('animationend', event => {
    if (event.animationName === 'dni08-lift') button.dataset.phase = 'back';
  });
  button.addEventListener('animationcancel', event => {
    if (event.animationName === 'dni08-lift' && motion.matches) play();
  });
  button.onclick = () => {
    if (button.dataset.phase === 'back') play();
  };
  play();
  card.append(button);
}
