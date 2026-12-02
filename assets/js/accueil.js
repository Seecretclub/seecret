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
    var MEMBRES = [1, 3, 5, 7, 11, 12, 14, 16, 17, 19, 23, 25, 26, 28];
    var etape = 0, minuteur = null;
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
      // La barre de progression repart à zéro sur l'étape affichée.
      Array.prototype.forEach.call(document.querySelectorAll('.ac [data-bar]'), function (bar) {
        var actif = Number(bar.getAttribute('data-bar')) === etape;
        bar.hidden = !actif;
        if (actif) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      });
      montrer(q('[data-tag="marche"]'), etape === 0);
      montrer(q('[data-tag="moi"]'), etape >= 1);
      montrer(q('[data-tag="visite"]'), etape >= 3);
      var t = q('[data-tag-texte]'); if (t) t.textContent = etape >= 4 ? 'Offre acceptée' : 'Ouvert aux visites';
      var c = q('[data-nb]'); if (c) c.textContent = String(nb);
    };
    var lancer = function () {
      clearInterval(minuteur);
      if (reduit) return;
      minuteur = setInterval(function () { etape = (etape + 1) % 5; dessiner(); }, 4500);
    };
    Array.prototype.forEach.call(boutons, function (b) {
      b.addEventListener('click', function () { etape = Number(b.getAttribute('data-etape')); dessiner(); lancer(); });
    });
    dessiner();
    lancer();
  }

  /* ---------------- Conversation ---------------- */
  var bulles = {
    m1: document.querySelector('.ac [data-chat="m1"]'),
    m2: document.querySelector('.ac [data-chat="m2"]'),
    m3: document.querySelector('.ac [data-chat="m3"]'),
    ecrit: document.querySelector('.ac [data-chat="ecrit"]')
  };
  if (bulles.m1 && !reduit) {
    var pas = 3;
    var montrerChat = function () {
      bulles.m1.hidden = !(pas >= 1);
      bulles.m2.hidden = !(pas >= 3);
      bulles.ecrit.hidden = pas !== 4;
      bulles.m3.hidden = !(pas >= 5);
    };
    setInterval(function () { pas = pas >= 7 ? 0 : pas + 1; montrerChat(); }, 1618);
    montrerChat();
  }
})();
