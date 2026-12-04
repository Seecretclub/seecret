/* Mode relecture (avant lancement), réservé à l'agence, sur ordinateur.
   Activation : ajouter ?relecture à l'adresse d'une page (une fois suffit,
   le mode reste actif jusqu'à « Quitter »).
   Panneau à droite : liste des pages à tester, note par page, demandes.
   Outils : modifier un texte, déplacer un bloc, épingler une note.
   Rien n'est appliqué au site : tout part dans une liste de demandes. */
(function () {
  'use strict';
  var CLE = 'seecret-relecture';
  try {
    if (/[?&]relecture\b/.test(location.search)) localStorage.setItem(CLE, '1');
    if (localStorage.getItem(CLE) !== '1') return;
  } catch (e) { return; }
  if (window.innerWidth < 900) return;

  var PAGES = [
    ['Site public', [
      ['Accueil', '/'], ['Candidature', '/candidature.html'], ['Connexion', '/connexion.html'],
      ['Honoraires', '/honoraires.html'], ['Conditions', '/conditions.html'], ['Mentions légales', '/mentions-legales.html'], ['Données personnelles', '/donnees-personnelles.html']]],
    ['Espace membre', [
      ['Les biens (accueil)', '/espace.html#/accueil'], ['Catalogue', '/espace.html#/catalogue'], ['Mon bien', '/espace.html#/mon-bien'],
      ['Ma recherche', '/espace.html#/recherche'], ['La Gazette', '/espace.html#/gazette'], ['Vidéos', '/espace.html#/videos'],
      ['Mes favoris', '/espace.html#/favoris'], ['Mes visites', '/espace.html#/visites'], ['Mes offres', '/espace.html#/offres'], ['Mon profil', '/espace.html#/profil'], ['L’agence', '/espace.html#/agence']]],
    ['CRM', [
      ['Tableau de bord', '/crm.html#/tableau'], ['À faire', '/crm.html#/a-faire'], ['Demandes', '/crm.html#/demandes'], ['Leads', '/crm.html#/clients'],
      ['Membres', '/crm.html#/membres'], ['Biens', '/crm.html#/biens'], ['Biens du club', '/crm.html#/biens-club'], ['Recherches', '/crm.html#/recherches'],
      ['Rapprochements', '/crm.html#/rapprochements'], ['Visites', '/crm.html#/visites'], ['Offres', '/crm.html#/offres'], ['Messages', '/crm.html#/messages'],
      ['Relances', '/crm.html#/relances'], ['Gazette', '/crm.html#/gazette'], ['Radar', '/crm.html#/radar'], ['Robot', '/crm.html#/robot'], ['Réglages', '/crm.html#/reglages']]]
  ];
  var pageCle = function () { return location.pathname.replace(/index\.html$/, '') + (location.hash ? location.hash.split('?')[0] : ''); };
  var api = function (m, url, corps) {
    return fetch(url, { method: m, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Erreur'); return j; }); });
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var etat = { demandes: [], pages: {}, outil: null };
  var LARGEUR = 340;

  var css = document.createElement('style');
  css.textContent =
    'html.rl-on body{margin-right:' + LARGEUR + 'px!important}' +
    'html.rl-on body>header.fixed,html.rl-on .se-modal-back{right:' + LARGEUR + 'px!important}' +
    'html.rl-on .ed-chat-bouton,html.rl-on .se-celia-btn,html.rl-on .ed-chat{right:' + (LARGEUR + 21) + 'px!important}' +
    '#rl{position:fixed;top:0;right:0;bottom:0;width:' + LARGEUR + 'px;z-index:2147483000;background:#fbfaf7;border-left:1px solid #e4ded4;display:flex;flex-direction:column;font:14px/1.45 Inter,system-ui,sans-serif;color:#1d1a17;box-shadow:-8px 0 34px rgba(20,18,16,.06)}' +
    '#rl *{box-sizing:border-box}#rl button{font:inherit;cursor:pointer}' +
    '#rl .rl-tete{padding:13px 16px;border-bottom:1px solid #ebe5dc;display:flex;align-items:center;justify-content:space-between}' +
    '#rl .rl-tete b{font-size:15px}#rl .rl-x{border:0;background:none;color:#8a8178;font-size:13px}' +
    '#rl .rl-outils{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:13px 16px;border-bottom:1px solid #ebe5dc}' +
    '#rl .rl-outils button{border:1px solid #ddd6cc;background:#fff;border-radius:8px;padding:8px 5px;font-size:12.5px}' +
    '#rl .rl-outils button.on{background:#1d1a17;color:#fff;border-color:#1d1a17}' +
    '#rl .rl-aide{grid-column:1/-1;font-size:12px;color:#8a8178;margin:3px 0 0}' +
    '#rl .rl-corps{flex:1;overflow:auto;padding:13px 16px;display:flex;flex-direction:column;gap:13px}' +
    '#rl .rl-k{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#9a9088}' +
    '#rl textarea{width:100%;min-height:76px;border:1px solid #ddd6cc;border-radius:8px;padding:8px;font:inherit;font-size:13.5px;resize:vertical;background:#fff}' +
    '#rl .rl-dem{background:#fff;border:1px solid #ebe5dc;border-radius:8px;padding:8px 10px;font-size:12.5px;display:flex;gap:8px;align-items:flex-start}' +
    '#rl .rl-dem div{flex:1;min-width:0;overflow-wrap:anywhere}#rl .rl-dem s{color:#9a9088}#rl .rl-dem button{border:0;background:none;color:#9a9088}' +
    '#rl details summary{cursor:pointer;font-weight:600;font-size:13px;padding:3px 0}' +
    '#rl .rl-pg{display:flex;align-items:center;gap:8px;padding:3px 0;font-size:13px}' +
    '#rl .rl-pg a{flex:1;color:#1d1a17;text-decoration:none}#rl .rl-pg a.ici{font-weight:600;text-decoration:underline}' +
    '#rl .rl-pg span{font-size:11px;color:#8a8178}' +
    '#rl .rl-valide{display:flex;align-items:center;gap:8px;font-size:13.5px}' +
    '#rl .rl-ok{font-size:12px;color:#2f6b4f;min-height:16px}' +
    '.rl-survol{outline:2px dashed #6b4fd8!important;outline-offset:2px!important;cursor:pointer!important}' +
    '.rl-edit{outline:2px solid #6b4fd8!important;outline-offset:2px!important;background:rgba(107,79,216,.06)!important}' +
    '.rl-choisi{outline:2px solid #c9a227!important;outline-offset:3px!important}' +
    '#rl-bulle{position:fixed;z-index:2147483001;background:#1d1a17;color:#fff;border-radius:8px;padding:5px;display:flex;gap:5px;font:13px Inter,system-ui,sans-serif}' +
    '#rl-bulle button{border:0;background:#3a342e;color:#fff;border-radius:5px;padding:5px 10px;cursor:pointer;font:inherit}' +
    '#rl-epingle{position:fixed;z-index:2147483001;width:280px;background:#fff;border:1px solid #ddd6cc;border-radius:13px;padding:13px;box-shadow:0 13px 34px rgba(20,18,16,.18);font:13.5px Inter,system-ui,sans-serif}' +
    '#rl-epingle textarea{width:100%;min-height:76px;border:1px solid #ddd6cc;border-radius:8px;padding:8px;font:inherit;box-sizing:border-box}' +
    '#rl-epingle div{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}#rl-epingle button{border:1px solid #ddd6cc;background:#fff;border-radius:8px;padding:5px 13px;cursor:pointer;font:inherit}#rl-epingle button.go{background:#1d1a17;color:#fff;border-color:#1d1a17}';
  document.head.appendChild(css);

  var panneau = document.createElement('aside');
  panneau.id = 'rl';
  // Un élément du panneau ou de nos fenêtres ne se relit pas lui-même.
  var horsRelecture = function (el) { return !el || !el.closest || el.closest('#rl,#rl-bulle,#rl-epingle'); };

  // Chemin CSS stable pour retrouver l'élément, et un extrait de texte lisible.
  function chemin(el) {
    var parts = [];
    while (el && el.nodeType === 1 && el !== document.body && parts.length < 12) {
      if (el.id) { parts.unshift('#' + el.id); break; }
      var i = 1, s = el; while ((s = s.previousElementSibling)) i++;
      var cl = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).filter(function (c) { return c.indexOf('rl-') !== 0; }).slice(0, 2).join('.') : '';
      parts.unshift(el.tagName.toLowerCase() + (cl === '.' ? '' : cl) + ':nth-child(' + i + ')');
      el = el.parentElement;
    }
    return parts.join(' > ');
  }
  var extrait = function (el) { return (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 160); };

  function charger() {
    return api('GET', '/api/relecture').then(function (j) { etat.demandes = j.demandes || []; etat.pages = j.pages || {}; dessiner(); })
      .catch(function () { document.documentElement.classList.remove('rl-on'); panneau.remove(); });
  }
  function enregistrer(d) {
    d.page = pageCle(); d.ecran = 'ordinateur';
    return api('POST', '/api/relecture', d).then(function () { return charger(); }).then(function () { flash('Enregistré'); });
  }
  function flash(t) { var o = panneau.querySelector('.rl-ok'); if (o) { o.textContent = t; setTimeout(function () { o.textContent = ''; }, 1618); } }

  function dessiner() {
    var ici = pageCle();
    var mesDem = etat.demandes.filter(function (d) { return d.page === ici && d.type !== 'note-page'; });
    var notePage = (etat.demandes.find(function (d) { return d.page === ici && d.type === 'note-page'; }) || {}).apres || '';
    var nb = function (url) { var c = url.replace(/index\.html$/, ''); return etat.demandes.filter(function (d) { return d.page === c && !(d.type === 'note-page' && !d.apres); }).length; };
    var valides = Object.keys(etat.pages).filter(function (k) { return etat.pages[k].valide; }).length;
    var total = PAGES.reduce(function (n, g) { return n + g[1].length; }, 0);
    var aide = { texte: 'Cliquez sur un texte et réécrivez-le. Cliquez ailleurs pour enregistrer.', deplacer: 'Cliquez sur un bloc, puis Monter ou Descendre.', note: 'Cliquez à l’endroit où épingler une note.' };
    panneau.innerHTML =
      '<div class="rl-tete"><b>Relecture · ' + valides + ' / ' + total + ' pages validées</b><button class="rl-x" data-rl="quitter">Quitter</button></div>' +
      '<div class="rl-outils">' +
        '<button data-rl-outil="texte" class="' + (etat.outil === 'texte' ? 'on' : '') + '">Modifier un texte</button>' +
        '<button data-rl-outil="deplacer" class="' + (etat.outil === 'deplacer' ? 'on' : '') + '">Déplacer</button>' +
        '<button data-rl-outil="note" class="' + (etat.outil === 'note' ? 'on' : '') + '">Épingler une note</button>' +
        '<p class="rl-aide">' + (etat.outil ? aide[etat.outil] + ' Échap pour arrêter.' : 'Choisissez un outil, ou naviguez normalement dans la page.') + '</p>' +
      '</div>' +
      '<div class="rl-corps">' +
        '<label class="rl-valide"><input type="checkbox" data-rl="valider"' + (etat.pages[ici] && etat.pages[ici].valide ? ' checked' : '') + '> Cette page est validée</label>' +
        '<div><div class="rl-k">Notes sur cette page</div><textarea data-rl="note-page" placeholder="Ce qui ne va pas, ce qui fait doublon, ce qu’il manque…">' + esc(notePage) + '</textarea><div class="rl-ok"></div></div>' +
        '<div><div class="rl-k">Demandes sur cette page (' + mesDem.length + ')</div>' +
          (mesDem.length ? mesDem.map(function (d) {
            var txt = d.type === 'texte' ? '<s>' + esc(d.avant.slice(0, 80)) + '</s><br>→ ' + esc(d.apres)
              : d.type === 'deplacer' ? (d.sens === 'haut' ? 'Monter' : 'Descendre') + ' : « ' + esc(d.avant.slice(0, 80)) + ' »'
              : 'Note sur « ' + esc(d.avant.slice(0, 60)) + ' » : ' + esc(d.apres);
            return '<div class="rl-dem"><div>' + txt + '</div><button title="Supprimer" data-rl-suppr="' + d.id + '">×</button></div>';
          }).join('') : '<p style="margin:5px 0 0;font-size:12.5px;color:#9a9088">Aucune pour l’instant.</p>') +
        '</div>' +
        PAGES.map(function (g) {
          return '<details' + (g[1].some(function (p) { return p[1].replace(/index\.html$/, '') === ici; }) ? ' open' : '') + '><summary>' + g[0] + '</summary>' +
            g[1].map(function (p) {
              var c = p[1].replace(/index\.html$/, ''); var v = etat.pages[c] && etat.pages[c].valide; var n = nb(p[1]);
              return '<div class="rl-pg">' + (v ? '✓' : '○') + '<a href="' + p[1] + '" class="' + (c === ici ? 'ici' : '') + '">' + p[0] + '</a>' + (n ? '<span>' + n + '</span>' : '') + '</div>';
            }).join('') + '</details>';
        }).join('') +
      '</div>';
  }

  // ---- Panneau : clics et saisie ----
  panneau.addEventListener('click', function (e) {
    var t = e.target.closest('[data-rl-outil],[data-rl],[data-rl-suppr]'); if (!t) return;
    if (t.hasAttribute('data-rl-outil')) { var o = t.getAttribute('data-rl-outil'); etat.outil = etat.outil === o ? null : o; fermerBulle(); dessiner(); return; }
    if (t.hasAttribute('data-rl-suppr')) { api('DELETE', '/api/relecture/' + t.getAttribute('data-rl-suppr')).then(charger); return; }
    if (t.getAttribute('data-rl') === 'quitter') { try { localStorage.removeItem(CLE); } catch (x) {} location.reload(); }
  });
  panneau.addEventListener('change', function (e) {
    if (e.target.getAttribute('data-rl') === 'valider') api('POST', '/api/relecture/page', { page: pageCle(), valide: e.target.checked }).then(charger);
  });
  var minuteNote = null;
  panneau.addEventListener('input', function (e) {
    if (e.target.getAttribute('data-rl') !== 'note-page') return;
    clearTimeout(minuteNote); var v = e.target.value;
    minuteNote = setTimeout(function () { api('POST', '/api/relecture', { type: 'note-page', page: pageCle(), ecran: 'ordinateur', apres: v }).then(function (j) {
      var ex = etat.demandes.find(function (d) { return d.page === pageCle() && d.type === 'note-page'; });
      if (ex) ex.apres = v; else etat.demandes.push({ id: j.id, type: 'note-page', page: pageCle(), apres: v });
      flash('Note enregistrée');
    }); }, 610);
  });

  // ---- Outils sur la page ----
  var survole = null, enEdition = null, avantTexte = '', choisi = null, bulle = null, epingle = null;
  var cible = function (el) {
    if (horsRelecture(el)) return null;
    if (etat.outil === 'texte') {
      // Le plus petit élément qui porte du texte.
      while (el && el !== document.body && !Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })) el = el.parentElement;
      return el && el !== document.body ? el : null;
    }
    if (etat.outil === 'deplacer') {
      // Un bloc : un élément qui a des frères (on peut le monter / descendre).
      while (el && el.parentElement && el !== document.body && el.parentElement.children.length < 2) el = el.parentElement;
      return el && el !== document.body ? el : null;
    }
    return el;
  };
  document.addEventListener('mouseover', function (e) {
    if (!etat.outil || enEdition) return;
    var c = cible(e.target); if (survole && survole !== c) survole.classList.remove('rl-survol');
    survole = c; if (c) c.classList.add('rl-survol');
  }, true);
  document.addEventListener('click', function (e) {
    if (!etat.outil || horsRelecture(e.target)) return;
    if (enEdition && enEdition.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (enEdition) { finirEdition(); return; }
    var c = cible(e.target); if (!c) return;
    if (survole) survole.classList.remove('rl-survol');
    if (etat.outil === 'texte') {
      enEdition = c; avantTexte = extrait(c);
      c.setAttribute('contenteditable', 'true'); c.classList.add('rl-edit'); c.focus();
    } else if (etat.outil === 'deplacer') {
      choisir(c);
    } else if (etat.outil === 'note') {
      ouvrirEpingle(c, e.clientX, e.clientY);
    }
  }, true);
  function finirEdition() {
    var c = enEdition; if (!c) return; enEdition = null;
    c.removeAttribute('contenteditable'); c.classList.remove('rl-edit');
    var apres = extrait(c);
    if (apres !== avantTexte) enregistrer({ type: 'texte', chemin: chemin(c), avant: avantTexte, apres: apres });
  }
  function choisir(c) {
    if (choisi) choisi.classList.remove('rl-choisi');
    choisi = c; c.classList.add('rl-choisi');
    fermerBulle();
    bulle = document.createElement('div'); bulle.id = 'rl-bulle';
    bulle.innerHTML = '<button data-s="haut">↑ Monter</button><button data-s="bas">↓ Descendre</button><button data-s="x">Fermer</button>';
    document.body.appendChild(bulle);
    var r = c.getBoundingClientRect(); bulle.style.top = Math.max(8, r.top - 44) + 'px'; bulle.style.left = Math.max(8, r.left) + 'px';
    bulle.addEventListener('click', function (e) {
      var s = e.target.getAttribute('data-s'); if (!s) return;
      if (s === 'x') { fermerBulle(); return; }
      var av = extrait(c), ch = chemin(c);
      // Aperçu immédiat sur la page (non enregistré dans le site).
      if (s === 'haut' && c.previousElementSibling) c.parentNode.insertBefore(c, c.previousElementSibling);
      if (s === 'bas' && c.nextElementSibling) c.parentNode.insertBefore(c.nextElementSibling, c);
      enregistrer({ type: 'deplacer', chemin: ch, avant: av, sens: s });
      var r2 = c.getBoundingClientRect(); bulle.style.top = Math.max(8, r2.top - 44) + 'px';
    });
  }
  function fermerBulle() {
    if (bulle) { bulle.remove(); bulle = null; }
    if (choisi) { choisi.classList.remove('rl-choisi'); choisi = null; }
    if (epingle) { epingle.remove(); epingle = null; }
  }
  function ouvrirEpingle(c, x, y) {
    fermerBulle();
    choisi = c; c.classList.add('rl-choisi');
    epingle = document.createElement('div'); epingle.id = 'rl-epingle';
    epingle.innerHTML = '<textarea placeholder="Votre note sur cet endroit…"></textarea><div><button data-s="x">Annuler</button><button class="go" data-s="ok">Enregistrer</button></div>';
    document.body.appendChild(epingle);
    epingle.style.left = Math.min(x, window.innerWidth - LARGEUR - 300) + 'px';
    epingle.style.top = Math.min(y + 13, window.innerHeight - 180) + 'px';
    var ta = epingle.querySelector('textarea'); ta.focus();
    epingle.addEventListener('click', function (e) {
      var s = e.target.getAttribute('data-s'); if (!s) return;
      if (s === 'ok' && ta.value.trim()) enregistrer({ type: 'note', chemin: chemin(c), avant: extrait(c), apres: ta.value.trim() });
      fermerBulle();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (enEdition) { finirEdition(); return; }
    fermerBulle(); if (survole) survole.classList.remove('rl-survol');
    etat.outil = null; dessiner();
  });
  window.addEventListener('hashchange', function () { fermerBulle(); setTimeout(dessiner, 89); });

  function demarrer() {
    document.documentElement.classList.add('rl-on');
    document.body.appendChild(panneau);
    panneau.innerHTML = '<div class="rl-tete"><b>Relecture</b></div>';
    charger();
  }
  if (document.body) demarrer(); else document.addEventListener('DOMContentLoaded', demarrer);
})();
