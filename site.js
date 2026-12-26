/* v2.50 · ascenseur automatique pour les pages à plusieurs parties (créé avant le code de l'ascenseur) */
(function(){
  if (document.querySelector('.sn') || /espace-client|admin|journal|mentions|confidentialite|cgv|plan-du-site|lexique/.test(location.pathname)) return;
  var ph = document.querySelector('main > .page-head'), body = document.querySelector('main .page-body'); if (!ph || !body) return;
  var COURT = [[/choisissez/i,'Formules'],[/combien pour/i,'Exemples'],[/comparer/i,'Comparer'],[/après la mise/i,'Suivi'],[/questions/i,'Questions'],[/ce que je sais/i,'Savoir-faire'],[/ce qui compte/i,'Valeurs'],[/comment on travaille|comment ça se passe/i,'Étapes'],[/confié/i,'Clients'],[/réserver/i,'Rendez-vous'],[/ce que votre site/i,'Le site'],[/lancer l.audit/i,'Audit'],[/besoin d.aide/i,'Aide'],[/ce que l.audit/i,'Contrôles'],[/^création|^refonte|^premium|^boutique/i,'Formule'],[/^concepts$/i,'Concepts']];
  var SAUTE = /on fait connaissance|on en parle|un devis gratuit|envie d.imaginer|projet en tête/i;
  var items = [], vus = {};
  var form = body.querySelector('.contact-grid'); if (form) items.push([form, 'Devis']);
  body.querySelectorAll('h2').forEach(function(h){
    if (h.closest('.foot, .cta-band, .ck, .ff, .contact-grid, [hidden], [data-concept]') || !h.getClientRects().length) return;   // concepts : un seul bouton « Concepts »   // section cachée (ex. avis vides) : ignorée
    var t = h.textContent.trim(); if (!t || SAUTE.test(t)) return;
    var lab = null; COURT.some(function(c){ if (c[0].test(t)) { lab = c[1]; return true; } });
    if (!lab) {
      var cible = h.closest('section') || h, ex = cible.querySelector('.case, .pcard');
      if (ex) return;
      lab = t.split(/\s+/).slice(0, 2).join(' ').replace(/[ :?,]+$/, '');
    }
    if (vus[lab]) return; vus[lab] = 1;
    var t = h.closest('.case, .concepts-t') || h; if (t === h) while (t.parentElement && !t.parentElement.matches('.page-body .wrap, .page-body')) t = t.parentElement;   // le projet, ou le bloc de premier niveau
    items.push([t.parentElement ? t : h, lab]);
  });
  if (items.length < 2) return;
  items = items.slice(0, 5);
  var nav = document.createElement('nav'); nav.className = 'sn sn-page'; nav.setAttribute('aria-label', 'Aller à une partie de la page');
  var html = '<div class="sn-in"><span class="sn-pill" aria-hidden="true"></span><a href="#haut-page" data-sn="haut-page" class="sn-home" aria-label="Revenir en haut de la page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg><span>Haut</span></a>';
  items.forEach(function(it, i){ var el = it[0]; if (!el.id) el.id = 'partie-' + (i + 1); html += '<a href="#' + el.id + '" data-sn="' + el.id + '">' + it[1] + '</a>'; });
  nav.innerHTML = html + '</div>';
  ph.id = ph.id || 'haut-page'; if (ph.id !== 'haut-page') { ph.setAttribute('data-haut', ''); nav.querySelector('.sn-home').setAttribute('href', '#' + ph.id); nav.querySelector('.sn-home').dataset.sn = ph.id; }
  ph.after(nav);
})();

/* =========================================================
   Studio Mel · script commun à toutes les pages
   Navigation, apparitions au défilement, bouton d'appel,
   validation des formulaires, passage d'infos vers le formulaire de contact.
   ========================================================= */
(function(){
  var root = document.documentElement;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.SM_CALM = calm;

  // ---------- navigation ----------
  var nav = document.querySelector('.nav'), burger = document.getElementById('burger'), menu = document.getElementById('menu');
  function setMenu(open){
    if (!menu) return;
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    document.documentElement.classList.toggle('menu-ouvert', open);   // cache le bouton Appeler, bloque le défilement derrière
  }
  if (burger) {
    burger.addEventListener('click', function(e){ e.stopPropagation(); setMenu(!menu.classList.contains('open')); });
    document.addEventListener('click', function(e){ if (menu.classList.contains('open') && !menu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
    menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
    addEventListener('resize', function(){ if (getComputedStyle(burger).display === 'none') setMenu(false); });   // Safari redimensionne en repliant sa barre : on ne ferme que si le menu téléphone a disparu
  }
  var tick = false;
  function onScroll(){ tick = false; if (nav) nav.classList.toggle('scrolled', scrollY > 24); }
  addEventListener('scroll', function(){ if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- préparation des animations (avant l'observateur) ----------
  // 1. titres découpés en mots qui montent un par un
  if (!calm) document.querySelectorAll('.page-head h1, .sec-head h2, .final h2, .cta-band h2, .h-sec, .ba-title, .audit-box h2, .ja h1').forEach(function(h){
    if (h.children.length || h.classList.contains('split')) return;
    var mots = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = mots.map(function(m, i){ return '<span class="w" aria-hidden="true"><span style="--wi:' + i + '">' + m + '</span></span>'; }).join(' ');
    h.classList.add('split');
    if (!h.hasAttribute('data-reveal')) h.setAttribute('data-reveal', '');
  });
  // 2. listes qui apparaissent élément par élément
  document.querySelectorAll('.svc, .values, .faq, .chips, .contacts, .jr-list, .foot-grid, .track ol, .price-notes, .tools, .crumbs, .rf, .cta-row, .final-alt, .q-grid').forEach(function(list){
    Array.prototype.forEach.call(list.children, function(el, i){
      if (el.hasAttribute('data-reveal') && el.parentNode !== list) return;
      el.setAttribute('data-reveal', el.getAttribute('data-reveal') || '');
      el.style.setProperty('--d', Math.min(i, 8));
    });
  });
  // 3. aperçus des fiches projet : même dévoilement que sur l'accueil
  document.querySelectorAll('.case-v > .shot, .pcard-v > .shot').forEach(function(s){ s.setAttribute('data-reveal', 'clip'); });

  // ---------- apparitions au défilement ----------
  // [data-reveal] reçoit .in quand il entre à l'écran ; --d règle un léger décalage.
  var els = document.querySelectorAll('[data-reveal]');
  function montrer(el){ el.classList.add('in'); el.dispatchEvent(new CustomEvent('revealed')); }
  if (calm) {
    els.forEach(function(el){ el.classList.add('in'); });
  } else {
    // Tout élément qui atteint 88 % de la hauteur de l'écran (ou qu'on a déjà dépassé,
    // après un saut d'ancre ou un défilement rapide) apparaît. Rien ne peut rester caché.
    var attente = Array.prototype.slice.call(els), sTick = false;
    function balayer(){
      sTick = false;
      var lim = innerHeight * .88;
      attente = attente.filter(function(el){
        var r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return true;
        if (r.top < lim) { montrer(el); return false; }
        return true;
      });
      if (!attente.length) { removeEventListener('scroll', demande); removeEventListener('resize', demande); }
    }
    function demande(){ if (!sTick) { sTick = true; requestAnimationFrame(balayer); } }
    addEventListener('scroll', demande, { passive: true });
    addEventListener('resize', demande);
    document.addEventListener('toggle', demande, true);
    document.addEventListener('click', function(){ setTimeout(demande, 50); });
    requestAnimationFrame(balayer);
    addEventListener('load', demande);
  }

  // ---------- accompagnement : la ligne avance avec le défilement ----------
  document.querySelectorAll('.track').forEach(function(track){
  if (track.querySelector('.track-line i')) {
    var line = track.querySelector('.track-line i'), steps = track.querySelectorAll('li'), vert = false, raf = 0, actif = false;
    function maj(){
      raf = 0;
      var r = track.getBoundingClientRect(), vh = innerHeight;
      vert = innerWidth <= 900;
      // progression de 0 (bas de l'écran) à 1 (le bloc a atteint le premier tiers)
      var p = calm ? 1 : Math.max(0, Math.min(1, (vh * .92 - r.top) / (r.height + vh * .45)));
      line.style.setProperty('--p', p.toFixed(3));
      var n = steps.length;
      steps.forEach(function(li, i){ li.classList.toggle('on', p >= (i + .35) / (n + .4)); });
    }
    function demander(){ if (!raf) raf = requestAnimationFrame(maj); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function(e){
        actif = e[0].isIntersecting;
        if (actif) { addEventListener('scroll', demander, { passive: true }); demander(); }
        else removeEventListener('scroll', demander);
      }).observe(track);
    } else { line.style.setProperty('--p', 1); steps.forEach(function(li){ li.classList.add('on'); }); }
    addEventListener('resize', demander);
  }
  });


  // ---------- ambiance colorée : la couleur du fond suit la section à l'écran ----------
  // pages sans teintes prévues : on les répartit automatiquement, mêmes couleurs que l'accueil
  if (!document.querySelector('[data-ta]')) {
    var PAL = [['rgba(47,91,255,.55)','rgba(124,92,255,.28)'],['rgba(20,170,200,.45)','rgba(47,91,255,.26)'],['rgba(124,92,255,.55)','rgba(214,92,255,.24)'],['rgba(28,160,140,.42)','rgba(47,91,255,.28)']];
    var zones = [].concat([].slice.call(document.querySelectorAll('.page-head')), [].slice.call(document.querySelectorAll('.page-body > .wrap > *, .ja > *')));
    zones.forEach(function(z, i){ var c = PAL[i % PAL.length]; z.setAttribute('data-ta', c[0]); z.setAttribute('data-tb', c[1]); });
  }
  var teintes = document.querySelectorAll('[data-ta]');
  if (teintes.length) {
    var amb = document.createElement('div'); amb.className = 'ambiance'; amb.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(amb, document.body.firstChild); document.body.classList.add('amb');
    var teinter = function(el){ amb.style.setProperty('--ta', el.dataset.ta); amb.style.setProperty('--tb', el.dataset.tb || el.dataset.ta); };
    teinter(teintes[0]);
    // lumières qui flottent dans l'écran : suivent la souris, puis repartent se balader seules
    var orbes = [0, 1].map(function(i){ var o = document.createElement('i'); o.className = 'amb-orbe o' + i; amb.appendChild(o); return o; });
    if (!calm) {
      // toute souris ou trackpad compte, même sur une tablette (pointerType « mouse »)
      var sourisOk = true;
      var mx = .5, my = .5, vu = -1e9, pos = [{ x: .3, y: .3 }, { x: .7, y: .7 }], tAmb = 0, actifAmb = true;
      if (sourisOk) addEventListener('pointermove', function(e){ if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth; my = e.clientY / innerHeight; vu = performance.now(); }, { passive: true });
      document.addEventListener('visibilitychange', function(){ actifAmb = !document.hidden; if (actifAmb) requestAnimationFrame(bouger); });
      function balade(t, k){
        // trajectoire douce et jamais répétée exactement (somme de sinus)
        return { x: .5 + .34 * Math.sin(t * .00011 + k * 2.1) + .12 * Math.sin(t * .00029 + k * 4.3),
                 y: .5 + .30 * Math.cos(t * .00009 + k * 1.7) + .14 * Math.sin(t * .00023 + k * 3.1) };
      }
      function bouger(t){
        if (!actifAmb) return;
        var dt = Math.min(64, t - (tAmb || t)); tAmb = t;
        var suit = sourisOk && (t - vu < 3500);
        orbes.forEach(function(o, i){
          var c = balade(t, i);
          if (suit) c = i === 0 ? { x: mx, y: my } : { x: 1 - mx * .6 - .2, y: 1 - my * .6 - .2 };
          var k = 1 - Math.exp(-dt / (suit ? 520 : 1400));
          pos[i].x += (c.x - pos[i].x) * k; pos[i].y += (c.y - pos[i].y) * k;
          o.style.transform = 'translate3d(' + (pos[i].x * innerWidth).toFixed(1) + 'px,' + (pos[i].y * innerHeight).toFixed(1) + 'px,0) translate(-50%,-50%)';
        });
        requestAnimationFrame(bouger);
      }
      requestAnimationFrame(bouger);
    }
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function(en){ en.forEach(function(e){ if (e.isIntersecting) teinter(e.target); }); }, { rootMargin: '-45% 0px -45% 0px' });
      teintes.forEach(function(el){ tio.observe(el); });
    }
  }

  // ---------- chiffres clés qui comptent (À propos) ----------
  document.querySelectorAll('[data-compte]').forEach(function(el){
    var cible = +el.dataset.compte, suite = el.textContent.replace(/^\d+/, '');
    if (calm || !cible || !('IntersectionObserver' in window)) return;
    el.textContent = '0' + suite;
    var o = new IntersectionObserver(function(en){
      if (!en[0].isIntersecting) return; o.disconnect();
      var t0 = performance.now(), dur = 1400;
      (function pas(t){ var q = Math.min(1, (t - t0) / dur), v = Math.round(cible * (1 - Math.pow(1 - q, 3))); el.textContent = v + suite; if (q < 1) requestAnimationFrame(pas); })(t0);
    }, { threshold: .6 });
    o.observe(el);
  });

  // ---------- barre de progression de lecture ----------
  var bar = document.createElement('div'); bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  function progression(){
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  }
  addEventListener('scroll', function(){ requestAnimationFrame(progression); }, { passive: true });
  addEventListener('resize', progression); progression();

  // ---------- effets à la souris (ordinateur uniquement) ----------
  var souris = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (souris && !calm) {
    // inclinaison légère des aperçus et des cartes
    document.querySelectorAll('.story-visual, .case-v > .shot, .pcard, .jc, .fcard, .tool, .sk').forEach(function(el){
      el.classList.add('tilt');
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        var f = el.classList.contains('fcard') || el.classList.contains('tool') ? 3 : 5;
        el.style.setProperty('--rx', (-y * f).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * f).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100 + 50).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100 + 50).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function(){ el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    // boutons principaux « aimantés »
    document.querySelectorAll('.btn-lg.btn-primary, .nav-cta').forEach(function(b){
      b.classList.add('magnet');
      b.addEventListener('pointermove', function(e){
        var r = b.getBoundingClientRect();
        b.style.setProperty('--tx', ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px');
        b.style.setProperty('--ty', ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function(){ b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }

  // ---------- chiffres qui défilent jusqu'au prix ----------
  if (!calm && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function(en){
      en.forEach(function(e){
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        var el = e.target, node = Array.prototype.find.call(el.childNodes, function(n){ return n.nodeType === 3 && /\d/.test(n.nodeValue); });
        if (!node) return;
        var txt = node.nodeValue, cible = parseInt(txt.replace(/\D/g, ''), 10), t0 = performance.now(), dur = 1100;
        if (!cible) return;
        (function pas(t){
          var k = Math.min(1, (t - t0) / dur), v = Math.round(cible * (1 - Math.pow(1 - k, 3)));
          node.nodeValue = txt.replace(/\d[\d\s\u202f\u00a0]*(?=\s*€)/, v.toLocaleString('fr-FR') + ' ');
          if (k < 1) requestAnimationFrame(pas); else node.nodeValue = txt;
        })(t0);
      });
    }, { threshold: .6 });
    document.querySelectorAll('.fcard-price, .svc strong').forEach(function(el){ cio.observe(el); });
  }

  // ---------- bouton « Appeler » sur téléphone ----------
  (function(){
    var t = String(window.TEL_STUDIO || '').replace(/\D/g, ''), fab = document.getElementById('fab');
    if (!fab || t.length < 10) return;
    document.getElementById('fab-tel').href = 'tel:+33' + t.replace(/^0/, '');
    fab.hidden = false; document.body.classList.add('has-fab');
  })();

  // ---------- année du pied de page ----------
  document.querySelectorAll('[data-year]').forEach(function(el){ el.textContent = new Date().getFullYear(); });

  // ---------- validation des formulaires ----------
  window.valider = function(f){
    var ok = true, premier = null;
    f.querySelectorAll('input[required], textarea[required]').forEach(function(el){
      var v = el.value.trim(), msg = '';
      if (!v) msg = 'Ce champ est obligatoire.';
      else if (el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) msg = 'Cette adresse e-mail ne semble pas valide.';
      else if (el.type === 'tel' && v.replace(/\D/g, '').length < 10) msg = 'Indiquez un numéro à 10 chiffres.';
      else if (el.type === 'url' && !/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}/i.test(v)) msg = 'Indiquez l’adresse de votre site, par exemple www.monsite.fr';
      var box = el.closest('.fld'), err = box && box.querySelector('.err');
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg;
      else if (msg && !premier) { var st = f.querySelector('[role=status]'); if (st) { st.className = 'statut ko'; st.textContent = (el.getAttribute('aria-label') || el.placeholder || 'Champ') + ' : ' + msg.charAt(0).toLowerCase() + msg.slice(1); } }
      if (msg) { ok = false; if (!premier) premier = el; }
    });
    if (premier) premier.focus();
    return ok;
  };
  document.addEventListener('input', function(e){
    var el = e.target;
    if (el.getAttribute && el.getAttribute('aria-invalid') === 'true') {
      el.setAttribute('aria-invalid', 'false');
      var box = el.closest('.fld'), err = box && box.querySelector('.err'); if (err) err.textContent = '';
    }
  });

  // ---------- envoyer des infos vers le formulaire de contact ----------
  // Le visiteur relit toujours le message avant de l'envoyer lui-même.
  // (stockage de session : effacé à la fermeture de l'onglet, rien n'est envoyé à un tiers)
  window.versContact = function(texte, formule, detail){
    try { sessionStorage.setItem('sm-contact', JSON.stringify({ texte: texte || '', formule: formule || '', detail: detail || null })); } catch (e) {}
    var q = formule ? '?formule=' + encodeURIComponent(formule) : '';
    location.href = '/contact' + q + '#formulaire';
  };
})();

/* v2.14 · transitions entre pages, curseur, galerie plein écran, envoi réussi */
(function(){
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  // ---------- transitions : fondu entre les pages, rideau vers l'admin ----------
  if (root.classList.contains('fondu-in')) setTimeout(function(){ root.classList.remove('fondu-in'); }, 700);
  addEventListener('pageshow', function(e){ if (e.persisted) root.classList.remove('rideau-in', 'fondu-out', 'fondu-in'); });
  if (!calm) document.addEventListener('click', function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.dataset.noRideau !== undefined) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || /^(mailto|tel):/.test(a.getAttribute('href'))) return;
    if (/\.(pdf|zip|jpg|png|webp)$/i.test(u.pathname)) return;
    var admin = /\/admin/.test(u.pathname);
    if (u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') && u.search === location.search) return; // simple ancre sur la même page
    e.preventDefault();
    // cadenas / espace admin : le rideau bleu ; partout ailleurs : un fondu doux
    try { sessionStorage.setItem(admin ? 'sm-rideau' : 'sm-fondu', '1'); } catch (x) {}
    root.classList.add(admin ? 'rideau-in' : 'fondu-out');
    setTimeout(function(){ location.href = u.href; }, admin ? 430 : 200);
  });

  // ---------- curseur personnalisé (ordinateur) ----------
  var fin = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fin && !calm) {
    var cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<i class="cur-c"></i>';
    document.body.appendChild(cur);
    var VOIR = '.pcard, .case-v .shot, .pj-shot, [data-galerie] img, .mt-ex-v, .jc, .story-visual, .pj-next';
    var LIEN = 'a, button, summary, label, select, [role="tab"], input[type="range"], .tool';
    var TEXTE = 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable]';
    addEventListener('pointermove', function(e){
      if (e.pointerType !== 'mouse') return;
      // le rond et le point sont un seul élément : aucun retard
      cur.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
      root.classList.add('cur-on');
      var t = e.target, v = t.closest && t.closest(VOIR), l = t.closest && t.closest(LIEN), tx = t.closest && t.closest(TEXTE);
      root.classList.toggle('cur-voir', !!v && !tx);
      root.classList.toggle('cur-lien', !v && !!l && !tx);
      root.classList.toggle('cur-texte', !!tx);
    }, { passive: true });
    document.addEventListener('pointerleave', function(){ root.classList.add('cur-out'); });
    document.addEventListener('pointerenter', function(){ root.classList.remove('cur-out'); });
    addEventListener('pointerdown', function(){ root.classList.add('cur-clic'); });
    addEventListener('pointerup', function(){ root.classList.remove('cur-clic'); });
  }

  // ---------- galerie plein écran ----------
  var lb, lbImg, lbCap, lbN, liste = [], idx = 0, ouvreur = null;
  function construire(){
    lb = document.createElement('div'); lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image en grand');
    lb.innerHTML = '<button class="lb-x" type="button" aria-label="Fermer">×</button><button class="lb-p" type="button" aria-label="Image précédente">‹</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure><button class="lb-s" type="button" aria-label="Image suivante">›</button><span class="lb-n" aria-live="polite"></span>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('figcaption'); lbN = lb.querySelector('.lb-n');
    lb.querySelector('.lb-x').addEventListener('click', fermer);
    lb.querySelector('.lb-p').addEventListener('click', function(){ montrer(idx - 1); });
    lb.querySelector('.lb-s').addEventListener('click', function(){ montrer(idx + 1); });
    lb.addEventListener('click', function(e){ if (e.target === lb || e.target.tagName === 'FIGURE') fermer(); });
    var sx = 0;
    lb.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function(e){ var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) montrer(idx + (d < 0 ? 1 : -1)); });
    document.addEventListener('keydown', function(e){
      if (lb.hidden) return;
      if (e.key === 'Escape') fermer(); else if (e.key === 'ArrowRight') montrer(idx + 1); else if (e.key === 'ArrowLeft') montrer(idx - 1);
    });
  }
  function montrer(i){
    idx = (i + liste.length) % liste.length;
    var im = liste[idx], fig = im.closest('figure'), cap = fig && fig.querySelector('figcaption');
    lb.classList.remove('vu'); void lb.offsetWidth;
    lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt || '';
    lbCap.textContent = cap ? cap.textContent : (im.alt || '');
    lbN.textContent = (idx + 1) + ' / ' + liste.length;
    lb.classList.toggle('seule', liste.length < 2);
    lb.classList.add('vu');
  }
  function fermer(){ lb.hidden = true; document.body.classList.remove('lb-ouvert'); if (ouvreur) ouvreur.focus({ preventScroll: true }); }
  document.addEventListener('click', function(e){
    var im = e.target.closest && (e.target.closest('[data-galerie] img') || (e.target.closest('[data-galerie] .zoom') && e.target.closest('[data-galerie] .zoom').querySelector('img')));
    if (!im) return;
    e.preventDefault();
    if (!lb) construire();
    liste = [].slice.call(im.closest('[data-galerie]').querySelectorAll('img'));
    ouvreur = e.target.closest('button') || im;
    lb.hidden = false; document.body.classList.add('lb-ouvert');
    montrer(liste.indexOf(im));
    lb.querySelector('.lb-x').focus({ preventScroll: true });
  });

  // ---------- envoi réussi : petite explosion de confettis bleus ----------
  if (!calm && 'MutationObserver' in window) {
    new MutationObserver(function(m){
      m.forEach(function(r){
        var el = r.target;
        if (!el.classList || !el.classList.contains('statut') || !el.classList.contains('ok') || el.dataset.fete) return;
        el.dataset.fete = '1'; setTimeout(function(){ delete el.dataset.fete; }, 4000);
        var b = el.getBoundingClientRect(), box = document.createElement('div'); box.className = 'fete'; box.setAttribute('aria-hidden', 'true');
        box.style.left = (b.left + 24) + 'px'; box.style.top = (b.top + b.height / 2) + 'px';
        for (var i = 0; i < 26; i++) {
          var p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 110;
          p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px'); p.style.setProperty('--y', (Math.sin(a) * d - 40).toFixed(0) + 'px');
          p.style.setProperty('--r', (Math.random() * 540 - 270).toFixed(0) + 'deg');
          p.style.background = ['#2F5BFF', '#B4C6FF', '#7C5CFF', '#3DD68C', '#ffffff'][i % 5];
          p.style.animationDelay = (Math.random() * .12).toFixed(2) + 's';
          box.appendChild(p);
        }
        document.body.appendChild(box); setTimeout(function(){ box.remove(); }, 1600);
      });
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
})();

/* v2.20 · barre de navigation de l'accueil : boutons vers les 4 parties, pastille animée, défilement doux */
(function(){
  var bar = document.querySelector('.sn'); if (!bar) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, rail = bar.querySelector('.sn-in'), pill = bar.querySelector('.sn-pill');
  var liens = [].slice.call(bar.querySelectorAll('[data-sn]'));
  var secs = liens.map(function(a){ return document.getElementById(a.dataset.sn); });
  var actif = null, verrou = null, anim = null;
  function navH(){ var n = document.querySelector('.nav'); return n ? n.getBoundingClientRect().height : 72; }
  function decal(){ return navH() + bar.getBoundingClientRect().height + 8; }

  // la pastille bleue glisse sous le bouton de la partie affichée
  function poser(id){
    if (id === actif) return; actif = id;
    var a = liens.filter(function(l){ return l.dataset.sn === id; })[0];
    liens.forEach(function(l){ l.classList.toggle('on', l === a); if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    if (!a) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    // sur téléphone, on garde le bouton actif visible dans la rangée
    if (rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: a.offsetLeft - (rail.clientWidth - a.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  function reperer(){
    bar.classList.toggle('colle', bar.getBoundingClientRect().top <= navH() + 1);
    if (verrou) return;
    var ligne = decal() + innerHeight * .25, id = null;
    secs.forEach(function(s){ if (s && s.getBoundingClientRect().top <= ligne) id = s.id; });
    var fin = document.querySelector('.final');
    if (id && fin && fin.getBoundingClientRect().top < innerHeight * .5) id = liens[liens.length - 1].dataset.sn;   // en bas de page : le dernier bouton reste allumé
    poser(id);
  }
  var t = false;
  addEventListener('scroll', function(){ if (!t) { t = true; requestAnimationFrame(function(){ t = false; reperer(); }); } }, { passive: true });
  addEventListener('resize', function(){ var a = actif; actif = null; poser(a); reperer(); });

  // défilement doux et accéléré/ralenti vers la partie choisie, dans les deux sens
  function arreter(){ if (anim) { cancelAnimationFrame(anim); anim = null; verrou = null; root.style.scrollBehavior = ''; } }
  ['wheel', 'touchstart', 'keydown'].forEach(function(ev){ addEventListener(ev, arreter, { passive: true }); });
  liens.forEach(function(a){
    a.addEventListener('click', function(e){
      var cible = document.getElementById(a.dataset.sn); if (!cible) return;
      e.preventDefault(); arreter();
      var y0 = scrollY, y1 = Math.max(0, cible.getBoundingClientRect().top + scrollY - decal() + 1), dist = y1 - y0;
      verrou = a.dataset.sn; poser(verrou);
      if (calm || Math.abs(dist) < 4) { scrollTo(0, y1); fin(); return; }
      var duree = Math.min(1300, Math.max(550, Math.abs(dist) * .4)), t0 = performance.now();
      root.style.scrollBehavior = 'auto';
      function pas(t){
        var q = Math.min(1, (t - t0) / duree), e2 = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        var y1b = Math.max(0, cible.getBoundingClientRect().top + scrollY - decal() + 1);   // la page peut bouger pendant le trajet : on vise toujours la vraie position
        scrollTo(0, y0 + (y1b - y0) * e2);
        if (q < 1) anim = requestAnimationFrame(pas); else fin();
      }
      anim = requestAnimationFrame(pas);
      function fin(){
        anim = null; root.style.scrollBehavior = '';
        setTimeout(function(){   // petite correction finale si quelque chose a encore bougé
          var ec = cible.getBoundingClientRect().top - decal() + 1;
          if (Math.abs(ec) > 6 && !anim) scrollTo(0, scrollY + ec);
          verrou = null; reperer();
        }, 120);
        cible.setAttribute('tabindex', '-1'); cible.focus({ preventScroll: true });
        cible.classList.remove('sn-arrive'); void cible.offsetWidth; cible.classList.add('sn-arrive');
      }
    });
  });
  reperer();
})();

/* v2.21 · menus déroulants (ordinateur) : survol, clic sur « Services », clavier */
(function(){
  var dds = [].slice.call(document.querySelectorAll('.nav-links .dd')); if (!dds.length) return;
  function fermer(sauf){ dds.forEach(function(d){ if (d !== sauf) { d.classList.remove('open'); var b = d.querySelector('button.nl'); if (b) b.setAttribute('aria-expanded', 'false'); } }); }
  dds.forEach(function(d){
    var b = d.querySelector('button.nl');
    if (b) b.addEventListener('click', function(e){ e.stopPropagation(); var o = !d.classList.contains('open'); fermer(d); d.classList.toggle('open', o); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    var ajuster = function(){   // décale le panneau s'il sortirait de l'écran
      var pn = d.querySelector('.dd-in'); if (!pn) return;
      d.style.setProperty('--dx', '0px');
      var r = pn.getBoundingClientRect(), W = document.documentElement.clientWidth, dx = 0;
      if (r.left < 12) dx = 12 - r.left; else if (r.right > W - 12) dx = W - 12 - r.right;
      d.style.setProperty('--dx', Math.round(dx) + 'px');
    };
    d.addEventListener('mouseenter', ajuster); d.addEventListener('focusin', ajuster); if (b) b.addEventListener('click', ajuster);
    d.addEventListener('mouseleave', function(){ d.classList.remove('open'); if (b) b.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('click', function(e){ if (!e.target.closest('.nav-links .dd')) fermer(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { var o = document.querySelector('.nav-links .dd.open, .nav-links .dd:focus-within'); fermer(); if (o) { o.querySelector('.nl').focus(); if (document.activeElement && o.contains(document.activeElement)) document.activeElement.blur(); } } });
})();

/* copier le lien d'un article */
document.querySelectorAll('[data-copier]').forEach(function(b){
  b.addEventListener('click', function(){
    var lbl = b.lastChild, t = lbl.textContent;
    var ok = function(){ lbl.textContent = 'Lien copié ✓'; setTimeout(function(){ lbl.textContent = t; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copier).then(ok, function(){ prompt('Copiez le lien :', b.dataset.copier); });
    else prompt('Copiez le lien :', b.dataset.copier);
  });
});

/* v2.29 · page FAQ : filtre en direct */
(function(){
  var q = document.getElementById('fq-q'), L = document.getElementById('fq-liste'); if (!q || !L) return;
  var norm = function(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  q.addEventListener('input', function(){
    var m = norm(q.value).split(/\s+/).filter(Boolean), n = 0;
    L.querySelectorAll('details').forEach(function(d){ var t = norm(d.textContent), ok = m.every(function(x){ return t.indexOf(x) > -1; }); d.hidden = !ok; if (ok) n++; if (m.length && ok && n <= 2) d.open = true; });
    document.getElementById('fq-vide').hidden = n > 0;
  });
  if (location.hash && /^#q-\d+$/.test(location.hash)) { var d = document.querySelector(location.hash); if (d) d.open = true; }
})();

/* v2.41 · confort sur téléphone */
(function(){
  var mobile = function(){ return window.matchMedia('(max-width:760px)').matches; };
  var root = document.documentElement;

  // bouton Appeler : caché sur la page contact, près des formulaires et en bas de page
  var fab = document.getElementById('fab');
  if (fab) {
    if (location.pathname.indexOf('contact') > -1) fab.classList.add('cache');
    else if ('IntersectionObserver' in window) {
      var vus = new Set();
      var io = new IntersectionObserver(function(es){
        es.forEach(function(e){ if (e.isIntersecting) vus.add(e.target); else vus.delete(e.target); });
        fab.classList.toggle('cache', vus.size > 0);
      }, { rootMargin: '0px 0px -10% 0px' });
      document.querySelectorAll('.foot, .final, form, .cta-band, .ck, .rdv').forEach(function(el){ io.observe(el); });
    }
    document.addEventListener('focusin', function(e){ if (e.target.matches('input, textarea, select')) fab.classList.add('cache'); });
  }

  // barre des raccourcis de l'accueil (et bouton d'appel) : cachés en descendant, visibles en remontant
  if (true) {
    var dernier = window.scrollY, tic = false;
    window.addEventListener('scroll', function(){
      if (tic) return; tic = true;
      requestAnimationFrame(function(){
        var y = window.scrollY;
        if (mobile()) { if (y > dernier + 6 && y > 300) root.classList.add('fab-repli'); else if (y < dernier - 6) root.classList.remove('fab-repli'); clearTimeout(window.__fabT); window.__fabT = setTimeout(function(){ root.classList.remove('fab-repli'); }, 900); }
        if (!mobile() || y < 500) root.classList.remove('sn-cache');
        else if (y < dernier - 6) root.classList.remove('sn-cache');
        dernier = y; tic = false;
      });
    }, { passive: true });
    document.querySelectorAll('.sn a').forEach(function(a){ a.addEventListener('click', function(){ setTimeout(function(){ root.classList.remove('sn-cache'); }, 900); }); });
  }

  // réalisations : le détail de chaque projet se déplie
  document.querySelectorAll('.case-txt').forEach(function(c){
    var enfants = Array.prototype.slice.call(c.children), premierP = false, act = c.querySelector('.case-act');
    enfants.forEach(function(e){
      if (e === act || e.classList.contains('tag') || /^H2$/.test(e.tagName) || e.classList.contains('case-m')) return;
      if (e.tagName === 'P' && !premierP) { premierP = true; return; }
      e.classList.add('cd');
    });
    if (!c.querySelector('.cd') || !act) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'case-plus'; b.setAttribute('aria-expanded', 'false'); b.textContent = 'Voir le détail du projet';
    b.addEventListener('click', function(){ var o = c.classList.toggle('ouvert'); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? 'Masquer le détail' : 'Voir le détail du projet'; });
    act.before(b);
  });

  // tarifs : comparer formule par formule sur téléphone
  document.querySelectorAll('.compare-scroll table').forEach(function(t){
    var ths = t.querySelectorAll('thead th'); if (ths.length < 3) return;
    var seg = document.createElement('div'); seg.className = 'cmp-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Formule à afficher');
    var choix = 2 < ths.length ? 2 : 1;
    function voir(c){
      choix = c;
      t.querySelectorAll('tr').forEach(function(tr){ Array.prototype.forEach.call(tr.children, function(cell, i){ cell.hidden = mobile() && i > 0 && i !== c; }); });
      seg.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', String(+b.dataset.c === c)); });
    }
    for (var i = 1; i < ths.length; i++) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.c = i;
      b.textContent = (ths[i].childNodes[0] && ths[i].childNodes[0].textContent || ths[i].textContent).trim();
      b.addEventListener('click', function(){ voir(+this.dataset.c); });
      seg.appendChild(b);
    }
    t.parentElement.before(seg); voir(choix);
    window.addEventListener('resize', function(){ voir(choix); });
  });
})();

/* v2.42 · carrousels sur téléphone + outils en plein écran */
(function(){
  if (!window.matchMedia('(max-width:760px)').matches) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function carrousel(el, depart){
    var cartes = Array.prototype.filter.call(el.children, function(c){ return !c.hidden; });
    if (cartes.length < 2) return;
    el.classList.add('car');
    var nav = document.createElement('div'); nav.className = 'car-nav';
    var dots = document.createElement('div'); dots.className = 'car-dots';
    var n = document.createElement('span'); n.className = 'car-n';
    cartes.forEach(function(c, i){
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Carte ' + (i + 1) + ' sur ' + cartes.length);
      b.addEventListener('click', function(){ aller(i, true); });
      dots.appendChild(b);
    });
    nav.appendChild(dots); nav.appendChild(n); el.after(nav);
    function aller(i, doux){ var c = cartes[i], r = c.getBoundingClientRect(), re = el.getBoundingClientRect(); el.scrollTo({ left: el.scrollLeft + (r.left - re.left) - (el.clientWidth - r.width) / 2, behavior: doux ? 'smooth' : 'auto' }); }
    function actif(){
      var milieu = el.scrollLeft + el.clientWidth / 2, best = 0, d = 1e9;
      var re = el.getBoundingClientRect(), centre = re.left + re.width / 2;
      cartes.forEach(function(c, i){ var r = c.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - centre); if (x < d) { d = x; best = i; } });
      Array.prototype.forEach.call(dots.children, function(b, i){ b.setAttribute('aria-current', String(i === best)); });
      n.textContent = (best + 1) + ' / ' + cartes.length;
    }
    var t = null; el.addEventListener('scroll', function(){ if (t) return; t = requestAnimationFrame(function(){ t = null; actif(); }); }, { passive: true });
    var dep = function(){ return typeof depart === 'function' ? depart() : depart; };
    requestAnimationFrame(function(){ if (dep()) aller(dep(), false); actif(); });
    if (depart) window.addEventListener('load', function(){ if (dep()) aller(dep(), false); actif(); });
    // coup de pouce une seule fois, quand le carrousel arrive à l'écran
    if (!calm && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function(es){ es.forEach(function(e){
        if (!e.isIntersecting) return; io.disconnect();
        setTimeout(function(){ el.classList.add('coucou'); setTimeout(function(){ el.classList.remove('coucou'); }, 1500); }, 350);
      }); }, { threshold: .6 });
      io.observe(el);
    }
  }

  // ---- outils : cartes avec aperçu, ouverture en plein écran ----
  var ot = document.getElementById('outils'), tools = ot && ot.querySelector('.tools');
  if (tools) {
    var APERCUS = [
      [/atelier/i, '<div class="tv tv-at" aria-hidden="true"><div class="tv-site"><i></i><i></i><i></i><i></i></div></div>', 'Choisissez couleurs, polices et style : votre futur site prend forme en direct.'],
      [/id[ée]al/i, '<div class="tv tv-qz" aria-hidden="true"><span></span><span></span><span></span></div>', '5 questions rapides pour savoir quel site vous correspond, et à quel prix.'],
      [/diagnostic/i, '<div class="tv tv-dg" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="g g1" cx="50" cy="50" r="40"/><circle class="g g2" cx="50" cy="50" r="40" transform="rotate(-90 50 50)"/><text x="50" y="58" text-anchor="middle">?/10</text></svg></div>', 'Êtes-vous facile à trouver sur internet ? Votre note en une minute.']
    ];
    Array.prototype.forEach.call(tools.querySelectorAll('.tool'), function(b){
      var nom = (b.querySelector('b') || b).textContent, a = APERCUS.find(function(x){ return x[0].test(nom); });
      if (!a) return;
      b.insertAdjacentHTML('afterbegin', a[1]);
      var sm = b.querySelector('small'); if (sm && !sm.textContent.trim()) sm.textContent = a[2]; else if (!sm) b.insertAdjacentHTML('beforeend', '<small>' + a[2] + '</small>');
      b.insertAdjacentHTML('beforeend', '<span class="tool-go">Essayer →</span>');
      b.addEventListener('click', function(){ setTimeout(function(){ ouvrirPlein(nom); }, 0); });
    });
    // aucun outil ouvert sous les cartes : on les ouvre en plein écran
    ot.querySelectorAll('.tpane').forEach(function(p){ p.hidden = true; });
    tools.querySelectorAll('.tool').forEach(function(b){ b.classList.remove('on'); });
    var x = document.createElement('button'); x.type = 'button'; x.className = 'plein-x'; x.textContent = 'Fermer ✕';
    var tt = document.createElement('div'); tt.className = 'plein-t';
    ot.appendChild(tt); ot.appendChild(x);
    var retourY = 0;
    function majTitre(){ var on = tools.querySelector('.tool.on b'); if (on) tt.textContent = on.textContent.trim(); }
    new MutationObserver(function(){ if (ot.classList.contains('plein')) { majTitre(); var p = ot.querySelector('.tpane:not([hidden])'); if (p) p.scrollTop = 0; } }).observe(tools, { subtree: true, attributes: true, attributeFilter: ['class'] });
    function ouvrirPlein(nom){
      if (ot.classList.contains('plein')) { majTitre(); return; }
      retourY = window.scrollY; tt.textContent = nom.trim();
      ot.classList.add('plein'); document.body.classList.add('plein-ouvert');
      var p = ot.querySelector('.tpane:not([hidden])'); if (p) { p.scrollTop = 0; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); }
      history.pushState({ plein: 1 }, '');
      x.focus();
    }
    function fermerPlein(depuisHistorique){
      if (!ot.classList.contains('plein')) return;
      ot.classList.remove('plein'); document.body.classList.remove('plein-ouvert');
      ot.querySelectorAll('.tpane').forEach(function(p){ p.hidden = true; p.removeAttribute('aria-modal'); });
      tools.querySelectorAll('.tool').forEach(function(b){ b.classList.remove('on'); });
      window.scrollTo(0, retourY);
      if (!depuisHistorique && history.state && history.state.plein) history.back();
    }
    x.addEventListener('click', function(){ fermerPlein(false); });
    window.addEventListener('popstate', function(){ fermerPlein(true); });   // le geste « retour » du téléphone ferme l'outil
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') fermerPlein(false); });
    // un lien vers #atelier (depuis une autre page) ouvre directement l'outil
    function parAdresse(){
      var h = { '#atelier': /atelier/i, '#site-ideal': /id[ée]al/i, '#diagnostic': /diagnostic/i }[location.hash]; if (!h) return;
      var b = Array.prototype.find.call(tools.querySelectorAll('.tool'), function(t){ return h.test((t.querySelector('b') || t).textContent); });
      if (b) b.click();
    }
    setTimeout(parAdresse, 400); window.addEventListener('hashchange', function(){ setTimeout(parAdresse, 50); });
    tools.classList.add('pile');   // les 3 cartes l'une sous l'autre (pas besoin de glisser)
  }

  // ---- réalisations et formules ----
  var pc = document.querySelector('.pcards'); if (pc) carrousel(pc, 0);
  var fm = document.getElementById('formules-grid');
})();

/* v2.43 · carrousels : la carte au centre ressort */
(function(){
  if (!window.matchMedia('(max-width:760px)').matches) return;
  function maj(el){
    var re = el.getBoundingClientRect(), c = re.left + re.width / 2, best = null, d = 1e9;
    Array.prototype.forEach.call(el.children, function(k){ var r = k.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - c); if (x < d) { d = x; best = k; } });
    Array.prototype.forEach.call(el.children, function(k){ k.classList.toggle('cote', k !== best); });
  }
  setTimeout(function(){
    document.querySelectorAll('.car').forEach(function(el){
      var t = null; maj(el);
      el.addEventListener('scroll', function(){ if (t) return; t = requestAnimationFrame(function(){ t = null; maj(el); }); }, { passive: true });
      window.addEventListener('load', function(){ maj(el); });
    });
  }, 60);
})();


/* v2.47 · téléphone : pied de page en menus dépliables */
(function(){
  if (!window.matchMedia('(max-width:760px)').matches) return;
  var foot = document.querySelector('.foot'); if (!foot) return;
  function acc(bloc, titre, contenu){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fa-t'; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    b.firstChild.textContent = titre.textContent.trim();
    titre.replaceWith(b); bloc.classList.add('fa');
    b.addEventListener('click', function(){ var o = bloc.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
  }
  foot.querySelectorAll('.foot-grid > div:not(.foot-about)').forEach(function(d){ var h = d.querySelector('h2'); if (h) acc(d, h); });
  var m = foot.querySelector('.foot-metiers');
  if (m) { var sp = m.querySelector('span'); if (sp) { var w = document.createElement('div'); m.before(w); w.appendChild(m); var h = document.createElement('h2'); h.textContent = 'Sites par métier'; w.prepend(h); sp.remove(); acc(w, h); } }
})();

/* v2.48 · fiches détaillées des formules (accueil + tarifs) */
(function(){
  var ff = document.getElementById('ff'); if (!ff) return;
  var pages = [].slice.call(ff.querySelectorAll('.ff-p')), tabs = [].slice.call(ff.querySelectorAll('.ff-tabs [data-f]'));
  var ordre = pages.map(function(p){ return p.dataset.f; }), noms = tabs.map(function(t){ return t.textContent; });
  var prev = ff.querySelector('.ff-prev'), next = ff.querySelector('.ff-next'), ouvreur = null, cur = 1, ouvert = false, retourY = 0;
  function montrer(i, sens){
    cur = (i + ordre.length) % ordre.length;
    pages.forEach(function(p, k){
      p.hidden = k !== cur;
      if (k === cur && sens) { p.classList.remove('ff-g', 'ff-d'); void p.offsetWidth; p.classList.add(sens > 0 ? 'ff-d' : 'ff-g'); }
    });
    tabs.forEach(function(t, k){ t.setAttribute('aria-selected', String(k === cur)); });
    prev.querySelector('span').textContent = noms[(cur - 1 + ordre.length) % ordre.length];
    next.querySelector('span').textContent = noms[(cur + 1) % ordre.length];
    ff.querySelector('.ff-pages').scrollTop = 0;
    var t = ff.querySelector('.ff-tabs [aria-selected="true"]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function ouvrir(cle){
    ouvreur = document.activeElement; retourY = window.scrollY;
    montrer(Math.max(0, ordre.indexOf(cle)));
    ff.hidden = false; requestAnimationFrame(function(){ ff.classList.add('on'); });
    document.body.classList.add('ff-ouvert'); ouvert = true;
    history.pushState({ fiche: 1 }, '');
    ff.querySelector('.ff-x').focus({ preventScroll: true });
  }
  function fermer(depuisHistorique){
    if (!ouvert) return; ouvert = false;
    ff.classList.remove('on'); document.body.classList.remove('ff-ouvert');
    setTimeout(function(){ ff.hidden = true; }, 300);
    window.scrollTo(0, retourY);
    if (ouvreur && ouvreur.focus) ouvreur.focus({ preventScroll: true });
    if (!depuisHistorique && history.state && history.state.fiche) history.back();
  }
  // écouté en premier (phase de capture) : sinon la transition entre pages emporterait le clic
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-fiche]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    ouvrir(a.dataset.fiche);
  }, true);
  tabs.forEach(function(t, k){ t.addEventListener('click', function(){ montrer(k, k > cur ? 1 : -1); }); });
  prev.addEventListener('click', function(){ montrer(cur - 1, -1); });
  next.addEventListener('click', function(){ montrer(cur + 1, 1); });
  ff.querySelector('.ff-x').addEventListener('click', function(){ fermer(false); });
  ff.addEventListener('click', function(e){ if (e.target === ff) fermer(false); });
  window.addEventListener('popstate', function(){ fermer(true); });
  document.addEventListener('keydown', function(e){
    if (!ouvert) return;
    if (e.key === 'Escape') fermer(false);
    else if (e.key === 'ArrowRight') montrer(cur + 1, 1);
    else if (e.key === 'ArrowLeft') montrer(cur - 1, -1);
  });
  // glisser le doigt à gauche ou à droite change de formule
  var x0 = null, y0 = null;
  ff.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  ff.addEventListener('touchend', function(e){
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) montrer(cur + 1, 1); else montrer(cur - 1, -1); }
  }, { passive: true });
  // « Choisir cette formule » : la fiche se ferme proprement avant de partir vers le devis
  ff.querySelectorAll('.ff-go, .ff-lien').forEach(function(a){ a.addEventListener('click', function(e){ e.stopPropagation(); }); });
})();

/* v2.49 · tout le site sur téléphone : un écran = une étape (sauf espace client et admin) */
(function(){
  if (!window.matchMedia('(max-width:760px)').matches) return;
  if (/espace-client|admin/.test(location.pathname)) return;
  var root = document.documentElement; root.classList.add('etapes');
  if (document.querySelector('main > .hero')) return;   // l'accueil a ses propres règles
  // écran de titre : seulement pour les en-têtes courts (pas les articles, qui contiennent tout le texte)
  var ph = document.querySelector('main > .page-head');
  if (ph && ph.offsetHeight < 700) ph.classList.add('ph-cover');
  // un bloc = un écran (les longs textes de lecture restent en continu)
  var SANS = '.legal, .jr-list, .pls, .ba-wrap, .lxs, script, style, [hidden]';
  // (v2.50) les blocs gardent leur taille naturelle : pas de grands vides
})();


/* v2.50 · apparitions variées : titres qui sortent du flou, images en zoom, cartes en alternance */
(function(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var compte = {};
  document.querySelectorAll('[data-reveal]').forEach(function(el){
    if (el.dataset.anim || el.classList.contains('story-visual') || el.closest('.hero, .sn, .ff, .foot')) return;
    var anim = 'monte';
    if (/^H[1-3]$/.test(el.tagName) || el.classList.contains('h-sec')) anim = 'flou';
    else if (el.matches('img, figure, .pcard-v, .case-v, .ap-photo, .ba, .tv, .pj-shot') || el.querySelector(':scope > img:only-child')) anim = 'zoom';
    else if (el.matches('li, .pcard, .fcard, .tf, .tool, .tx, .case, .av, article')) {
      var p = el.parentElement, k = (compte[p && p.className] = (compte[p && p.className] || 0) + 1);
      anim = k % 2 ? 'gauche' : 'droite';
    }
    else if (el.matches('.cta-band, .ck, .glass, .rdv, .sim, .compare')) anim = 'pivot';
    el.dataset.anim = anim;
  });
})();


/* v2.51 · bouton du haut de l'ascenseur : anneau qui se remplit pendant la lecture */
(function(){
  var bts = document.querySelectorAll('.sn-home'); if (!bts.length) return;
  var C = 2 * Math.PI * 15;
  bts.forEach(function(b){
    var lab = b.getAttribute('aria-label') || 'Revenir en haut';
    b.innerHTML = '<svg class="sn-ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="r0" cx="18" cy="18" r="15"/><circle class="r1" cx="18" cy="18" r="15" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/><path d="M18 24.5V12.5M13 17.5l5-5 5 5"/></svg><span class="sr-only">' + lab + '</span>';
  });
  var tic = false;
  function maj(){
    tic = false;
    var max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bts.forEach(function(b){ b.querySelector('.r1').setAttribute('stroke-dashoffset', (C * (1 - p)).toFixed(2)); b.classList.toggle('lit', p > .02); b.style.setProperty('--p', p.toFixed(3)); });
  }
  addEventListener('scroll', function(){ if (!tic) { tic = true; requestAnimationFrame(maj); } }, { passive: true });
  addEventListener('resize', maj); maj();
})();

/* v2.53 · menu téléphone : le mot mène à la page, la flèche ouvre le détail */
(function(){
  document.querySelectorAll('.m-grp2 .m-chev').forEach(function(b){
    b.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      var li = b.closest('.m-grp2'), ul = li.querySelector('.m-sous'), o = ul.hidden;
      document.querySelectorAll('.m-grp2 .m-sous').forEach(function(x){ if (x !== ul) { x.hidden = true; x.closest('.m-grp2').classList.remove('open'); x.closest('.m-grp2').querySelector('.m-chev').setAttribute('aria-expanded', 'false'); } });
      ul.hidden = !o; li.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o));
    });
  });
})();

/* v2.54 · réalisations : le titre « Concepts » se cache quand un filtre n'en montre aucun */
(function(){
  var t = document.getElementById('concepts'), box = document.getElementById('cases'); if (!t || !box) return;
  function maj(){
    var vis = [].some.call(box.querySelectorAll('[data-concept]'), function(c){ return !c.hidden && getComputedStyle(c).display !== 'none'; });
    if (t.hidden !== !vis) t.hidden = !vis;   // ne change que si besoin (sinon la surveillance se relancerait en boucle)
  }
  new MutationObserver(function(liste){ if (liste.some(function(m){ return m.target !== t; })) maj(); })
    .observe(box, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
  maj();
})();

/* v2.58 · formules de l'accueil : la carte choisie s'agrandit, ses prestations apparaissent une à une */
(function(){
  var box = document.querySelector('[data-fx]'); if (!box) return;
  var cartes = [].slice.call(box.querySelectorAll('.fx-c'));
  function ouvrir(c, o){
    c.classList.toggle('is-open', o);
    c.querySelector('.fx-h').setAttribute('aria-expanded', o ? 'true' : 'false');
  }
  cartes.forEach(function(c){
    c.querySelector('.fx-h').addEventListener('click', function(){
      var o = !c.classList.contains('is-open');
      cartes.forEach(function(x){ if (x !== c) ouvrir(x, false); });
      ouvrir(c, o);
      if (o && innerWidth < 900) setTimeout(function(){   // sur téléphone : la carte ouverte reste bien en vue
        var r = c.getBoundingClientRect(), haut = (document.querySelector('.nav') || { offsetHeight: 70 }).offsetHeight + 12;
        if (r.top < haut || r.top > innerHeight * .45) scrollTo({ top: scrollY + r.top - haut, behavior: window.SM_CALM ? 'auto' : 'smooth' });
      }, 380);
    });
  });
})();
