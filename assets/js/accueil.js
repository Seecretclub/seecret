/* Accueil : l'immeuble qui s'éclaire étape par étape, et la conversation
   WhatsApp qui s'écrit. Sans dépendance. Sans animation si l'appareil la
   refuse (prefers-reduced-motion) : l'état final reste lisible. */
(function () {
  'use strict';
  var reduit = false;
  try { reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* rien */ }

  /* ---------------- Blocs : chaque animation démarre quand on arrive dessus ----------------
     Chaque section reçoit la classe « en-vue » quand elle est à l'écran ; elle
     reçoit aussi les événements « bloc-entre » et « bloc-sort ». Les boucles
     (texte « invisible », conversation, avant-première) repartent de zéro à
     chaque arrivée sur leur bloc, et s'arrêtent quand on le quitte. */
  var blocs = document.querySelectorAll('.ac section');
  if ('IntersectionObserver' in window) {
    var obsBlocs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        var dedans = en.isIntersecting && (en.intersectionRatio >= 0.3 || en.intersectionRect.height >= window.innerHeight * 0.5);
        if (dedans === en.target.classList.contains('en-vue')) return;
        en.target.classList.toggle('en-vue', dedans);
        en.target.dispatchEvent(new CustomEvent(dedans ? 'bloc-entre' : 'bloc-sort'));
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.5] });
    Array.prototype.forEach.call(blocs, function (s) { obsBlocs.observe(s); });
  } else {
    Array.prototype.forEach.call(blocs, function (s) { s.classList.add('en-vue'); });
  }
  var surBloc = function (el, entre, sort) {
    var s = el && el.closest('section'); if (!s) return;
    s.addEventListener('bloc-entre', entre); if (sort) s.addEventListener('bloc-sort', sort);
    if (s.classList.contains('en-vue')) entre();
  };

  /* ---------------- Immeuble ---------------- */
  var boutons = document.querySelectorAll('.ac [data-etape]');
  var fenetres = document.querySelectorAll('.ac [data-w]');
  if (boutons.length && fenetres.length) {
    var MARCHE = 8, MOI = 21, VISITE = 17;
    var MEMBRES = [1, 31, 3, 5, 7, 34, 11, 12, 30, 14, 16, 37, 17, 19, 38, 23, 25, 40, 26, 28, 39];
    var etape = 0, allumees = 0, arrive = false;
    var q = function (sel) { return document.querySelector('.ac ' + sel); };
    var montrer = function (el, oui) { if (el) el.hidden = !oui; };

    var dessiner = function () {
      var nb = 0;
      Array.prototype.forEach.call(fenetres, function (f) {
        var i = Number(f.getAttribute('data-w'));
        var k = 'w-off';
        if (i === MARCHE && arrive) k = 'w-lamp';
        if (etape >= 1 && i === MOI) k = 'w-lamp';
        // Entre « Pour voir, il faut montrer » et « Chaque membre en fait autant »,
        // les fenêtres des membres s'allument une à une au fil du défilement.
        var rang = MEMBRES.indexOf(i);
        if (rang > -1 && (etape >= 3 || (etape >= 1 && rang < allumees))) k = 'w-lamp';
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
      montrer(q('[data-tag="marche"]'), arrive && etape === 0);
      montrer(q('[data-tag="moi"]'), etape >= 1);
      montrer(q('[data-tag="visite"]'), etape >= 3);
      // Chaque étiquette dit ce qui se passe à cette étape ; elle réapparaît
      // doucement quand son texte change.
      var TXT = {
        marche: ['En vente'],
        moi: ['Votre bien'],
        visite: ['', '', '', 'Ouvert aux visites', 'Offre acceptée']
      };
      Object.keys(TXT).forEach(function (k) {
        var b = q('[data-tag-txt="' + k + '"]'); var v = TXT[k][Math.min(etape, TXT[k].length - 1)];
        if (!b || !v || b.textContent === v) return;
        b.textContent = v;
        var tag = b.parentNode; tag.classList.remove('change'); void tag.offsetWidth; tag.classList.add('change');
      });
      var c = q('[data-nb]'); if (c) c.textContent = String(nb);
      var ne = q('[data-n-etape]'); if (ne) ne.textContent = '0' + etape;
      var fl = q('[data-fil]'); if (fl) fl.style.transform = 'scaleX(' + ((etape + 1) / 5) + ')';
      var fd = q('[data-fil-defile]'); if (fd) fd.classList.toggle('fin', etape >= 4);
    };
    // L'immeuble tient toujours en entier à l'écran (en grand sur ordinateur,
    // en bandeau compact en haut sur téléphone).
    var immeuble = document.querySelector('.ac .colle .hz');
    var ajuster = function () {
      if (!immeuble) return;
      // Mise à l'échelle par transform (et non zoom, que Safari sur iPhone
      // applique différemment : l'immeuble y restait en pleine taille).
      immeuble.style.transform = ''; immeuble.style.width = ''; immeuble.style.margin = '';
      var w = immeuble.offsetWidth, h = immeuble.offsetHeight;
      // Mise en page pas encore prête (retour depuis une autre page, cache du navigateur) : on réessaie.
      if (!h || !w) { requestAnimationFrame(ajuster); return; }
      var tel = window.innerWidth <= 820;
      var dispo = tel ? window.innerHeight * 0.5 : window.innerHeight - 72 - 89;
      var z = Math.min(1, Math.max(0.15, dispo / h));
      immeuble.style.width = w + 'px';
      immeuble.style.transformOrigin = '50% 0';
      immeuble.style.transform = 'scale(' + z + ')';
      immeuble.style.marginBottom = (-h * (1 - z)) + 'px';
      immeuble.style.marginLeft = immeuble.style.marginRight = (-w * (1 - z) / 2) + 'px';
      // Les étiquettes gardent leur vraie taille, lisibles quelle que soit l'échelle de l'immeuble.
      immeuble.style.setProperty('--iz', String(1 / z));
      // Hauteur de la bande de l'immeuble : sur téléphone, chaque étape occupe le reste de l'écran.
      var colle = document.querySelector('.ac .colle'), defile = document.querySelector('.ac .defile');
      if (colle && defile) defile.style.setProperty('--bande', colle.offsetHeight + 'px');
    };
    ajuster();
    window.addEventListener('resize', ajuster);
    // Retour sur l'accueil depuis le CRM ou la plateforme (bouton précédent, lien,
    // page gardée en cache par Safari) : on recalcule la taille de l'immeuble et
    // l'étape affichée, une fois la page vraiment prête.
    var rafraichir = function () { ajuster(); if (typeof lire === 'function') lire(); };
    window.addEventListener('pageshow', rafraichir);
    window.addEventListener('load', rafraichir);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(rafraichir); } catch (e) { /* rien */ }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) rafraichir(); });
    if ('ResizeObserver' in window) { var dernierL = 0; new ResizeObserver(function (en) { var l = Math.round(en[0].contentRect.width); if (l !== dernierL) { dernierL = l; ajuster(); } }).observe(document.querySelector('.ac .colle')); }
    // L'étape suit le défilement : le paragraphe au milieu de l'écran allume
    // ses fenêtres (l'immeuble reste fixe à côté).
    // Le paragraphe le plus proche de la ligne de lecture donne l'étape
    // (milieu de l'écran sur ordinateur, sous l'immeuble sur téléphone).
    var attente = false;
    var lire = function () {
      attente = false;
      var ligne = window.innerHeight * (window.innerWidth <= 820 ? 0.809 : 0.5);
      var meilleur = etape, ecart = Infinity;
      Array.prototype.forEach.call(boutons, function (b) {
        var t = b.lastElementChild || b; var r = t.getBoundingClientRect();
        var d = Math.abs((r.top + r.bottom) / 2 - ligne);
        if (d < ecart) { ecart = d; meilleur = Number(b.getAttribute('data-etape')); }
      });
      // Crescendo : part de fenêtres membres allumées entre l'étape 1 et l'étape 2.
      var t1 = boutons[1] && (boutons[1].lastElementChild || boutons[1]).getBoundingClientRect();
      var t2 = boutons[2] && (boutons[2].lastElementChild || boutons[2]).getBoundingClientRect();
      var n = allumees;
      if (t1 && t2) {
        var c1 = (t1.top + t1.bottom) / 2, c2 = (t2.top + t2.bottom) / 2;
        var p = Math.max(0, Math.min(1, (ligne - c1) / (c2 - c1)));
        n = Math.round(p * MEMBRES.length);
      }
      // « En vente » s'allume quand « Le marché immobilier… » arrive à la ligne de lecture.
      var t0 = (boutons[0].firstElementChild || boutons[0]).getBoundingClientRect();
      var a = t0.top <= ligne + 34;
      if (meilleur !== etape || n !== allumees || a !== arrive) { etape = meilleur; allumees = n; arrive = a; dessiner(); }
    };
    // Calage doux : quand on lâche le défilement près d'une étape, la page
    // glisse en douceur jusqu'à elle (une étape = un écran).
    var enCours = false, minuteurCalage = null, derniere = null, doigt = false;
    window.addEventListener('touchstart', function () { doigt = true; }, { passive: true });
    window.addEventListener('touchend', function () { doigt = false; clearTimeout(minuteurCalage); minuteurCalage = setTimeout(caler, 377); }, { passive: true });
    var cibleDe = function (b) {
      var r = b.getBoundingClientRect();
      return window.innerWidth <= 820 ? r.bottom + window.scrollY - window.innerHeight : r.top + window.scrollY - 72;
    };
    var caler = function () {
      if (enCours || reduit || doigt) return;
      if (window.innerWidth > 820) return; // ordinateur : défilement libre, sans calage
      // Écran tactile : c'est le calage du navigateur qui s'en charge (fiable sur iPhone).
      try { if (window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 820) return; } catch (e) { /* rien */ }
      var y = window.scrollY, cibles = Array.prototype.map.call(boutons, cibleDe);
      var demi = window.innerHeight * 0.5;
      if (y < cibles[0] - demi || y > cibles[cibles.length - 1] + demi) { derniere = null; return; }
      // Étape visée : la plus proche, mais un petit geste suffit pour passer à la suivante
      // (ou revenir à la précédente) dans le sens du défilement.
      var proche = 0; cibles.forEach(function (c, i) { if (Math.abs(c - y) < Math.abs(cibles[proche] - y)) proche = i; });
      var idx = proche, seuil = window.innerHeight * 0.09;
      // Au-delà de la dernière étape (ou avant la première), on laisse sortir librement.
      if (derniere === cibles.length - 1 && y > cibles[derniere] + seuil) { derniere = null; return; }
      if (derniere === 0 && y < cibles[0] - seuil) { derniere = null; return; }
      if (derniere !== null && derniere < cibles.length) {
        if (y > cibles[derniere] + seuil) idx = Math.max(proche, Math.min(cibles.length - 1, derniere + 1));
        else if (y < cibles[derniere] - seuil) idx = Math.min(proche, Math.max(0, derniere - 1));
        else idx = derniere;
      }
      derniere = idx;
      var t = cibles[idx];
      var d = t - y; if (Math.abs(d) < 2) return;
      var duree = Math.max(610, Math.min(1597, Math.abs(d) * 2.618)), debut = null;
      enCours = true;
      var pas = function (now) {
        if (!enCours) return;
        if (debut === null) debut = now;
        var k = Math.min(1, (now - debut) / duree);
        // Départ et arrivée en douceur (pas d'à-coup quand le texte vient se caler).
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, y + d * e);
        if (k < 1) requestAnimationFrame(pas); else enCours = false;
      };
      requestAnimationFrame(pas);
    };
    var stopper = function () { enCours = false; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stopper, { passive: true }); });
    window.addEventListener('scroll', function () {
      if (!attente) { attente = true; requestAnimationFrame(lire); }
      if (enCours) return;
      clearTimeout(minuteurCalage);
      minuteurCalage = setTimeout(caler, window.innerWidth <= 820 ? 233 : 377);
    }, { passive: true });
    lire();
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

  /* ---------------- Avant-première : flou 3 s à l'arrivée, puis tout devient net ---------------- */
  var premiere = document.querySelector('.ac .mz');
  if (premiere) {
    var blocAvant = premiere.closest('section'), minuteurNet = null;
    surBloc(premiere, function () {
      clearTimeout(minuteurNet); blocAvant.classList.remove('net-ok');
      minuteurNet = setTimeout(function () { blocAvant.classList.add('net-ok'); }, 3000);
    }, function () { clearTimeout(minuteurNet); blocAvant.classList.remove('net-ok'); });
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
    // Un vrai échange : le premier message est là, Camille écrit (trois points),
    // répond, Seecret écrit, envoie la fiche ; puis on rejoue, rapidement.
    var ecritc = document.querySelector('.ac [data-chat="ecritc"]');
    var ETAPES = [['m1'], ['m1', 'ecritc'], ['m1', 'm2'], ['m1', 'm2', 'ecrit'], ['m1', 'm2', 'm3']];
    var DUREES = [987, 1236, 618, 1618, 4181];
    var montrerChat = function () {
      var vis = ETAPES[pas];
      bulles.m1.hidden = vis.indexOf('m1') < 0; bulles.m2.hidden = vis.indexOf('m2') < 0;
      bulles.m3.hidden = vis.indexOf('m3') < 0; bulles.ecrit.hidden = vis.indexOf('ecrit') < 0;
      if (ecritc) ecritc.hidden = vis.indexOf('ecritc') < 0;
    };
    // La conversation garde toujours la hauteur qu'elle aura une fois complète
    // (fiche du bien comprise) : l'arrivée d'un message ne fait plus sauter
    // ni redimensionner la page.
    var boiteChat = bulles.m1.parentNode;
    var reserver = function () {
      boiteChat.style.height = '';
      var avant = [bulles.m1.hidden, bulles.m2.hidden, bulles.m3.hidden, bulles.ecrit.hidden, ecritc ? ecritc.hidden : true];
      bulles.m1.hidden = false; bulles.m2.hidden = false; bulles.m3.hidden = false; bulles.ecrit.hidden = true; if (ecritc) ecritc.hidden = true;
      boiteChat.style.height = Math.ceil(boiteChat.getBoundingClientRect().height) + 'px';
      bulles.m1.hidden = avant[0]; bulles.m2.hidden = avant[1]; bulles.m3.hidden = avant[2]; bulles.ecrit.hidden = avant[3]; if (ecritc) ecritc.hidden = avant[4];
    };
    reserver();
    Array.prototype.forEach.call(boiteChat.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', reserver); });
    window.addEventListener('load', reserver);
    var largeurChat = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== largeurChat) { largeurChat = window.innerWidth; reserver(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserver);
    var minuteurChat = null;
    var suivant = function () { minuteurChat = setTimeout(function () { pas = (pas + 1) % ETAPES.length; montrerChat(); suivant(); }, DUREES[pas]); };
    pas = 0; montrerChat();
    surBloc(bulles.m1, function () {
      clearTimeout(minuteurChat); pas = 0; montrerChat(); suivant();
    }, function () { clearTimeout(minuteurChat); pas = 0; montrerChat(); });
  }
})();
