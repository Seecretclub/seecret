/* Accueil : l'immeuble qui s'éclaire étape par étape, et la conversation
   WhatsApp qui s'écrit. Sans dépendance. Sans animation si l'appareil la
   refuse (prefers-reduced-motion) : l'état final reste lisible. */
(function () {
  'use strict';
  var reduit = false;
  try { reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* rien */ }

  /* ---------------- Immeuble ---------------- */
  var boutons = document.querySelectorAll('.ac [data-etape]');
  var fenetres = document.querySelectorAll('.ac [data-w]');
  if (boutons.length && fenetres.length) {
    var MARCHE = 8, MOI = 21, VISITE = 17;
    var MEMBRES = [5, 6, 7, 11, 12, 14, 16, 18, 19, 23, 25, 26, 28, 10];
    var etape = 0;
    var q = function (sel) { return document.querySelector('.ac ' + sel); };
    var montrer = function (el, oui) { if (el) el.hidden = !oui; };

    var dessiner = function () {
      var nb = 0;
      Array.prototype.forEach.call(fenetres, function (f) {
        var i = Number(f.getAttribute('data-w'));
        var k = 'w-off';
        if (i === MARCHE) k = 'w-lamp';
        if (etape >= 1 && i === MOI) k = 'w-lamp';
        if (etape >= 2 && MEMBRES.indexOf(i) > -1) k = 'w-lamp';
        if (etape >= 3 && i === VISITE) k = 'w-open';
        if (k !== 'w-off') nb++;
        f.classList.remove('w-off', 'w-lamp', 'w-open');
        f.classList.add(k);
      });
      Array.prototype.forEach.call(boutons, function (b) {
        var n = Number(b.getAttribute('data-etape'));
        b.classList.toggle('on', n === etape);
        // aria-current et non aria-pressed : site.js prend les boutons aria-pressed
        // pour les cartes de la candidature.
        if (n === etape) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      montrer(q('[data-tag="marche"]'), etape === 0);
      montrer(q('[data-tag="moi"]'), etape >= 1);
      montrer(q('[data-tag="visite"]'), etape >= 3);
      var t = q('[data-tag-texte]'); if (t) t.textContent = etape >= 4 ? 'Offre acceptée' : 'Ouvert aux visites';
      var c = q('[data-nb]'); if (c) c.textContent = String(nb);
      var ne = q('[data-n-etape]'); if (ne) ne.textContent = '0' + etape;
      var fl = q('[data-fil]'); if (fl) fl.style.transform = 'scaleX(' + ((etape + 1) / 5) + ')';
      var fd = q('[data-fil-defile]'); if (fd) fd.classList.toggle('fin', etape >= 4);
      if (typeof viser === 'function') viser(true);
    };
    // Immeuble large, recadré sur les étages (toit et rez-de-chaussée hors
    // cadre) ; le cadre glisse vers la fenêtre de l'étape en cours.
    var immeuble = document.querySelector('.ac .colle .hz');
    var cadre = document.querySelector('.ac .cadre-imm');
    var FOCUS = [MARCHE, MOI, 14, VISITE, VISITE];
    var viser = function (doux) {
      if (!cadre) return;
      var w = cadre.querySelector('[data-w="' + FOCUS[etape] + '"]'); if (!w) return;
      var rc = cadre.getBoundingClientRect(), rw = w.getBoundingClientRect();
      var cible = cadre.scrollTop + (rw.top + rw.height / 2) - (rc.top + rc.height / 2);
      var pierre = immeuble.querySelector('.pierre').getBoundingClientRect();
      var min = cadre.scrollTop + pierre.top - rc.top - 34, max = cadre.scrollTop + pierre.bottom - rc.top - rc.height + 8;
      cible = Math.max(min, Math.min(Math.max(min, max), cible));
      // Le récit : on part du toit, on reste sur les fenêtres, et à la remise des
      // clefs on descend jusqu'à la porte.
      if (etape === 0) cible = 0;
      if (etape >= 4) cible = cadre.scrollHeight - cadre.clientHeight;
      try { cadre.scrollTo({ top: cible, behavior: doux && !reduit ? 'smooth' : 'auto' }); } catch (e) { cadre.scrollTop = cible; }
    };
    var ajuster = function () {
      if (!immeuble || !cadre) return;
      immeuble.style.zoom = '';
      var tel = window.innerWidth <= 820;
      var H = tel ? Math.round(window.innerHeight * 0.34) : window.innerHeight - 72 - 21 - 150;
      cadre.style.height = H + 'px';
      var p = immeuble.querySelector('.pierre').getBoundingClientRect().height;
      var largeur = cadre.clientWidth / 500;
      // Ordinateur : tous les étages tiennent ; téléphone : trois quarts, le cadre suit l'étape.
      var z = tel ? Math.min(largeur * 0.94, H / (p * 0.5)) : Math.min(largeur, H / (p * 0.66));
      immeuble.style.zoom = String(Math.max(0.3, z));
      viser(false);
    };
    ajuster();
    window.addEventListener('resize', ajuster);
    // L'étape suit le défilement : le paragraphe au milieu de l'écran allume
    // ses fenêtres (l'immeuble reste fixe à côté).
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (en) {
          if (en.isIntersecting) { var n = Number(en.target.getAttribute('data-etape')); if (n !== etape) { etape = n; dessiner(); } }
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      Array.prototype.forEach.call(boutons, function (b) { obs.observe(b); });
    }
    dessiner();
  }

  /* ---------------- Catalogue : bien présenté ou pas ---------------- */
  var car = document.querySelector('.ac [data-car]');
  var vues = document.querySelectorAll('.ac [data-vue]');
  if (car && vues.length) {
    var textes = {
      non: 'Sans bien présenté, les photos restent floues et rien ne s’ouvre : ni visite, ni suivi.',
      oui: 'Votre bien est en ligne : les biens des autres membres s’ouvrent, avec les visites et le suivi.'
    };
    var choisir = function (v) {
      car.classList.toggle('voit', v === 'oui');
      Array.prototype.forEach.call(vues, function (b) { b.setAttribute('aria-current', String(b.getAttribute('data-vue') === v)); });
      var t = document.querySelector('.ac [data-vue-texte]'); if (t) t.textContent = textes[v];
    };
    Array.prototype.forEach.call(vues, function (b) { b.addEventListener('click', function () { choisir(b.getAttribute('data-vue')); }); });
    choisir('non');
  }

  /* ---------------- Conversation ---------------- */
  var bulles = {
    m1: document.querySelector('.ac [data-chat="m1"]'),
    m2: document.querySelector('.ac [data-chat="m2"]'),
    m3: document.querySelector('.ac [data-chat="m3"]'),
    ecrit: document.querySelector('.ac [data-chat="ecrit"]')
  };
  if (bulles.m1 && !reduit) {
    var pas = 0;
    var montrerChat = function () {
      bulles.m1.hidden = false;
      bulles.m2.hidden = !(pas >= 3);
      bulles.ecrit.hidden = pas !== 4;
      bulles.m3.hidden = !(pas >= 5);
    };
    setInterval(function () { pas = pas >= 8 ? 0 : pas + 1; montrerChat(); }, 1618);
    montrerChat();
  }
})();
