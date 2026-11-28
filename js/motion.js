// JOYVANZ — animations de la maquette. Aucune dépendance.
(function () {
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const racine = document.documentElement;

  // 1. Ouverture : on attend la photo de la porte, puis on lance la séquence.
  const lancer = () => document.body.classList.add('pret');
  const photo = document.querySelector('.arche__cadre img');
  if (photo && !photo.complete) {
    photo.addEventListener('load', lancer, { once: true });
    photo.addEventListener('error', lancer, { once: true });
    setTimeout(lancer, 2500);
  } else {
    setTimeout(lancer, 60);
  }

  // Lettres du nom, une par une
  document.querySelectorAll('[data-lettres]').forEach((el) => {
    const texte = el.textContent.trim();
    el.setAttribute('aria-label', texte);
    el.textContent = '';
    let i = 0;
    texte.split(' ').forEach((mot, n, tous) => {
      const bloc = document.createElement('span');      // un mot ne se coupe jamais en deux lignes
      bloc.className = 'l-mot'; bloc.setAttribute('aria-hidden', 'true');
      [...mot].forEach((l) => {
        const s = document.createElement('span');
        s.className = 'l'; s.textContent = l; s.style.setProperty('--i', i++);
        bloc.appendChild(s);
      });
      el.appendChild(bloc);
      if (n < tous.length - 1) { el.appendChild(document.createTextNode(' ')); i++; }
    });
  });

  // 2. Manifeste : chaque mot devient un élément qu'on « encre » au défilement
  const manifeste = document.querySelector('[data-mots]');
  let mots = [];
  if (manifeste) {
    const texte = manifeste.textContent.trim().split(/\s+/);
    manifeste.textContent = '';
    texte.forEach((m) => {
      const s = document.createElement('span');
      s.className = 'mot'; s.textContent = m;
      manifeste.appendChild(s); manifeste.appendChild(document.createTextNode(' '));
      mots.push(s);
    });
    if (calme) mots.forEach((m) => m.classList.add('encre'));
  }

  // 3. Défilement : fil cousu + parallaxe + mots
  let demande = false, dernier = 0;
  const nav = document.querySelector('.nav');
  function auDefilement() {
    demande = false;
    // la navigation s'efface en descendant, revient en remontant
    const y = window.scrollY;
    if (nav) nav.classList.toggle('cache', y > dernier && y > 200);
    dernier = y;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    racine.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    if (manifeste && !calme) {
      const r = manifeste.getBoundingClientRect();
      const h = window.innerHeight;
      const avance = Math.min(1, Math.max(0, (h * 0.85 - r.top) / (r.height + h * 0.35)));
      const jusque = Math.round(avance * mots.length);
      mots.forEach((m, i) => m.classList.toggle('encre', i < jusque));
    }
    avancerRail();
    // Montage : les pièces du patron se rassemblent
    document.querySelectorAll('[data-assemble]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const brut = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      const a = Math.min(1, brut / 0.8);            // assemblé à 80 %, puis on laisse regarder
      el.style.setProperty('--a', (a * a * (3 - 2 * a)).toFixed(4));
    });
  }
  // Rail de l'atelier : le défilement vertical fait avancer la frise
  const rail = document.querySelector('[data-rail]');
  let course = 0;
  function reglerRail() {
    if (!rail) return;
    const large = window.matchMedia('(min-width: 860px)').matches && !calme;
    rail.classList.toggle('epingle', large);
    const piste = rail.querySelector('.frise');
    if (!large) { rail.style.height = ''; piste.style.transform = ''; course = 0; return; }
    course = Math.max(0, piste.scrollWidth - window.innerWidth);
    rail.style.height = (window.innerHeight + course) + 'px';
  }
  function avancerRail() {
    if (!rail || !course) return;
    const a = Math.min(1, Math.max(0, -rail.getBoundingClientRect().top / course));
    rail.querySelector('.frise').style.transform = 'translateX(' + (-a * course) + 'px)';
    rail.style.setProperty('--rail', a.toFixed(4));
  }
  reglerRail();
  window.addEventListener('resize', reglerRail);
  window.addEventListener('load', reglerRail);

  window.addEventListener('scroll', () => { if (!demande) { demande = true; requestAnimationFrame(auDefilement); } }, { passive: true });
  window.addEventListener('resize', auDefilement);
  auDefilement();

  // 4. Voiles : les images se découvrent en entrant à l'écran
  const voiles = document.querySelectorAll('.voile, .etapes li, .sellier');
  if ('IntersectionObserver' in window && !calme) {
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); } });
    }, { threshold: 0.15 });
    voiles.forEach((v) => obs.observe(v));
  } else {
    voiles.forEach((v) => v.classList.add('vu'));
  }

  // 5. ICÔNE : la photo fixe change avec le texte qui passe
  const pile = [...document.querySelectorAll('.icone__pile img')];
  const temps = [...document.querySelectorAll('.icone__temps')];
  function montrer(n) {
    pile.forEach((img, i) => {
      img.classList.toggle('actif', i === n);
      img.classList.toggle('passe', i < n);
    });
  }
  if (pile.length && 'IntersectionObserver' in window) {
    montrer(0);
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => { if (e.isIntersecting) montrer(temps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    temps.forEach((t) => obs.observe(t));
  }

  // 6. Frise de l'atelier : on la fait glisser à la souris
  const frise = document.querySelector('.frise');
  if (frise) {
    let depart = null, origine = 0;
    frise.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || frise.closest('.epingle')) return;
      depart = e.clientX; origine = frise.scrollLeft; frise.classList.add('saisie');
      frise.setPointerCapture(e.pointerId);
    });
    frise.addEventListener('pointermove', (e) => { if (depart !== null) frise.scrollLeft = origine - (e.clientX - depart); });
    const lacher = () => { depart = null; frise.classList.remove('saisie'); };
    frise.addEventListener('pointerup', lacher);
    frise.addEventListener('pointercancel', lacher);
  }

  // 7. Bande des créations : on double le contenu pour une boucle sans couture
  const bande = document.querySelector('.bande');
  if (bande && !calme) {
    [...bande.children].forEach((p) => {
      const copie = p.cloneNode(true);
      copie.setAttribute('aria-hidden', 'true');
      copie.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
      bande.appendChild(copie);
    });
  } else if (bande) {
    bande.style.width = 'auto'; bande.style.flexWrap = 'wrap'; bande.style.padding = '0 var(--marge)';
  }
  // 8. Passage d'une page à l'autre : la porte se referme avant de partir
  if (racine.classList.contains('entre')) {
    setTimeout(() => racine.classList.remove('entre'), 80);
    try { sessionStorage.removeItem('jv'); } catch (e) {}
  }
  window.addEventListener('pageshow', (e) => { if (e.persisted) racine.classList.remove('sort', 'entre'); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || calme || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    try { sessionStorage.setItem('jv', '1'); } catch (err) {}
    racine.classList.add('sort');
    setTimeout(() => { location.href = a.href; }, 620);
  });

  // Créations : surpiqûre cousue autour de chaque carte
  document.querySelectorAll('.carte__vue').forEach((vue, n) => {
    const d = 'M20 400 V150 A130 130 0 0 1 280 150 V400';
    vue.insertAdjacentHTML('beforeend',
      '<svg class="carte__couture" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><mask id="mc' + n + '" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="400"><path class="trace" pathLength="1" d="' + d + '"/></mask></defs>' +
      '<path class="points" mask="url(#mc' + n + ')" d="' + d + '"/></svg>');
  });

  // Créations : les perles s'enfilent sur le fil
  const perles = document.querySelector('.perles');
  const teintes = {
    tout: ['#a8742f', '#7a1f1f', '#c8a35a', '#2f5d34', '#5b3018', '#e9b7c0'],
    cuir: ['#5b3018', '#7d4726', '#3a1d0e', '#9a5a2c'],
    perles: ['#a8742f', '#c8a35a', '#7a1f1f', '#2f5d34', '#d98a2b'],
    cristal: ['#e9b7c0', '#f3d6dc', '#d9a0ad'],
  };
  function enfiler(choix) {
    if (!perles) return;
    const t = teintes[choix] || teintes.tout;
    const nb = Math.ceil(perles.clientWidth / 17) + 2;
    perles.dataset.couleur = choix;
    perles.classList.remove('enfile');
    perles.innerHTML = '';
    for (let k = 0; k < nb; k++) {
      const b = document.createElement('b');
      b.style.setProperty('--c', t[k % t.length]);
      b.style.setProperty('--k', nb - k);   // la première perle enfilée va le plus loin
      perles.appendChild(b);
    }
    void perles.offsetWidth;
    perles.classList.add('enfile');
  }
  if (perles) setTimeout(() => enfiler('tout'), 900);

  // 9. Créations : filtres par matière
  const grille = document.querySelector('.grille');
  const filtres = [...document.querySelectorAll('.filtres button')];
  filtres.forEach((b) => b.addEventListener('click', () => {
    filtres.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const choix = b.dataset.filtre;
    enfiler(choix);
    let n = 0;
    grille.querySelectorAll('.carte').forEach((c) => {
      const garde = choix === 'tout' || c.dataset.cat.split(' ').includes(choix);
      c.hidden = !garde;
      c.classList.add('vu');
      if (garde) c.style.setProperty('--n', n++);
    });
    grille.classList.remove('rebat'); void grille.offsetWidth; grille.classList.add('rebat');
  }));

  // 10. Créations : la carte s'incline sous la souris, et s'ouvre en fiche
  const fiche = document.querySelector('.fiche');
  document.querySelectorAll('.carte').forEach((c) => {
    const vue = c.querySelector('.carte__vue');
    if (!calme) {
      c.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = vue.getBoundingClientRect();
        vue.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(1) + 'deg');
        vue.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -12).toFixed(1) + 'deg');
      });
      c.addEventListener('pointerleave', () => { vue.style.setProperty('--ry', '0deg'); vue.style.setProperty('--rx', '0deg'); });
    }
    const ouvrir = () => {
      if (!fiche) return;
      const img = c.querySelector('img');
      const cible = fiche.querySelector('.fiche__vue img');
      cible.src = img.getAttribute('src'); cible.alt = img.alt; cible.style.objectPosition = img.style.objectPosition;
      fiche.querySelector('h2').textContent = c.querySelector('.carte__nom').textContent;
      fiche.querySelector('.fiche__matiere').textContent = c.querySelector('.carte__matiere').textContent;
      fiche.querySelector('.fiche__desc').textContent = c.dataset.texte;
      fiche.showModal();
    };
    c.addEventListener('click', ouvrir);
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } });
  });
  if (fiche) {
    fiche.querySelector('.fiche__fermer').addEventListener('click', () => fiche.close());
    fiche.addEventListener('click', (e) => { if (e.target === fiche) fiche.close(); });
  }
})();
