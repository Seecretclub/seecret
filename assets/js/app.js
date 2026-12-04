/* ------------------------------------------------------------------
   Seecret — Espace membre (back office)
   100 % statique : état dans localStorage, aucun serveur.
   Routes : #/connexion #/accueil #/mon-bien #/catalogue #/bien/:id
            #/visites #/offres #/messages #/profil #/outils #/agence
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  /* ============================== utilitaires ============================== */

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(n) || 0);
  const num = (n) => new Intl.NumberFormat('fr-FR').format(Number(n) || 0);
  const uid = (p) => (p || 'id') + Math.random().toString(36).slice(2, 9);
  const nowISO = () => new Date().toISOString();
  const dateFR = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const timeFR = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : 0);

  /* ============================== réseau ============================== */
  const API = {
    async get(url) {
      const r = await fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status);
      return d;
    },
    async send(method, url, body) {
      const r = await fetch(url, {
        method: method, credentials: 'same-origin',
        headers: body ? { 'content-type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status);
      return d;
    },
    async upload(url, form) {
      const r = await fetch(url, { method: 'POST', credentials: 'same-origin', body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status);
      return d;
    }
  };

  const ICONS = {
    home: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5 10 3l7 6.5V17a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z"/></svg>',
    building: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17V4h8v13M12 8h4v9M2 17h16"/><path d="M7 7h2M7 10h2M7 13h2"/></svg>',
    grid: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/></svg>',
    calendar: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M3 8.5h14M7 3v3M13 3v3"/></svg>',
    tag: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 3H17v6.5L9.8 16.7a1.6 1.6 0 0 1-2.3 0L3.3 12.5a1.6 1.6 0 0 1 0-2.3z"/><circle cx="13.6" cy="6.4" r="1.1"/></svg>',
    chat: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 9.5a6.5 6.5 0 0 1-9.4 5.8L3 16.5l1.2-4.4A6.5 6.5 0 1 1 17 9.5z"/></svg>',
    tools: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12.5 7.5 5 5-3 3-5-5M7.5 12.5l-5-5 3-3 5 5"/><path d="m3 17 2.5-2.5M14.5 5.5 17 3"/></svg>',
    users: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="7" r="3"/><path d="M2.5 17a5.5 5.5 0 0 1 11 0M13.5 4.2a3 3 0 0 1 0 5.6M15 12.4a5 5 0 0 1 2.5 4.6"/></svg>',
    user: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="6.5" r="3.2"/><path d="M3.5 17a6.5 6.5 0 0 1 13 0"/></svg>',
    arrow: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h11M11 6l4 4-4 4"/></svg>',
    check: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 10.5 4 4 8-9"/></svg>',
    plus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>',
    eye: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.2"/></svg>',
    out: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M13 6l4 4-4 4M17 10H7"/></svg>'
  };

  /* ================================= données ============================== */

  const KEY = 'seecret.espace.v1';
  const MEMBRES = 'seecret.membres.v1';
  const BIENS = 'seecret.biens.v1';

  const PRIX_M2 = { 1: 13800, 2: 11200, 3: 12500, 4: 12400, 5: 13300, 6: 14600, 7: 14300, 8: 12000, 9: 10500, 10: 10800, 11: 9800, 12: 9400, 13: 9200, 14: 9000, 15: 10200, 16: 11500, 17: 10100, 18: 8900, 19: 8300, 20: 7900 };

  // mandat/sous-compromis manquaient ici : tant que le catalogue n'affichait
  // que des biens de démonstration (toujours avant-premiere/ouvert/sous-offre),
  // ça ne se voyait pas. Avec de vrais biens venus du CRM (qui connaît aussi
  // mandat et sous-compromis, cf. ST_BIEN de crm.js), un bien en mandat
  // retombait sur le label par défaut "Brouillon" — trompeur pour un membre,
  // qui pouvait croire le bien non réel alors qu'il est bien validé.
  const STATUTS = {
    brouillon: { label: 'En préparation', cls: 'muted' },
    a_valider: { label: 'En cours de validation', cls: 'warn' },
    mandat: { label: 'En préparation', cls: 'muted' },
    'avant-premiere': { label: 'Avant-première', cls: '' },
    ouvert: { label: 'Ouvert aux visites', cls: 'open' },
    'sous-offre': { label: 'Sous offre', cls: 'offer' },
    'sous-compromis': { label: 'Sous compromis', cls: 'offer' },
    vendu: { label: 'Vendu', cls: 'muted' }
  };
  // Ce que voit un membre dans le catalogue des AUTRES biens se limite à deux
  // statuts réels : avant-première (visible, visites pas encore ouvertes) et
  // ouvert (visite ouverte). Dès qu'un bien passe sous offre, sous compromis
  // ou vendu, il quitte la plateforme — ce sont des étapes internes au suivi
  // de la vente par l'agence, pas des statuts à afficher aux membres. (Le
  // libellé complet de STATUTS ci-dessus reste utile par ailleurs pour que
  // le membre voie le vrai statut de SON PROPRE bien sur sa page "Mon bien".)
  const surLaPlateforme = (statut) => statut === 'avant-premiere' || statut === 'ouvert';

  // Mêmes types que l'adhésion et le CRM : aucun choix du membre ne se perd.
  const TYPES = ['Appartement', 'Maison', 'Duplex', 'Triplex', 'Loft', 'Hôtel particulier', 'Villa', 'Maison de ville', 'Maison de village', 'Propriété', 'Château', 'Immeuble', 'Péniche', 'Terrain', 'Terrain constructible', 'Parking', 'Box', 'Bureau', 'Local commercial', 'Commerce'];

  const ATOUTS = ['Terrasse', 'Jardin', 'Vue', 'Parquet d’origine', 'Cheminée', 'Verrière', 'Ascenseur', 'Cave', 'Parking', 'Dernier étage', 'Calme', 'Lumineux'];

  const QUARTIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => ({
    id: 'p' + n,
    arrondissement: n,
    label: 'Paris ' + n + (n === 1 ? 'ᵉʳ' : 'ᵉ'),
    ville: 'Paris'
  })).concat([
    { id: 'boulogne', arrondissement: 0, label: 'Boulogne-Billancourt', ville: 'Boulogne-Billancourt' },
    { id: 'neuilly', arrondissement: 0, label: 'Neuilly-sur-Seine', ville: 'Neuilly-sur-Seine' },
    { id: 'vincennes', arrondissement: 0, label: 'Vincennes', ville: 'Vincennes' }
  ]);

  function seedBiens() {
    return [
      {
        id: 'b1', type: 'Appartement', quartier: 'p4', label: 'Paris 4ᵉ', titre: 'Quatre pièces sur la Seine',
        surface: 112, pieces: 4, chambres: 2, sdb: 2, etage: '3ᵉ', dpe: 'D', prix: 2079000,
        description: 'La Seine par trois fenêtres, un parquet de Versailles d’origine, et la lumière des quatre expositions.',
        atouts: ['Vue', 'Parquet d’origine', 'Calme'], photos: ['ilesaintlouis-1.jpg', 'ilesaintlouis-3.jpg'],
        statut: 'avant-premiere', suiveurs: 14, cree: '2026-10-02T10:00:00.000Z', mien: false
      },
      {
        id: 'b2', type: 'Maison', quartier: 'p18', label: 'Paris 18ᵉ', titre: 'La maison au figuier',
        surface: 96, pieces: 4, chambres: 2, sdb: 2, etage: 'RDC', dpe: 'E', prix: 1270500,
        description: 'Une verrière d’atelier qui prend la lumière du nord toute la journée, et un figuier dans la cour.',
        atouts: ['Jardin', 'Verrière', 'Calme'], photos: ['montmartre-1.jpg', 'montmartre-3.jpg'],
        statut: 'avant-premiere', suiveurs: 9, cree: '2026-10-06T10:00:00.000Z', mien: false
      },
      {
        id: 'b3', type: 'Duplex', quartier: 'p6', label: 'Paris 6ᵉ', titre: 'Les deux derniers étages',
        surface: 128, pieces: 4, chambres: 3, sdb: 2, etage: '5ᵉ', dpe: 'C', prix: 2604000,
        description: 'Deux niveaux qui se répondent, une terrasse plein sud, et l’adresse la plus sûre de la rive gauche.',
        atouts: ['Terrasse', 'Dernier étage', 'Lumineux'], photos: ['saintgermain-1.jpg', 'saintgermain-3.jpg'],
        statut: 'ouvert', suiveurs: 23, cree: '2026-09-18T10:00:00.000Z', mien: false
      },
      {
        id: 'b4', type: 'Appartement', quartier: 'p16', label: 'Paris 16ᵉ', titre: 'Six pièces face aux toits',
        surface: 185, pieces: 6, chambres: 4, sdb: 3, etage: '6ᵉ', dpe: 'D', prix: 3412500,
        description: 'La rotonde du dernier étage, une vue que rien ne viendra fermer, et l’ascenseur d’époque.',
        atouts: ['Vue', 'Ascenseur', 'Dernier étage'], photos: ['trocadero-1.jpg', 'home-5.jpg'],
        statut: 'avant-premiere', suiveurs: 31, cree: '2026-10-10T10:00:00.000Z', mien: false
      },
      {
        id: 'b5', type: 'Loft', quartier: 'p3', label: 'Paris 3ᵉ', titre: 'L’atelier et sa verrière',
        surface: 142, pieces: 3, chambres: 2, sdb: 2, etage: '4ᵉ', dpe: 'C', prix: 1774500,
        description: 'Des moulures d’origine, le calme d’un dernier étage, et Paris qui se déplie par les fenêtres.',
        atouts: ['Verrière', 'Dernier étage', 'Calme'], photos: ['marais-1.jpg', 'home-loft-bright.jpg'],
        statut: 'avant-premiere', suiveurs: 18, cree: '2026-10-12T10:00:00.000Z', mien: false
      },
      {
        id: 'b6', type: 'Appartement', quartier: 'p7', label: 'Paris 7ᵉ', titre: 'Un rez-de-jardin rue de Grenelle',
        surface: 138, pieces: 5, chambres: 3, sdb: 2, etage: 'RDC', dpe: 'D', prix: 2350000,
        description: 'Un jardin de 90 m² à l’abri des regards, deux expositions, et le silence d’une cour pavée.',
        atouts: ['Jardin', 'Calme', 'Cheminée'], photos: ['home-jardin.jpg', 'home-1.jpg'],
        statut: 'ouvert', suiveurs: 27, cree: '2026-09-28T10:00:00.000Z', mien: false
      },
      {
        id: 'b7', type: 'Appartement', quartier: 'p9', label: 'Paris 9ᵉ', titre: 'Sous les toits de Notre-Dame',
        surface: 88, pieces: 3, chambres: 2, sdb: 1, etage: '5ᵉ', dpe: 'E', prix: 1415000,
        description: 'Une charpente apparente, une verrière plein ciel et le marché Saint-Georges à trois minutes.',
        atouts: ['Dernier étage', 'Lumineux'], photos: ['home-5.jpg', 'home-3.jpg'],
        statut: 'avant-premiere', suiveurs: 12, cree: '2026-10-14T10:00:00.000Z', mien: false
      },
      {
        id: 'b8', type: 'Maison', quartier: 'boulogne', label: 'Boulogne-Billancourt', titre: 'La maison des deux cèdres',
        surface: 210, pieces: 7, chambres: 4, sdb: 3, etage: 'R+2', dpe: 'C', prix: 2890000,
        description: 'Un jardin planté de deux cèdres centenaires, une véranda d’hiver et un garage double.',
        atouts: ['Jardin', 'Parking', 'Calme'], photos: ['home-6.jpg', 'home-3.jpg'],
        statut: 'sous-offre', suiveurs: 21, cree: '2026-09-05T10:00:00.000Z', mien: false
      }
    ];
  }

  function seedState() {
    return {
      v: 1,
      session: null,
      membre: null,
      docs: [],
      mesNotifications: [],
      profil: {
        prenom: 'Camille', nom: 'Renaud', email: '', tel: '', ville: 'Paris',
        role: 'acheteur-vendeur',
        verifications: { identite: false, financement: false, bien: false },
        notifs: { email: true, whatsapp: true, visites: true, offres: true },
        agent: { nom: 'Gabriel Taieb', role: 'Agent Seecret · Paris centre' }
      },
      monBien: null,
      // Avant ce correctif, le catalogue n'affichait que des biens de
      // démonstration codés en dur, sans aucun lien avec le CRM : un bien
      // validé par un agent n'apparaissait jamais ici. demarrer() le
      // remplace par le vrai catalogue (/api/catalogue) une fois le membre
      // authentifié ; vide par défaut pour ne jamais montrer de faux biens
      // à un vrai membre avant ou en l'absence de connexion.
      biens: [],
      suivis: [],
      visites: [],
      offres: [],
      compare: [],
      messages: [
        { de: 'agent', texte: 'Bonjour Camille. Un propriétaire vient d’ouvrir ses visites dans le 6ᵉ. Deux derniers étages, 128 m², vue sur les toits. Je vous l’envoie ?', at: '2026-10-20T09:12:00.000Z' },
        { de: 'moi', texte: 'Avec plaisir.', at: '2026-10-20T09:20:00.000Z' },
        { de: 'agent', texte: 'Voici la fiche. Le propriétaire reçoit jeudi et vendredi. Je vous réserve un créneau ?', at: '2026-10-20T09:21:00.000Z' }
      ],
      onboarding: { etape: 1, fait: false },
      recherche: { types: [], quartiers: [], prixMax: '', piecesMin: '', surfaceMin: '', surfaceMax: '' }
    };
  }

  let state = load();
  let modal = null;
  let monBienEdit = false;
  let draftPhotos = null;
  let lastRoute = '';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1) return Object.assign(seedState(), parsed);
      }
    } catch (e) { /* localStorage indisponible : on reste en mémoire */ }
    return seedState();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function commit() { save(); render(); }

  /* ---------- passerelle parcours / agence (seecret.biens.v1) ---------- */
  function readBiens() {
    try { return JSON.parse(localStorage.getItem(BIENS) || '[]'); } catch (e) { return []; }
  }
  function readMembres() {
    try { return JSON.parse(localStorage.getItem(MEMBRES) || '[]'); } catch (e) { return []; }
  }
  function writeBiens(list) {
    try { localStorage.setItem(BIENS, JSON.stringify((list || []).slice(0, 60))); } catch (e) { /* ignore */ }
  }
  function syncFromParcours(email) {
    if (!email) return;
    const membres = readMembres();
    const m = membres.find((x) => (x.email || '').toLowerCase() === String(email).toLowerCase()) || (membres.length ? membres[membres.length - 1] : null);
    if (m) {
      state.profil.prenom = m.prenom || state.profil.prenom;
      state.profil.nom = m.nom || state.profil.nom;
      state.profil.tel = m.tel || state.profil.tel;
      state.profil.ville = m.ville || state.profil.ville;
      if (m.role) state.profil.role = m.role;
    }
    const biens = readBiens();
    const mb = biens.find((b) => (b.email || '').toLowerCase() === String(email).toLowerCase());
    if (mb) {
      const prev = state.monBien;
      state.monBien = Object.assign({}, mb, {
        mien: true,
        label: nomQuartier(mb.quartier),
        suiveurs: mb.suiveurs || (prev ? prev.suiveurs : 0)
      });
    }
  }

  /* ============================== sélecteurs ============================== */

  const bien = (id) => state.biens.find((b) => b.id === id) || (state.monBien && state.monBien.id === id ? state.monBien : null);
  // Biens des autres membres seulement : le bien du membre n'apparaît que dans « Mon bien ».
  const tousBiens = () => (state.biens || []).filter((b) => !b.mien && !(state.monBien && b.id === state.monBien.id));
  const maFiche = () => (state.monBien ? state.monBien : null);

  // Complétude de la fiche bien — chaque champ compte, 100 % débloque le marché.
  function completionOf(b) {
    if (!b) return { pct: 0, complet: false, manquants: [] };
    const v = (x) => (typeof x === 'string' ? x.trim() : x);
    const items = [
      ['Type de bien', !!v(b.type)],
      ['Transaction', !!v(b.transaction)],
      ['Titre', !!v(b.titre)],
      ['Description', !!v(b.description)],
      ['Adresse', !!v(b.adresse)],
      ['Ville', !!v(b.ville)],
      ['Code postal', !!v(b.codePostal)],
      ['Quartier', !!v(b.quartier)],
      ['Surface', Number(b.surface) > 0],
      ['Pièces', Number(b.pieces) > 0],
      ['Étage', !!v(b.etage)],
      ['État', !!v(b.etat)],
      ['Année de construction', Number(b.anneeConstruction) > 0],
      ['DPE', !!v(b.dpe)],
      ['GES', !!v(b.ges)],
      ['Prix', Number(b.prix) > 0],
      ['3 photos minimum', ((b.photos || []).length) >= 3]
    ];
    const manquants = items.filter((x) => !x[1]).map((x) => x[0]);
    const pct = Math.round(((items.length - manquants.length) / items.length) * 100);
    return { pct: pct, complet: manquants.length === 0, manquants: manquants };
  }
  const membreValide = () => !!(state.membre && state.membre.statut === 'accepte');
  const bienValide = () => !!(state.monBien && state.monBien.validation === 'valide');
  const marcheDebloque = () => membreValide() && bienValide();
  const estVerrouille = (b) => !!(b && !b.mien && !marcheDebloque());
  // Un membre sans bien (acheteur simple) ne voit jamais les avant-premières.
  const visiblesPourMembre = (list) => {
    const estAcheteur = state.membre && state.membre.typeMembre === 'membre_acheteur';
    return list.filter((b) => surLaPlateforme(b.statut) && (!estAcheteur || b.statut === 'ouvert'));
  };
  const nomQuartier = (id) => (QUARTIERS.find((q) => q.id === id) || { label: id }).label;
  const prixM2 = (b) => (b.surface ? Math.round(b.prix / b.surface) : 0);
  // Prix : le propriétaire voit son net vendeur (b.prix) et le prix affiché aux
  // acquéreurs (b.prixHai, calculé par le serveur) ; les biens du catalogue
  // arrivent déjà en prix honoraires inclus, sans taux ni montant d'honoraires
  // (la mention n'apparaît que si l'agence active AGENCE_AFFICHER_PRIX_NET).
  const tauxTxt = (t) => String(t).replace('.', ',');
  const mentionHai = (b) => (b && b.honoraires && b.honoraires.mention
    ? '<p class="se-hint se-mention-hai">' + esc(b.honoraires.mention) +
      (b.honoraires.prixHorsHonoraires ? ' Prix hors honoraires : ' + euro(b.honoraires.prixHorsHonoraires) + '.' : '') + '</p>'
    : '');
  const ligneHaiProprio = (b) => (b && b.prix && b.prixHai
    ? '<p class="se-hint se-mention-hai">Prix affiché aux acquéreurs : <b>' + euro(b.prixHai) + '</b> honoraires inclus (' + tauxTxt(b.tauxHonoraires) + ' % à la charge de l’acquéreur). Vous percevez ' + euro(b.prix) + ' net, sans aucun frais.</p>'
    : '');
  const suivisCount = () => state.suivis.length;
  const visitesEnAttente = () => state.visites.filter((v) => v.statut === 'demandee').length;
  const offresRecues = () => ((state.journal && state.journal.offresRecues) || []).filter((o) => o.statut === 'en_attente').length;
  const offresEnCours = () => state.offres.filter((o) => o.statut === 'envoyee' || o.statut === 'recue').length;

  /* ================================ rendu ================================ */

  /* ---------- écoles, coordonnées approx, estimation (page produit) ---------- */
  const COORDS = {
    p1: [48.863, 2.336], p2: [48.867, 2.341], p3: [48.864, 2.362], p4: [48.856, 2.355],
    p5: [48.846, 2.350], p6: [48.850, 2.332], p7: [48.858, 2.310], p8: [48.873, 2.308],
    p9: [48.877, 2.336], p10: [48.871, 2.356], p11: [48.858, 2.379], p12: [48.841, 2.387],
    p13: [48.832, 2.356], p14: [48.833, 2.324], p15: [48.842, 2.292], p16: [48.864, 2.276],
    p17: [48.885, 2.322], p18: [48.892, 2.344], p19: [48.882, 2.382], p20: [48.865, 2.398],
    boulogne: [48.835, 2.241], neuilly: [48.884, 2.268], vincennes: [48.848, 2.439]
  };
  function pm2Of(b) {
    const q = QUARTIERS.find((x) => x.id === b.quartier);
    return PRIX_M2[q ? q.arrondissement : 0] || 10000;
  }
  function estimationBien(b) {
    let p = (b.surface || 0) * pm2Of(b);
    const et = String(b.etage || '').toLowerCase();
    if (/dernier|6e|7e/.test(et)) p *= 1.05;
    if (b.dpe === 'A' || b.dpe === 'B') p *= 1.04;
    if (b.dpe === 'F' || b.dpe === 'G') p *= 0.94;
    if ((b.atouts || []).some((a) => /terrasse|jardin|vue/i.test(a))) p *= 1.06;
    if ((b.atouts || []).some((a) => /renov/i.test(a))) p *= 0.92;
    return Math.round(p / 1000) * 1000;
  }
  function evolutionBars(pm2) {
    const bars = [];
    for (let m = 0; m < 12; m++) bars.push(pm2 * (1 + 0.004 * m + 0.005 * Math.sin(m * 0.7)));
    const min = Math.min.apply(null, bars);
    const max = Math.max.apply(null, bars);
    return '<div class="se-evo">' + bars.map((v) => '<i style="height:' + Math.round(18 + 82 * (v - min) / (max - min || 1)) + '%"></i>').join('') + '</div>';
  }
  function mapEmbed(b) {
    const c = COORDS[b.quartier] || [48.8566, 2.3522];
    const label = nomQuartier(b.quartier);
    const x = Math.round(8 + 84 * (c[1] - 2.24) / 0.28);
    const y = Math.round(12 + 76 * (48.98 - c[0]) / 0.18);
    return '<div class="se-map">' +
      '<div class="se-map-grid"></div>' +
      '<svg class="se-map-pin" viewBox="0 0 24 24" style="left:' + x + '%;top:' + y + '%"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>' +
      '<div class="se-map-label">' + esc(label) + '<span>Localisation approximative</span></div>' +
    '</div>';
  }
  // Écoles de secteur RÉELLES (secteurs officiels de la Ville de Paris),
  // calculées à l'adresse exacte côté serveur. Avant la visite confirmée, le
  // membre voit le nom des écoles mais pas leurs adresses. (Remplace l'ancienne liste fixe par
  // arrondissement, qui n'était pas une vraie sectorisation.)
  function ecolesBlock(b) {
    state.ecoles = state.ecoles || {};
    const e = state.ecoles[b.id];
    if (e === undefined) {
      state.ecoles[b.id] = null;
      API.get('/api/ecoles/' + encodeURIComponent(b.id)).then((j) => { state.ecoles[b.id] = j; render(); }).catch(() => { state.ecoles[b.id] = { error: true }; render(); });
    }
    const ligne = (t, x) => '<div><span class="kicker">' + t + '</span><b>' + esc(x && x.etablissements && x.etablissements.length ? x.etablissements.join(' · ') : '—') + '</b></div>';
    return '<div class="se-card"><h3>Écoles de secteur</h3>' +
      (!e ? '<p class="se-muted">Recherche des secteurs scolaires…</p>'
        : e.error ? '<p class="se-muted">Secteurs scolaires indisponibles pour le moment.</p>'
        : !e.disponible ? '<p class="se-muted">' + esc(e.raison || 'Sectorisation indisponible.') + '</p>'
        : '<p class="se-muted">Secteurs officiels ' + esc((e.elementaire && e.elementaire.annee) || '') + ', Ville de Paris.</p><div class="se-ecoles">' + ligne('Maternelle', e.maternelle) + ligne('Élémentaire', e.elementaire) + ligne('Collège', e.college) + '</div>' +
          '<p class="se-hint" style="margin-top:8px">Lycées : affectation par Affelnet, sans secteur à l’adresse.' + (e.sansAdresse ? ' Adresses des établissements communiquées avec celle du bien, à la confirmation de votre visite.' : '') + '</p>') +
    '</div>';
  }

  function carouselSuivis(list) {
    return '<div class="se-hero" data-hero>' +
      list.map((b, i) => '<div class="se-hero-slide ' + (i === 0 ? 'on' : '') + '">' +
        (photoOf(b) ? '<img src="' + photoOf(b) + '" alt=""/>' : '') +
        '<div class="se-hero-grad"></div>' +
        '<div class="se-hero-txt">' +
          '<span class="kicker" style="color:rgba(255,255,255,.72)">Le plus suivi du mois</span>' +
          '<h3>' + esc(b.titre) + '</h3>' +
          '<div style="color:rgba(255,255,255,.85);font-size:13.5px">' + esc(b.label) + ' · ' + euro(b.prix) + ' · ' + num(b.suiveurs || 0) + ' membres le suivent</div>' +
          '<a class="se-btn light" href="#/bien/' + b.id + '" style="margin-top:14px">Découvrir ' + ICONS.arrow + '</a>' +
        '</div>' +
      '</div>').join('') +
      '<div class="se-hero-dots">' + list.map((_, i) => '<button type="button" data-hero-dot="' + i + '" class="' + (i === 0 ? 'on' : '') + '"></button>').join('') + '</div>' +
    '</div>';
  }
  function sectionMaRecherche(matchs, rec) {
    const crit = (rec && rec.quartiers && rec.quartiers.length ? rec.quartiers.map(nomQuartier).join(' · ') : 'Tous secteurs') +
      (rec && rec.prixMax ? ' · ≤ ' + euro(rec.prixMax) : '') +
      (rec && rec.piecesMin ? ' · ' + rec.piecesMin + '+ pièces' : '');
    return '<div class="se-card" style="margin-bottom:18px">' +
      '<div class="se-row" style="justify-content:space-between;margin-bottom:4px">' +
        '<div><h3>Biens de ma recherche</h3><p class="se-muted" style="margin:0">' + esc(crit) + '</p></div>' +
        '<a class="se-btn ghost sm" href="#/catalogue">Tout le catalogue</a>' +
      '</div>' +
      (matchs.length ? '<div class="se-bien-grid" style="margin-top:14px">' + matchs.slice(0, 4).map(bienCard).join('') + '</div>'
        : '<p class="se-muted" style="margin-top:12px">Aucun bien ne correspond pour l’instant. Parcourez le catalogue ou affinez votre recherche.</p>') +
    '</div>';
  }
  function blocsBien(b) {
    const est = estimationBien(b);
    const pm2 = pm2Of(b);
    const delta = b.prix ? Math.round(((est - b.prix) / b.prix) * 1000) / 10 : 0;
    return '<div class="se-grid cols-2" style="margin-top:18px;align-items:start">' +
      '<div class="se-card">' +
        '<span class="kicker">Estimation Seecret</span>' +
        '<div class="se-estim-prix">' + euro(est) + '</div>' +
        '<div class="se-hint">' + euro(pm2) + ' / m² · ' + (delta > 0 ? '+' : '') + delta + ' % vs votre prix</div>' +
        evolutionBars(pm2) +
        '<div class="se-hint">Évolution estimée sur 12 mois</div>' +
        '<div class="se-note" style="margin-top:14px">Une estimation précise pourra être réalisée avant la mise sur la plateforme du bien.</div>' +
      '</div>' +
      '<div class="se-card" style="padding:0;overflow:hidden">' +
        '<div style="padding:18px 18px 10px"><h3>Localisation approximative</h3><p class="se-muted" style="margin:0">L’adresse exacte n’est jamais visible des membres — uniquement par votre agent.</p></div>' +
        mapEmbed(b) +
      '</div>' +
    '</div>' +
    ecolesBlock(b);
  }

  const app = () => $('#app');

  function showPremiumNotification(titre, message, type) {
    const old = document.querySelector('.se-premium-notification');
    if (old) old.remove();
    const t = type || 'info';
    const dotColor = t === 'success' ? '#1b3a32' : t === 'error' ? '#b08d3e' : '#3b2b4a';
    const el = document.createElement('div');
    el.className = 'se-premium-notification';
    const dot = document.createElement('span');
    dot.className = 'se-premium-dot';
    dot.style.background = dotColor;
    const body = document.createElement('div');
    body.className = 'se-premium-body';
    const tt = document.createElement('div');
    tt.className = 'se-premium-titre';
    tt.textContent = titre;
    const mm = document.createElement('div');
    mm.className = 'se-premium-msg';
    mm.textContent = message;
    body.appendChild(tt); body.appendChild(mm);
    el.appendChild(dot); el.appendChild(body);
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, 3000);
  }

  function toast(message, kind) {
    const type = kind === 'ok' ? 'success' : kind === 'warn' ? 'error' : 'info';
    const titre = type === 'success' ? 'Confirmé' : type === 'error' ? 'Attention' : 'Information';
    showPremiumNotification(titre, message, type);
  }

  /* ================= PLATEFORME ÉDITORIALE (Belle Demeure / Kindred) ================= */

  function estStaff() {
    const role = state.membre && state.membre.role;
    return role === 'agent' || role === 'admin' || role === 'superadmin';
  }

  // En-tête : « Les biens » (accueil + catalogue), « Mes favoris », « Le
  // concept » ; Mon bien / Ma recherche / Mon profil passent dans le menu
  // déroulant du nom (survol sur ordinateur, appui sur mobile).
  const photoSrc = (p) => (/^(data:|https?:|\/)/.test(String(p || '')) ? p : 'assets/img/' + p);
  // ---- Page « Vidéos » : les réels verticaux des biens, à faire défiler ----
  // Une vidéo par écran ; celle qui est à l'écran se lance (sans le son,
  // un appui active le son) ; « Voir le bien » ouvre la fiche.
  function edViewVideos() {
    if (!state.videosFeed && !state.__videosDemande) {
      state.__videosDemande = true;
      API.get('/api/videos').then((d) => { state.videosFeed = d.videos || []; }).catch(() => { state.videosFeed = []; }).then(() => { state.__videosDemande = false; if (parseRoute().name === 'videos') render(); });
    }
    const liste = state.videosFeed;
    if (!liste) return '<div class="ed-videos-vide">Chargement des vidéos…</div>';
    if (!liste.length) return '<div class="ed-page-head"><span class="ed-kicker">Vidéos</span><h1>Les biens en vidéo</h1><p class="ed-muted">Aucune vidéo pour le moment. Les home tours des biens du club apparaîtront ici dès qu’ils seront publiés.</p></div>';
    return '<div class="ed-videos" data-videos>' + liste.map((v, i) =>
      '<section class="ed-video-ecran">' +
        '<video src="' + esc(v.url) + '" poster="' + esc(v.poster ? photoSrc(v.poster) : '') + '" muted loop playsinline preload="' + (i < 2 ? 'auto' : 'metadata') + '" data-video-feed></video>' +
        '<button type="button" class="ed-video-son" data-act="video-son" aria-label="Activer le son">🔇</button>' +
        '<div class="ed-video-infos"><span class="ed-kicker" style="color:rgba(255,255,255,.8)">' + esc(v.quartier || 'Paris') + (v.statut === 'ouvert' ? ' · visites ouvertes' : ' · avant-première') + '</span>' +
          '<b>' + esc(v.titre || 'Un bien du club') + '</b>' +
          '<span>' + [v.surface ? v.surface + ' m²' : '', v.pieces ? v.pieces + ' pièces' : ''].filter(Boolean).join(' · ') + '</span>' +
          '<a class="se-btn sm" href="#/bien/' + esc(v.id) + '">Voir le bien</a></div>' +
      '</section>').join('') + '</div>';
  }
  function activerFeedVideos() {
    const racine = document.querySelector('[data-videos]');
    if (!racine || racine.__actif) return;
    racine.__actif = true;
    const vids = Array.from(racine.querySelectorAll('[data-video-feed]'));
    if (!('IntersectionObserver' in window)) { if (vids[0]) vids[0].play().catch(() => {}); return; }
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => { const v = en.target; if (en.isIntersecting && en.intersectionRatio > 0.6) v.play().catch(() => {}); else { v.pause(); } });
    }, { threshold: [0, 0.6, 1] });
    vids.forEach((v) => obs.observe(v));
  }
  function edShell(r, content) {
    const p = state.profil;
    const nom = (p.prenom + ' ' + p.nom).trim() || 'Mon compte';
    const initiales = ((p.prenom || 'S').charAt(0) + (p.nom || '').charAt(0)).toUpperCase();
    const nbFavoris = (state.suivis || []).filter((id) => bien(id)).length;
    const surBiens = r.name === 'accueil' || r.name === 'catalogue' || r.name === 'bien';
    return '<div class="ed-shell">' +
      '<header class="ed-header">' +
        '<a class="ed-brand" href="#/accueil"><span class="ed-logo">S</span><span><b>Seecret</b><small>Le club off-market</small></span></a>' +
        '<nav class="ed-nav">' +
          // Sur téléphone, ces liens deviennent la barre d'onglets en bas d'écran.
          '<a href="#/accueil" data-tour="biens" class="' + (surBiens ? 'active' : '') + '">' + '<svg class="ed-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>' + '<span>Les biens</span></a>' +
          '<a href="#/gazette" class="' + (r.name === 'gazette' ? 'active' : '') + '">' + '<svg class="ed-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="15" height="16" rx="2"/><path d="M18 8h3v10a2 2 0 0 1-2 2"/><path d="M7 8h7M7 12h7M7 16h4"/></svg>' + '<span>La Gazette</span></a>' +
          '<a href="#/videos" class="' + (r.name === 'videos' ? 'active' : '') + '">' + '<svg class="ed-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="m10.5 9 4 3-4 3z"/></svg>' + '<span>Vidéos</span></a>' +
          '<a href="#/favoris" data-tour="favoris" class=""' + (r.name === 'favoris' ? 'active' : '') + '">' + '<svg class="ed-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>' + '<span>Mes favoris</span>' + (nbFavoris ? ' <span class="ed-count">' + nbFavoris + '</span>' : '') + '</a>' +
          '<a href="/index.html" target="_blank" rel="noopener" data-tour="concept">' + '<svg class="ed-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.01"/></svg>' + '<span>Le concept</span></a>' +
        '</nav>' +
        '<div class="ed-menu" data-tour="menu">' +
          '<button type="button" class="ed-user" data-act="menu-toggle" aria-haspopup="true" aria-expanded="' + (state.__menuOuvert ? 'true' : 'false') + '">' +
            '<span class="ed-avatar">' + esc(initiales) + '</span><span class="ed-user-nom">' + esc(nom) + '</span>' +
            '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m5 8 5 5 5-5"/></svg>' +
          '</button>' +
          '<div class="ed-menu-list' + (state.__menuOuvert ? ' open' : '') + '" role="menu">' +
            '<a role="menuitem" href="#/mon-bien" class="' + (r.name === 'mon-bien' ? 'active' : '') + '">Mon bien</a>' +
            '<a role="menuitem" href="#/recherche" class="' + (r.name === 'recherche' ? 'active' : '') + '">Ma recherche</a>' +
            ((state.selections || []).length ? '<a role="menuitem" href="#/selection" class="' + (r.name === 'selection' ? 'active' : '') + '">Ma sélection privée' + ((state.selections || []).some((x) => !x.ouverteLe) ? ' •' : '') + '</a>' : '') +
            '<a role="menuitem" href="#/profil" class="' + (r.name === 'profil' ? 'active' : '') + '">Mon profil</a>' +
            '<div class="ed-menu-sep"></div>' +
            '<a role="menuitem" href="#" data-act="bienvenue-revoir">Revoir la présentation</a>' +
            '<a role="menuitem" href="#" data-act="musique-ouvrir">Musique d’ambiance</a>' +
            '<a role="menuitem" href="#" data-act="logout">Se déconnecter</a>' +
            (estStaff() ? '<div class="ed-menu-sep"></div><a role="menuitem" class="ed-menu-crm" href="/crm.html">Aller sur le CRM →</a>' : '') +
          '</div>' +
        '</div>' +
      '</header>' +
      banniereNotifications() +
      banniereAdhesion() +
      '<main class="ed-main">' + content + '</main>' +
    '</div>';
  }

  function edHead(kicker, titre, sub) {
    return '<div style="margin-bottom:26px"><span class="ed-kicker">' + esc(kicker) + '</span>' +
      '<h1 class="ed-title">' + titre + '</h1>' +
      (sub ? '<p class="ed-sub">' + esc(sub) + '</p>' : '') + '</div>';
  }

  function progressionBien(b) {
    const c = completionOf(b);
    const pct = c.pct;
    const couleurs = pct === 100 ? '#1b3a32' : '#b08d3e';
    return '<div class="ed-panel" style="margin-bottom:22px">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline">' +
        '<span class="ed-kicker">Complétude de votre fiche</span>' +
        '<b style="font-size:20px">' + pct + ' %</b>' +
      '</div>' +
      '<div style="height:8px;background:var(--color-stroke-faint);border-radius:999px;overflow:hidden;margin-top:10px">' +
        '<div style="height:100%;width:' + pct + '%;background:' + couleurs + ';transition:width .4s var(--ease-club)"></div>' +
      '</div>' +
      (c.complet
        ? '<p class="se-hint" style="margin:10px 0 0;color:var(--color-ok)">Fiche complète — le marché est débloqué.</p>'
        : '<p class="se-hint" style="margin:10px 0 0">Il manque : ' + c.manquants.join(', ') + '.</p>') +
    '</div>';
  }

  function manquesAdhesion() {
    const docs = state.docs || [];
    const types = [['identite', 'Pièce d’identité'], ['financement', 'Justificatif de financement'], ['bien', 'Titre de propriété']];
    const docsManquants = types.filter((t) => !docs.some((d) => d.type === t[0])).map((t) => t[1]);
    const photos = (state.monBien && state.monBien.photos) || [];
    const photosManquantes = Math.max(0, 3 - photos.length);
    const rec = state.recherche || {};
    const rechercheIncomplete = !(rec.prixMax || (rec.quartiers && rec.quartiers.length) || rec.piecesMin || rec.surfaceMin);
    return { docsManquants, photosManquantes, rechercheIncomplete };
  }

  function banniereAdhesion() {
    if (marcheDebloque()) return '';
    if (state.membre && state.membre.statut === 'suspendu') {
      return '<div class="ed-panel" style="margin-bottom:22px;border:1px solid #e5c98a;background:#fbf6ea">' +
        '<div style="display:flex;gap:12px;align-items:flex-start">' +
          '<span style="font-size:22px">🔒</span>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-weight:600">Votre compte est suspendu.</div>' +
            '<p class="se-muted" style="margin:4px 0 0">En attente de régularisation. Contactez votre agent Seecret pour plus d’informations.</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    }
    if (membreValide()) {
      const brouillon = !!(state.monBien && (state.monBien.statut === 'brouillon' || state.monBien.statut === 'mandat'));
      return '<div class="ed-panel" style="margin-bottom:22px;border:1px solid #e5c98a;background:#fbf6ea">' +
        '<div style="display:flex;gap:12px;align-items:flex-start">' +
          '<span style="font-size:22px">🔒</span>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-weight:600">' + (brouillon ? 'Votre bien est en préparation : complétez sa fiche puis demandez sa mise en ligne.' : 'Votre bien est en cours de validation par l’agence.') + '</div>' +
            '<p class="se-muted" style="margin:4px 0 0">' + (brouillon ? 'Ajoutez vos photos et informations, puis demandez sa mise en ligne.' : 'Dès qu’il sera validé, vous aurez accès au marché complet.') + '</p>' +
            (brouillon && parseRoute().name !== 'mon-bien' ? '<a class="se-btn sm" style="margin-top:10px" href="#/mon-bien">Compléter mon bien</a>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    }
    const m = manquesAdhesion();
    const lignes = [];
    if (m.docsManquants.length) lignes.push('Documents manquants : ' + m.docsManquants.join(', '));
    if (m.photosManquantes > 0) lignes.push('Photos manquantes : ' + m.photosManquantes);
    if (m.rechercheIncomplete) lignes.push('Recherche incomplète');
    return '<div class="ed-panel" style="margin-bottom:22px;border:1px solid #e5c98a;background:#fbf6ea">' +
      '<div style="display:flex;gap:12px;align-items:flex-start">' +
        '<span style="font-size:22px">🔒</span>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:600">Votre accès au marché Seecret est restreint.</div>' +
          '<p class="se-muted" style="margin:4px 0 0">Pour découvrir les biens nets, vous devez finaliser votre adhésion.</p>' +
          '<div class="se-hint" style="margin-top:8px">' + (lignes.length ? lignes.join(' · ') + '.' : 'Tous vos documents sont déposés.') + '</div>' +
          (state.membre && state.membre.dossierEnvoye ? '<p class="se-hint" style="margin:10px 0 0;color:var(--color-ok)">✅ Dossier bien reçu. Nos équipes analysent vos documents pour valider votre accès complet à la plateforme.</p>' : '') +
          '<button class="se-btn block" style="margin-top:12px" data-act="finaliser-adhesion">Finaliser mon adhésion</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Messages déposés par l'agence à chaque validation/refus côté CRM (pièce,
  // adhésion, bien, offre, modification…) — vus ici à la reconnexion, en plus
  // de l'email déjà envoyé. Une case à cocher les marque lus (persisté côté
  // serveur), comme les notifications agent dans le CRM.
  function banniereNotifications() {
    // Les réponses de l'agent ont leur propre pastille (bouton « Mon agent »).
    const non = (state.mesNotifications || []).filter((n) => !n.lue && n.type !== 'message');
    if (!non.length) return '';
    return '<div class="ed-panel" style="margin-bottom:22px;border:1px solid var(--color-club-green,#1b3a32);background:var(--color-club-mist)">' +
      '<div style="display:flex;gap:12px;align-items:flex-start">' +
        '<span style="font-size:22px">🔔</span>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:600">' + non.length + ' nouveau' + (non.length > 1 ? 'x' : '') + ' message' + (non.length > 1 ? 's' : '') + ' de l’agence</div>' +
          '<div class="se-list" style="margin-top:8px">' + non.map((n) => '<div class="se-list-item" style="align-items:flex-start;flex-wrap:wrap;gap:8px">' +
            '<div style="flex:1 1 220px;min-width:0"><div style="font-size:13.5px;font-weight:500">' + esc(n.titre || 'Message') + '</div>' +
            '<p class="se-muted" style="margin:2px 0 0">' + esc(n.message || '') + '</p></div>' +
            '<button class="se-btn ghost sm" data-act="notif-lu" data-id="' + n.id + '">Marquer comme lu</button>' +
          '</div>').join('') + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // « Pas pour moi » : le membre dit pourquoi un bien ne lui convient pas (et s'il
// reviendrait si le prix baissait). Son agent voit ce retour sur la fiche du bien.
// Rapport vendeur : le travail fait en discrétion autour de son bien.
function blocRapport() {
  const R = state.rapport; if (!R || !R.texte) return '';
  const t = R.donnees.total || {};
  return '<div class="se-divider"></div><span class="ed-kicker">Le point sur votre bien</span>' +
    '<p style="margin:8px 0 0">' + esc(R.texte.resume) + '</p>' +
    '<div class="ed-j-chiffres" style="margin-top:10px">' +
      '<div><b>' + num(t.proposes || 0) + '</b><span>acquéreur' + ((t.proposes || 0) > 1 ? 's' : '') + ' qualifié' + ((t.proposes || 0) > 1 ? 's' : '') + ' l’ont reçu</span></div>' +
      '<div><b>' + num(t.interesses || 0) + '</b><span>intéressé' + ((t.interesses || 0) > 1 ? 's' : '') + '</span></div>' +
    '</div>' +
    (R.texte.retours ? '<p class="se-hint" style="margin:10px 0 0">' + esc(R.texte.retours) + '</p>' : '') +
    (R.texte.baisse ? '<p class="se-hint" style="margin:4px 0 0">' + esc(R.texte.baisse) + '</p>' : '') +
    (R.dernier ? '<p class="se-hint" style="margin:8px 0 0">Dernier rapport envoyé le ' + esc(dateFR(R.dernier)) + '. Le prochain arrive automatiquement dans 4 semaines.</p>' : '');
}
function blocAvis(b) {
  const deja = (state.avis || {})[b.id];
  if (deja) return '<p class="se-hint" style="margin-top:10px">Vous avez indiqué « pas pour moi » (' + esc(deja.motif) + (deja.siBaisse ? ', à reconsidérer si le prix baisse' : '') + '). <a href="javascript:;" data-act="avis-envoyer" data-id="' + b.id + '" data-annuler="1">Annuler</a></p>';
  if (state.__avisOuvert !== b.id) return '<button class="se-btn ghost block" style="margin-top:8px" data-act="avis-ouvrir" data-id="' + b.id + '">Pas pour moi</button>';
  const motifs = state.motifsAvis || ['Prix', 'Emplacement', 'Surface', 'Étage', 'Travaux', 'Agencement', 'Extérieur', 'Déjà trouvé', 'Autre'];
  return '<div class="se-note" style="margin-top:10px"><div style="font-weight:500;margin-bottom:8px">Qu’est-ce qui ne vous convient pas ?</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px">' + motifs.map((m) => '<button type="button" class="se-btn sm ' + (state.__avisMotif === m ? '' : 'ghost') + '" data-act="avis-motif" data-motif="' + esc(m) + '">' + esc(m) + '</button>').join('') + '</div>' +
    '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;cursor:pointer"><input type="checkbox" data-act="avis-baisse"' + (state.__avisBaisse ? ' checked' : '') + '/> Je le reconsidérerais si le prix baissait</label>' +
    '<div style="display:flex;gap:8px;margin-top:10px"><button class="se-btn sm" data-act="avis-envoyer" data-id="' + b.id + '"' + (state.__avisMotif ? '' : ' disabled') + '>Envoyer</button><button class="se-btn ghost sm" data-act="avis-ouvrir" data-id="' + b.id + '">Annuler</button></div></div>';
}
function edStat(label, value) {
    return '<div><div class="ed-kicker" style="margin:0">' + esc(label) + '</div><div style="font-size:14px;font-weight:500">' + value + '</div></div>';
  }

  // Infobulles des statuts (survol) — le badge « Ouvert aux visites » est
  // cliquable et ouvre directement le choix d'un créneau.
  const AIDE_STATUT = {
    'avant-premiere': 'Vous pouvez suivre ce bien et serez notifié dès que les visites sont possibles.',
    ouvert: 'Cliquez pour choisir un créneau de visite.'
  };
  function badgeCarte(b, cliquable) {
    const s = STATUTS[b.statut] || STATUTS.brouillon;
    const aide = AIDE_STATUT[b.statut];
    if (cliquable && b.statut === 'ouvert') {
      return '<button type="button" class="ed-badge ' + s.cls + '" data-act="visite-open" data-id="' + b.id + '"' + (aide ? ' data-tip="' + esc(aide) + '"' : '') + '>' + s.label + '</button>';
    }
    return '<span class="ed-badge ' + s.cls + '"' + (aide ? ' data-tip="' + esc(aide) + '" tabindex="0"' : '') + '>' + s.label + '</span>';
  }
  function popularite(b) {
    const n = Number(b.suiveurs) || 0;
    if (n >= 15) return { n: n, texte: 'Très forte demande · suivi par ' + num(n) + ' membres' };
    if (n >= 5) return { n: n, texte: 'Ce bien est suivi par ' + num(n) + ' membres' };
    return null;
  }
  // Cadre photo unique pour tout le site : la photo remplit le cadre (recadrage
  // centré, jamais d'étirement). Si elle est verticale dans un cadre
  // horizontal, elle est affichée entière sur un fond flou de la même photo,
  // au lieu d'être coupée.
  function cadre(src, cls, style) {
    if (!src) return '';
    return '<span class="ed-ph ' + (cls || '') + '"' + (style ? ' style="' + style + '"' : '') + '>' +
      '<img class="ed-ph-fond" src="' + esc(src) + '" alt="" aria-hidden="true" loading="lazy"/>' +
      '<img class="ed-ph-img" src="' + esc(src) + '" alt="" loading="lazy" data-cadre/></span>';
  }
  function photosDe(b) {
    return (b.photos || []).slice(0, 8).map((x, i) => photoOf(b, i)).filter(Boolean);
  }

  function edCard(b) {
    const lock = estVerrouille(b);
    const photos = photosDe(b);
    if (lock) {
      const img = photos[0] ? '<img src="' + photos[0] + '" alt="" loading="lazy" style="filter:blur(16px);transform:scale(1.06)"/>' : '';
      return '<div class="ed-card" style="cursor:not-allowed">' +
        '<div class="ed-card-photo">' + img + '<span class="ed-card-badge">' + badgeCarte(b, false) + '</span></div>' +
        '<div class="ed-card-body">' +
          '<span class="ed-card-type">' + esc(b.type) + ' · ' + esc(b.label) + '</span>' +
          '<span class="ed-card-title">' + esc(b.titre) + '</span>' +
          '<span class="ed-card-foot" style="color:var(--color-taupe)">' + (membreValide() && state.monBien ? 'Visible dès que votre bien sera en ligne' : 'Finalisez votre adhésion pour voir ce bien') + '</span>' +
        '</div>' +
      '</div>';
    }
    const suivi = (state.suivis || []).indexOf(b.id) > -1;
    const mien = b.mien || (state.monBien && state.monBien.id === b.id);
    return '<a class="ed-card" href="#/bien/' + b.id + '">' +
      '<div class="ed-card-photo" data-slides="' + photos.length + '">' +
        photos.map((src, i) => cadre(src, 'ed-slide' + (i === 0 ? ' on' : ''))).join('') +
        (photos.length > 1
          ? '<button type="button" class="ed-slide-nav prev" data-act="slide" data-id="-1" aria-label="Photo précédente"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 5-5 5 5 5"/></svg></button>' +
            '<button type="button" class="ed-slide-nav next" data-act="slide" data-id="1" aria-label="Photo suivante"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m8 5 5 5-5 5"/></svg></button>' +
            '<span class="ed-slide-dots">' + photos.map((_, i) => '<i class="' + (i === 0 ? 'on' : '') + '"></i>').join('') + '</span>'
          : '') +
        '<span class="ed-card-badge">' + badgeCarte(b, !mien) + '</span>' +
        (mien ? '' : '<button type="button" class="ed-save' + (suivi ? ' on' : '') + '" data-act="suivre" data-id="' + b.id + '" aria-pressed="' + suivi + '" aria-label="' + (suivi ? 'Retirer de mes favoris' : 'Enregistrer ce bien') + '" title="' + (suivi ? 'Enregistré' : 'Enregistrer') + '">' +
          bookmarkSvg(suivi, 22) + '</button>') +
      '</div>' +
      '<div class="ed-card-body">' +
        '<span class="ed-card-type">' + esc(b.type) + ' · ' + esc(b.label) + '</span>' +
        '<span class="ed-card-title">' + esc(b.titre) + '</span>' +
        '<span class="ed-card-price">' + euro(b.prix) + '</span>' +
        '<span class="ed-card-foot">' + num(b.surface) + ' m² · ' + b.pieces + ' pièces · ' + b.chambres + ' ch.' + (b.etage !== '' && b.etage != null ? ' · ' + etageTxt(b.etage) : '') + '</span>' +
      '</div>' +
    '</a>';
  }
  function etageTxt(e) {
    const n = Number(e);
    if (String(e).trim() === '' || isNaN(n)) return String(e);
    return n === 0 ? 'RDC' : n + (n === 1 ? 'er' : 'e') + ' étage';
  }

  function edHero(list) {
    return '<div class="ed-hero" data-hero>' +
      list.map((b, i) => {
        const lock = estVerrouille(b);
        return '<div class="ed-hero-slide ' + (i === 0 ? 'on' : '') + '">' +
          (photoOf(b) ? (lock ? '<img src="' + photoOf(b) + '" alt="" style="filter:blur(16px);transform:scale(1.06)"/>' : cadre(photoOf(b), '')) : '') +
          '<div class="ed-hero-grad"></div>' +
          '<div class="ed-hero-txt">' +
            '<span class="ed-kicker" style="color:rgba(255,255,255,.75)">' + (popularite(b) ? 'Le plus suivi du mois' : 'À la une') + '</span>' +
            '<h2>' + esc(b.titre) + '</h2>' +
            '<div style="color:rgba(255,255,255,.9);font-size:14px">' + [esc(b.label || ''), lock ? '' : euro(b.prix), popularite(b) ? 'suivi par ' + num(b.suiveurs) + ' membres' : ''].filter(Boolean).join(' · ') + '</div>' +
            (lock
              ? '<button class="se-btn light" style="margin-top:14px" data-act="finaliser-adhesion">Finalisez votre adhésion pour débloquer</button>'
              : '<a class="se-btn light" href="#/bien/' + b.id + '" style="margin-top:14px">Découvrir</a>') +
          '</div>' +
        '</div>';
      }).join('') +
      '<div class="ed-hero-dots">' + list.map((_, i) => '<button type="button" data-hero-dot="' + i + '" class="' + (i === 0 ? 'on' : '') + '"></button>').join('') + '</div>' +
    '</div>';
  }

  function edSection(titre, sub, list) {
    return '<div style="margin-bottom:32px">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:16px">' +
        '<div><span class="ed-kicker">' + esc(sub) + '</span><h2 class="ed-title" style="font-size:26px;margin:4px 0 0">' + esc(titre) + '</h2></div>' +
        '<a class="se-btn ghost sm" href="#/catalogue">Tout voir</a>' +
      '</div>' +
      (list.length ? '<div class="ed-grid">' + list.slice(0, 4).map(edCard).join('') + '</div>' : '<p class="ed-sub" style="margin:0">Aucun bien pour l’instant.</p>') +
    '</div>';
  }

  // ---- Catalogue (fusionné dans l'accueil) : filtres, tri, résultats ----
  const ARR_ALIAS = {
    marais: ['p3', 'p4'], 'saint-germain': ['p6', 'p7'], 'saint germain': ['p6', 'p7'], montmartre: ['p18'],
    'quartier latin': ['p5'], batignolles: ['p17'], trocadero: ['p16'], 'trocadéro': ['p16'], passy: ['p16'],
    auteuil: ['p16'], 'île saint-louis': ['p4'], 'ile saint-louis': ['p4'], invalides: ['p7'], 'champ de mars': ['p7'],
    'canal saint-martin': ['p10'], bastille: ['p11', 'p12'], oberkampf: ['p11'], 'butte aux cailles': ['p13'],
    montparnasse: ['p14', 'p15'], 'plaine monceau': ['p17'], monceau: ['p8', 'p17'], opéra: ['p9'], opera: ['p9'], pigalle: ['p9', 'p18']
  };
  function suggestionsArr(texte) {
    const t = String(texte || '').trim().toLowerCase();
    if (!t) return [];
    const pris = (state.__filtres && state.__filtres.arr) || [];
    const out = [];
    const ajoute = (id, libelle) => { if (pris.indexOf(id) === -1 && !out.some((o) => o.id === id)) out.push({ id: id, libelle: libelle }); };
    const chiffre = t.replace(/[^0-9]/g, '');
    QUARTIERS.forEach((q) => {
      const n = String(q.arrondissement);
      if ((chiffre && (n.indexOf(chiffre) === 0 || ('750' + (n.length === 1 ? '0' : '') + n).indexOf(chiffre) === 0)) ||
          q.label.toLowerCase().indexOf(t) > -1) ajoute(q.id, q.label);
    });
    Object.keys(ARR_ALIAS).forEach((k) => {
      if (k.indexOf(t) === 0 || (t.length > 2 && k.indexOf(t) > -1)) ARR_ALIAS[k].forEach((id) => ajoute(id, nomQuartier(id) + ' · ' + k.charAt(0).toUpperCase() + k.slice(1)));
    });
    return out.slice(0, 6);
  }
  function filtresActifs(f) {
    let n = 0;
    ['statut', 'prixMin', 'prixMax', 'etageMin', 'etageMax', 'epoque'].forEach((k) => { if (f[k] !== undefined && f[k] !== '') n++; });
    if ((f.types || []).length) n++;
    // Les secteurs sont choisis dans la barre du haut : pas comptés dans « Filtres ».
    if (f.exterieur) n++;
    if (f.piecesMin) n++;
    if (f.chambresMin) n++;
    if (f.maRecherche) n++;
    return n;
  }
  function appliquerFiltres(list, f) {
    const rec = state.recherche || {};
    const nb = (v) => (v === '' || v === undefined || v === null ? null : Number(v));
    const out = list.filter((b) => {
      if (f.q) { const hay = (b.titre + ' ' + b.label + ' ' + b.type + ' ' + (b.description || '')).toLowerCase(); if (hay.indexOf(f.q.toLowerCase()) === -1) return false; }
      if ((f.types || []).length && f.types.indexOf(b.type) === -1) return false;
      if (f.statut && b.statut !== f.statut) return false;
      if (nb(f.prixMin) != null && b.prix < nb(f.prixMin)) return false;
      if (nb(f.prixMax) != null && b.prix > nb(f.prixMax)) return false;
      const etage = String(b.etage).trim() === '' ? null : Number(b.etage);
      if (nb(f.etageMin) != null && (etage == null || isNaN(etage) || etage < nb(f.etageMin))) return false;
      if (nb(f.etageMax) != null && (etage == null || isNaN(etage) || etage > nb(f.etageMax))) return false;
      if ((f.arr || []).length && f.arr.indexOf(b.quartier) === -1) return false;
      if (f.epoque) {
        // Ancien = construit avant 1950 (sans année connue, on le considère ancien).
        const recent = Number(b.anneeConstruction) >= 1950;
        if (f.epoque === 'recent' ? !recent : recent) return false;
      }
      if (f.exterieur && !(b.exterieur || Number(b.surfaceExterieur) > 0 || (b.atouts || []).some((a) => /terrasse|jardin|balcon/i.test(a)))) return false;
      if (f.piecesMin && b.pieces < f.piecesMin) return false;
      if (f.chambresMin && b.chambres < f.chambresMin) return false;
      if (f.maRecherche) {
        if (rec.quartiers && rec.quartiers.length && rec.quartiers.indexOf(b.quartier) === -1) return false;
        if (rec.types && rec.types.length && rec.types.indexOf(b.type) === -1) return false;
        if (rec.prixMax && b.prix > Number(rec.prixMax)) return false;
        if (rec.piecesMin && b.pieces < Number(rec.piecesMin)) return false;
        if (rec.surfaceMin && b.surface < Number(rec.surfaceMin)) return false;
      }
      return true;
    });
    const tri = f.tri || 'recent';
    const date = (b) => new Date(b.cree || 0).getTime() || 0;
    const cmp = {
      recent: (a, b) => date(b) - date(a),
      'prix-asc': (a, b) => a.prix - b.prix,
      'prix-desc': (a, b) => b.prix - a.prix,
      surface: (a, b) => b.surface - a.surface,
      m2: (a, b) => (a.surface ? a.prix / a.surface : 0) - (b.surface ? b.prix / b.surface : 0),
      suivis: (a, b) => (b.suiveurs || 0) - (a.suiveurs || 0) || date(b) - date(a)
    }[tri] || ((a, b) => date(b) - date(a));
    return out.slice().sort(cmp);
  }
  function compteur(k, label, v) {
    return '<div class="ed-stepper"><span>' + label + '</span>' +
      '<div><button type="button" data-act="f-pas" data-k="' + k + '" data-id="-1" aria-label="Moins"' + (v ? '' : ' disabled') + '>−</button>' +
      '<b>' + (v ? v + '+' : 'Tous') + '</b>' +
      '<button type="button" data-act="f-pas" data-k="' + k + '" data-id="1" aria-label="Plus">+</button></div></div>';
  }
  function panneauFiltres(f, estAcheteur, total) {
    const n = filtresActifs(f);
    const statuts = estAcheteur ? [['ouvert', 'Ouvert aux visites']] : [['avant-premiere', 'Avant-première'], ['ouvert', 'Ouvert aux visites']];
    const chipAct = (act, id, label, on) => '<button type="button" class="ed-chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-id="' + esc(id) + '">' + esc(label) + '</button>';
    const champ = (k, label, ph) => '<label class="ed-f"><span>' + label + '</span><input class="se-input" type="number" inputmode="numeric" min="0" data-filter="' + k + '" placeholder="' + ph + '" value="' + esc(f[k] == null ? '' : f[k]) + '"/></label>';
    return '<section class="ed-filtres' + (state.__filtresOuverts ? ' ouverts' : '') + '" id="catalogue" data-tour="filtres">' +
      '<div class="ed-filtres-top">' +
        // Recherche par secteur : arrondissements, villes, quartiers (plusieurs possibles).
        '<div class="ed-arr ed-secteurs">' +
          (f.arr || []).map((id) => '<button type="button" class="ed-chip on" data-act="f-arr-del" data-id="' + id + '" aria-label="Retirer ' + esc(nomQuartier(id)) + '">' + esc(nomQuartier(id)) + ' ×</button>').join('') +
          '<div class="ed-arr-saisie"><input class="se-input se-search" data-arr-input autocomplete="off" placeholder="' + ((f.arr || []).length ? 'Ajouter un secteur…' : 'Secteur : 11, 75016, Marais, Neuilly…') + '" aria-label="Rechercher un secteur"/><div class="ed-suggest" data-arr-suggest hidden></div></div>' +
        '</div>' +
        '<label class="ed-tri"><span>Trier</span><select class="se-select" data-filter="tri">' +
          [['recent', 'Plus récents'], ['prix-asc', 'Prix croissant'], ['prix-desc', 'Prix décroissant'], ['surface', 'Plus grandes surfaces'], ['m2', 'Prix au m² le plus bas'], ['suivis', 'Plus suivis']]
            .map((o) => '<option value="' + o[0] + '"' + ((f.tri || 'recent') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
        '</select></label>' +
        '<button type="button" class="se-btn ghost sm ed-filtres-btn" data-act="filtres-toggle" aria-expanded="' + !!state.__filtresOuverts + '">Filtres' + (n ? ' · ' + n : '') + '</button>' +
      '</div>' +
      '<div class="ed-filtres-corps">' +
        '<div class="ed-f-ligne"><span class="ed-f-titre">Type</span><div class="ed-chips">' + TYPES.map((t) => chipAct('f-type', t, t, (f.types || []).indexOf(t) > -1)).join('') + '</div></div>' +
        '<div class="ed-f-ligne"><span class="ed-f-titre">Statut</span><div class="ed-chips">' + chipAct('f-statut', '', 'Tous', !f.statut) + statuts.map((s) => chipAct('f-statut', s[0], s[1], f.statut === s[0])).join('') + '</div></div>' +
        '<div class="ed-f-grille">' +
          champ('prixMin', 'Prix min (€)', 'Aucun') + champ('prixMax', 'Prix max (€)', 'Aucun') +
          champ('etageMin', 'Étage min', 'RDC') + champ('etageMax', 'Étage max', 'Aucun') +
        '</div>' +
        '<div class="ed-f-ligne ed-f-mix">' +
          '<div><span class="ed-f-titre">Époque</span><div class="ed-chips">' + chipAct('f-epoque', '', 'Toutes', !f.epoque) + chipAct('f-epoque', 'ancien', 'Ancien', f.epoque === 'ancien') + chipAct('f-epoque', 'recent', 'Récent', f.epoque === 'recent') + '</div></div>' +
          '<div><span class="ed-f-titre">Extérieur</span><div class="ed-chips">' + chipAct('f-ext', '1', 'Avec extérieur', !!f.exterieur) + '</div></div>' +
          '<div><span class="ed-f-titre">Selon moi</span><div class="ed-chips">' + chipAct('f-ma-recherche', '1', 'Ma recherche', !!f.maRecherche) + '</div></div>' +
        '</div>' +
        '<div class="ed-f-ligne ed-f-mix">' + compteur('piecesMin', 'Pièces', f.piecesMin || 0) + compteur('chambresMin', 'Chambres', f.chambresMin || 0) + '</div>' +
        '<div class="ed-f-pied"><span class="se-hint">' + total + ' bien' + (total > 1 ? 's' : '') + '</span>' + (n || f.q ? '<button type="button" class="se-btn ghost sm" data-act="filtres-reset">Réinitialiser</button>' : '') + '</div>' +
      '</div>' +
    '</section>';
  }

  function edViewAccueil() {
    const p = state.profil;
    const mien = maFiche();
    const visibles = visiblesPourMembre(state.biens);
    const plusSuivis = visibles.slice().sort((a, b) => (b.suiveurs || 0) - (a.suiveurs || 0)).slice(0, 5);
    const f = state.__filtres || {};
    const estAcheteur = state.membre && state.membre.typeMembre === 'membre_acheteur';
    const resultats = appliquerFiltres(visibles, f);
    return edHead('Bonjour ' + (p.prenom || ''), 'Votre cercle off-market',
      'Les biens du club, visibles nulle part ailleurs.') +
      (gazetteUne() || (plusSuivis.length ? edHero(plusSuivis) : '')) +
      (mien
        ? '<a class="ed-panel ed-mien" data-tour="mon-bien" href="#/mon-bien">' +
            (photoOf(mien) ? '<img src="' + photoOf(mien) + '" alt=""/>' : '') +
            '<span class="ed-mien-txt"><span class="ed-kicker">Mon bien</span><b>' + esc(mien.titre || 'Mon bien') + '</b></span>' +
            badgeCarte(mien, false) +
            '<span class="ed-mien-gerer">Gérer →</span>' +
          '</a>'
        : '<div class="ed-panel" data-tour="mon-bien" style="margin-bottom:28px;background:var(--color-button-ink);color:#fff;border:0">' +
            '<span class="ed-kicker" style="color:rgba(255,255,255,.6)">Adhésion</span>' +
            '<div class="ed-card-title" style="font-size:24px;color:#fff;margin:8px 0">Pour voir les biens des autres, montrez le vôtre.</div>' +
            '<a class="se-btn light" href="#/mon-bien">Déposer mon bien</a>' +
          '</div>') +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:14px;flex-wrap:wrap">' +
        '<div><span class="ed-kicker">Catalogue</span><h2 class="ed-title" style="font-size:28px;margin:4px 0 0">Les biens du club</h2></div>' +
      '</div>' +
      panneauFiltres(f, estAcheteur, resultats.length) +
      (resultats.length
        ? '<div class="ed-grid">' + resultats.map(edCard).join('') + '</div>'
        : '<div class="ed-panel"><div class="ed-card-title">Aucun bien ne correspond</div><p class="ed-sub" style="margin:6px 0 0">Élargissez vos critères.</p></div>');
  }

  // L'ancienne page « Catalogue » est désormais la page d'accueil.
  function edViewCatalogue() { return edViewAccueil(); }

  function edViewFavoris() {
    const list = (state.suivis || []).map(bien).filter(Boolean);
    return edHead('Mes favoris', 'Les biens que vous suivez', 'Vous êtes prévenu dès qu’un bien suivi ouvre ses visites ou change de prix.') +
      (list.length ? '<div class="ed-grid">' + list.map(edCard).join('') + '</div>'
        : '<div class="ed-panel"><div class="ed-card-title">Aucun favori pour l’instant</div><p class="ed-sub" style="margin:6px 0 12px">Touchez l’icône d’enregistrement en haut à droite d’une photo pour suivre un bien.</p><a class="se-btn" href="#/accueil">Voir les biens</a></div>');
  }

  // ---- Fenêtre de bienvenue + visite guidée ----
  function bienvenueModal() {
    const prenom = (state.profil.prenom || '').trim();
    const img = (f) => '<img src="assets/img/' + f + '" alt=""/>';
    return '<div class="ed-bienvenue">' +
      '<div class="ed-bienvenue-visuel">' + img('home-loft-bright.jpg') + img('saintgermain-1.jpg') + img('marais-1.jpg') + '<span class="ed-logo">S</span></div>' +
      '<div class="ed-bienvenue-txt">' +
        '<span class="ed-kicker">Bienvenue au club' + (prenom ? ', ' + esc(prenom) : '') + '</span>' +
        '<h2 class="ed-title" style="font-size:clamp(26px,5vw,36px)">Vous avez été accepté sur Seecret.</h2>' +
        '<p class="ed-sub">La plateforme des biens invisibles ailleurs : ni portails, ni vitrines. Ici, pour voir les biens des autres, il faut montrer le sien.</p>' +
        '<div class="ed-bienvenue-choix">' +
          '<div><b>Avant-première</b><span>Votre bien est visible des membres, mais pas encore ouvert aux visites. Vous mesurez l’intérêt, sans engagement.</span></div>' +
          '<div><b>Visite ouverte</b><span>Votre bien est en vente : les membres choisissent un créneau et peuvent faire une offre.</span></div>' +
        '</div>' +
        '<p class="se-hint" style="margin:0">C’est vous qui décidez, et vous pouvez changer à tout moment avec votre agent. Zéro commission vendeur.</p>' +
        '<button type="button" class="se-btn block" data-act="bienvenue-ok" style="margin-top:18px">Découvrir Seecret</button>' +
      '</div>' +
    '</div>';
  }
  const ETAPES_TOUR = [
    { sel: '[data-tour="biens"]', titre: 'Les biens du club', texte: 'Votre page d’accueil : tous les biens du club, invisibles ailleurs.' },
    { sel: '[data-tour="filtres"]', titre: 'Filtres et tri', texte: 'Triez les biens, puis ouvrez « Filtres » : prix, étage, arrondissement, pièces… Tapez « 11 » ou « Marais », l’outil complète pour vous.' },
    { sel: '.ed-card .ed-save', titre: 'Enregistrer en un geste', texte: 'Touchez cette icône pour suivre un bien sans ouvrir sa fiche. Vous serez prévenu de chaque nouveauté.' },
    { sel: '.ed-card .ed-badge', titre: 'Avant-première ou visite ouverte', texte: 'Avant-première : suivez le bien, vous serez notifié dès que les visites ouvrent. Ouvert aux visites : cliquez pour choisir un créneau.' },
    { sel: '.ed-card-photo[data-slides]', titre: 'Les photos', texte: 'Faites défiler les photos directement depuis la liste. Sur ordinateur, elles défilent seules au survol.' },
    { sel: '[data-tour="mon-bien"]', titre: 'Votre bien', texte: 'Complétez votre fiche, choisissez avant-première ou visite ouverte, et suivez son intérêt.' },
    { sel: '[data-tour="favoris"]', titre: 'Mes favoris', texte: 'Retrouvez ici tous les biens que vous suivez.' },
    { sel: '[data-tour="menu"]', titre: 'Votre espace', texte: 'Mon bien, Ma recherche et Mon profil sont dans ce menu.' },
    { sel: '[data-tour="concept"]', titre: 'Le concept', texte: 'Besoin de revoir le principe Seecret ? Il est toujours ici.' }
  ];
  function etapesTourDispo() {
    return ETAPES_TOUR.filter((e) => { const el = document.querySelector(e.sel); return el && el.getClientRects().length; });
  }
  function afficherTour() {
    $$('.ed-tour, .ed-tour-voile').forEach((x) => x.remove());
    $$('.ed-tour-cible').forEach((x) => x.classList.remove('ed-tour-cible', 'ed-tour-rel'));
    if (state.__tour == null || modal) return;
    const etapes = etapesTourDispo();
    const i = state.__tour;
    if (i >= etapes.length) { finirTour(); return; }
    const e = etapes[i];
    const cible = document.querySelector(e.sel);
    if (!cible) return;
    cible.classList.add('ed-tour-cible');
    if (getComputedStyle(cible).position === 'static') cible.classList.add('ed-tour-rel');
    const voile = document.createElement('div');
    voile.className = 'ed-tour-voile';
    document.body.appendChild(voile);
    const bulle = document.createElement('div');
    bulle.className = 'ed-tour';
    bulle.setAttribute('role', 'dialog');
    bulle.innerHTML = '<span class="ed-kicker">' + (i + 1) + ' / ' + etapes.length + '</span>' +
      '<b>' + esc(e.titre) + '</b><p>' + esc(e.texte) + '</p>' +
      '<div class="ed-tour-pied"><button type="button" class="ed-tour-passer" data-act="tour-passer">Passer</button>' +
      '<button type="button" class="se-btn sm" data-act="tour-suivant">' + (i === etapes.length - 1 ? 'J’ai compris, c’est parti' : 'J’ai compris') + '</button></div>';
    document.body.appendChild(bulle);
    // Placement en coordonnées du document (indépendant d'un défilement doux) :
    // on amène la cible sous l'en-tête, puis la bulle va dessous, sinon dessus,
    // sinon en bas de l'écran (cible très haute, ou téléphone).
    const header = document.querySelector('.ed-header');
    const marge = (header ? header.offsetHeight : 0) + 16;
    const r = cible.getBoundingClientRect();
    const haut = r.top + window.scrollY;
    const bas = r.bottom + window.scrollY;
    let vue = window.scrollY;
    if (r.top < marge || r.bottom > window.innerHeight - 40) {
      vue = Math.max(0, haut - marge - 24);
      window.scrollTo({ top: vue, behavior: 'instant' });
    }
    if (window.innerWidth < 640) { bulle.classList.add('bas'); return; }
    const w = bulle.offsetWidth;
    const h = bulle.offsetHeight;
    const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    if (bas + 12 + h <= vue + window.innerHeight - 12) {
      bulle.style.position = 'absolute'; bulle.style.top = (bas + 12) + 'px'; bulle.style.left = left + 'px';
    } else if (haut - h - 12 >= vue + marge) {
      bulle.style.position = 'absolute'; bulle.style.top = (haut - h - 12) + 'px'; bulle.style.left = left + 'px';
    } else {
      bulle.classList.add('coin');
    }
  }
  function finirTour() {
    state.__tour = null;
    afficherTour();
    API.send('POST', '/api/membre/onboarding', { etape: 'visite' }).catch(() => {});
    if (state.membre) state.membre.onboarding = Object.assign({}, state.membre.onboarding, { visite: new Date().toISOString() });
    rendreMusique();
  }

  function bookmarkSvg(filled, taille) {
    const t = taille || 16;
    return '<svg viewBox="0 0 20 20" width="' + t + '" height="' + t + '" ' + (filled ? 'fill="currentColor"' : 'fill="none"') + ' stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5.5 3h9A1.5 1.5 0 0 1 16 4.5V18l-6-3.5L4 18V4.5A1.5 1.5 0 0 1 5.5 3z"/></svg>';
  }

  // Galerie de la fiche : même cadre 4:3 que les cartes, photos défilantes,
  // vignettes cliquables.
  function galerieBien(b, lock) {
    const photos = photosDe(b);
    if (!photos.length) return '<div class="ed-gallery"><div class="ed-gallery-main ed-card-photo"></div></div>';
    if (lock) {
      return '<div class="ed-gallery"><div class="ed-gallery-main" style="position:relative"><img src="' + photos[0] + '" alt="" style="width:100%;height:100%;object-fit:cover;filter:blur(18px);transform:scale(1.06)"/>' +
        '<div style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,18,16,.3)"><span class="se-btn light" style="pointer-events:none">Accès restreint</span></div></div></div>';
    }
    const fleche = (sens, cls, d) => '<button type="button" class="ed-slide-nav ' + cls + '" data-act="slide" data-id="' + sens + '" aria-label="' + (sens < 0 ? 'Photo précédente' : 'Photo suivante') + '"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="' + d + '"/></svg></button>';
    return '<div class="ed-gallery">' +
      '<div class="ed-gallery-main ed-card-photo" data-slides="' + photos.length + '" data-galerie>' +
        photos.map((src, k) => cadre(src, 'ed-slide' + (k === 0 ? ' on' : ''))).join('') +
        ((b.video || b.visite) ? '<span class="ed-media-boutons">' +
          (b.visite ? '<button type="button" class="ed-video-bouton" data-act="visite-ouvrir" data-id="' + b.id + '"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 10a7 3 0 1 0 14 0a7 3 0 1 0-14 0"/><path d="M10 3a3 7 0 1 0 0 14a3 7 0 1 0 0-14"/></svg>Visite virtuelle</button>' : '') +
          (b.video ? '<button type="button" class="ed-video-bouton" data-act="video-voir" data-id="' + b.id + '"><svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path d="M6 4.5v11l9-5.5z"/></svg>Home tour</button>' : '') +
        '</span>' : '') +
        (photos.length > 1 ? fleche(-1, 'prev', 'm12 5-5 5 5 5') + fleche(1, 'next', 'm8 5 5 5-5 5') +
          '<span class="ed-slide-compte">1 / ' + photos.length + '</span>' : '') +
      '</div>' +
      (photos.length > 1 ? '<div class="ed-vignettes">' + photos.map((src, k) => '<button type="button" class="' + (k === 0 ? 'on' : '') + '" data-act="slide-aller" data-id="' + k + '" aria-label="Photo ' + (k + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"/></button>').join('') + '</div>' : '') +
    '</div>';
  }

  // Texte de la fiche : texte éditorial publié par l'agence (sinon la
  // description), puis la phrase du propriétaire s'il en a écrit une.
  function texteFiche(b) {
    const brut = (b.editorial && b.editorial.texte) || b.description || '';
    const paras = String(brut).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    return '<div class="ed-edito">' + paras.map((x) => '<p>' + esc(x).replace(/\n/g, '<br>') + '</p>').join('') + '</div>' +
      (b.coupDeCoeur ? '<blockquote class="ed-aime"><span>Ses propriétaires l’aiment pour…</span>« ' + esc(b.coupDeCoeur) + ' »</blockquote>' : '');
  }

  function edViewBien(r) {
    const b = bien(r.param);
    if (!b) return '<div class="ed-panel"><div class="ed-card-title">Bien introuvable</div><a class="se-btn" style="margin-top:12px" href="#/catalogue">Retour au catalogue</a></div>';
    const suivi = state.suivis.indexOf(b.id) > -1;
    const mien = b.mien || (state.monBien && state.monBien.id === b.id);
    const lock = !mien && !marcheDebloque();
    // En avant-première, le propriétaire n'a pas encore ouvert son bien aux
    // visites ni aux offres — les autres membres peuvent seulement le
    // suivre et marquer leur intérêt. C'est le cœur de la distinction du
    // produit, donc elle doit être respectée ici, pas seulement présentée
    // ailleurs : voir aussi le garde-fou côté serveur sur /api/visites et
    // /api/offres, qui refuse la demande même si ce bouton était contourné.
    const ouvertAuxVisites = b.statut === 'ouvert' || b.statut === 'sous-offre';
    return '<div style="margin-bottom:20px"><a class="se-btn ghost sm" href="#/catalogue">← Catalogue</a></div>' +
      '<div class="ed-detail-grid">' +
        '<div>' +
          galerieBien(b, lock) +
          '<div class="ed-panel" style="margin-top:18px">' +
            '<span class="ed-kicker">' + esc(b.type) + ' · ' + esc(b.label) + '</span>' +
            '<h1 class="ed-title">' + esc((b.editorial && b.editorial.titre) || b.titre) + '</h1>' +
            texteFiche(b) +
            '<div class="se-chips" style="margin-top:14px">' + (b.atouts || []).map((a) => '<span class="se-chip" style="cursor:default">' + esc(a) + '</span>').join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:18px">' +
          '<div class="ed-panel">' +
            (popularite(b) && !mien ? '<div class="ed-pop">' + esc(popularite(b).texte) + '</div>' : '') +
            '<div class="ed-price-big">' + euro(b.prix) + '</div>' +
            '<div class="ed-kicker" style="margin-top:4px">' + (b.honoraires ? 'Honoraires inclus · ' : '') + euro(prixM2(b)) + ' / m²</div>' +
            mentionHai(b) +
            '<div class="se-divider"></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
              edStat('Surface', num(b.surface) + ' m²') + edStat('Pièces', b.pieces) +
              edStat('Chambres', b.chambres) + edStat('Étage', b.etage || '—') +
              edStat('DPE', b.dpe) + edStat('Statut', STATUTS[b.statut].label) +
            '</div>' +
            (mien
              ? '<a class="se-btn block" style="margin-top:16px" href="#/mon-bien">Gérer mon bien</a>'
              : (lock
                  ? '<div class="se-note" style="margin-top:16px">Complétez votre fiche à 100 % pour débloquer les photos, les visites et les offres.</div>' +
                    '<a class="se-btn block" style="margin-top:10px" href="#/mon-bien">Compléter ma fiche</a>'
                  : '<button class="se-btn ' + (suivi ? 'soft' : 'ghost') + ' block" style="margin-top:12px;gap:8px" data-act="suivre" data-id="' + b.id + '">' + bookmarkSvg(suivi) + (suivi ? 'Enregistré' : 'Suivre ce bien') + '</button>' +
                    blocAvis(b) +
                    (ouvertAuxVisites
                      ? '<button class="se-btn block" style="margin-top:8px" data-act="visite-open" data-id="' + b.id + '">Demander une visite</button>' +
                        '<button class="se-btn ghost block" style="margin-top:8px" data-act="offre-open" data-id="' + b.id + '">Faire une offre</button>'
                      : '<p class="se-hint" style="margin-top:10px">Ce bien est en avant-première : le propriétaire n’a pas encore ouvert les visites. Suivez-le pour être informé dès que ce sera possible.</p>'))) +
          '</div>' +
          '<div class="ed-panel"><span class="ed-kicker">Quartier</span><div style="margin-top:10px">' + ecolesBlock(b) + '</div></div>' +
        '</div>' +
      '</div>';
  }

  // ---- La Gazette du club ----
  // Chaque rubrique est un « article » : un bandeau défilant sur l'accueil
  // (la une), un sommaire (#/gazette) et une page par article
  // (#/gazette/<rubrique>). Les chiffres viennent du serveur (vraies données
  // du club) ; le reste est calculé sur le catalogue que le membre voit déjà.
  async function chargerGazette() {
    try { state.gazette = await API.get('/api/gazette'); } catch (e) { /* gazette indisponible */ }
  }
  function dureeTxt(h) {
    if (h < 48) return { n: h, u: 'heure' + (h > 1 ? 's' : '') };
    const j = Math.round(h / 24);
    return { n: j, u: 'jour' + (j > 1 ? 's' : '') };
  }
  function extrait(b, n) {
    const t = ((b.editorial && b.editorial.texte) || b.description || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t;
  }
  function paragraphes(t) { return String(t || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => '<p>' + esc(x).replace(/\n/g, '<br>') + '</p>').join(''); }
  function articlesGazette() {
    const g = state.gazette || {};
    const ch = g.chiffres || {};
    const visibles = visiblesPourMembre(state.biens);
    const photoBien = (b, defaut) => (b && !estVerrouille(b) && photoOf(b)) || ('assets/img/' + defaut);
    const lienBien = (b, libelle) => b && !estVerrouille(b) ? '<a class="se-btn" href="#/bien/' + b.id + '">' + (libelle || 'Découvrir le bien') + '</a>' : '';
    const aime = (b) => b && b.coupDeCoeur ? '<blockquote class="ed-aime"><span>Ses propriétaires l’aiment pour…</span>« ' + esc(b.coupDeCoeur) + ' »</blockquote>' : '';
    const out = [];

    const bm = visibles.slice().sort((a, b) => (b.suiveurs || 0) - (a.suiveurs || 0) || new Date(b.cree || 0) - new Date(a.cree || 0))[0];
    if (bm) {
      out.push({ slug: 'bien-du-mois', kicker: 'Le plus suivi du mois', lienDirect: estVerrouille(bm) ? null : '#/bien/' + bm.id, bouton: 'Découvrir le bien', titre: (bm.editorial && bm.editorial.titre) || bm.titre,
        chapo: [bm.type, bm.label].filter(Boolean).join(' · ') + ' · ' + euro(bm.prix) + (popularite(bm) ? ' · ' + popularite(bm).texte.toLowerCase() : ''),
        image: photoBien(bm, 'home-1.jpg'),
        corps: (popularite(bm) ? '<span class="ed-pop">' + esc(popularite(bm).texte) + '</span>' : '') +
          '<div class="ed-edito">' + paragraphes((bm.editorial && bm.editorial.texte) || bm.description) + '</div>' + aime(bm) + lienBien(bm) });
    }
    // Articles rédigés par Célia (marché immobilier, conseils vendeur), du plus récent au plus ancien.
    const redac = (g.articles || []).map((a) => ({ slug: a.slug, kicker: a.kicker, titre: a.titre, chapo: a.chapo, image: a.image,
      corps: '<p class="se-hint">' + (a.date ? new Date(a.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' : '') + 'Rédigé par Célia, l’assistante de l’agence, à partir de sources publiques.</p>' +
        '<div class="ed-edito">' + paragraphes(a.texte) + '</div>' +
        ((a.sources || []).length ? '<div class="ed-gz-sources"><span class="ed-kicker">Sources</span><ul>' + a.sources.map((x) => '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.titre) + '</a></li>').join('') + '</ul></div>' : '') +
        (a.rubrique === 'conseil' ? '<button type="button" class="se-btn" data-act="gazette-reestimation">Parler de ma vente à mon agent</button>' : '') }));
    const marche = redac.filter((a, i) => (g.articles[i] || {}).rubrique === 'marche');
    const conseils = redac.filter((a, i) => (g.articles[i] || {}).rubrique === 'conseil');
    if (marche[0]) out.push(marche[0]);
    // Vendu récemment dans votre secteur : ventes du club (6 derniers mois)
    // dans les quartiers du membre (son bien, sa recherche), sinon toutes.
    const vendus = g.vendus || [];
    if (vendus.length) {
      const rec = state.recherche || {};
      const mesQ = [].concat(state.monBien && state.monBien.quartier ? [state.monBien.quartier] : [], rec.quartiers || []);
      const proches = vendus.filter((v) => mesQ.indexOf(v.quartier) > -1);
      const liste = (proches.length ? proches : vendus).slice(0, 6);
      const ici = proches.length ? (liste[0].label || 'votre secteur') : 'le club';
      out.push({ slug: 'vendus-secteur', kicker: 'Vendu dans votre secteur', titre: proches.length ? 'Vendu récemment près de chez vous' : 'Les dernières ventes du club',
        chapo: num(liste.length) + ' vente' + (liste.length > 1 ? 's' : '') + ' récente' + (liste.length > 1 ? 's' : '') + (proches.length ? ' dans ' + ici : ' du club') + ' ces six derniers mois.',
        image: 'assets/img/saintgermain-1.jpg',
        corps: '<div class="se-list ed-gz-vendus">' + liste.map((v) => '<div class="se-list-item"><div style="flex:1;min-width:0"><b>' + esc([v.type, v.pieces ? v.pieces + ' p.' : '', v.surface ? num(v.surface) + ' m²' : ''].filter(Boolean).join(' · ')) + '</b>' +
            '<div class="se-hint">' + esc(v.label || '') + (v.venduLe ? ' · vendu en ' + new Date(v.venduLe).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '') + (v.parSeecret ? ' · par Seecret' : '') + '</div></div>' +
            (v.prixM2 ? '<span style="white-space:nowrap">≈ ' + euro(v.prixM2) + ' / m²</span>' : '') + '</div>').join('') + '</div>' +
          '<p class="se-hint" style="margin-top:10px">Prix au m² arrondis, honoraires inclus. Adresses non communiquées.</p>' +
          '<p>Vous vous demandez ce que vaut votre bien aujourd’hui ? Votre agent compare ces ventes à votre bien et à l’intérêt mesuré sur Seecret.</p>' +
          '<button type="button" class="se-btn" data-act="gazette-reestimation">Demander une estimation</button>' });
    }
    if (conseils[0]) out.push(conseils[0]);
    marche.slice(1).concat(conseils.slice(1)).forEach((a) => out.push(a));
    if (g.record) {
      const d = dureeTxt(g.record.heures);
      const rb = bien(g.record.bienId);
      out.push({ slug: 'record', kicker: 'Le record du mois', titre: d.n + ' ' + d.u + ' pour une première offre',
        chapo: esc(g.record.titre) + (g.record.quartier ? ' (' + esc(g.record.quartier) + ')' : '') + ' a reçu sa première offre ' + d.n + ' ' + d.u + ' après l’ouverture des visites.',
        image: photoBien(rb, 'home-5.jpg'),
        corps: '<div class="ed-gz-chiffre">' + d.n + '<small>' + d.u + '</small></div>' +
          '<p>C’est le temps qu’il a fallu à <b>' + esc(g.record.titre) + '</b>' + (g.record.quartier ? ' (' + esc(g.record.quartier) + ')' : '') + ' pour recevoir sa première offre, après l’ouverture des visites.</p>' +
          '<p>La raison tient au fonctionnement du club : en avant-première, le bien est déjà suivi par des membres qualifiés, financement en main. Le jour où les visites ouvrent, ils sont prêts.</p>' + (rb ? lienBien(rb, 'Voir le bien') : '') });
    }
    out.push({ slug: 'chiffres', kicker: 'Les chiffres du club', titre: num(ch.biens || 0) + ' bien' + ((ch.biens || 0) > 1 ? 's' : '') + ' que vous ne verrez nulle part ailleurs',
      chapo: num(ch.membres || 0) + ' membres, ' + num(ch.visites || 0) + ' visite' + ((ch.visites || 0) > 1 ? 's organisées' : ' organisée') + ', et toujours zéro commission côté vendeur.',
      image: 'assets/img/saintgermain-3.jpg',
      corps: '<div class="ed-gz-stats">' +
        '<div><b>' + num(ch.biens || 0) + '</b><span>bien' + ((ch.biens || 0) > 1 ? 's visibles' : ' visible') + ' nulle part ailleurs</span></div>' +
        '<div><b>' + num(ch.membres || 0) + '</b><span>membres</span></div>' +
        '<div><b>' + num(ch.visites || 0) + '</b><span>visite' + ((ch.visites || 0) > 1 ? 's organisées' : ' organisée') + '</span></div>' +
        (ch.ventes ? '<div><b>' + euro(ch.commissionsEvitees || 0) + '</b><span>de commissions vendeur évitées*</span></div>' : '<div><b>0 €</b><span>de commission côté vendeur, toujours</span></div>') + '</div>' +
        (ch.ventes ? '<p class="se-hint">* Estimation sur ' + num(ch.ventes) + ' vente' + (ch.ventes > 1 ? 's' : '') + ' du club, sur la base d’une commission vendeur classique de ' + ch.commissionReference + ' %.</p>' : '') +
        '<p>Sur Seecret, un bien n’est montré qu’aux membres du club : ni portail, ni vitrine. C’est ce qui préserve la discrétion des propriétaires et la valeur de leur bien.</p>' });
    const parQ = {};
    visibles.forEach((b) => { if (!b.quartier) return; const q = parQ[b.quartier] = parQ[b.quartier] || { id: b.quartier, label: b.label || nomQuartier(b.quartier), n: 0, suiveurs: 0, prix: 0, surface: 0, biens: [] }; q.n++; q.suiveurs += b.suiveurs || 0; q.biens.push(b); if (b.surface) { q.prix += b.prix; q.surface += b.surface; } });
    const q = Object.keys(parQ).map((k) => parQ[k]).sort((a, b) => b.n - a.n || b.suiveurs - a.suiveurs)[0];
    if (q) {
      out.push({ slug: 'quartier', kicker: 'Le quartier du mois', titre: q.label,
        chapo: num(q.n) + ' bien' + (q.n > 1 ? 's' : '') + ' du club' + (q.surface ? ', autour de ' + euro(Math.round(q.prix / q.surface)) + ' / m² honoraires inclus' : '') + '.',
        image: photoBien(q.biens[0], 'marais-1.jpg'),
        corps: '<p>' + esc(q.label) + ' est le quartier le plus présent du club ce mois-ci : ' + num(q.n) + ' bien' + (q.n > 1 ? 's' : '') + (q.surface ? ', pour un prix moyen d’environ <b>' + euro(Math.round(q.prix / q.surface)) + ' / m²</b> honoraires inclus' : '') + '.</p>' +
          '<div class="ed-grid" style="margin-top:6px">' + q.biens.slice(0, 3).map(edCard).join('') + '</div>' +
          '<button type="button" class="se-btn ghost" data-act="gazette-quartier" data-id="' + esc(q.id) + '">Voir tous les biens du quartier</button>' });
    }
    out.push({ slug: 'booster-ma-vente', kicker: 'Booster ma vente', titre: 'La réestimation avec votre agent',
      chapo: 'Un bien bien présenté et au juste prix se vend plus vite, et souvent mieux. Trois leviers à activer.',
      image: 'assets/img/home-6.jpg',
      corps: '<ol class="ed-gz-liste"><li><b>Le juste prix.</b> Votre agent compare votre bien aux ventes réelles de la rue et à l’intérêt mesuré sur Seecret : membres qui le suivent, visites demandées.</li>' +
        '<li><b>Les photos.</b> Lumière naturelle, angles larges, pièces désencombrées : la première photo décide du clic.</li>' +
        '<li><b>Le bon moment.</b> L’avant-première crée l’attente ; l’ouverture des visites la transforme en offres.</li></ol>' +
        '<button type="button" class="se-btn" data-act="gazette-reestimation">Demander une réestimation</button>' });
    const pt = visibles.find((b) => b.coupDeCoeur && (!bm || b.id !== bm.id)) || (bm && bm.coupDeCoeur ? null : visibles.find((b) => b.coupDeCoeur));
    if (pt) {
      out.push({ slug: 'portrait', kicker: 'Portrait', titre: '« ' + pt.coupDeCoeur + ' »', chapo: 'Ses propriétaires, à propos de ' + (pt.titre || 'leur bien') + '.',
        image: photoBien(pt, 'home-3.jpg'),
        corps: '<blockquote class="ed-gz-citation">« ' + esc(pt.coupDeCoeur) + ' »</blockquote><p class="se-hint">Ses propriétaires, à propos de leur bien.</p>' +
          '<div class="ed-edito">' + paragraphes(extrait(pt, 600)) + '</div>' + lienBien(pt, 'Voir le bien') });
    }
    if (g.mot) {
      out.push({ slug: 'mot-du-mois', kicker: 'Le mot du mois', titre: g.mot.titre || 'Le mot de l’agence', chapo: String(g.mot.texte).replace(/\s+/g, ' ').slice(0, 150).replace(/\s\S*$/, '') + '…',
        image: 'assets/img/home-jardin.jpg',
        corps: '<div class="ed-edito">' + paragraphes(g.mot.texte) + '</div>' + (g.mot.auteur ? '<p class="se-hint">— ' + esc(g.mot.auteur) + '</p>' : '') });
    }
    const cb = g.coupDeCoeur ? bien(g.coupDeCoeur.bienId) : null;
    if (cb) {
      out.push({ slug: 'coup-de-coeur', kicker: 'Le coup de cœur de l’agent', titre: cb.titre, chapo: g.coupDeCoeur.phrase ? '« ' + g.coupDeCoeur.phrase + ' »' : [cb.type, cb.label].filter(Boolean).join(' · '),
        image: photoBien(cb, 'home-loft-bright.jpg'),
        corps: (g.coupDeCoeur.phrase ? '<p class="ed-gz-chapo">« ' + esc(g.coupDeCoeur.phrase) + ' »</p>' : '') + (g.coupDeCoeur.auteur ? '<p class="se-hint">— ' + esc(g.coupDeCoeur.auteur) + '</p>' : '') +
          '<div class="ed-edito">' + paragraphes(extrait(cb, 600)) + '</div>' + aime(cb) + lienBien(cb) });
    }
    return out;
  }

  // La une : bandeau de l'accueil, articles qui défilent seuls (pause au
  // survol), flèches, points et glissé du doigt ; un clic ouvre l'article.
  function gazetteUne() {
    const arts = articlesGazette().slice(0, 7);
    if (!arts.length) return '';
    return '<section class="ed-une" data-une aria-roledescription="carrousel" aria-label="La Gazette du club">' +
      arts.map((a, i) => '<a class="ed-une-slide' + (i === 0 ? ' on' : '') + '" href="' + (a.lienDirect || '#/gazette/' + a.slug) + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '"' + (i === 0 ? '' : ' tabindex="-1"') + '>' +
        cadre(a.image, '') + '<span class="ed-une-voile"></span>' +
        '<span class="ed-une-txt"><span class="ed-une-marque">' + (a.lienDirect ? '' : 'La Gazette · ') + esc(a.kicker) + '</span>' +
          '<span class="ed-une-titre">' + esc(a.titre) + '</span>' +
          '<span class="ed-une-chapo">' + a.chapo.replace(/</g, '&lt;') + '</span>' +
          '<span class="se-btn light sm ed-une-lire">' + esc(a.bouton || 'Lire l’article') + '</span></span></a>').join('') +
      (arts.length > 1
        ? '<button type="button" class="ed-une-nav prev" data-act="une-defiler" data-id="-1" aria-label="Article précédent"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 5-5 5 5 5"/></svg></button>' +
          '<button type="button" class="ed-une-nav next" data-act="une-defiler" data-id="1" aria-label="Article suivant"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m8 5 5 5-5 5"/></svg></button>' +
          '<div class="ed-une-points" role="tablist">' + arts.map((a, i) => '<button type="button" role="tab" class="' + (i === 0 ? 'on' : '') + '" data-act="une-aller" data-id="' + i + '" aria-label="' + esc(a.kicker) + '"><span>' + esc(a.kicker) + '</span></button>').join('') + '</div>'
        : '') +
    '</section>';
  }
  function uneAller(box, i) {
    if (!box) return;
    const slides = box.querySelectorAll('.ed-une-slide');
    if (!slides.length) return;
    const n = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('on', k === n); s.setAttribute('aria-hidden', k === n ? 'false' : 'true'); if (k === n) s.removeAttribute('tabindex'); else s.setAttribute('tabindex', '-1'); });
    box.querySelectorAll('.ed-une-points button').forEach((d, k) => d.classList.toggle('on', k === n));
    box.__index = n;
  }
  setInterval(() => {
    const box = document.querySelector('[data-une]');
    if (!box || box.__pause || document.visibilityState !== 'visible') return;
    uneAller(box, (box.__index || 0) + 1);
  }, 6500);
  document.addEventListener('pointerenter', (e) => { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-une') && e.pointerType !== 'touch') e.target.__pause = true; }, true);
  document.addEventListener('pointerleave', (e) => { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-une')) e.target.__pause = false; }, true);
  let uneToucher = null;
  document.addEventListener('touchstart', (e) => { const box = e.target.closest && e.target.closest('[data-une]'); if (box) uneToucher = { box: box, x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!uneToucher) return;
    const dx = e.changedTouches[0].clientX - uneToucher.x; const dy = e.changedTouches[0].clientY - uneToucher.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { uneToucher.box.__glisse = Date.now(); uneAller(uneToucher.box, (uneToucher.box.__index || 0) + (dx < 0 ? 1 : -1)); }
    uneToucher = null;
  }, { passive: true });
  // Un glissé ne doit pas ouvrir l'article sous le doigt.
  document.addEventListener('click', (e) => { const box = e.target.closest && e.target.closest('[data-une]'); if (box && box.__glisse && Date.now() - box.__glisse < 400) { e.preventDefault(); e.stopPropagation(); } }, true);

  function edViewGazette(r) {
    const arts = articlesGazette();
    const g = state.gazette || {};
    const art = r && r.param ? arts.find((a) => a.slug === r.param) : null;
    if (art) {
      const autres = arts.filter((a) => a.slug !== art.slug);
      return '<div style="margin-bottom:18px"><a class="se-btn ghost sm" href="#/gazette">← La Gazette</a></div>' +
        '<article class="ed-gz-article-page">' +
          '<header><span class="ed-kicker">La Gazette · ' + esc(art.kicker) + '</span><h1 class="ed-title">' + esc(art.titre) + '</h1><p class="ed-gz-chapo">' + art.chapo.replace(/</g, '&lt;') + '</p></header>' +
          '<div class="ed-gz-article-photo">' + cadre(art.image, '') + '</div>' +
          '<div class="ed-gz-article-corps">' + art.corps + '</div>' +
        '</article>' +
        (autres.length ? '<section class="ed-gz-autres"><span class="ed-kicker">À lire aussi</span><div class="ed-gz-sommaire">' + autres.slice(0, 3).map(carteArticle).join('') + '</div></section>' : '');
    }
    return '<header class="ed-gz-tete"><span class="ed-kicker">Le magazine du club · ' + esc(g.numero || '') + '</span><h1 class="ed-gz-titre">La Gazette</h1><p class="ed-sub">Les biens qui font parler le club, les chiffres du mois, et nos conseils pour vendre mieux.</p></header>' +
      '<div class="ed-gz-sommaire">' + arts.map(carteArticle).join('') + '</div>';
  }
  function carteArticle(a) {
    return '<a class="ed-gz-carte" href="#/gazette/' + a.slug + '"><span class="ed-gz-carte-photo">' + cadre(a.image, '') + '</span>' +
      '<span class="ed-kicker">' + esc(a.kicker) + '</span><b>' + esc(a.titre) + '</b><span class="ed-gz-carte-chapo">' + a.chapo.replace(/</g, '&lt;') + '</span></a>';
  }

  // ---- Visite virtuelle (côté membre) ----
  // Plein écran, hors du rendu principal. Étape « photo » : on avance d'une
  // pièce à l'autre avec un zoom vers l'avant ; étape « 360° » : visionneur
  // Pannellum (libre, servi par le site), on tourne la tête dans la pièce.
  let visiteEtat = null;
  let pannellumPret = null;
  function chargerPannellum() {
    if (window.pannellum) return Promise.resolve();
    if (pannellumPret) return pannellumPret;
    pannellumPret = new Promise((ok, ko) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/vendor/pannellum/pannellum.css'; document.head.appendChild(l);
      const sc = document.createElement('script'); sc.src = 'assets/vendor/pannellum/pannellum.js'; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc);
    });
    return pannellumPret;
  }
  function ouvrirVisite(b) {
    if (!b || !b.visite || !b.visite.etapes.length) return;
    visiteEtat = { bien: b, i: 0, viewer: null };
    let r = document.getElementById('visite-root');
    if (!r) { r = document.createElement('div'); r.id = 'visite-root'; document.body.appendChild(r); }
    document.body.style.overflow = 'hidden';
    const et = b.visite.etapes;
    r.innerHTML = '<div class="ed-visite" role="dialog" aria-label="Visite virtuelle">' +
      '<div class="ed-visite-tete"><div><span class="ed-kicker">Visite virtuelle</span><b>' + esc(b.titre || '') + '</b></div>' +
        '<button type="button" class="ed-visite-fermer" data-act="visite-fermer" aria-label="Fermer">×</button></div>' +
      '<div class="ed-visite-scene" data-visite-scene></div>' +
      '<div class="ed-visite-pied">' +
        '<button type="button" class="ed-visite-fleche" data-act="visite-aller" data-id="-1" aria-label="Pièce précédente">‹</button>' +
        '<div class="ed-visite-plan">' + et.map((e, k) => '<button type="button" data-act="visite-piece" data-id="' + k + '"><i>' + (k + 1) + '</i>' + esc(e.piece || 'Pièce ' + (k + 1)) + (e.mode === '360' ? ' <small>360°</small>' : '') + '</button>').join('') + '</div>' +
        '<button type="button" class="ed-visite-fleche avancer" data-act="visite-aller" data-id="1" aria-label="Pièce suivante">Avancer ›</button>' +
      '</div></div>';
    afficherEtape(0, 0);
  }
  function afficherEtape(i, sens) {
    if (!visiteEtat) return;
    const et = visiteEtat.bien.visite.etapes;
    const n = Math.max(0, Math.min(et.length - 1, i));
    const scene = document.querySelector('[data-visite-scene]');
    if (!scene) return;
    const e = et[n];
    const ancienne = scene.querySelector('.ed-visite-couche.on');
    if (visiteEtat.viewer) { try { visiteEtat.viewer.destroy(); } catch (x) { /* ignore */ } visiteEtat.viewer = null; }
    const couche = document.createElement('div');
    couche.className = 'ed-visite-couche ' + (sens > 0 ? 'depuis-loin' : sens < 0 ? 'depuis-pres' : '');
    if (e.mode === '360') {
      couche.innerHTML = '<div class="ed-visite-pano"></div><span class="ed-visite-astuce">Faites glisser pour regarder autour de vous</span>';
    } else {
      couche.innerHTML = '<img src="' + esc(/^(data:|https?:|\/)/.test(e.image) ? e.image : 'assets/img/' + e.image) + '" alt=""/>';
    }
    couche.insertAdjacentHTML('beforeend', '<span class="ed-visite-piece">' + (n + 1) + ' / ' + et.length + ' · ' + esc(e.piece || 'Pièce ' + (n + 1)) + '</span>');
    scene.appendChild(couche);
    if (ancienne) {
      ancienne.classList.remove('on');
      ancienne.classList.add(sens < 0 ? 'part-arriere' : 'part-avant');
      setTimeout(() => ancienne.remove(), 1000);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => couche.classList.add('on')));
    if (e.mode === '360') {
      chargerPannellum().then(() => {
        if (!visiteEtat || !couche.isConnected) return;
        visiteEtat.viewer = window.pannellum.viewer(couche.querySelector('.ed-visite-pano'), {
          type: 'equirectangular', panorama: e.image, autoLoad: true, showControls: false,
          compass: false, hfov: 100, autoRotate: -2, autoRotateInactivityDelay: 4000, strings: { loadingLabel: 'Chargement…' }
        });
      }).catch(() => { couche.querySelector('.ed-visite-pano').innerHTML = '<p class="ed-visite-erreur">Le panorama n’a pas pu être chargé.</p>'; });
    }
    visiteEtat.i = n;
    document.querySelectorAll('.ed-visite-plan button').forEach((x, k) => x.classList.toggle('on', k === n));
    const actif = document.querySelector('.ed-visite-plan button.on'); if (actif) actif.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    const av = document.querySelector('.ed-visite-fleche.avancer'); if (av) av.textContent = n === et.length - 1 ? 'Recommencer ↺' : 'Avancer ›';
    const prec = document.querySelector('.ed-visite-fleche[data-id="-1"]'); if (prec) prec.disabled = n === 0;
  }
  function fermerVisite() {
    if (visiteEtat && visiteEtat.viewer) { try { visiteEtat.viewer.destroy(); } catch (x) { /* ignore */ } }
    visiteEtat = null;
    const r = document.getElementById('visite-root'); if (r) r.innerHTML = '';
    document.body.style.overflow = '';
  }
  document.addEventListener('keydown', (e) => {
    if (!visiteEtat) return;
    if (e.key === 'Escape') fermerVisite();
    else if (e.key === 'ArrowRight') afficherEtape(visiteEtat.i + 1, 1);
    else if (e.key === 'ArrowLeft') afficherEtape(visiteEtat.i - 1, -1);
  });
  let visiteToucher = null;
  document.addEventListener('touchstart', (e) => { if (visiteEtat && e.target.closest && e.target.closest('.ed-visite-couche') && !e.target.closest('.ed-visite-pano')) visiteToucher = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (visiteToucher == null || !visiteEtat) return;
    const dx = e.changedTouches[0].clientX - visiteToucher; visiteToucher = null;
    if (Math.abs(dx) > 50) afficherEtape(visiteEtat.i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });

  // ---- Navigation en musique (option) ----
  // Proposée une fois, après la découverte de la plateforme. Ambiances =
  // playlists publiques vérifiées (Spotify, YouTube), ou le lien du membre.
  // Le lecteur vit hors du rendu principal : la musique continue quand on
  // change de page.
  const AMBIANCES = [
    { id: 'jazz', nom: 'Jazz', sous: 'Jazz Vibes', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DX0SM0LYsmbMT' } },
    { id: 'piano', nom: 'Piano', sous: 'Peaceful Piano', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DX4sWSpwq3LiO' } },
    { id: 'classique', nom: 'Classique', sous: 'Classical Essentials', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DWWEJlAGA9gs0' } },
    { id: 'lounge', nom: 'Lounge', sous: 'Soft Lounge', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DX82pCGH5USnM' } },
    { id: 'chill', nom: 'Chill', sous: 'Chill Vibes', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DX889U0CL85jj' } },
    { id: 'soul', nom: 'Soul & R&B', sous: 'BUTTER', lien: { source: 'spotify', type: 'playlist', id: '37i9dQZF1DWVzZlRWgqAGH' } },
    { id: 'lofi', nom: 'Lofi', sous: 'Lofi Girl · YouTube', lien: { source: 'youtube', type: 'video', id: 'jfKfPfyJRdk' } }
  ];
  function lienCourant() {
    const m = state.membre && state.membre.musique;
    if (!m || !m.actif) return null;
    if (m.lien) return m.lien;
    const a = AMBIANCES.find((x) => x.id === m.ambiance);
    return a ? a.lien : null;
  }
  function urlLecteur(l) {
    if (l.source === 'spotify') return 'https://open.spotify.com/embed/' + l.type + '/' + encodeURIComponent(l.id) + '?utm_source=generator&theme=0';
    if (l.type === 'playlist') return 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(l.id);
    return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(l.id) + '?autoplay=1';
  }
  function musiqueRacine() {
    let r = document.getElementById('musique-root');
    if (!r) { r = document.createElement('div'); r.id = 'musique-root'; document.body.appendChild(r); }
    return r;
  }
  function choixMusiqueModal() {
    const m = (state.membre && state.membre.musique) || {};
    return '<div class="ed-musique-choix"><span class="ed-kicker">En option</span><h3 class="ed-title" style="font-size:28px;margin:6px 0 4px">Naviguer en musique ?</h3>' +
      '<p class="se-muted" style="margin:0 0 14px">Choisissez une ambiance : elle vous accompagne pendant la visite des biens, sans s’interrompre d’une page à l’autre.</p>' +
      '<div class="ed-musique-grille">' + AMBIANCES.map((a) => '<button type="button" class="ed-musique-ambiance' + (m.actif && m.ambiance === a.id ? ' on' : '') + '" data-act="musique-choisir" data-id="' + a.id + '"><b>' + esc(a.nom) + '</b><span>' + esc(a.sous) + '</span></button>').join('') + '</div>' +
      '<form data-form="musique-lien" class="ed-musique-lien"><label class="se-sub">Ou votre propre playlist (lien Spotify ou YouTube)</label>' +
        '<div class="se-row" style="gap:8px;margin-top:6px"><input class="se-input" name="lien" placeholder="https://open.spotify.com/playlist/…" value="' + esc(m.lien ? (m.lien.source === 'spotify' ? 'https://open.spotify.com/' + m.lien.type + '/' + m.lien.id : 'https://www.youtube.com/watch?v=' + m.lien.id) : '') + '" style="flex:1;min-width:0"/><button class="se-btn" type="submit">Écouter</button></div></form>' +
      '<p class="se-hint" style="margin:12px 0 0">Spotify joue les titres en entier si vous êtes connecté à Spotify dans ce navigateur (sinon des extraits de 30 s). YouTube joue sans compte.</p>' +
      '<div class="se-modal-foot"><button class="se-btn ghost" type="button" data-act="musique-non">' + (m.actif ? 'Couper la musique' : 'Non merci') + '</button></div></div>';
  }
  function rendreMusique() {
    const racine = musiqueRacine();
    const l = state.session ? lienCourant() : null;
    const m = state.membre && state.membre.musique;
    // Invitation discrète, une seule fois, une fois la découverte terminée.
    if (!l) {
      const ob = (state.membre && state.membre.onboarding) || {};
      const proposer = state.session && state.membre && !m && ob.bienvenue && state.__tour == null && !modal && !state.__musiqueIgnoree;
      racine.innerHTML = proposer ? '<div class="ed-musique-invite"><span class="ed-musique-note">♪</span><span><b>Naviguer en musique ?</b><small>Jazz, piano, lounge… ou votre playlist</small></span>' +
        '<button type="button" class="se-btn sm" data-act="musique-ouvrir">Choisir</button><button type="button" class="ed-musique-x" data-act="musique-non" aria-label="Non merci">×</button></div>' : '';
      return;
    }
    const url = urlLecteur(l);
    const existant = racine.querySelector('iframe');
    const replie = !!state.__musiqueReplie;
    const majBouton = () => {
      racine.querySelectorAll('[data-act="musique-replier"]').forEach((b) => { b.setAttribute('aria-expanded', replie ? 'false' : 'true'); b.title = replie ? 'Ouvrir le lecteur' : 'Réduire le lecteur'; });
    };
    if (existant && existant.getAttribute('src') === url) {
      racine.querySelector('.ed-musique').classList.toggle('replie', replie);
      majBouton();
      return;
    }
    const nom = (AMBIANCES.find((a) => m && a.id === m.ambiance) || {}).nom || 'Ma playlist';
    // Réduire garde la musique en route (le lecteur reste chargé, masqué).
    racine.innerHTML = '<div class="ed-musique' + (replie ? ' replie' : '') + (l.source === 'youtube' ? ' youtube' : '') + '">' +
      // La note ♪ (et le titre) ouvrent / réduisent le lecteur.
      '<div class="ed-musique-barre"><button type="button" class="ed-musique-note ed-musique-toggle" data-act="musique-replier" aria-label="Ouvrir ou réduire le lecteur">♪</button>' +
        '<button type="button" class="ed-musique-titre" data-act="musique-replier" aria-label="Ouvrir ou réduire le lecteur">' + esc(nom) + '</button>' +
        '<button type="button" class="ed-musique-btn" data-act="musique-ouvrir">Changer</button></div>' +
      '<iframe src="' + url + '" title="Musique d’ambiance" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe></div>';
    majBouton();
  }
  async function enregistrerMusique(corps) {
    const r = await API.send('PUT', '/api/membre/musique', corps);
    if (state.membre) state.membre.musique = r.musique;
    state.__musiqueReplie = false;
    modal = null;
    render();
  }

  // ---- Journal de bord (page « Mon bien ») ----
  function rdvTxt(r) {
    if (!r || !r.date) return '';
    const d = new Date(r.date + 'T12:00:00');
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + (r.heure ? ' à ' + r.heure.replace(':', ' h ') : '');
  }
  const ETAT_VISITE = { en_attente: ['En attente', 'warn'], confirmee: ['Confirmée', 'open'], refusee: ['Non retenue', 'muted'] };
  const ETAT_OFFRE = { en_attente: ['Transmise au propriétaire', 'warn'], acceptee: ['Acceptée', 'open'], refusee: ['Non retenue', 'muted'], contre: ['Contre-proposition', 'offer'] };
  function journalHtml() {
    const j = state.journal;
    if (!j) return '<div class="ed-panel ed-journal" style="margin-bottom:22px"><span class="ed-kicker">Journal de bord</span><p class="se-hint" style="margin:8px 0 0">Chargement…</p></div>';
    const ligne = (titre, sous, pastille, lien) => '<a class="ed-j-ligne" href="' + (lien || '#') + '"><span class="ed-j-txt"><b>' + esc(titre) + '</b><span>' + sous + '</span></span>' + (pastille || '') + '</a>';
    const pastille = (p) => '<span class="ed-badge ' + p[1] + '">' + p[0] + '</span>';
    const vide = (t) => '<p class="se-hint" style="margin:6px 0 0">' + t + '</p>';
    const visites = (j.visites || []).slice(0, 4).map((v) => {
      const sous = v.etat === 'confirmee' ? 'Rendez-vous ' + esc(rdvTxt(v.rdv)) + ' · adresse envoyée par email' : (v.etat === 'refusee' ? 'Demandée le ' + esc(dateFR(v.cree)) : 'Créneaux proposés : ' + esc((v.creneaux || []).join(' · ') || '—'));
      return ligne(v.titre, sous, pastille(ETAT_VISITE[v.etat] || ETAT_VISITE.en_attente), '#/bien/' + v.bienId);
    }).join('');
    const offres = (j.offres || []).slice(0, 4).map((o) => {
      const st = ETAT_OFFRE[o.statut] || ETAT_OFFRE.en_attente;
      const sous = euro(o.montant) + (o.statut === 'contre' && o.contre ? ' · le propriétaire propose ' + euro(o.contre) : '') + ' · ' + esc(dateFR(o.cree));
      return ligne(o.titre, sous, pastille(st), '#/bien/' + o.bienId);
    }).join('');
    const baisses = (j.baisses || []).slice(0, 4).map((x) => {
      const pctB = x.ancien ? Math.round(((x.ancien - x.nouveau) / x.ancien) * 1000) / 10 : 0;
      return ligne(x.titre, '<s>' + euro(x.ancien) + '</s> → <b>' + euro(x.nouveau) + '</b> · ' + esc(dateFR(x.at)), '<span class="ed-badge open">−' + String(pctB).replace('.', ',') + ' %</span>', '#/bien/' + x.bienId);
    }).join('');
    const mb = j.monBien;
    const agent = (j.agent && j.agent.nom) || 'votre agent';
    const selNouvelle = (state.selections || []).find((x) => !x.ouverteLe);
    return (selNouvelle ? '<a class="ed-panel ed-sel-bandeau" href="#/selection/' + esc(selNouvelle.id) + '" style="display:block;margin-bottom:18px;text-decoration:none;color:inherit"><span class="ed-kicker">Nouveau</span><div style="margin-top:6px;font-size:17px">' + esc(selNouvelle.par || 'Votre agent') + ' a choisi ' + selNouvelle.biens.length + ' bien' + (selNouvelle.biens.length > 1 ? 's' : '') + ' pour vous →</div></a>' : '') +
      '<section class="ed-journal" style="margin-bottom:26px">' +
      '<div class="ed-j-tete"><div><span class="ed-kicker">Journal de bord</span><h2 class="ed-title" style="font-size:26px;margin:4px 0 0">Où en sont vos projets</h2></div>' +
        '<button type="button" class="ed-agent" data-act="chat-ouvrir"><span class="ed-avatar">' + esc(agent.split(' ').map((x) => x.charAt(0)).join('').slice(0, 2).toUpperCase()) + '</span><span><small>Votre agent</small><b>' + esc(agent) + '</b></span><span class="se-btn sm">Écrire' + (j.messagesNonLus ? ' · ' + j.messagesNonLus : '') + '</span></button>' +
      '</div>' +
      '<div class="ed-j-grille">' +
        '<div class="ed-panel"><h3>Mes dernières visites</h3>' + (visites || vide('Aucune visite demandée pour l’instant.')) + '</div>' +
        '<div class="ed-panel"><h3>Mon offre en cours</h3>' + (offres || vide('Aucune offre en cours.')) + '</div>' +
        '<div class="ed-panel"><h3>Baisses de prix</h3>' + (baisses || vide('Aucune baisse de prix sur les biens que vous suivez ou avez visités.')) + '</div>' +
        (mb ? '<div class="ed-panel"><h3>Autour de mon bien</h3><div class="ed-j-chiffres">' +
          '<div><b>' + num(mb.suiveurs) + '</b><span>membre' + (mb.suiveurs > 1 ? 's le suivent' : ' le suit') + '</span></div>' +
          '<div><b>' + num(mb.visitesDemandees) + '</b><span>visite' + (mb.visitesDemandees > 1 ? 's demandées' : ' demandée') + '</span></div>' +
          '<div><b>' + num(mb.visitesConfirmees) + '</b><span>confirmée' + (mb.visitesConfirmees > 1 ? 's' : '') + '</span></div>' +
          '<div><b>' + num(mb.offres) + '</b><span>offre' + (mb.offres > 1 ? 's reçues' : ' reçue') + '</span></div>' +
        '</div>' + blocRapport() + '</div>' : '') +
      '</div>' +
    '</section>';
  }
  async function chargerJournal() {
    try { state.journal = await API.get('/api/mon-journal'); } catch (e) { /* journal indisponible */ }
    try { const r = await API.get('/api/mon-rapport'); state.rapport = r.rapport || null; } catch (e) { state.rapport = null; }
  }

  // ---- Fenêtre de discussion avec l'agent (hors du rendu principal, pour ne
  // jamais perdre la saisie lors d'un rafraîchissement) ----
  function chatRacine() {
    let r = document.getElementById('chat-root');
    if (!r) { r = document.createElement('div'); r.id = 'chat-root'; document.body.appendChild(r); }
    return r;
  }
  function heureMsg(iso) {
    const d = new Date(iso);
    const auj = new Date().toDateString() === d.toDateString();
    return (auj ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' · ') + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  function rendreChat() {
    const racine = chatRacine();
    if (!state.session) { racine.innerHTML = ''; return; }
    const nonLus = (state.journal && state.journal.messagesNonLus) || 0;
    const agent = (state.chat && state.chat.agent && state.chat.agent.nom) || (state.journal && state.journal.agent && state.journal.agent.nom) || 'Votre agent';
    if (!state.__chatOuvert) {
      document.documentElement.classList.remove('ed-chat-ouvert');
      figerPage(false);
      racine.innerHTML = '<button type="button" class="ed-chat-bouton" data-act="chat-ouvrir" aria-label="Écrire à mon agent">' +
        '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg>' +
        '<span>Mon agent</span>' + (nonLus ? '<i>' + nonLus + '</i>' : '') + '</button>';
      return;
    }
    const msgs = (state.chat && state.chat.messages) || [];
    const saisie = racine.querySelector('textarea');
    const brouillon = saisie ? saisie.value : (state.__chatBrouillon || '');
    const avaitFocus = saisie && document.activeElement === saisie;
    racine.innerHTML = '<div class="ed-chat" role="dialog" aria-label="Discussion avec votre agent">' +
      '<div class="ed-chat-tete"><span class="ed-avatar">' + esc(agent.split(' ').map((x) => x.charAt(0)).join('').slice(0, 2).toUpperCase()) + '</span>' +
        '<div><b>' + esc(agent) + '</b><small>Votre agent Seecret · répond en général dans la journée</small></div>' +
        '<button type="button" class="ed-chat-fermer" data-act="chat-fermer" aria-label="Fermer">×</button></div>' +
      '<div class="ed-chat-fil" data-chat-fil>' +
        (msgs.length ? msgs.map((m) => '<div class="ed-msg ' + (m.de === 'membre' ? 'moi' : 'agent') + '">' + esc(m.texte).replace(/\n/g, '<br>') + '<time>' + esc(heureMsg(m.at)) + '</time></div>').join('')
          : '<p class="ed-chat-vide">Posez votre question à ' + esc(agent) + ' : une visite, une offre, votre bien… Vous recevrez sa réponse ici et par email.</p>') +
      '</div>' +
      '<form class="ed-chat-saisie" data-form="chat"><textarea name="texte" rows="1" maxlength="2000" placeholder="Votre message…" aria-label="Votre message"></textarea>' +
        '<button class="se-btn sm" type="submit">Envoyer</button></form>' +
    '</div>';
    const ta = racine.querySelector('textarea');
    ta.value = brouillon;
    if (avaitFocus || state.__chatFocus) { ta.focus(); state.__chatFocus = false; }
    const fil = racine.querySelector('[data-chat-fil]');
    fil.scrollTop = fil.scrollHeight;
    caleChat();
  }
  // Téléphone : quand le clavier s'ouvre, la fenêtre de discussion se cale sur
  // la partie visible de l'écran (au-dessus du clavier) avec les derniers
  // messages juste au-dessus de la saisie, et la page derrière ne bouge plus.
  // Sur iPhone, « overflow: hidden » ne suffit pas : quand le clavier s'ouvre,
  // Safari fait défiler toute la page derrière. On fige donc la page à sa
  // position (position: fixed) tant que la discussion est ouverte, puis on la
  // remet exactement où elle était à la fermeture.
  let chatPageY = null;
  function figerPage(oui) {
    const b = document.body;
    if (oui && chatPageY === null) {
      chatPageY = window.scrollY || 0;
      b.style.position = 'fixed'; b.style.top = -chatPageY + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
    } else if (!oui && chatPageY !== null) {
      const y = chatPageY; chatPageY = null;
      b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = '';
      window.scrollTo(0, y);
    }
  }
  function caleChat() {
    const ouvert = !!state.__chatOuvert && !!document.querySelector('#chat-root .ed-chat');
    document.documentElement.classList.toggle('ed-chat-ouvert', ouvert);
    const tel = window.innerWidth <= 760;
    figerPage(ouvert && tel);
    const boite = document.querySelector('#chat-root .ed-chat');
    if (!boite) return;
    const vv = window.visualViewport;
    if (!vv || !tel) { boite.style.removeProperty('top'); boite.style.removeProperty('height'); return; }
    // La fenêtre occupe exactement la partie visible au-dessus du clavier :
    // en-tête en haut, derniers messages juste au-dessus de la saisie.
    boite.style.top = Math.max(0, vv.offsetTop) + 'px';
    boite.style.height = Math.round(vv.height) + 'px';
    const fil = boite.querySelector('[data-chat-fil]');
    if (fil) fil.scrollTop = fil.scrollHeight;
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', caleChat);
    window.visualViewport.addEventListener('scroll', caleChat);
  }
  // Sur iPhone, glisser le doigt sur la discussion faisait bouger tout l'écran
  // (Safari déplace la zone visible au-dessus du clavier). Discussion ouverte,
  // seul le fil des messages défile, et seulement s'il a de quoi défiler.
  let chatToucheY = 0;
  document.addEventListener('touchstart', (e) => { if (e.touches[0]) chatToucheY = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!state.__chatOuvert || window.innerWidth > 760 || !e.touches[0]) return;
    if (!document.querySelector('#chat-root .ed-chat')) return;
    const fil = e.target.closest && e.target.closest('#chat-root [data-chat-fil]');
    const dy = e.touches[0].clientY - chatToucheY;
    const bloque = !fil || fil.scrollHeight <= fil.clientHeight + 1 ||
      (dy > 0 && fil.scrollTop <= 0) || (dy < 0 && fil.scrollTop + fil.clientHeight >= fil.scrollHeight - 1);
    if (bloque && e.cancelable) e.preventDefault();
  }, { passive: false });
  // Le clavier d'iPhone s'ouvre en glissant : on recale pendant l'animation.
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest || !e.target.closest('#chat-root .ed-chat')) return;
    [0, 144, 377, 610].forEach((t) => setTimeout(caleChat, t));
  });
  document.addEventListener('focusout', (e) => {
    if (!e.target.closest || !e.target.closest('#chat-root .ed-chat')) return;
    [144, 377].forEach((t) => setTimeout(caleChat, t));
  });
  async function chargerChat() {
    try {
      state.chat = await API.get('/api/mes-messages');
      if (state.journal) state.journal.messagesNonLus = 0;
    } catch (e) { /* ignore */ }
    rendreChat();
  }
  // Rafraîchissement : toutes les 15 s fenêtre ouverte, sinon toutes les 60 s
  // pour le compteur de messages non lus.
  let chatMinuteur = null;
  function planifierChat() {
    clearTimeout(chatMinuteur);
    if (!state.session) return;
    chatMinuteur = setTimeout(async () => {
      if (document.visibilityState === 'visible') {
        if (state.__chatOuvert) await chargerChat();
        else {
          const avant = state.journal && state.journal.messagesNonLus;
          await chargerJournal();
          if ((state.journal && state.journal.messagesNonLus) !== avant) rendreChat();
        }
      }
      planifierChat();
    }, state.__chatOuvert ? 15000 : 60000);
  }

  function edViewMonBien() {
    const b = state.monBien;
    if (!b) {
      return edHead('Mon bien', 'Votre espace', '') + journalHtml() +
        '<div class="ed-panel"><p class="se-muted">Aucun bien à vendre n’est enregistré à votre nom. Vous envisagez de vendre ? Écrivez à votre agent depuis vos messages : il préparera votre fiche avec vous.</p></div>';
    }
    const photos = b.photos || [];
    const photosVerrouillees = b.validation === 'valide';
    const demande = b.statutDemande;
    const libelleDemande = 'passage en visite ouverte';
    const champ = (label, name, value, opt) => {
      const o = opt || {};
      return '<div class="se-field ' + (o.full ? 'full' : '') + '"><label>' + label + '</label>' +
        (o.options
          ? '<select class="se-select" name="' + name + '">' + o.options.map((x) => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(value) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>'
          : '<input class="se-input" name="' + name + '" type="' + (o.type || 'text') + '" value="' + esc(value == null ? '' : value) + '"/>') +
      '</div>';
    };

    // ---- Statut : le bloc le plus important, tout en haut ----
    const st = b.statut;
    const enLigne = st === 'avant-premiere' || st === 'ouvert';
    const quand = b.demandeAt ? ' le ' + esc(dateFR(b.demandeAt)) : '';
    // Statut en une ligne : où en est le bien, et l'action possible.
    let statutHtml;
    if (enLigne) {
      const nom = st === 'ouvert' ? 'Visites ouvertes' : 'Avant-première';
      statutHtml = '<div class="mb-ligne-statut"><span class="mb-pastille' + (st === 'ouvert' ? ' ouvert' : '') + '">' + nom + '</span>' +
        (demande
          ? '<span class="mb-attente-txt">Demande ' + (demande === 'ouvert' ? 'd’ouverture des visites' : 'de retour en avant-première') + ' envoyée' + quand + ', en attente de votre agent</span><button type="button" class="mb-lien" data-act="visibilite-annuler">Annuler</button>'
          : st === 'avant-premiere'
            ? '<button type="button" class="se-btn sm" data-act="visibilite" data-id="ouvert">Demander l’ouverture des visites</button>'
            : '<button type="button" class="mb-lien" data-act="visibilite" data-id="avant-premiere">Revenir en avant-première</button>') +
      '</div>';
    } else if (st === 'brouillon' || st === 'mandat') {
      const manque = Math.max(0, 3 - photos.length);
      statutHtml = '<div class="mb-etat"><b>Fiche en préparation</b><span>Complétez-la puis demandez sa mise en ligne : votre agent la vérifie avant qu’elle soit visible des membres.</span></div>' +
        (manque ? '<p class="se-hint" style="margin:0">Ajoutez encore ' + manque + ' photo' + (manque > 1 ? 's' : '') + ' pour demander la mise en ligne (3 minimum).</p>'
          : '<button class="se-btn block" type="button" data-act="mon-bien-publier">Demander la mise en ligne</button>');
    } else if (st === 'a_valider') {
      statutHtml = '<div class="mb-etat"><b>Vérification en cours</b><span>Votre agent vérifie votre fiche. Dès qu’il la valide, votre bien passe en avant-première.</span></div>';
    } else {
      statutHtml = '<div class="mb-etat"><b>' + (st === 'vendu' ? 'Vendu' : 'Suivi par votre agent') + '</b><span>Le suivi de ce statut se fait désormais avec votre agent.</span></div>';
    }

    // ---- Les chiffres de mon bien, en un seul petit tableau ----
    const mb = (state.journal && state.journal.monBien) || {};
    const n = (x) => Number(x) || 0;
    const R = state.rapport;
    let lecture = 'Les chiffres se mettent à jour à chaque nouvelle activité.';
    if (n(mb.offres)) lecture = n(mb.offres) > 1 ? n(mb.offres) + ' offres reçues : votre agent revient vers vous pour en parler.' : 'Une offre reçue : votre agent revient vers vous pour en parler.';
    else if (n(mb.visitesDemandees)) lecture = 'Des membres veulent visiter : votre agent organise les créneaux avec vous.';
    else if (st === 'avant-premiere' && n(mb.suiveurs) >= 3 && !demande) lecture = n(mb.suiveurs) + ' membres suivent votre bien : c’est un bon moment pour ouvrir les visites.';
    else if (st === 'ouvert' && b.ouvertLe && (Date.now() - new Date(b.ouvertLe).getTime()) > 21 * 864e5) lecture = 'Peu de demandes depuis l’ouverture : parlez du prix ou des photos avec votre agent.';
    const chiffre = (v, l) => '<div><b>' + num(n(v)) + '</b><span>' + l + '</span></div>';
    const chiffresHtml = '<section class="ed-panel mb-chiffres"><span class="ed-kicker">Mon bien en chiffres</span>' +
      '<div class="mb-tableau">' + chiffre(mb.suiveurs, 'le suivent') + chiffre(mb.visitesDemandees, 'visites demandées') + chiffre(mb.visitesConfirmees, 'visites confirmées') + chiffre(mb.offres, 'offres reçues') +
        (R && R.donnees && R.donnees.total ? chiffre(R.donnees.total.proposes, 'acquéreurs l’ont reçu') : '') + '</div>' +
      '<p class="mb-lecture">' + esc(lecture) + '</p>' +
      (R && R.texte && R.texte.resume ? '<p class="se-hint" style="margin:0">' + esc(R.texte.resume) + '</p>' : '') +
    '</section>';

    // ---- Les infos du bien, comme dans le CRM ----
    const info = (l, v) => v ? '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>' : '';
    const cpVille = [b.codePostal, b.ville].filter(Boolean).join(' ');
    const adresse = b.adresse && cpVille && b.adresse.indexOf(b.codePostal || b.ville) > -1 ? b.adresse : [b.adresse, cpVille].filter(Boolean).join(', ');
    const infosHtml = '<dl class="mb-infos">' +
      info('Type', esc(b.type || '')) + info('Surface', b.surface ? num(b.surface) + ' m²' : '') + info('Pièces', b.pieces ? String(b.pieces) : '') +
      info('Chambres', b.chambres ? String(b.chambres) : '') + info('Étage', b.etage !== '' && b.etage != null ? etageTxt(b.etage) : '') +
      info('Adresse', esc(adresse)) + '</dl>';

    const photosHtml = photosVerrouillees
      ? '<div class="se-row" style="gap:8px;flex-wrap:wrap">' +
          photos.map((p) => '<div style="width:89px;height:55px;border-radius:8px;overflow:hidden;border:1px solid var(--color-stroke)"><img src="' + esc(p) + '" alt="" style="width:100%;height:100%;object-fit:cover"/></div>').join('') +
        '</div><p class="se-hint" style="margin:8px 0 0">Vos photos ont été validées par votre agent. Pour en ajouter, en retirer ou changer la photo principale, écrivez-lui.</p>'
      : '<div class="se-row" style="gap:8px;flex-wrap:wrap" data-tri-photos="mon-bien">' +
          photos.map((p, i) => '<div style="position:relative" data-tri-index="' + i + '">' +
            '<button type="button" data-act="photo-principale" data-url="' + esc(p) + '" title="Définir comme principale" style="padding:0;border:' + (i === 0 ? '2px solid var(--color-ink)' : '1px solid var(--color-stroke)') + ';border-radius:8px;overflow:hidden;background:none;cursor:pointer;width:89px;height:55px">' +
              '<img src="' + esc(p) + '" alt="" draggable="false" style="width:100%;height:100%;object-fit:cover"/>' +
            '</button>' +
            '<button type="button" data-tri-fixe data-act="photo-suppr" data-url="' + esc(p) + '" title="Supprimer" style="position:absolute;top:-7px;right:-7px;width:21px;height:21px;border-radius:50%;border:1px solid var(--color-stroke);background:var(--color-surface);color:var(--color-graphite);font-size:13px;line-height:1;cursor:pointer;padding:0">×</button>' +
          '</div>').join('') +
          '<label class="se-btn ghost sm" style="margin:0;cursor:pointer">' + ICONS.plus + ' Ajouter des photos<input type="file" accept="image/*" multiple hidden data-photos/></label>' +
        '</div><p class="se-hint" style="margin:8px 0 0">Minimum 3 photos. Faites glisser une photo pour la déplacer (appui long sur téléphone) ; la première est la photo principale.</p>';

    // Fiche : soit les infos (lecture), soit le formulaire de demande de
    // modification, au même endroit (on modifie là où on lit).
    const edition = !!state.__mbEdition;
    const ficheHtml = edition
      ? '<form class="ed-panel mb-fiche" data-form="mon-bien">' +
          '<div class="mb-fiche-tete"><span class="ed-kicker">Demander une modification</span><button type="button" class="mb-lien" data-act="mb-modifier-fermer">Annuler</button></div>' +
          '<p class="se-hint" style="margin:0">Changez ce qui doit l’être : votre agent valide avant que ce soit visible des membres.</p>' +
          '<div class="se-form-grid">' +
            '<div class="se-field full"><label>Titre de l’annonce</label><input class="se-input" name="titre" value="' + esc(b.titre || '') + '"/></div>' +
            '<div class="se-field"><label>Prix net vendeur (€)</label><input class="se-input" name="prix" type="number" value="' + esc(b.prix || '') + '"/></div>' +
            '<div class="se-field"><label>Surface (m²)</label><input class="se-input" name="surface" type="number" value="' + esc(b.surface || '') + '"/></div>' +
            '<div class="se-field"><label>Pièces</label><input class="se-input" name="pieces" type="number" value="' + esc(b.pieces || '') + '"/></div>' +
            '<div class="se-field"><label>Chambres</label><input class="se-input" name="chambres" type="number" value="' + esc(b.chambres || '') + '"/></div>' +
            '<div class="se-field"><label>Étage</label><input class="se-input" name="etage" value="' + esc(b.etage == null ? '' : b.etage) + '"/></div>' +
            '<div class="se-field full"><label>Adresse</label><input class="se-input" name="adresse" value="' + esc(adresse) + '"/></div>' +
            '<div class="se-field full"><label>Description</label><textarea class="se-textarea" name="description" style="min-height:89px">' + esc(b.description || '') + '</textarea></div>' +
            '<div class="se-field full"><label>Ce que vous aimez le plus dans votre bien</label><textarea class="se-textarea" name="coupDeCoeur" maxlength="280" style="min-height:55px" placeholder="La lumière du matin dans le salon, le calme de la cour…">' + esc(b.coupDeCoeur || '') + '</textarea></div>' +
          '</div>' +
          '<button class="se-btn block" type="submit">Envoyer la demande à mon agent</button>' +
        '</form>'
      : '<section class="ed-panel mb-fiche">' +
          '<div class="mb-fiche-tete"><span class="ed-kicker">L’appartement</span></div>' +
          infosHtml + ligneHaiProprio(b) +
          '<div class="mb-actions">' +
            '<button type="button" class="se-btn" data-act="mb-modifier">Demander une modification</button>' +
            '<button type="button" class="se-btn ghost" data-act="chat-ouvrir">Parler à mon agent</button>' +
            (enLigne ? '<a class="mb-lien" href="#/bien/' + esc(b.id) + '">Voir ma fiche comme les membres →</a>' : '') +
          '</div>' +
        '</section>';

    const vignettes = photos.slice(1, 4);
    return '<div class="mb-page">' +
        '<header class="mb-tete"><span class="ed-kicker">Mon bien</span><h1 class="mb-titre">' + esc(b.titre || 'Mon bien') + '</h1>' +
          '<div class="mb-prix"><b>' + (b.prix ? euro(b.prix) : '—') + '</b><span>net vendeur</span></div>' + statutHtml + '</header>' +
        '<div class="ed-gallery"><div class="ed-gallery-main ed-card-photo" data-slides="' + photos.length + '" data-galerie>' +
          (photos.length ? photos.map((src, i) => cadre(src, 'ed-slide' + (i === 0 ? ' on' : ''))).join('') : '<div style="display:grid;place-items:center;height:100%;color:var(--color-taupe);font-size:13px">Aucune photo pour l’instant</div>') +
          (photos.length > 1 ? '<span class="ed-slide-compte">1 / ' + photos.length + '</span>' : '') +
        '</div></div>' +
        '<section class="mb-photos"><span class="ed-kicker">Mes photos</span><div class="mb-vignettes">' +
          vignettes.map((src, i) => '<button type="button" data-act="mb-photo" data-id="' + (i + 1) + '"><img src="' + esc(src) + '" alt=""/></button>').join('') +
          (photos.length > 4 ? '<span class="mb-plus">+' + (photos.length - 4) + '</span>' : '') +
        '</div><details class="mb-plier"><summary>Gérer mes photos</summary>' + photosHtml + '</details></section>' +
        ficheHtml +
        chiffresHtml +
      '</div>';
  }

  // Sélection privée préparée par l'agent : son mot, puis les biens choisis.
  function edViewSelection(r) {
    const liste = state.selections || [];
    const sel = (r && r.param ? liste.find((x) => x.id === r.param) : null) || liste[0];
    if (!sel) return edHead('Sélection privée', 'Votre agent', '') + '<div class="ed-panel"><p class="se-muted">Votre agent ne vous a pas encore envoyé de sélection. Elle apparaîtra ici dès qu’il aura repéré des biens pour vous.</p></div>';
    if (!sel.ouverteLe && !sel.__vu) {
      sel.__vu = true;
      API.send('POST', '/api/mes-selections/' + encodeURIComponent(sel.id) + '/vue').then((x) => { sel.ouverteLe = x.ouverteLe; }).catch(() => {});
    }
    const autres = liste.filter((x) => x.id !== sel.id);
    return edHead('Sélection privée', 'Choisie pour vous par ' + esc(sel.par || 'votre agent'), dateFR(sel.cree) + ' · ' + sel.biens.length + ' bien' + (sel.biens.length > 1 ? 's' : '')) +
      (sel.message ? '<div class="ed-panel" style="margin-bottom:18px"><p style="margin:0;white-space:pre-line">' + esc(sel.message) + '</p></div>' : '') +
      (sel.biens.length ? '<div class="ed-grid">' + sel.biens.map((b) => edCard(b)).join('') + '</div>' : '<div class="ed-panel"><p class="se-muted">Les biens de cette sélection ne sont plus disponibles.</p></div>') +
      (autres.length ? '<div class="ed-panel" style="margin-top:18px"><span class="ed-kicker">Sélections précédentes</span>' + autres.slice(0, 6).map((x) => '<p style="margin:8px 0 0"><a href="#/selection/' + esc(x.id) + '">' + dateFR(x.cree) + ' · ' + x.biens.length + ' bien' + (x.biens.length > 1 ? 's' : '') + '</a></p>').join('') + '</div>' : '');
  }
  function edViewRecherche() {
    const rec = state.recherche || {};
    const chip = (name, value, label, checked, type) =>
      '<label class="se-chip" style="cursor:pointer"><input type="' + (type || 'radio') + '" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + ' style="margin-right:6px"/>' + esc(label) + '</label>';
    const ANNX = ['Balcon', 'Terrasse', 'Jardin', 'Parking', 'Cave', 'Ascenseur'];
    const ETATS = ['', 'À rénover', 'Bon état', 'Rénové'].concat(rec.etat && ['À rénover', 'Bon état', 'Rénové'].indexOf(rec.etat) === -1 ? [rec.etat] : []);
    const DPE = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

    return edHead('Ma recherche', 'Vos critères', 'Modifiez librement vos critères : ils sont mis à jour immédiatement.') +
      '<form class="ed-panel" data-form="mon-recherche">' +
        '<h3>Budget & surface</h3>' +
        '<div class="se-form-grid" style="margin-top:12px">' +
          '<div class="se-field"><label>Budget max, honoraires inclus (€)</label><input class="se-input" name="prixMax" type="number" value="' + esc(rec.prixMax || '') + '"/></div>' +
          '<div class="se-field"><label>Pièces minimum</label><input class="se-input" name="piecesMin" type="number" value="' + esc(rec.piecesMin || '') + '"/></div>' +
          '<div class="se-field"><label>Surface min (m²)</label><input class="se-input" name="surfaceMin" type="number" value="' + esc(rec.surfaceMin || '') + '"/></div>' +
          '<div class="se-field"><label>Surface max (m²)</label><input class="se-input" name="surfaceMax" type="number" value="' + esc(rec.surfaceMax || '') + '"/></div>' +
        '</div>' +
        '<h3 style="margin-top:20px">Type de bien</h3>' +
        '<div class="se-chips" style="margin-top:10px">' +
          TYPES.map((t) => chip('type', t, t, (rec.types && rec.types.length ? rec.types : [rec.type]).indexOf(t) > -1, 'checkbox')).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">Étage</h3>' +
        '<div class="se-form-grid" style="margin-top:10px">' +
          '<div class="se-field"><label>Étage min</label><input class="se-input" name="etageMin" type="number" value="' + esc(rec.etageMin || '') + '"/></div>' +
          '<div class="se-field"><label>Étage max</label><input class="se-input" name="etageMax" type="number" value="' + esc(rec.etageMax || '') + '"/></div>' +
        '</div>' +
        '<h3 style="margin-top:20px">État du bien</h3>' +
        '<div class="se-chips" style="margin-top:10px">' +
          ETATS.map((e) => chip('etat', e, e || 'Indifférent', (rec.etat || '') === e)).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">DPE</h3>' +
        '<div class="se-chips" style="margin-top:10px">' +
          DPE.map((d) => chip('dpe', d, d, rec.dpe === d)).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">Les plus</h3><p class="se-hint" style="margin:4px 0 0">Ce qui ferait la différence, sans être obligatoire.</p>' +
        '<div class="se-chips" style="margin-top:10px">' +
          (state.criteresPlus || ANNX).map((a) => chip('plus', a, a, ((rec.plus && rec.plus.length ? rec.plus : rec.annexes) || []).indexOf(a) > -1, 'checkbox')).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">Rédhibitoire</h3><p class="se-hint" style="margin:4px 0 0">Ce que vous ne voulez pas : ces biens ne vous seront pas proposés.</p>' +
        '<div class="se-chips" style="margin-top:10px">' +
          (state.criteresRedhib || []).map((a) => chip('redhib', a, a, (rec.redhibitoires || []).indexOf(a) > -1, 'checkbox')).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">Secteurs</h3>' +
        '<div class="se-chips" style="margin-top:10px">' +
          QUARTIERS.map((q) => chip('quartier', q.id, q.label, (rec.quartiers || []).indexOf(q.id) > -1, 'checkbox')).join('') +
        '</div>' +
        '<h3 style="margin-top:20px">Financement</h3>' +
        '<div class="se-chips" style="margin-top:10px">' +
          chip('bienAVendre', 'oui', 'J\'ai un bien à vendre pour financer ma recherche', rec.bienAVendre, 'checkbox') +
        '</div>' +
        '<div class="se-form-grid" style="margin-top:10px">' +
          '<div class="se-field"><label>Prix de vente estimé (€)</label><input class="se-input" name="prixVenteEstime" type="number" value="' + esc(rec.prixVenteEstime || '') + '"/></div>' +
        '</div>' +
        '<div class="se-note" style="margin-top:20px" data-compteur-membre>' + compteurMembreTexte(rec) + '</div>' +
        '<button class="se-btn block" type="submit" style="margin-top:14px">Mettre à jour ma recherche</button>' +
      '</form>';
  }
  // Compteur en direct : combien de biens du club correspondent aux critères
  // en cours de saisie (sans les révéler ici).
  function correspondMembre(b, c) {
    const etage = typeof b.etage === 'number' ? b.etage : (b.etage !== '' && b.etage != null && !isNaN(Number(b.etage)) ? Number(b.etage) : null);
    if (c.prixMax && b.prix > c.prixMax * 1.05) return false;
    if (c.surfaceMin && b.surface < c.surfaceMin * 0.9) return false;
    if (c.surfaceMax && b.surface > c.surfaceMax * 1.1) return false;
    if (c.piecesMin && (b.pieces || 0) < c.piecesMin) return false;
    const typesC = (c.types && c.types.length) ? c.types : (c.type ? [c.type] : []);
    if (typesC.length && b.type && typesC.indexOf(b.type) === -1) return false;
    if (c.quartiers && c.quartiers.length && b.quartier && c.quartiers.indexOf(b.quartier) === -1) return false;
    if (etage != null && ((c.etageMin && etage < c.etageMin) || (c.etageMax && etage > c.etageMax))) return false;
    if (c.dpe && b.dpe && 'ABCDEFG'.indexOf(b.dpe) > 'ABCDEFG'.indexOf(c.dpe)) return false;
    const t = String([].concat(b.atouts || [], b.annexes || [], [b.exterieur || '', b.etat || '', b.description || '']).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const r = c.redhibitoires || [];
    if (r.indexOf('Rez-de-chaussée') > -1 && etage === 0) return false;
    if (r.indexOf('DPE F ou G') > -1 && (b.dpe === 'F' || b.dpe === 'G')) return false;
    if (r.indexOf('Travaux importants') > -1 && (b.etat === 'À rénover' || /a renover|travaux importants/.test(t))) return false;
    if (r.indexOf('Sans ascenseur (3e et plus)') > -1 && etage != null && etage >= 3 && b.ascenseur === false && !/ascenseur/.test(t)) return false;
    if (r.indexOf('Sans extérieur') > -1 && !/balcon|terrasse|jardin|loggia/.test(t) && (b.exterieur === '' || b.exterieur === 'Aucun')) return false;
    if (r.indexOf('Vis-à-vis') > -1 && /vis-a-vis|vis a vis/.test(t) && !/sans vis/.test(t)) return false;
    if (r.indexOf('Rue bruyante') > -1 && /bruyant/.test(t)) return false;
    return true;
  }
  function compteurMembreTexte(c) {
    const biens = (state.biens || []).filter((b) => !b.mien);
    const n = biens.filter((b) => correspondMembre(b, c)).length;
    return n ? '<b>' + n + '</b> bien' + (n > 1 ? 's' : '') + ' du club ' + (n > 1 ? 'correspondent' : 'correspond') + ' à ces critères en ce moment. Votre agent vous les présentera.'
      : 'Aucun bien du club ne correspond à ces critères en ce moment. Nous vous préviendrons dès qu’un bien entrera.';
  }
  function criteresMembreFormulaire(form) {
    const d = new FormData(form); const checked = (n) => Array.prototype.slice.call(form.querySelectorAll('input[name="' + n + '"]:checked')).map((x) => x.value);
    return { prixMax: Number(d.get('prixMax')) || 0, piecesMin: Number(d.get('piecesMin')) || 0, surfaceMin: Number(d.get('surfaceMin')) || 0, surfaceMax: Number(d.get('surfaceMax')) || 0, types: checked('type'), quartiers: checked('quartier'), etageMin: Number(d.get('etageMin')) || 0, etageMax: Number(d.get('etageMax')) || 0, dpe: String(d.get('dpe') || ''), redhibitoires: checked('redhib') };
  }

  function modifModal() {
    return '<h3>Demander une modification</h3><p class="se-muted">Votre demande part à votre agent Seecret, qui validera la modification.</p>' +
      '<form data-form="modification">' +
        '<div class="se-field"><label>Ce que vous voulez modifier</label>' +
        '<select class="se-select" name="type"><option>Prix</option><option>Description</option><option>Photos</option><option>Statut (visite possible)</option><option>Autre</option></select></div>' +
        '<div class="se-field" style="margin-top:12px"><label>Nouveau prix net vendeur (€) — si changement de prix</label><input class="se-input" name="prix" type="number" min="0" placeholder="Optionnel"/></div>' +
        '<div class="se-field" style="margin-top:12px"><label>Détail</label><textarea class="se-textarea" name="message" style="min-height:90px" placeholder="Décrivez la modification souhaitée…"></textarea></div>' +
        '<div class="se-modal-foot"><button class="se-btn ghost" type="button" data-act="modal-close">Annuler</button><button class="se-btn" type="submit">Envoyer à mon agent</button></div>' +
      '</form>';
  }


  function render() {
    const r = parseRoute();
    $$('.se-modal-back').forEach((m) => m.remove());

    if (!state.session) {
      app().innerHTML = viewAuth(r);
      closeModalIfNeeded();
      return;
    }

    const views = {
      accueil: edViewAccueil,
      'mon-bien': edViewMonBien,
      'recherche': edViewRecherche,
      selection: edViewSelection,
      catalogue: edViewCatalogue,
      favoris: edViewFavoris,
      gazette: edViewGazette,
      videos: edViewVideos,
      bien: edViewBien,
      visites: viewVisites,
      offres: viewOffres,
      messages: edViewMonBien,
      profil: viewProfil,
      outils: viewOutils,
      agence: viewAgence
    };

    if (r.name === 'messages' && !state.__chatOuvert) { state.__chatOuvert = true; state.__chatFocus = true; chargerChat(); planifierChat(); }
    // Journal rafraîchi à chaque arrivée sur « Mon bien » (une seule fois par visite).
    if ((r.name === 'mon-bien' || r.name === 'messages') && r.name !== lastRoute && !state.__journalDemande) {
      state.__journalDemande = true;
      chargerJournal().then(() => { state.__journalDemande = false; if (['mon-bien', 'messages'].indexOf(parseRoute().name) > -1) render(); });
    }
    const view = views[r.name] || edViewAccueil;
    // Même page : on garde la position et la hauteur pendant que les photos se
    // rechargent, sinon l'écran saute (clic sur « Suivre ce bien », etc.).
    const memePage = r.name === lastRoute;
    const yAvant = window.scrollY; const racine = app();
    if (memePage) racine.style.minHeight = racine.offsetHeight + 'px';
    racine.innerHTML = edShell(r, view(r));
    if (memePage) {
      if (Math.abs(window.scrollY - yAvant) > 1) window.scrollTo(0, yAvant);
      clearTimeout(render.__minuteur);
      render.__minuteur = setTimeout(() => { racine.style.minHeight = ''; }, 1500);
    } else racine.style.minHeight = '';

    if (modal) {
      const back = document.createElement('div');
      back.className = 'se-modal-back';
      back.setAttribute('data-act', 'modal-close');
      back.innerHTML = '<div class="se-modal" data-stop="1">' + modal + '</div>';
      document.body.appendChild(back);
    }

    const cleVue = r.name + '/' + (r.param || '');
    if (r.name === 'gazette' && cleVue !== state.__derniereVue) window.scrollTo({ top: 0 });
    state.__derniereVue = cleVue;
    if (r.name !== lastRoute) {
      // L'ancien lien « Catalogue » mène à l'accueil, directement sur les filtres.
      const ancre = r.name === 'catalogue' ? document.getElementById('catalogue') : null;
      if (ancre) ancre.scrollIntoView();
      else window.scrollTo({ top: 0 });
      lastRoute = r.name;
    }
    $$('img[data-cadre]').forEach((img) => { if (img.complete) ajusterCadre(img); });
    if (r.name === 'videos') activerFeedVideos();
    document.body.classList.toggle('ed-sur-videos', r.name === 'videos' && !!(state.videosFeed && state.videosFeed.length));
    rendreChat();
    rendreMusique();
    afficherTour();
  }

  function closeModalIfNeeded() {
    $$('.se-modal-back').forEach((m) => m.remove());
    modal = null;
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    return { name: parts[0] || 'accueil', param: parts[1] || null };
  }

  function navLink(route, active, icon, label, badge) {
    return '<a href="#/' + route + '" class="' + (active === route ? 'active' : '') + '">' +
      ICONS[icon] + '<span>' + label + '</span>' +
      (badge ? '<span class="se-count">' + badge + '</span>' : '') + '</a>';
  }

  function shell(r, content) {
    const p = state.profil;
    const initiales = ((p.prenom || 'C').charAt(0) + (p.nom || '').charAt(0)).toUpperCase();
    const mien = maFiche();

    return '' +
      '<div class="se-app">' +
        '<aside class="se-side">' +
          '<a class="se-brand" href="#/accueil"><span class="se-logo">S</span><span><b>Seecret</b><small>Espace membre</small></span></a>' +
          '<nav class="se-nav">' +
            navLink('accueil', r.name, 'home', 'Accueil') +
            navLink('mon-bien', r.name, 'building', 'Mon bien', mien ? '' : '') +
            navLink('catalogue', r.name, 'grid', 'Catalogue') +
            navLink('visites', r.name, 'calendar', 'Visites', visitesEnAttente() || '') +
            navLink('offres', r.name, 'tag', 'Offres', offresRecues() || '') +
            navLink('messages', r.name, 'chat', 'Messages') +
            '<a href="#" class="se-more" data-act="more">' + ICONS.grid + '<span>Plus</span></a>' +
          '</nav>' +
          '<div class="se-nav-label">Coulisses</div>' +
          '<nav class="se-nav se-nav-more">' +
            navLink('agence', r.name, 'users', 'Pipeline agence') +
            navLink('outils', r.name, 'tools', 'Outils') +
            navLink('profil', r.name, 'user', 'Mon profil') +
          '</nav>' +
          '<div class="se-side-foot">' +
            '<a class="se-userchip" href="#/profil">' +
              '<span class="se-avatar">' + esc(initiales) + '</span>' +
              '<span><b>' + esc((p.prenom + ' ' + p.nom).trim() || 'Mon compte') + '</b>' +
              '<span>' + (mien ? 'Membre · bien publié' : 'Membre du club') + '</span></span>' +
            '</a>' +
          '</div>' +
        '</aside>' +
        '<div class="se-main">' +
          '<div class="se-topbar">' +
            '<span class="se-crumb">Seecret</span><h2>' + esc(pageTitle(r)) + '</h2>' +
            '<span class="se-spacer"></span>' +
            '<a class="se-btn ghost sm" href="crm.html">CRM agence</a>' + '<a class="se-btn ghost sm" href="index.html">Voir le site</a>' +
          '</div>' +
          '<div class="se-view">' + content + '</div>' +
        '</div>' +
      '</div>';
  }

  function pageTitle(r) {
    const map = {
      accueil: 'Accueil', 'mon-bien': 'Mon bien', catalogue: 'Catalogue', bien: 'Fiche du bien',
      visites: 'Visites', offres: 'Offres', messages: 'Messages', profil: 'Mon profil',
      outils: 'Outils', agence: 'Pipeline agence'
    };
    return map[r.name] || 'Espace membre';
  }

  function viewHead(kicker, title, text, actions) {
    return '<div class="se-view-head"><div><p class="kicker" style="margin:0;color:var(--color-taupe)">' + esc(kicker) + '</p>' +
      '<h1>' + title + '</h1>' + (text ? '<p>' + text + '</p>' : '') + '</div>' +
      (actions ? '<div class="se-actions">' + actions + '</div>' : '') + '</div>';
  }

  function badge(statut) {
    const s = STATUTS[statut] || STATUTS.brouillon;
    return '<span class="se-badge ' + s.cls + '">' + s.label + '</span>';
  }

  function photoOf(b, i) {
    const p = b.photos && b.photos.length ? b.photos[(i || 0) % b.photos.length] : null;
    if (!p) return '';
    return /^(data:|https?:|\/)/.test(p) ? p : 'assets/img/' + p;
  }

  function bienCard(b) {
    return '<a class="se-card se-bien" href="#/bien/' + b.id + '">' +
      '<div class="se-bien-photo">' +
        (photoOf(b) ? '<img src="' + photoOf(b) + '" alt="" loading="lazy"/>' : '') +
        badge(b.statut) +
      '</div>' +
      '<div class="se-bien-body">' +
        '<span class="se-sub">' + esc(b.type) + ' · ' + esc(b.label) + '</span>' +
        '<h3>' + esc(b.titre) + '</h3>' +
        '<span class="se-price">' + euro(b.prix) + '</span>' +
        '<div class="se-bien-foot">' + num(b.surface) + ' m² · ' + b.pieces + ' pièces · ' + b.chambres + ' ch.</div>' +
      '</div>' +
    '</a>';
  }

  /* ================================ vues ================================ */

  /* ------------------------------ connexion ------------------------------ */

  function viewAuth() {
    // Le token ?token= est traité en amont (connexion auto dans demarrer).
    return authLogin();
  }

  function authBrand() {
    return '<a class="kicker" href="index.html" style="text-decoration:none;color:var(--color-taupe)">Seecret</a>';
  }

  // Connexion en deux temps : d'abord l'email, puis (une fois l'email envoyé)
  // le code reçu. Jamais de champ code avant l'envoi.
  function authLogin() {
    const envoye = !!state.__codeEnvoye && !!state.__pendingEmail;
    const erreur = state.__authErreur ? '<p class="se-hint" style="margin-top:12px;color:var(--color-alert)">' + esc(state.__authErreur) + '</p>' : '';
    const st = state.__statutEmail;
    const mailB = '<b style="color:var(--color-ink,#141210);font-weight:600">' + esc(state.__pendingEmail || '') + '</b>';
    const changer = '<button class="se-btn ghost block" type="button" data-act="auth-changer" style="margin-top:10px">Utiliser un autre email</button>';
    if (!envoye && state.__pendingEmail && st === 'inconnu') {
      return '<div class="se-auth"><div class="se-auth-card">' + authBrand() +
        '<h1>Vous n’êtes pas encore membre</h1>' +
        '<p class="se-muted">Aucun compte Seecret n’est associé à ' + mailB + '. L’accès se fait sur adhésion : gratuite, sans engagement, étudiée sous 48 h.</p>' +
        '<button class="se-btn block" type="button" data-act="auth-adhesion" style="margin-top:16px">Demander mon adhésion</button>' + changer +
        '</div></div>';
    }
    if (!envoye && state.__pendingEmail && st === 'en_attente') {
      return '<div class="se-auth"><div class="se-auth-card">' + authBrand() +
        '<h1>Votre candidature est à l’étude</h1>' +
        '<p class="se-muted">Nous avons bien reçu la candidature de ' + mailB + '. Dès qu’elle est validée, vous recevez un email pour entrer dans Seecret.</p>' + changer +
        '</div></div>';
    }
    if (!envoye && state.__pendingEmail && st === 'suspendu') {
      return '<div class="se-auth"><div class="se-auth-card">' + authBrand() +
        '<h1>Votre accès est suspendu</h1>' +
        '<p class="se-muted">L’accès associé à ' + mailB + ' est suspendu. Écrivez-nous à contact@seecret.fr, nous revenons vers vous rapidement.</p>' + changer +
        '</div></div>';
    }
    if (!envoye) {
      return '<div class="se-auth"><div class="se-auth-card">' + authBrand() +
        '<h1>Votre espace</h1>' +
        '<p class="se-muted">Indiquez votre email : nous vous envoyons un code de connexion. Aucun mot de passe.</p>' +
        '<form data-form="auth-etape-email">' +
          '<div class="se-field"><label for="email">Email</label>' +
          '<input class="se-input" id="email" name="email" type="email" autocomplete="email" required placeholder="vous@exemple.fr" value="' + esc(state.__pendingEmail || '') + '"/></div>' +
          '<button class="se-btn block" type="submit" style="margin-top:16px"' + (state.__envoiCode ? ' disabled' : '') + '>' + (state.__envoiCode ? 'Envoi…' : 'Recevoir mon code par email') + '</button>' +
        '</form>' + erreur +
        '<p class="se-hint" style="margin-top:12px">Réservé aux membres dont la candidature est validée.</p>' +
        '<p class="se-hint" style="margin-top:14px">Pas encore membre ? <a href="candidature.html" style="color:var(--color-ink,#141210);font-weight:600">Demander mon adhésion</a></p>' +
        '</div></div>';
    }
    return '<div class="se-auth"><div class="se-auth-card">' + authBrand() +
      '<h1>Vérifiez vos emails</h1>' +
      '<p class="se-muted">Un code vient d’être envoyé à <b style="color:var(--color-ink,#141210);font-weight:600">' + esc(state.__pendingEmail) + '</b>.</p>' +
      '<form data-form="auth-code">' +
        '<input type="hidden" name="email" value="' + esc(state.__pendingEmail) + '"/>' +
        '<div class="se-field" style="margin-top:6px"><label for="code">Code reçu par email</label>' +
        '<input class="se-input" id="code" name="code" inputmode="numeric" pattern="[0-9 ]*" maxlength="7" autocomplete="one-time-code" autofocus placeholder="••••••" style="letter-spacing:.35em;font-size:24px;text-align:center"/></div>' +
        '<button class="se-btn block" type="submit" style="margin-top:16px">Entrer dans Seecret</button>' +
      '</form>' + erreur +
      '<div class="se-row" style="justify-content:space-between;gap:10px;margin-top:14px;flex-wrap:wrap">' +
        '<button class="se-btn ghost sm" type="button" data-act="auth-changer">Changer d’email</button>' +
        '<button class="se-btn ghost sm" type="button" data-act="auth-renvoyer"' + (state.__envoiCode ? ' disabled' : '') + '>' + (state.__envoiCode ? 'Envoi…' : 'Renvoyer le code') + '</button>' +
      '</div>' +
      '<p class="se-hint" style="margin-top:12px">Rien reçu ? Regardez dans les courriers indésirables. Le code est valable 1 heure.</p>' +
      '<p class="se-hint" style="margin-top:14px">Pas encore membre ? <a href="candidature.html" style="color:var(--color-ink,#141210);font-weight:600">Demander mon adhésion</a></p>' +
      '</div></div>';
  }
  async function authEnvoyerCode(email) {
    state.__envoiCode = true; state.__authErreur = ''; render();
    try {
      const r = await API.send('POST', '/api/auth/enroll', { email: email, turnstileToken: window.SeecretTurnstile ? await window.SeecretTurnstile.jeton() : '' });
      state.__pendingEmail = email;
      state.__statutEmail = r.statut || 'membre';
      state.__codeEnvoye = state.__statutEmail === 'membre';
    } catch (err) { state.__authErreur = err.message || 'Envoi impossible.'; }
    state.__envoiCode = false; render();
    setTimeout(() => { const c = document.getElementById('code'); if (c) c.focus(); }, 30);
  }

  // Après connexion : retour à l'écran demandé (lien d'un email de notification).
  function suiteConnexion(defaut) {
    try {
      const sx = new URLSearchParams(location.search).get('suite') || '';
      if (/^\/(crm|espace)\.html(\?[\w=%.\-\/&]*)?$/.test(sx)) return sx;
    } catch (e) { /* rien */ }
    return defaut || '/espace.html';
  }
  try {
    const qs = new URLSearchParams(location.search);
    if (qs.has('email') || qs.has('code')) { qs.delete('email'); qs.delete('code'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs.toString() : '') + location.hash); }
  } catch (e) { /* rien */ }
  async function demarrer() {
    // Les filtres du catalogue s'ouvrent seulement sur demande (jamais ouverts d'office à l'arrivée).
    state.__filtresOuverts = false;
    if (state.__filtres && state.__filtres.q) delete state.__filtres.q; // ancienne recherche par nom de bien
    const token = new URLSearchParams(location.search).get('token');
    if (token) {
      try {
        const rt = await API.send('POST', '/api/auth/verify-token', { token: token });
        location.href = suiteConnexion(rt && rt.redirect);
        return;
      } catch (e) {
        state.__authErreur = (e && e.message) || 'Lien invalide ou expiré.';
        try { history.replaceState({}, '', '/espace.html'); } catch (e2) { /* ignore */ }
      }
    }
    try {
      const me = await API.get('/api/auth/me');
      state.membre = me.membre;
      state.session = { email: me.membre.email };
      state.profil.prenom = me.membre.prenom || state.profil.prenom;
      state.profil.nom = me.membre.nom || state.profil.nom;
      state.profil.email = me.membre.email || '';
      state.suivis = Array.isArray(me.membre.suivis) ? me.membre.suivis.slice() : [];
      state.__menuOuvert = false;
      state.__tour = null;
      try { const b = await API.get('/api/mon-bien'); state.monBien = b.bien ? Object.assign({ mien: true }, b.bien) : null; } catch (e) { /* pas de bien */ }
      try { const c = await API.get('/api/catalogue'); state.biens = c.biens || []; state.avis = c.avis || {}; state.motifsAvis = c.motifsAvis || state.motifsAvis; } catch (e) { /* catalogue indisponible */ }
      try { const sl = await API.get('/api/mes-selections'); state.selections = sl.selections || []; } catch (e) { state.selections = []; }
      try { const r = await API.get('/api/mon-recherche'); state.recherche = Object.assign({}, state.recherche, r.recherche); state.criteresPlus = r.criteresPlus || state.criteresPlus; state.criteresRedhib = r.criteresRedhib || state.criteresRedhib; } catch (e) { /* pas de recherche */ }
      try { const d = await API.get('/api/documents'); state.docs = d.documents || []; } catch (e) { /* pas de docs */ }
      try { const n = await API.get('/api/mes-notifications'); state.mesNotifications = n.notifications || []; } catch (e) { /* pas de notifications */ }
      try { const md = await API.get('/api/mandat?apercu=0'); state.mandatActif = md.mandat || null; } catch (e) { /* pas de mandat */ }
      await Promise.all([chargerJournal(), chargerGazette()]);
      planifierChat();
      // Première connexion après l'acceptation : fenêtre de bienvenue (une fois).
      const ob = me.membre.onboarding || {};
      if (me.membre.statut === 'accepte' && !ob.bienvenue) modal = bienvenueModal();
      else if (me.membre.statut === 'accepte' && !ob.visite) state.__tour = 0;
    } catch (e) {
      state.membre = null;
      state.session = null;
    }
    render();
    // Email saisi sur la page « Se connecter » (transmis sans passer par l'adresse) :
    // le code part tout de suite.
    if (!state.membre) {
      let mail = '';
      try { mail = sessionStorage.getItem('seecret.connexion.email') || ''; sessionStorage.removeItem('seecret.connexion.email'); } catch (e) { /* stockage indisponible */ }
      if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) authEnvoyerCode(mail.trim().toLowerCase());
    }
  }

  /* -------------------------------- accueil ------------------------------- */

  function viewAccueil() {
    const p = state.profil;
    const hello = (p.prenom || 'vous').toLowerCase();
    const mien = maFiche();
    const prochaines = state.visites.filter((v) => v.statut === 'demandee' || v.statut === 'confirmee').slice(0, 3);
    const recues = state.offres.filter((o) => o.sens === 'recue' && o.statut === 'recue');

    const bienBloc = mien
      ? '<div class="se-card pad-sm" style="display:flex;gap:14px;align-items:center">' +
          '<img class="se-thumb" src="' + photoOf(mien) + '" alt=""/>' +
          '<div style="flex:1;min-width:0">' +
            '<div class="se-row" style="gap:8px">' + badge(mien.statut) + '<span class="se-hint">' + esc(mien.label) + '</span></div>' +
            '<div style="font-family:var(--font-serif);font-size:18px;margin-top:4px">' + esc(mien.titre) + '</div>' +
            '<div class="se-hint">' + euro(mien.prix) + ' net · ' + num(mien.surface) + ' m² · ' + mien.suiveurs + ' membres le suivent</div>' +
          '</div>' +
          '<a class="se-btn ghost sm" href="#/mon-bien">Gérer</a>' +
        '</div>'
      : '<div class="se-card" style="background:var(--color-button-ink);color:#fff;border:0">' +
          '<p class="kicker" style="color:rgba(255,255,255,.6);margin:0">Adhésion</p>' +
          '<h3 style="font-family:var(--font-serif);font-weight:420;font-size:24px;margin:8px 0 6px;color:#fff">Pour entrer au club, présentez votre bien.</h3>' +
          '<p style="color:rgba(255,255,255,.75);font-size:14px;margin:0 0 16px;max-width:52ch">Sans mandat, sans engagement. Votre bien reste invisible du marché : seuls les membres le voient.</p>' +
          '<a class="se-btn light" href="#/mon-bien">Déposer mon bien ' + ICONS.arrow + '</a>' +
        '</div>';

    const aLaUne = state.biens.filter((b) => surLaPlateforme(b.statut)).slice(0, 3);
    const plusSuivis = state.biens.filter((b) => surLaPlateforme(b.statut)).sort((a, b) => (b.suiveurs || 0) - (a.suiveurs || 0)).slice(0, 5);
    const rec = state.recherche || {};
    const matchs = state.biens.filter((b) => {
      if (!surLaPlateforme(b.statut)) return false;
      if (rec.quartiers && rec.quartiers.length && rec.quartiers.indexOf(b.quartier) === -1) return false;
      if (rec.types && rec.types.length && rec.types.indexOf(b.type) === -1) return false;
      if (rec.prixMax && b.prix > Number(rec.prixMax)) return false;
      if (rec.piecesMin && b.pieces < Number(rec.piecesMin)) return false;
      if (rec.surfaceMin && b.surface < Number(rec.surfaceMin)) return false;
      return true;
    });

    return viewHead('Bonjour ' + hello, 'Votre club, en un regard',
      'Les biens les plus suivis, et ceux qui correspondent à votre recherche.', '') +

      carouselSuivis(plusSuivis) +
      sectionMaRecherche(matchs, rec) +

      '<div class="se-grid cols-4" style="margin-bottom:18px">' +
        '<div class="se-card se-stat"><span class="se-kicker">Mon bien</span><span class="se-num">' + (mien ? '1' : '—') + '</span><span class="se-sub">' + (mien ? STATUTS[mien.statut].label : 'à déposer') + '</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Visites</span><span class="se-num">' + state.visites.filter((v) => v.statut !== 'annulee').length + '</span><span class="se-sub">' + visitesEnAttente() + ' en attente</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Offres</span><span class="se-num">' + state.offres.length + '</span><span class="se-sub">' + recues.length + ' reçue(s)</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Biens suivis</span><span class="se-num">' + suivisCount() + '</span><span class="se-sub">dans le catalogue</span></div>' +
      '</div>' +

      '<div class="se-split">' +
        '<div class="se-grid" style="gap:18px">' +
          bienBloc +
          '<div class="se-card">' +
            '<div class="se-row" style="justify-content:space-between;margin-bottom:6px"><h3>À la une cette semaine</h3><a class="se-btn ghost sm" href="#/catalogue">Tout voir</a></div>' +
            '<div class="se-bien-grid" style="margin-top:12px">' + aLaUne.map(bienCard).join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card">' +
            '<h3>Prochaines visites</h3>' +
            (prochaines.length
              ? '<div class="se-list">' + prochaines.map((v) => {
                  const b = bien(v.bienId);
                  return '<div class="se-list-item"><img class="se-thumb" src="' + (b ? photoOf(b) : '') + '" alt=""/>' +
                    '<div style="flex:1;min-width:0"><div style="font-size:14px">' + esc(b ? b.titre : 'Bien') + '</div>' +
                    '<div class="se-hint">' + esc(v.creneau) + ' · ' + (v.statut === 'confirmee' ? 'confirmée' : 'en attente') + '</div></div></div>';
                }).join('') + '</div>'
              : '<p class="se-muted" style="margin-top:8px">Aucune visite programmée.</p>') +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Votre agent</h3>' +
            '<div class="se-row" style="margin-top:10px">' +
              '<span class="se-avatar" style="background:var(--color-club-violet)">' + esc(p.agent.nom.charAt(0)) + '</span>' +
              '<div><div style="font-size:14px">' + esc(p.agent.nom) + '</div><div class="se-hint">' + esc(p.agent.role) + '</div></div>' +
            '</div>' +
            '<a class="se-btn soft block" style="margin-top:14px" href="#/messages">Ouvrir la conversation</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------- mon bien ------------------------------- */

  function viewMonBien() {
    const mien = maFiche();

    if (!mien) {
      draftPhotos = null;
      return viewHead('Adhésion', 'Déposez votre bien',
        'C’est la condition d’entrée : votre bien ouvre le catalogue des autres membres. Sans mandat, sans engagement, sans commission.') +
        bienForm(null);
    }

    if (monBienEdit) {
      return viewHead('Mon bien', 'Modifier ma fiche', 'Vos modifications sont visibles par les membres dès l’enregistrement.',
        '<button class="se-btn ghost" data-act="mon-bien-annuler">Annuler</button>') + bienForm(mien);
    }

    const offres = state.offres.filter((o) => o.sens === 'recue' && o.bienId === mien.id);
    const visites = state.visites.filter((v) => v.bienId === mien.id);

    return viewHead('Mon bien', esc(mien.titre),
      esc(mien.type) + ' · ' + esc(mien.label) + ' · ' + num(mien.surface) + ' m²',
      '<button class="se-btn ghost" data-act="mon-bien-sync">Rafraîchir</button>' +
      '<button class="se-btn ghost" data-act="mon-bien-edit">Modifier</button>' +
      '<button class="se-btn" data-act="mon-bien-statut">' + (mien.statut === 'ouvert' ? 'Repasser en avant-première' : 'Ouvrir aux visites') + '</button>') +

      '<div class="se-split">' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card" style="padding:0;overflow:hidden">' +
            '<div class="se-bien-photo" style="aspect-ratio:16/9">' +
              (photoOf(mien) ? '<img src="' + photoOf(mien) + '" alt=""/>' : '') +
              badge(mien.statut) +
            '</div>' +
            '<div style="padding:20px">' +
              '<p style="margin:0;color:var(--color-graphite);font-size:14.5px;line-height:1.6">' + esc(mien.description) + '</p>' +
              '<div class="se-chips" style="margin-top:14px">' + mien.atouts.map((a) => '<span class="se-chip" style="cursor:default">' + esc(a) + '</span>').join('') + '</div>' +
              '<div class="se-divider"></div>' +
              '<div class="se-grid cols-4" style="gap:12px">' +
                stat('Prix net vendeur', euro(mien.prix)) + stat('Affiché HAI', mien.prixHai ? euro(mien.prixHai) : '—') +
                stat('Surface', num(mien.surface) + ' m²') + stat('DPE', mien.dpe) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Demandes de visite</h3>' +
            (visites.length ? '<div class="se-list">' + visites.map((v) => '<div class="se-list-item">' +
              '<div style="flex:1"><div style="font-size:14px">' + esc(v.demandeur || 'Membre') + '</div><div class="se-hint">' + esc(v.creneau) + '</div></div>' +
              '<span class="se-badge ' + (v.statut === 'confirmee' ? 'open' : v.statut === 'annulee' ? 'muted' : 'warn') + '">' + statutVisite(v.statut) + '</span>' +
            '</div>').join('') + '</div>' : '<p class="se-muted" style="margin-top:8px">Personne n’a encore demandé de visite.</p>') +
          '</div>' +
        '</div>' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card">' +
            '<h3>Offres reçues</h3>' +
            (offres.length ? '<div class="se-list">' + offres.map((o) => '<div class="se-list-item">' +
              '<div style="flex:1"><div style="font-size:14px">' + euro(o.montant) + ' <span class="se-hint">(' + (pct(o.montant, mien.prix) > 0 ? '+' : '') + pct(o.montant, mien.prix) + ' %)</span></div>' +
              '<div class="se-hint">' + esc(o.auteur || 'Membre vérifié') + ' · ' + dateFR(o.at) + '</div></div>' +
              (o.statut === 'recue'
                ? '<button class="se-btn ghost sm" data-act="offre-refuser" data-id="' + o.id + '">Refuser</button>' +
                  '<button class="se-btn sm" data-act="offre-accepter" data-id="' + o.id + '">Accepter</button>'
                : '<span class="se-badge ' + (o.statut === 'acceptee' ? 'open' : 'muted') + '">' + (o.statut === 'acceptee' ? 'Acceptée' : 'Refusée') + '</span>') +
            '</div>').join('') + '</div>' : '<p class="se-muted" style="margin-top:8px">Aucune offre pour l’instant.</p>') +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Diffusion</h3>' +
            '<div class="se-list" style="margin-top:8px">' +
              ligne('Statut', STATUTS[mien.statut].label) +
              ligne('Adresse', mien.adresseMasquee ? 'Quartier uniquement' : 'Adresse complète') +
              ligne('Membres qui suivent', num(mien.suiveurs)) +
              ligne('Publié le', dateFR(mien.cree)) +
            '</div>' +
            '<button class="se-btn danger block" style="margin-top:16px" data-act="mon-bien-supprimer">Retirer mon bien</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      blocsBien(mien);
  }

  function stat(label, value) {
    return '<div class="se-stat"><span class="se-kicker">' + label + '</span><span style="font-size:17px;font-weight:500">' + value + '</span></div>';
  }

  function ligne(label, value) {
    return '<div class="se-list-item" style="padding:9px 0"><span class="se-hint" style="flex:1">' + label + '</span><span style="font-size:13.5px">' + value + '</span></div>';
  }

  function statutVisite(s) {
    return { demandee: 'En attente', confirmee: 'Confirmée', realisee: 'Réalisée', annulee: 'Annulée' }[s] || s;
  }

  function bienForm(b) {
    const v = b || {
      type: 'Appartement', quartier: 'p11', surface: '', pieces: '', chambres: '', sdb: '', etage: '',
      dpe: 'D', prix: '', description: '', atouts: [], photos: [], statut: 'brouillon', adresseMasquee: true
    };
    if (draftPhotos === null) draftPhotos = (v.photos || []).slice();
    const photos = draftPhotos;

    const options = (list, cur) => list.map((o) => '<option value="' + o + '"' + (o === cur ? ' selected' : '') + '>' + o + '</option>').join('');
    const quartiers = QUARTIERS.map((q) => '<option value="' + q.id + '"' + (q.id === v.quartier ? ' selected' : '') + '>' + q.label + '</option>').join('');

    return '<form data-form="bien">' +
      '<div class="se-grid cols-2" style="gap:18px;align-items:start">' +
        '<div class="se-card">' +
          '<h3>Le bien</h3><p class="se-muted">Ce que verront les membres.</p>' +
          '<div class="se-form-grid" style="margin-top:16px">' +
            '<div class="se-field"><label>Type</label><select class="se-select" name="type">' + options(TYPES, v.type) + '</select></div>' +
            '<div class="se-field"><label>Quartier</label><select class="se-select" name="quartier">' + quartiers + '</select></div>' +
            '<div class="se-field"><label>Surface (m²)</label><input class="se-input" name="surface" type="number" min="1" value="' + esc(v.surface) + '" data-live="prix"/></div>' +
            '<div class="se-field"><label>Pièces</label><input class="se-input" name="pieces" type="number" min="1" value="' + esc(v.pieces) + '"/></div>' +
            '<div class="se-field"><label>Chambres</label><input class="se-input" name="chambres" type="number" min="0" value="' + esc(v.chambres) + '"/></div>' +
            '<div class="se-field"><label>Salles de bain</label><input class="se-input" name="sdb" type="number" min="0" value="' + esc(v.sdb) + '"/></div>' +
            '<div class="se-field"><label>Étage</label><input class="se-input" name="etage" value="' + esc(v.etage) + '" placeholder="4ᵉ"/></div>' +
            '<div class="se-field"><label>DPE</label><select class="se-select" name="dpe">' + options(['A', 'B', 'C', 'D', 'E', 'F', 'G'], v.dpe) + '</select></div>' +
            '<div class="se-field full"><label>Titre de la fiche</label><input class="se-input" name="titre" value="' + esc(v.titre || '') + '" placeholder="Quatre pièces sur la Seine"/></div>' +
            '<div class="se-field full"><label>Description</label><textarea class="se-textarea" name="description" placeholder="Ce qui fait la différence : lumière, vue, volumes…">' + esc(v.description) + '</textarea></div>' +
            '<div class="se-field full"><label>Points forts</label><div class="se-chips">' +
              ATOUTS.map((a) => '<button type="button" class="se-chip" data-act="atout" data-id="' + esc(a) + '" aria-pressed="' + (v.atouts.indexOf(a) > -1) + '">' + esc(a) + '</button>').join('') +
            '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card">' +
            '<h3>Prix</h3>' +
            '<div class="se-field" style="margin-top:10px"><label>Prix net vendeur</label><input class="se-input" name="prix" type="number" min="0" value="' + esc(v.prix) + '" data-live="prix"/></div>' +
            '<p class="se-hint" id="prix-conseil">Le conseil s’affiche ici.</p>' + ligneHaiProprio(v) +
            '<div class="se-hint">Sans mandat de vente, sans commission pour vous : les honoraires sont à la charge de l’acquéreur.</div>' +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Photos</h3>' +
            '<div class="se-photos" style="margin-top:12px">' +
              photos.map((p, i) => '<div class="se-photo"><img src="' + (/^data:/.test(p) ? p : 'assets/img/' + p) + '" alt=""/><button type="button" data-act="photo-del" data-id="' + i + '">×</button></div>').join('') +
              '<label class="se-photo-add"><input type="file" accept="image/*" multiple hidden data-upload="photos"/>' + ICONS.plus + '<span>Ajouter</span></label>' +
            '</div>' +
            '<p class="se-hint" style="margin-top:10px">Jusqu’à 8 photos. Elles restent sur votre appareil (démo).</p>' +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Diffusion</h3>' +
            '<div class="se-field" style="margin-top:10px"><label>Visibilité</label><select class="se-select" name="statut">' +
              '<option value="brouillon"' + (v.statut === 'brouillon' ? ' selected' : '') + '>Brouillon — invisible</option>' +
              '<option value="avant-premiere"' + (v.statut === 'avant-premiere' ? ' selected' : '') + '>Avant-première — membres uniquement</option>' +
              '<option value="ouvert"' + (v.statut === 'ouvert' ? ' selected' : '') + '>Ouvert aux visites</option>' +
            '</select></div>' +
            '<label class="se-switch" style="margin-top:14px"><input type="checkbox" name="adresseMasquee"' + (v.adresseMasquee !== false ? ' checked' : '') + '/> Masquer l’adresse exacte</label>' +
            '<button class="se-btn block" type="submit" style="margin-top:18px">' + (b ? 'Enregistrer' : 'Créer ma fiche') + '</button>' +
            (b ? '<button class="se-btn ghost block" type="button" style="margin-top:8px" data-act="mon-bien-annuler">Annuler</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</form>';
  }

  /* ------------------------------- catalogue ------------------------------ */

  function viewCatalogue() {
    const f = state.__filtres || {};
    const biens = tousBiens().filter((b) => {
      if (!surLaPlateforme(b.statut)) return false;
      if (f.q) {
        const hay = (b.titre + ' ' + b.label + ' ' + b.type + ' ' + b.description).toLowerCase();
        if (hay.indexOf(f.q.toLowerCase()) === -1) return false;
      }
      if (f.type && b.type !== f.type) return false;
      if (f.statut && b.statut !== f.statut) return false;
      if (f.prix && b.prix > Number(f.prix)) return false;
      if (f.pieces && b.pieces < Number(f.pieces)) return false;
      return true;
    });

    return viewHead('Catalogue', 'Les biens du club',
      'Visibles nulle part ailleurs. ' + biens.length + ' bien(s) correspondent à votre recherche.',
      '<button class="se-btn soft" data-act="outils-compare">Comparer (' + state.compare.length + ')</button>') +

      '<div class="se-card pad-sm" style="margin-bottom:18px">' +
        '<div class="se-filters">' +
          '<input class="se-input se-search" data-filter="q" placeholder="Rechercher un bien, un quartier…" value="' + esc(f.q || '') + '"/>' +
          '<select class="se-select" data-filter="type"><option value="">Tous les types</option>' + TYPES.map((t) => '<option' + (f.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
          '<select class="se-select" data-filter="statut"><option value="">Tous les statuts</option>' +
            '<option value="avant-premiere"' + (f.statut === 'avant-premiere' ? ' selected' : '') + '>Avant-première</option>' +
            '<option value="ouvert"' + (f.statut === 'ouvert' ? ' selected' : '') + '>Ouvert aux visites</option>' +
            '<option value="sous-offre"' + (f.statut === 'sous-offre' ? ' selected' : '') + '>Sous offre</option>' +
          '</select>' +
          '<select class="se-select" data-filter="prix"><option value="">Tous les prix</option>' +
            [1500000, 2000000, 2500000, 3000000].map((p) => '<option value="' + p + '"' + (String(f.prix) === String(p) ? ' selected' : '') + '>≤ ' + num(p) + ' €</option>').join('') +
          '</select>' +
          '<select class="se-select" data-filter="pieces"><option value="">Toutes surfaces</option>' +
            [3, 4, 5].map((p) => '<option value="' + p + '"' + (String(f.pieces) === String(p) ? ' selected' : '') + '>' + p + ' pièces et +</option>').join('') +
          '</select>' +
          '<button class="se-btn ghost sm" data-act="filtres-reset">Réinitialiser</button>' +
        '</div>' +
      '</div>' +

      (biens.length
        ? '<div class="se-bien-grid">' + biens.map(bienCard).join('') + '</div>'
        : '<div class="se-card se-empty"><div class="se-empty-title">Aucun bien ne correspond</div><p>Élargissez les critères ou réinitialisez les filtres.</p></div>');
  }

  /* -------------------------------- fiche --------------------------------- */

  function viewBien(r) {
    const b = bien(r.param);
    if (!b) return '<div class="se-card se-empty"><div class="se-empty-title">Bien introuvable</div><a class="se-btn" href="#/catalogue">Retour au catalogue</a></div>';

    const suivi = state.suivis.indexOf(b.id) > -1;
    const compares = state.compare.indexOf(b.id) > -1;
    const mien = b.mien || (state.monBien && state.monBien.id === b.id);

    return viewHead(b.type + ' · ' + b.label, esc(b.titre), '',
      (mien
        ? '<button class="se-btn" data-act="mon-bien-edit">Modifier ma fiche</button>'
        : '<button class="se-btn ghost" data-act="suivre" data-id="' + b.id + '">' + (suivi ? 'Ne plus suivre' : 'Suivre ce bien') + '</button>' +
          '<button class="se-btn ghost" data-act="comparer" data-id="' + b.id + '">' + (compares ? 'Retirer du comparateur' : 'Comparer') + '</button>' +
          '<button class="se-btn soft" data-act="offre-open" data-id="' + b.id + '">Faire une offre</button>') +
      '<button class="se-btn" data-act="visite-open" data-id="' + b.id + '">Demander une visite</button>') +

      '<div class="se-split">' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card" style="padding:0;overflow:hidden">' +
            '<div class="se-bien-photo" style="aspect-ratio:16/9">' + (photoOf(b) ? '<img src="' + photoOf(b) + '" alt=""/>' : '') + badge(b.statut) + '</div>' +
            '<div class="se-photos" style="padding:12px;grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">' +
              (b.photos || []).map((p) => '<div class="se-photo"><img src="' + (/^data:/.test(p) ? p : 'assets/img/' + p) + '" alt=""/></div>').join('') +
            '</div>' +
          '</div>' +
          '<div class="se-card">' +
            '<h3>Le bien</h3>' +
            '<p style="color:var(--color-graphite);font-size:15px;line-height:1.65;margin:10px 0 0">' + esc(b.description) + '</p>' +
            '<div class="se-chips" style="margin-top:14px">' + (b.atouts || []).map((a) => '<span class="se-chip" style="cursor:default">' + esc(a) + '</span>').join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="se-card">' +
            '<div class="se-stat"><span class="se-kicker">Prix</span><span class="se-num" style="font-size:34px">' + euro(b.prix) + '</span>' +
            '<span class="se-sub">' + (b.honoraires ? 'Honoraires inclus · ' : '') + euro(prixM2(b)) + ' / m²</span></div>' + mentionHai(b) +
            '<div class="se-divider"></div>' +
            '<div class="se-grid cols-2" style="gap:14px">' +
              stat('Surface', num(b.surface) + ' m²') + stat('Pièces', b.pieces) +
              stat('Chambres', b.chambres) + stat('Salles d’eau', b.sdb) +
              stat('Étage', b.etage || '—') + stat('DPE', b.dpe) +
            '</div>' +
            '<div class="se-divider"></div>' +
            '<div class="se-list" style="margin-top:4px">' +
              ligne('Quartier', esc(b.label)) +
              ligne('Adresse', b.adresseMasquee === false ? 'Communiquée après visite' : 'Masquée — quartier seulement') +
              ligne('Membres qui suivent', num(b.suiveurs || 0)) +
              ligne('Statut', badge(b.statut)) +
            '</div>' +
          '</div>' +
          '<div class="se-note"><b>Pourquoi c’est ici&nbsp;:</b> ce bien n’est pas sur le marché. Son propriétaire le présente en avant-première au club, et l’ouvrira aux visites quand il sera prêt.</div>' +
        '</div>' +
      '</div>';
  }

  /* -------------------------------- visites ------------------------------- */

  function viewVisites() {
    const mes = state.visites.filter((v) => v.sens !== 'recue');
    const recues = state.visites.filter((v) => v.sens === 'recue');

    const item = (v) => {
      const b = bien(v.bienId);
      return '<div class="se-list-item">' +
        (b ? '<img class="se-thumb" src="' + photoOf(b) + '" alt=""/>' : '') +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:14.5px">' + esc(b ? b.titre : 'Bien retiré') + '</div>' +
          '<div class="se-hint">' + esc(b ? b.label : '') + ' · ' + esc(v.creneau) + (v.demandeur ? ' · ' + esc(v.demandeur) : '') + '</div>' +
        '</div>' +
        '<span class="se-badge ' + (v.statut === 'confirmee' ? 'open' : v.statut === 'annulee' ? 'muted' : v.statut === 'realisee' ? 'muted' : 'warn') + '">' + statutVisite(v.statut) + '</span>' +
        (v.sens === 'recue' && v.statut === 'demandee'
          ? '<button class="se-btn sm" data-act="visite-confirmer" data-id="' + v.id + '">Confirmer</button>'
          : v.statut === 'demandee' || v.statut === 'confirmee'
            ? '<button class="se-btn ghost sm" data-act="visite-annuler" data-id="' + v.id + '">Annuler</button>'
            : '') +
      '</div>';
    };

    return viewHead('Visites', 'Vos visites',
      'Seecret organise chaque visite. Vous n’avez rien à coordonner.') +
      '<div class="se-grid cols-2" style="align-items:start">' +
        '<div class="se-card"><h3>Mes demandes</h3>' +
          (mes.length ? '<div class="se-list" style="margin-top:8px">' + mes.map(item).join('') + '</div>' : '<p class="se-muted" style="margin-top:8px">Aucune demande. <a href="#/catalogue">Parcourir le catalogue</a>.</p>') +
        '</div>' +
        '<div class="se-card"><h3>Demandes reçues</h3>' +
          (recues.length ? '<div class="se-list" style="margin-top:8px">' + recues.map(item).join('') + '</div>' : '<p class="se-muted" style="margin-top:8px">' + (maFiche() ? 'Aucune demande pour votre bien.' : 'Déposez votre bien pour recevoir des demandes.') + '</p>') +
        '</div>' +
      '</div>';
  }

  /* --------------------------------- offres ------------------------------- */

  // Offres : celles que le membre a faites et celles reçues sur son bien, lues
  // sur le serveur. La décision passe par l'agent, qui recueille l'avis du
  // propriétaire : aucun bouton « Accepter » ici.
  function viewOffres() {
    if (!state.__journalOffres) { state.__journalOffres = true; chargerJournal().then(() => { if (parseRoute().name === 'offres') render(); }); }
    const j = state.journal || {};
    const envoyees = j.offres || [];
    const recues = j.offresRecues || [];
    const badgeO = (st) => '<span class="se-badge ' + (st === 'acceptee' ? 'open' : st === 'refusee' ? 'muted' : 'warn') + '">' + statutOffre(st) + '</span>';
    const ligne = (titre, detail, st, lien) => '<div class="se-list-item" style="align-items:flex-start;flex-wrap:wrap;gap:8px">' +
      '<div style="flex:1 1 200px;min-width:0"><div style="font-size:14.5px">' + (lien ? '<a href="' + lien + '" style="color:inherit">' + esc(titre) + '</a>' : esc(titre)) + '</div>' +
      '<div class="se-hint">' + detail + '</div></div>' + badgeO(st) + '</div>';
    return viewHead('Offres', 'Vos offres', 'Votre agent transmet chaque offre et vous tient informé de la réponse.') +
      '<div class="se-grid cols-2" style="align-items:start">' +
        '<div class="se-card"><h3>Offres envoyées</h3>' +
          (envoyees.length ? '<div class="se-list" style="margin-top:8px">' + envoyees.map((o) => ligne(o.titre, euro(o.montant) + ' honoraires inclus · ' + dateFR(o.cree) + (o.statut === 'contre' && o.contre ? ' · contre-proposition : ' + euro(o.contre) : ''), o.statut, '#/bien/' + o.bienId)).join('') + '</div>' : '<p class="se-muted" style="margin-top:8px">Aucune offre envoyée.</p>') +
        '</div>' +
        '<div class="se-card"><h3>Offres reçues</h3>' +
          (recues.length ? '<div class="se-list" style="margin-top:8px">' + recues.map((o) => ligne(o.titre, euro(o.montantNet) + ' net vendeur · ' + dateFR(o.cree), o.statut, '')).join('') + '</div>' +
            '<p class="se-hint" style="margin-top:10px">Votre agent vous présente chaque offre et recueille votre décision.</p>'
            : '<p class="se-muted" style="margin-top:8px">' + (maFiche() ? 'Aucune offre pour votre bien.' : 'Déposez votre bien pour recevoir des offres.') + '</p>') +
        '</div>' +
      '</div>';
  }

  function statutOffre(s) {
    return { en_attente: 'En attente', envoyee: 'Envoyée', recue: 'Nouvelle', acceptee: 'Acceptée', refusee: 'Refusée', contre: 'Contre-offre' }[s] || s;
  }

  /* -------------------------------- messages ------------------------------ */

  function viewMessages() {
    const p = state.profil;
    return viewHead('Messages', 'Votre agent',
      esc(p.agent.nom) + ' · ' + esc(p.agent.role)) +
      '<div class="se-card" style="max-width:720px">' +
        '<div class="se-row" style="gap:10px;margin-bottom:14px">' +
          '<span class="se-avatar">' + esc(p.agent.nom.charAt(0)) + '</span>' +
          '<div><div style="font-size:14px">' + esc(p.agent.nom) + '</div><div class="se-hint">Répond en général en quelques minutes</div></div>' +
        '</div>' +
        '<div class="se-chat" id="chat">' +
          state.messages.map((m) => '<div class="se-bubble ' + (m.de === 'moi' ? 'me' : 'agent') + '">' + esc(m.texte) + '<time>' + timeFR(m.at) + '</time></div>').join('') +
        '</div>' +
        '<form class="se-composer" data-form="message">' +
          '<input class="se-input" name="texte" placeholder="Écrire à votre agent…" autocomplete="off"/>' +
          '<button class="se-btn" type="submit">Envoyer</button>' +
        '</form>' +
      '</div>';
  }

  /* --------------------------------- profil ------------------------------- */

  const shortUA = (ua) => {
    const t = String(ua || '');
    const nav = /Edg\//.test(t) ? 'Edge' : /Chrome\//.test(t) ? 'Chrome' : /Safari\//.test(t) ? 'Safari' : /Firefox\//.test(t) ? 'Firefox' : 'Navigateur';
    const os = /iPhone|iPad/.test(t) ? 'iOS' : /Mac OS X/.test(t) ? 'macOS' : /Android/.test(t) ? 'Android' : /Windows/.test(t) ? 'Windows' : '';
    return os ? nav + ' · ' + os : nav;
  };

  function viewProfil() {
    const m = state.membre || state.profil || {};
    const docs = state.docs || [];
    const valides = docs.filter((d) => d.statut === 'valide').length;
    const types = [
      ['identite', 'Pièce d’identité', 'Recto/verso · JPG ou PDF'],
      ['financement', 'Justificatif de financement', 'Accord de principe, attestation'],
      ['bien', 'Titre de propriété', 'Ou justificatif de propriété']
    ];
    const uploades = types.filter((t) => docs.some((d) => d.type === t[0])).length;
    const ligne = (key, label, aide) => {
      const list = docs.filter((d) => d.type === key);
      const last = list[0];
      const statut = last
        ? (last.statut === 'valide' ? '<span class="se-badge open">Validé</span>' : last.statut === 'refuse' ? '<span class="se-badge alert">Refusé, à remplacer</span>' : '<span class="se-badge warn">À vérifier</span>')
        : '<span class="se-badge muted">Non fourni</span>';
      return '<div class="se-list-item" style="flex-wrap:wrap;gap:8px 10px">' +
        '<div style="flex:1 1 180px;min-width:0"><div style="font-size:14px">' + label + '</div>' +
        '<div class="se-hint" style="overflow-wrap:anywhere">' + (last ? esc(last.nom) + ' · ' + dateFR(last.cree) : aide) + '</div></div>' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">' + statut +
        (last ? '<a class="se-btn ghost sm" href="' + esc(last.fichier) + '" target="_blank" rel="noopener">Voir</a>' : '') +
        '<label class="se-btn ghost sm" style="margin:0;cursor:pointer">' + (last ? 'Remplacer' : 'Ajouter') +
          '<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden data-doc="' + key + '"/></label></div>' +
      '</div>';
    };

    return edHead('Mon profil', 'Votre compte', 'Vos informations et vos documents de vérification.') +
      '<div class="ed-detail-grid">' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="ed-panel">' +
            '<span class="ed-kicker">Identité</span>' +
            '<h3 style="margin:8px 0 2px">' + esc(((m.prenom || '') + ' ' + (m.nom || '')).trim() || 'Membre') + '</h3>' +
            '<p class="se-muted" style="margin:0">' + esc(m.email || '') + '</p>' +
            '<div class="se-divider"></div>' +
            '<div class="se-row" style="justify-content:space-between"><span class="se-hint">Statut</span><b style="font-weight:500">' + (m.statut === 'accepte' ? 'Membre validé' : '—') + '</b></div>' +
            '<div class="se-row" style="justify-content:space-between;margin-top:8px"><span class="se-hint">Passkeys</span><b style="font-weight:500">' + (m.passkeys || 0) + ' appareil(s)</b></div>' +
            '<div class="se-row" style="justify-content:space-between;margin-top:8px"><span class="se-hint">Dernière connexion</span><b style="font-weight:500">' + (m.derniereConnexion ? dateFR(m.derniereConnexion) : '—') + '</b></div>' +
          '</div>' +
          '<div class="ed-panel">' +
            '<div class="se-row" style="justify-content:space-between"><h3 style="margin:0">Vérification</h3><span class="se-badge ' + (valides === 3 ? 'open' : 'warn') + '">' + valides + '/3</span></div>' +
            '<p class="se-muted" style="margin:6px 0 4px">Vos documents sont examinés par l’agence.</p>' +
            '<div class="se-list" style="margin-top:8px">' + types.map((t) => ligne(t[0], t[1], t[2])).join('') + '</div>' +
            '<button class="se-btn block" style="margin-top:14px' + (uploades < 3 ? ';opacity:.45;pointer-events:none' : '') + '"' + (uploades < 3 ? ' disabled title="Ajoutez vos 3 documents pour envoyer"' : '') + ' data-act="adhesion-envoyer">Envoyer mon dossier</button>' +
            (m.dossierEnvoye ? '<p class="se-hint" style="margin:10px 0 0;color:var(--color-ok)">✅ Dossier bien reçu. Nos équipes analysent vos documents pour valider votre accès complet à la plateforme.</p>' : '') +
          '</div>' +
        '</div>' +
        '<div class="se-grid" style="gap:18px">' +
          '<div class="ed-panel">' +
            '<div class="se-row" style="justify-content:space-between"><h3 style="margin:0">Mandat de recherche</h3>' + (state.mandatActif ? '<span class="se-badge open">Signé</span>' : '<span class="se-badge muted">Non signé</span>') + '</div>' +
            (state.mandatActif
              ? '<p class="se-muted" style="margin:6px 0 0">N° ' + esc(state.mandatActif.numero) + ' · signé le ' + dateFR(state.mandatActif.signeLe) + ' · valable jusqu’au ' + dateFR(state.mandatActif.expireLe) + '.</p>' +
                '<a class="se-btn ghost block" style="margin-top:12px" href="/api/mandat/' + encodeURIComponent(state.mandatActif.id) + '/document" target="_blank" rel="noopener">Voir mon mandat signé</a>'
              : '<p class="se-muted" style="margin:6px 0 0">Il vous sera proposé à votre première demande de visite. Gratuit : les honoraires ne sont dus qu’à l’achat.</p>') +
          '</div>' +
          '<div class="ed-panel">' +
            '<h3>Connexions récentes</h3>' +
            '<div class="se-list" style="margin-top:8px">' +
              ((m.connexions || []).length
                ? m.connexions.slice(0, 5).map((c) => '<div class="se-list-item"><div style="flex:1"><div style="font-size:13.5px">' + dateFR(c.at) + ' · ' + timeFR(c.at) + '</div><div class="se-hint">' + esc(c.ip) + ' · ' + esc(shortUA(c.ua)) + '</div></div></div>').join('')
                : '<p class="se-muted">Aucune connexion enregistrée.</p>') +
            '</div>' +
          '</div>' +
          '<div class="ed-panel">' +
            '<h3>Session</h3><p class="se-muted">Votre accès est protégé par une clé stockée sur cet appareil.</p>' +
            '<button class="se-btn ghost block" style="margin-top:12px" data-act="logout">Se déconnecter</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function switchRow(name, label, checked) {
    return '<label class="se-switch"><input type="checkbox" data-notif="' + name + '"' + (checked ? ' checked' : '') + '/> ' + label + '</label>';
  }

  function verifRow(key, titre, texte, done) {
    return '<div class="se-list-item">' +
      '<span class="se-avatar" style="background:' + (done ? 'var(--color-ok)' : 'var(--color-stroke)') + ';color:' + (done ? '#fff' : 'var(--color-graphite)') + ';width:26px;height:26px;flex:0 0 26px;font-size:12px">' + (done ? '✓' : '·') + '</span>' +
      '<div style="flex:1"><div style="font-size:14px">' + titre + '</div><div class="se-hint">' + texte + '</div></div>' +
      (done ? '<span class="se-badge open">Vérifié</span>' : '<button class="se-btn ghost sm" data-act="verifier" data-id="' + key + '">Vérifier</button>') +
    '</div>';
  }

  /* --------------------------------- outils ------------------------------- */

  function viewOutils() {
    const compare = state.compare.map(bien).filter(Boolean);

    return viewHead('Outils', 'Boîte à outils',
      'Tout ce qu’un membre a besoin de calculer, comparer ou imprimer.') +
      '<div class="se-grid cols-2" style="align-items:start">' +

        '<div class="se-card">' +
          '<h3>Simulateur de financement</h3><p class="se-muted">Mensualité, frais et coût total.</p>' +
          '<form data-form="simu" class="se-form-grid" style="margin-top:16px">' +
            '<div class="se-field"><label>Prix du bien</label><input class="se-input" name="prix" type="number" value="1280000"/></div>' +
            '<div class="se-field"><label>Apport</label><input class="se-input" name="apport" type="number" value="200000"/></div>' +
            '<div class="se-field"><label>Taux annuel (%)</label><input class="se-input" name="taux" type="number" step="0.05" value="3.4"/></div>' +
            '<div class="se-field"><label>Durée (années)</label><input class="se-input" name="duree" type="number" value="25"/></div>' +
            '<div class="full"><button class="se-btn" type="submit">Calculer</button></div>' +
          '</form>' +
          '<div id="simu-out" style="margin-top:16px"></div>' +
        '</div>' +

        '<div class="se-card">' +
          '<h3>Estimation rapide</h3><p class="se-muted">Fourchette indicative au m², par arrondissement.</p>' +
          '<form data-form="estim" class="se-form-grid" style="margin-top:16px">' +
            '<div class="se-field"><label>Quartier</label><select class="se-select" name="quartier">' +
              QUARTIERS.filter((q) => q.arrondissement).map((q) => '<option value="' + q.id + '">' + q.label + '</option>').join('') +
            '</select></div>' +
            '<div class="se-field"><label>Surface (m²)</label><input class="se-input" name="surface" type="number" value="85"/></div>' +
            '<div class="full"><button class="se-btn" type="submit">Estimer</button></div>' +
          '</form>' +
          '<div id="estim-out" style="margin-top:16px"></div>' +
        '</div>' +

        '<div class="se-card">' +
          '<h3>Comparateur</h3><p class="se-muted">Sélectionnez des biens pour les comparer.</p>' +
          '<form data-form="compare" style="margin-top:12px">' +
            '<select class="se-select" multiple size="6" name="ids" style="height:auto">' +
              tousBiens().filter((b) => b.statut !== 'brouillon').map((b) => '<option value="' + b.id + '"' + (state.compare.indexOf(b.id) > -1 ? ' selected' : '') + '>' + esc(b.titre) + ' — ' + euro(b.prix) + '</option>').join('') +
            '</select>' +
            '<button class="se-btn block" type="submit" style="margin-top:12px">Comparer</button>' +
          '</form>' +
          (compare.length ? compareTable(compare) : '<p class="se-hint" style="margin-top:12px">Aucun bien sélectionné.</p>') +
        '</div>' +

        '<div class="se-card">' +
          '<h3>Données & impression</h3>' +
          '<p class="se-muted">Sauvegardez ou rechargez votre espace, imprimez une fiche.</p>' +
          '<div class="se-grid" style="margin-top:14px;gap:8px">' +
            '<button class="se-btn ghost block" data-act="export">Exporter (JSON)</button>' +
            '<label class="se-btn ghost block" style="cursor:pointer">Importer un JSON<input type="file" accept="application/json" hidden data-upload="import"/></label>' +
            '<button class="se-btn ghost block" data-act="print">Imprimer la fiche de mon bien</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function compareTable(list) {
    const rows = [
      ['Prix', (b) => euro(b.prix)],
      ['€ / m²', (b) => euro(prixM2(b))],
      ['Surface', (b) => num(b.surface) + ' m²'],
      ['Pièces', (b) => b.pieces],
      ['Chambres', (b) => b.chambres],
      ['DPE', (b) => b.dpe],
      ['Quartier', (b) => esc(b.label)],
      ['Statut', (b) => STATUTS[b.statut].label]
    ];
    return '<div style="overflow-x:auto;margin-top:14px"><table class="se-table"><thead><tr><th></th>' +
      list.map((b) => '<th>' + esc(b.titre) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(([label, fn]) => '<tr><td class="se-hint">' + label + '</td>' + list.map((b) => '<td>' + fn(b) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>';
  }

  /* --------------------------------- agence ------------------------------- */

  function viewAgence() {
    const biens = tousBiens().filter((b) => b.statut !== 'brouillon');
    const colonnes = [
      { statut: 'avant-premiere', titre: 'Avant-première' },
      { statut: 'ouvert', titre: 'Ouvert aux visites' },
      { statut: 'sous-offre', titre: 'Sous offre' },
      { statut: 'vendu', titre: 'Vendu' }
    ];
    const valeur = biens.reduce((n, b) => n + b.prix, 0);
    const visits = state.visites.filter((v) => v.statut === 'demandee').length;

    return viewHead('Coulisses', 'Pipeline agence',
      'Vue cabinet : où en est chaque bien, et ce qui attend une décision.') +
      '<div class="se-grid cols-4" style="margin-bottom:18px">' +
        '<div class="se-card se-stat"><span class="se-kicker">Biens au club</span><span class="se-num">' + biens.length + '</span><span class="se-sub">' + colonnes.reduce((n, c) => n + biens.filter((b) => b.statut === c.statut).length, 0) + ' actifs</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Valeur du portefeuille</span><span class="se-num" style="font-size:22px">' + euro(valeur) + '</span><span class="se-sub">prix de présentation</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Visites à organiser</span><span class="se-num">' + visits + '</span><span class="se-sub">demandes en attente</span></div>' +
        '<div class="se-card se-stat"><span class="se-kicker">Offres en cours</span><span class="se-num">' + offresEnCours() + '</span><span class="se-sub">à arbitrer</span></div>' +
      '</div>' +
      '<div class="se-kanban">' +
        colonnes.map((c) => {
          const items = biens.filter((b) => b.statut === c.statut);
          return '<div class="se-col"><h4>' + c.titre + '<span>' + items.length + '</span></h4>' +
            (items.length ? items.map((b) => '<div class="se-mini"><b>' + esc(b.titre) + '</b><span>' + esc(b.label) + ' · ' + euro(b.prix) + '</span></div>').join('') : '<div class="se-hint" style="padding:10px 4px">—</div>') +
          '</div>';
        }).join('') +
      '</div>';
  }

  /* ================================ actions ================================ */

  const actions = {
    'auth-adhesion': () => { try { sessionStorage.setItem('seecret.adhesion.email', state.__pendingEmail || ''); } catch (e) { /* stockage indisponible */ } location.href = 'candidature.html'; },
    'auth-changer': () => { state.__codeEnvoye = false; state.__statutEmail = ''; state.__authErreur = ''; render(); setTimeout(() => { const i = document.getElementById('email'); if (i) i.focus(); }, 30); },
    'auth-renvoyer': () => { if (state.__pendingEmail) authEnvoyerCode(state.__pendingEmail); },
    'send-code': async (el) => {
      const form = el.closest('form');
      const input = form ? form.querySelector('[name="email"]') : null;
      const email = String((input && input.value) || '').trim().toLowerCase();
      if (!email) { toast('Saisissez votre email.', 'warn'); return; }
      try {
        await API.send('POST', '/api/auth/enroll', { email: email, turnstileToken: window.SeecretTurnstile ? await window.SeecretTurnstile.jeton() : '' });
        state.__pendingEmail = email;
        toast('Code envoyé à ' + email + '.', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
    },
    'logout': async () => {
      try { await API.send('POST', '/api/auth/logout'); } catch (e) { /* ignore */ }
      state.session = null; state.membre = null; state.monBien = null; state.docs = []; state.mesNotifications = [];
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      location.href = '/espace.html';
    },
    'notif-lu': async (el) => {
      const id = el.getAttribute('data-id');
      try {
        await API.send('POST', '/api/mes-notifications/' + id + '/lu');
        const n = (state.mesNotifications || []).find((x) => x.id === id);
        if (n) n.lue = true;
        render();
      } catch (e) { toast(e.message || 'Action impossible.', 'warn'); }
    },
    'mon-bien-publier': async (el) => {
      el.disabled = true;
      try {
        const r = await API.send('PATCH', '/api/mon-bien', { statut: 'avant-premiere' });
        state.monBien = Object.assign({}, state.monBien, r.bien || { statut: 'a_valider' });
        render();
        toast('Demande envoyée : votre agent vérifie votre fiche avant sa mise en ligne.', 'ok');
      } catch (e) { el.disabled = false; toast(e.message || 'Envoi impossible.', 'warn'); }
    },
    'visibilite': async (el, cible) => {
      const c = cible === 'avant-premiere' ? 'avant-premiere' : 'ouvert';
      try {
        const r = await API.send('POST', '/api/mon-bien/visibilite', { demande: c });
        state.monBien.statutDemande = c; state.monBien.demandeAt = r.demandeAt || new Date().toISOString();
        render();
        toast(c === 'ouvert' ? 'Demande d’ouverture des visites envoyée à votre agent.' : 'Demande de retour en avant-première envoyée à votre agent.', 'ok');
      } catch (e) { toast(e.message, 'warn'); }
    },
    'visibilite-annuler': async () => {
      try {
        await API.send('DELETE', '/api/mon-bien/visibilite');
        state.monBien.statutDemande = null; state.monBien.demandeAt = null;
        render();
        toast('Demande annulée.', 'ok');
      } catch (e) { toast(e.message, 'warn'); }
    },
    'mb-modifier': () => {
      state.__mbEdition = true; render();
      const f = document.querySelector('.mb-fiche'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'mb-modifier-fermer': () => { state.__mbEdition = false; render(); },
    'mb-photo': (el, k) => { const g = document.querySelector('.mb-page [data-galerie]'); defilerPhotos(g, 0, Number(k) || 0); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    'adhesion-envoyer': async () => {
      try {
        await API.send('POST', '/api/adhesion/submit', {});
        if (state.membre) state.membre.dossierEnvoye = true;
        render();
        toast('Dossier bien reçu. Nos équipes analysent vos documents.', 'ok');
      } catch (e) { toast(e.message || 'Envoi impossible.', 'warn'); }
    },
    'photo-principale': async (el) => {
      const url = el.getAttribute('data-url');
      try {
        const r = await API.send('PATCH', '/api/mon-bien/photos', { principale: url });
        state.monBien.photos = r.photos;
        render();
      } catch (e) { toast(e.message, 'warn'); }
    },
    'photo-suppr': async (el) => {
      const url = el.getAttribute('data-url');
      try {
        const r = await API.send('DELETE', '/api/mon-bien/photos', { url: url });
        state.monBien.photos = r.photos;
        render();
      } catch (e) { toast(e.message, 'warn'); }
    },
    'mon-bien-edit': () => { draftPhotos = (state.monBien && state.monBien.photos ? state.monBien.photos : []).slice(); monBienEdit = true; render(); },
    'mon-bien-annuler': () => { draftPhotos = null; monBienEdit = false; render(); },
    'mon-bien-supprimer': () => {
      if (!confirm('Retirer votre bien du club ?')) return;
      state.monBien = null;
      monBienEdit = false;
      commit();
      toast('Votre bien a été retiré.');
    },
    'modif-open': () => { modal = modifModal(); render(); },
    'mon-bien-sync': () => {
      syncFromParcours(state.profil.email || (state.session && state.session.email));
      commit();
      toast('Fiche synchronisée avec l’agence.', 'ok');
    },
    'mon-bien-statut': () => {
      const b = state.monBien;
      if (!b) return;
      const versOuvert = b.statut !== 'ouvert';
      b.statut = versOuvert ? 'ouvert' : 'avant-premiere';
      if (versOuvert) b.suiveurs = (b.suiveurs || 0) + 1;
      // Notification à l'agent (CRM) : demande de changement de statut.
      pousserDemande({
        id: uid('d'), type: 'statut', bienId: b.id, email: state.profil.email,
        nom: (state.profil.prenom + ' ' + state.profil.nom).trim(),
        message: versOuvert ? 'Demande de mise en visite possible.' : 'Demande de retour en avant-première.',
        statut: versOuvert ? 'ouvert' : 'avant-premiere', source: 'Espace membre', cree: nowISO()
      });
      const biens = readBiens();
      const i = biens.findIndex((x) => (x.email || '').toLowerCase() === (state.profil.email || '').toLowerCase());
      if (i > -1) { biens[i].statutDemande = versOuvert ? 'ouvert' : 'avant-premiere'; writeBiens(biens); }
      commit();
      toast(versOuvert ? 'Demande envoyée à votre agent : passage en visite possible.' : 'Demande de retour en avant-première envoyée.');
    },
    'avis-ouvrir': (el, id) => { state.__avisOuvert = state.__avisOuvert === id ? null : id; state.__avisMotif = ''; state.__avisBaisse = false; commit(); },
    'avis-motif': (el) => { state.__avisMotif = el.getAttribute('data-motif'); commit(); },
    'avis-baisse': () => { state.__avisBaisse = !state.__avisBaisse; commit(); },
    'avis-envoyer': async (el, id) => {
      const corps = id && el.getAttribute('data-annuler') ? { avis: 'annuler' } : { avis: 'pas_pour_moi', motif: state.__avisMotif || 'Autre', siBaisse: !!state.__avisBaisse };
      try {
        const r = await API.send('POST', '/api/catalogue/' + encodeURIComponent(id) + '/avis', corps);
        state.avis = state.avis || {};
        if (r.avis) state.avis[id] = r.avis; else delete state.avis[id];
        state.__avisOuvert = null; commit();
        toast(r.avis ? 'Merci, votre agent en tient compte pour vos prochaines propositions.' : 'Avis retiré.', 'ok');
      } catch (e) { toast((e && e.message) || 'Action impossible pour le moment.', 'warn'); }
    },
    'suivre': async (el, id) => {
      // Mise à jour immédiate à l'écran, puis confirmation par le serveur
      // (compteur partagé entre tous les membres).
      const avant = state.suivis.slice();
      const i = state.suivis.indexOf(id);
      if (i > -1) state.suivis.splice(i, 1); else state.suivis.push(id);
      commit();
      try {
        const r = await API.send('POST', '/api/suivis/' + encodeURIComponent(id));
        const pareil = JSON.stringify((r.suivis || state.suivis).slice().sort()) === JSON.stringify(state.suivis.slice().sort());
        state.suivis = r.suivis || state.suivis;
        const b = state.biens.find((x) => x.id === id);
        if (b) b.suiveurs = r.suiveurs || 0;
        // Le serveur confirme ce qui est déjà affiché : pas de second redessin.
        if (pareil) save(); else commit();
        toast(r.suivi ? 'Bien ajouté à vos favoris.' : 'Bien retiré de vos favoris.', 'ok');
      } catch (e) {
        state.suivis = avant;
        commit();
        toast((e && e.message) || 'Action impossible pour le moment.', 'warn');
      }
    },
    'chat-ouvrir': () => { state.__chatOuvert = true; state.__chatFocus = true; rendreChat(); chargerChat(); planifierChat(); },
    'chat-fermer': () => {
      const ta = document.querySelector('#chat-root textarea'); state.__chatBrouillon = ta ? ta.value : '';
      state.__chatOuvert = false; rendreChat(); planifierChat();
      if (parseRoute().name === 'messages') history.replaceState(null, '', '#/mon-bien');
    },
    'gazette-quartier': (el, id) => {
      state.__filtres = { tri: (state.__filtres || {}).tri, arr: [id] };
      state.__filtresOuverts = true;
      save();
      lastRoute = '';
      location.hash = '#/catalogue';
    },
    'gazette-reestimation': () => {
      state.__chatBrouillon = 'Bonjour, je souhaiterais faire le point sur le prix de mon bien et organiser une réestimation avec vous.';
      actions['chat-ouvrir']();
    },
    'musique-ouvrir': () => { state.__menuOuvert = false; modal = choixMusiqueModal(); render(); },
    'musique-choisir': async (el, id) => { try { await enregistrerMusique({ ambiance: id }); toast('Ambiance « ' + (AMBIANCES.find((a) => a.id === id) || {}).nom + ' » : lancez la lecture dans le lecteur en bas à gauche.', 'ok'); } catch (e) { toast(e.message || 'Impossible', 'warn'); } },
    'musique-non': async () => { state.__musiqueIgnoree = true; try { await enregistrerMusique({ actif: false }); } catch (e) { modal = null; render(); } },
    'musique-replier': () => { state.__musiqueReplie = !state.__musiqueReplie; rendreMusique(); },
    'visite-ouvrir': (el, id) => { ouvrirVisite(bien(id)); },
    'visite-fermer': () => { fermerVisite(); },
    'visite-aller': (el, sens) => {
      if (!visiteEtat) return;
      const n = visiteEtat.bien.visite.etapes.length;
      const cible = visiteEtat.i + Number(sens);
      if (Number(sens) > 0 && visiteEtat.i === n - 1) afficherEtape(0, 1);
      else afficherEtape(cible, Number(sens));
    },
    'visite-piece': (el, i) => { if (visiteEtat) afficherEtape(Number(i), Number(i) >= visiteEtat.i ? 1 : -1); },
    'video-son': (el) => {
      const v = el.parentElement.querySelector('video'); if (!v) return;
      const coupe = !v.muted;
      document.querySelectorAll('[data-video-feed]').forEach((x) => { x.muted = true; });
      document.querySelectorAll('.ed-video-son').forEach((x) => { x.textContent = '🔇'; });
      v.muted = coupe; el.textContent = coupe ? '🔇' : '🔊'; if (!coupe) v.play().catch(() => {});
    },
    'video-voir': (el, id) => {
      const b = bien(id); if (!b || !b.video) return;
      const affiche = (b.photos || [])[0] ? photoSrc(b.photos[0]) : '';
      modal = '<div class="ed-video-modale' + (b.video.format === 'vertical' ? ' vertical' : '') + '"><video src="' + esc(b.video.url) + '" poster="' + esc(affiche) + '" controls autoplay playsinline></video>' +
        '<div class="se-modal-foot"><span class="se-hint">' + esc(b.titre || '') + '</span><button class="se-btn ghost" type="button" data-act="modal-close">Fermer</button></div></div>';
      render();
    },
    'une-defiler': (el, sens) => { const box = el.closest('[data-une]'); uneAller(box, (box.__index || 0) + Number(sens)); },
    'une-aller': (el, i) => { uneAller(el.closest('[data-une]'), Number(i) || 0); },
    'menu-toggle': () => { state.__menuOuvert = !state.__menuOuvert; render(); },
    'bienvenue-ok': () => {
      modal = null;
      state.__tour = 0;
      if (state.membre) state.membre.onboarding = Object.assign({}, state.membre.onboarding, { bienvenue: new Date().toISOString() });
      API.send('POST', '/api/membre/onboarding', { etape: 'bienvenue' }).catch(() => {});
      if (parseRoute().name !== 'accueil') location.hash = '#/accueil'; else render();
    },
    'bienvenue-fermer': () => {
      modal = null;
      if (state.membre) state.membre.onboarding = Object.assign({}, state.membre.onboarding, { bienvenue: new Date().toISOString(), visite: new Date().toISOString() });
      API.send('POST', '/api/membre/onboarding', { etape: 'bienvenue' }).catch(() => {});
      API.send('POST', '/api/membre/onboarding', { etape: 'visite' }).catch(() => {});
      render();
    },
    'bienvenue-revoir': () => { state.__menuOuvert = false; modal = bienvenueModal(); render(); },
    'tour-suivant': () => { state.__tour = (state.__tour || 0) + 1; afficherTour(); },
    'tour-passer': () => { finirTour(); },
    'slide': (el, sens) => { defilerPhotos(el.closest('.ed-card-photo'), Number(sens) || 1); },
    'slide-aller': (el, k) => { defilerPhotos(el.closest('.ed-gallery').querySelector('[data-galerie]'), 0, Number(k) || 0); },
    'filtres-toggle': () => { state.__filtresOuverts = !state.__filtresOuverts; render(); },
    'f-type': (el, t) => {
      const f = state.__filtres = state.__filtres || {};
      const l = (f.types || []).slice(); const i = l.indexOf(t);
      if (i > -1) l.splice(i, 1); else l.push(t);
      f.types = l; commit();
    },
    'f-statut': (el, v) => { (state.__filtres = state.__filtres || {}).statut = v || ''; commit(); },
    'f-epoque': (el, v) => { (state.__filtres = state.__filtres || {}).epoque = v || ''; commit(); },
    'f-ext': () => { const f = state.__filtres = state.__filtres || {}; f.exterieur = !f.exterieur; commit(); },
    'f-ma-recherche': () => { const f = state.__filtres = state.__filtres || {}; f.maRecherche = !f.maRecherche; commit(); },
    'f-pas': (el, sens) => {
      const f = state.__filtres = state.__filtres || {};
      const k = el.getAttribute('data-k');
      f[k] = Math.max(0, Math.min(12, (Number(f[k]) || 0) + Number(sens)));
      commit();
    },
    'f-arr-add': (el, id) => {
      const f = state.__filtres = state.__filtres || {};
      f.arr = (f.arr || []).filter((x) => x !== id).concat([id]);
      commit();
      const inp = document.querySelector('[data-arr-input]'); if (inp) inp.focus();
    },
    'f-arr-del': (el, id) => { const f = state.__filtres = state.__filtres || {}; f.arr = (f.arr || []).filter((x) => x !== id); commit(); },
    'comparer': (el, id) => {
      const i = state.compare.indexOf(id);
      if (i > -1) state.compare.splice(i, 1);
      else { if (state.compare.length >= 4) state.compare.shift(); state.compare.push(id); }
      commit();
    },
    'outils-compare': () => { location.hash = '#/outils'; },
    'more': () => { modal = moreSheet(); render(); },
    'visite-open': (el, id) => { modal = visiteModal(id); render(); },
    'mandat-ouvrir': () => { ouvrirMandat(); },
    'mandat-code': async (el) => {
      const statut = document.querySelector('[data-mandat-statut]');
      el.disabled = true;
      try {
        const r = await API.send('POST', '/api/mandat/code', {});
        if (statut) statut.textContent = 'Code envoyé à ' + r.envoyeA + ' (valable 10 minutes).';
        el.textContent = 'Renvoyer un code';
      } catch (e) {
        if (statut) statut.textContent = e.message || 'Envoi impossible.';
      }
      setTimeout(() => { el.disabled = false; }, 30000);
    },
    'offre-open': (el, id) => { modal = offreModal(id); render(); },
    'finaliser-adhesion': (el) => {
      const m = manquesAdhesion();
      if (m.docsManquants.length) {
        toast('Il vous manque : ' + m.docsManquants.join(', ') + '. Redirection vers votre profil…', 'warn');
        location.hash = '#/profil';
        return;
      }
      if (m.photosManquantes > 0) {
        toast('Il vous manque ' + m.photosManquantes + ' photo(s) de votre bien. Redirection vers « Mon bien »…', 'warn');
        location.hash = '#/mon-bien';
        return;
      }
      if (m.rechercheIncomplete) {
        toast('Il manque des informations dans votre recherche. Redirection vers « Ma recherche »…', 'warn');
        location.hash = '#/recherche';
        return;
      }
      toast('Votre dossier est complet et en cours d’analyse par l’agence.', 'ok');
    },
    'modal-close': (el, id, e) => {
      if (e.target.closest('[data-stop]') && !e.target.hasAttribute('data-act')) return;
      modal = null; render();
    },
    'visite-annuler': (el, id) => {
      const v = state.visites.find((x) => x.id === id);
      if (v) { v.statut = 'annulee'; commit(); toast('Demande de visite annulée.'); }
    },
    'visite-confirmer': (el, id) => {
      const v = state.visites.find((x) => x.id === id);
      if (v) { v.statut = 'confirmee'; commit(); toast('Visite confirmée.'); }
    },
    'offre-accepter': (el, id) => {
      const o = state.offres.find((x) => x.id === id);
      if (!o) return;
      o.statut = 'acceptee';
      state.offres.forEach((x) => { if (x !== o && x.bienId === o.bienId && x.sens === 'recue') x.statut = 'refusee'; });
      const b = bien(o.bienId); if (b && b.mien) b.statut = 'sous-offre';
      commit();
      toast('Offre acceptée. Seecret prend le relais.');
    },
    'offre-refuser': (el, id) => {
      const o = state.offres.find((x) => x.id === id);
      if (o) { o.statut = 'refusee'; commit(); toast('Offre refusée.'); }
    },
    'verifier': (el, key) => {
      el.disabled = true;
      el.textContent = 'Vérification…';
      setTimeout(() => {
        state.profil.verifications[key] = true;
        commit();
        toast('Vérification validée.', 'ok');
      }, 1100);
    },
    'atout': (el) => {
      const pressed = el.getAttribute('aria-pressed') === 'true';
      el.setAttribute('aria-pressed', String(!pressed));
    },
    'photo-del': (el, i) => {
      if (!draftPhotos) return;
      draftPhotos.splice(Number(i), 1);
      render();
    },
    'export': () => downloadJSON(),
    'print': () => window.print(),
    'reset': () => {
      if (!confirm('Réinitialiser la démonstration ? Toutes les données locales seront effacées.')) return;
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = seedState();
      render();
      toast('Démonstration réinitialisée.');
    },
    'filtres-reset': () => { state.__filtres = { tri: (state.__filtres || {}).tri }; commit(); }
  };

  function currentPhotos(form) {
    if (form && form.dataset.photos) { try { return JSON.parse(form.dataset.photos); } catch (e) { return []; } }
    return (state.monBien && state.monBien.photos ? state.monBien.photos.slice() : []);
  }

  function moreSheet() {
    return '<h3>Menu</h3><p class="se-muted">Tout l’espace.</p>' +
      '<div class="se-list se-more-sheet">' +
        '<a class="se-list-item" href="#/offres" data-act="modal-close" style="text-decoration:none;color:inherit;padding:14px 4px">' + ICONS.tag + '<span style="flex:1;margin-left:10px">Offres</span>' + (offresRecues() ? '<span class="se-badge offer">' + offresRecues() + '</span>' : '') + '</a>' +
        '<a class="se-list-item" href="#/agence" style="text-decoration:none;color:inherit;padding:14px 4px">' + ICONS.users + '<span style="flex:1;margin-left:10px">Pipeline agence</span></a>' +
        '<a class="se-list-item" href="#/outils" style="text-decoration:none;color:inherit;padding:14px 4px">' + ICONS.tools + '<span style="flex:1;margin-left:10px">Outils</span></a>' +
        '<a class="se-list-item" href="#/profil" style="text-decoration:none;color:inherit;padding:14px 4px">' + ICONS.user + '<span style="flex:1;margin-left:10px">Mon profil</span></a>' +
        '<a class="se-list-item" href="index.html" style="text-decoration:none;color:inherit;padding:14px 4px">' + ICONS.out + '<span style="flex:1;margin-left:10px">Voir le site</span></a>' +
      '</div>';
  }

  function visiteModal(id) {
    const b = bien(id);
    const demain = new Date(Date.now() + 24 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const min = demain.getFullYear() + '-' + pad(demain.getMonth() + 1) + '-' + pad(demain.getDate()) + 'T08:00';
    const champ = (n, requis) => '<input class="se-input" type="datetime-local" name="creneau' + n + '" min="' + min + '" step="900"' + (requis ? ' required' : '') + ' style="margin-top:6px"/>';
    return '<h3>Demander une visite</h3><p class="se-muted">' + esc(b ? b.titre : '') + ' · ' + esc(b ? b.label : '') + '</p>' +
      '<form data-form="visite" data-bien="' + id + '">' +
        '<div class="se-field"><label>Vos disponibilités (jusqu’à 3 créneaux)</label>' + champ(1, true) + champ(2, false) + champ(3, false) + '</div>' +
        '<div class="se-field" style="margin-top:14px"><label>Message à l’agent (optionnel)</label><textarea class="se-textarea" name="note" style="min-height:80px" placeholder="Je suis disponible en fin de journée…"></textarea></div>' +
        '<p class="se-hint" style="margin-top:10px">' + (state.mandatActif ? 'Votre mandat de recherche est signé : l’agent confirme le créneau et vous envoie l’adresse par email et WhatsApp.' : 'Étape suivante : la signature en ligne de votre mandat de recherche (gratuit, honoraires dus uniquement à l’achat). L’adresse vous est envoyée à la confirmation de la visite.') + '</p>' +
        '<div class="se-modal-foot"><button class="se-btn ghost" type="button" data-act="modal-close">Annuler</button><button class="se-btn" type="submit">Envoyer la demande</button></div>' +
      '</form>';
  }

  // ---- Mandat de recherche : lecture, code par email, signature ----
  function mandatModal(info) {
    if (!info) return '<h3>Mandat de recherche</h3><p class="se-muted">Chargement du mandat…</p>';
    if (info.indisponible) {
      return '<h3>Demande enregistrée</h3><p class="se-muted">' + esc(info.message) + '</p><div class="se-modal-foot"><button class="se-btn" type="button" data-act="modal-close">Fermer</button></div>';
    }
    if (info.signeOk) {
      const m = info.mandat || {};
      return '<h3>Mandat signé</h3>' +
        '<p class="se-muted">Mandat n° ' + esc(m.numero || '') + ' signé le ' + esc(dateFR(m.signeLe)) + '. Une copie vient de vous être envoyée par email.</p>' +
        '<p style="margin-top:10px">Votre agent confirme maintenant le créneau de visite : vous recevrez <b>l’heure et l’adresse</b> par email et par WhatsApp.</p>' +
        (info.visitePossible && !info.visitePossible.ok ? '<p class="se-hint" style="margin-top:8px">' + esc(info.visitePossible.raison) + '</p>' : '') +
        '<div class="se-modal-foot"><a class="se-btn ghost" href="/api/mandat/' + encodeURIComponent(m.id || '') + '/document" target="_blank" rel="noopener">Voir mon mandat</a><button class="se-btn" type="button" data-act="modal-close">Fermer</button></div>';
    }
    if (info.mandat && info.mandat.statut === 'signe') {
      return '<h3>Mandat déjà signé</h3><p class="se-muted">Votre mandat de recherche n° ' + esc(info.mandat.numero) + ' est valable jusqu’au ' + esc(dateFR(info.mandat.expireLe)) + '. Votre agent confirme la visite et vous envoie l’adresse.</p><div class="se-modal-foot"><button class="se-btn" type="button" data-act="modal-close">Fermer</button></div>';
    }
    return '<h3>Signez votre mandat de recherche</h3>' +
      '<p class="se-muted">Gratuit, sans engagement d’achat : les honoraires ne sont dus qu’à la signature de l’acte de vente d’un bien présenté par l’agence. Ce mandat permet à votre agent de vous transmettre l’adresse et d’organiser la visite.</p>' +
      '<div class="se-mandat-texte">' + (info.apercu || '') + '</div>' +
      '<form data-form="mandat-signer" style="margin-top:14px">' +
        '<div class="se-field"><label>Votre adresse postale</label><input class="se-input" name="adresse" autocomplete="street-address" required placeholder="12 rue de l’Exemple, 75011 Paris"/></div>' +
        '<label class="se-switch" style="margin:12px 0 6px;align-items:flex-start"><input type="checkbox" name="accepte" required/> <span>J’ai lu le mandat de recherche et j’en accepte les termes.</span></label>' +
        '<label class="se-switch" style="margin:6px 0;align-items:flex-start"><input type="checkbox" name="demarrage" checked/> <span>Je demande que les visites puissent avoir lieu avant la fin de mon délai de rétractation de 14 jours (je conserve mon droit de rétractation).</span></label>' +
        '<div class="se-row" style="gap:8px;margin-top:12px;align-items:flex-end;flex-wrap:wrap">' +
          '<button class="se-btn ghost" type="button" data-act="mandat-code">Recevoir mon code par email</button>' +
          '<span class="se-hint" data-mandat-statut></span>' +
        '</div>' +
        '<div class="se-field" style="margin-top:12px"><label>Code reçu par email</label><input class="se-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required placeholder="6 chiffres"/></div>' +
        '<div class="se-modal-foot"><button class="se-btn ghost" type="button" data-act="modal-close">Plus tard</button><button class="se-btn" type="submit">Signer le mandat</button></div>' +
      '</form>';
  }

  async function ouvrirMandat() {
    modal = mandatModal(null);
    render();
    try {
      const info = await API.get('/api/mandat');
      if (info.mandat && info.mandat.statut === 'signe') state.mandatActif = info.mandat;
      modal = mandatModal(info);
    } catch (e) {
      modal = '<h3>Mandat indisponible</h3><p class="se-muted">' + esc(e.message || 'Réessayez dans un instant.') + '</p><div class="se-modal-foot"><button class="se-btn" type="button" data-act="modal-close">Fermer</button></div>';
    }
    render();
  }

  function offreModal(id) {
    const b = bien(id);
    const prix = b ? b.prix : 0;
    return '<h3>Faire une offre</h3><p class="se-muted">' + esc(b ? b.titre : '') + ' · prix affiché ' + euro(prix) + '</p>' +
      '<form data-form="offre" data-bien="' + id + '">' +
        '<div class="se-field"><label>Votre offre</label><input class="se-input" name="montant" type="number" value="' + Math.round(prix * 0.97) + '"/></div>' +
        '<div class="se-chips" style="margin-top:10px">' +
          [-5, -3, -1, 0].map((d) => '<button type="button" class="se-chip" data-act="offre-preset" data-id="' + d + '">' + (d === 0 ? 'Prix demandé' : d + ' %') + '</button>').join('') +
        '</div>' +
        '<div class="se-field" style="margin-top:14px"><label>Message</label><textarea class="se-textarea" name="message" style="min-height:80px" placeholder="Financement validé, disponible rapidement…"></textarea></div>' +
        '<div class="se-modal-foot"><button class="se-btn ghost" type="button" data-act="modal-close">Annuler</button><button class="se-btn" type="submit">Envoyer mon offre</button></div>' +
      '</form>';
  }

  // Les demandes des membres arrivent dans la boîte du CRM agence.
  function pousserDemande(demande) {
    try {
      const list = JSON.parse(localStorage.getItem('seecret.demandes.v1') || '[]');
      list.unshift(demande);
      localStorage.setItem('seecret.demandes.v1', JSON.stringify(list.slice(0, 60)));
    } catch (e) { /* stockage indisponible */ }
  }

  function downloadJSON() {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'seecret-espace-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Export prêt.');
  }

  /* ================================ events ================================ */

  document.addEventListener('click', (e) => {
    // Un bouton « submit » dans une modale ne doit jamais être intercepté :
    // le fond de la modale porte data-act="modal-close", et le
    // preventDefault() ci-dessous annulait l'envoi de TOUS les formulaires
    // affichés en modale (demande de visite, offre, mandat…).
    if (e.target.closest('button[type="submit"], input[type="submit"]')) return;
    if (state.__menuOuvert && !e.target.closest('.ed-menu')) { state.__menuOuvert = false; render(); }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const zoneProtegee = e.target.closest('[data-stop]');
    if (zoneProtegee && !zoneProtegee.contains(el)) return;
    const act = el.getAttribute('data-act');
    if (act === 'offre-preset') {
      const form = el.closest('form');
      const b = bien(form.getAttribute('data-bien'));
      const d = Number(el.getAttribute('data-id'));
      form.querySelector('[name="montant"]').value = Math.round(b.prix * (1 + d / 100));
      return;
    }
    const fn = actions[act];
    if (!fn) return;
    e.preventDefault();
    fn(el, el.getAttribute('data-id'), e);
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.getAttribute('data-form');
    const data = new FormData(form);

    if (kind === 'musique-lien') {
      const lien = String(data.get('lien') || '').trim();
      if (!lien) return;
      try { await enregistrerMusique({ lien: lien }); toast('Votre playlist est prête : lancez la lecture dans le lecteur en bas à gauche.', 'ok'); } catch (err) { toast(err.message || 'Lien non reconnu', 'warn'); }
      return;
    }

    if (kind === 'chat') {
      const texte = String(data.get('texte') || '').trim();
      if (!texte) return;
      const bouton = form.querySelector('button'); bouton.disabled = true;
      try {
        const r = await API.send('POST', '/api/mes-messages', { texte: texte });
        state.chat = state.chat || { messages: [] };
        state.chat.messages = (state.chat.messages || []).concat([r.message]);
        form.querySelector('textarea').value = '';
        state.__chatBrouillon = '';
        state.__chatFocus = true;
        rendreChat();
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); bouton.disabled = false; }
      return;
    }

    if (kind === 'auth-email') {
      const email = String(data.get('email') || '').trim().toLowerCase();
      if (!email) return;
      try {
        await API.send('POST', '/api/auth/enroll', { email: email, turnstileToken: window.SeecretTurnstile ? await window.SeecretTurnstile.jeton() : '' });
        state.__pendingEmail = email;
        state.__lienEnvoye = true;
        render();
      } catch (err) {
        toast(err.message || 'Envoi impossible.', 'warn');
      }
      return;
    }

    if (kind === 'auth-etape-email') {
      const email = String(data.get('email') || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { state.__authErreur = 'Saisissez un email valide.'; render(); return; }
      await authEnvoyerCode(email);
      return;
    }
    if (kind === 'auth-code') {
      const email = String(data.get('email') || '').trim().toLowerCase();
      const code = String(data.get('code') || '').replace(/\D/g, '').slice(0, 6);
      if (!email || code.length !== 6) { toast('Email et code à 6 chiffres requis.', 'warn'); return; }
      try {
        const rc = await API.send('POST', '/api/auth/verify-code', { email: email, code: code });
        location.href = suiteConnexion(rc && rc.redirect);
      } catch (err) {
        state.__authErreur = err.message || 'Code invalide.';
        render();
      }
      return;
    }

    if (kind === 'mon-bien') {
      try {
        const mbA = state.monBien || {};
        const cpA = [mbA.codePostal, mbA.ville].filter(Boolean).join(' ');
        const adrA = mbA.adresse && cpA && mbA.adresse.indexOf(mbA.codePostal || mbA.ville) > -1 ? mbA.adresse : [mbA.adresse, cpA].filter(Boolean).join(', ');
        const changes = [['surface', 'Surface', mbA.surface, ' m²'], ['pieces', 'Pièces', mbA.pieces, ''], ['chambres', 'Chambres', mbA.chambres, ''], ['etage', 'Étage', mbA.etage, ''], ['adresse', 'Adresse', adrA, '']]
          .filter((c) => String(data.get(c[0]) || '').trim() !== String(c[2] == null ? '' : c[2]).trim())
          .map((c) => c[1] + ' : ' + (c[2] === '' || c[2] == null ? '—' : c[2] + c[3]) + ' → ' + String(data.get(c[0]) || '').trim() + c[3]);
        await API.send('POST', '/api/mon-bien/modification', {
          type: 'Modification',
          message: 'Demande de modification de mon bien' + (changes.length ? ' (' + changes.join(' ; ') + ')' : ''),
          titre: String(data.get('titre') || ''),
          prix: Number(data.get('prix')) || 0,
          description: String(data.get('description') || ''),
          coupDeCoeur: String(data.get('coupDeCoeur') || '')
        });
        state.__mbEdition = false; render();
        toast('Votre demande de modification a été envoyée à votre agent pour validation.', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
      return;
    }

    if (kind === 'mon-recherche') {
      try {
        const checked = (name) => Array.prototype.slice.call(form.querySelectorAll('input[name="' + name + '"]:checked')).map((c) => c.value);
        const typesChoisis = checked('type');
        const type = typesChoisis[0] || '';
        const payload = {
          prixMax: Number(data.get('prixMax')) || 0,
          piecesMin: Number(data.get('piecesMin')) || 0,
          surfaceMin: Number(data.get('surfaceMin')) || 0,
          surfaceMax: Number(data.get('surfaceMax')) || 0,
          quartiers: checked('quartier'),
          type: type,
          types: typesChoisis,
          etageMin: Number(data.get('etageMin')) || 0,
          etageMax: Number(data.get('etageMax')) || 0,
          etat: String(data.get('etat') || ''),
          dpe: String(data.get('dpe') || ''),
          plus: checked('plus'),
          annexes: checked('plus').filter((x) => ['Balcon', 'Terrasse', 'Jardin', 'Parking', 'Cave', 'Ascenseur'].indexOf(x) > -1),
          redhibitoires: checked('redhib'),
          bienAVendre: !!form.querySelector('input[name="bienAVendre"]:checked'),
          prixVenteEstime: Number(data.get('prixVenteEstime')) || 0
        };
        const r = await API.send('PATCH', '/api/mon-recherche', payload);
        state.recherche = Object.assign({}, state.recherche, r.recherche);
        render();
        toast('Votre recherche a bien été mise à jour.', 'ok');
      } catch (err) { toast(err.message || 'Mise à jour impossible.', 'warn'); }
      return;
    }

    if (kind === 'bien') {
      const photos = (draftPhotos || []).slice();
      const obj = {
        id: (state.monBien && state.monBien.id) || uid('m'),
        type: data.get('type'),
        quartier: data.get('quartier'),
        label: nomQuartier(String(data.get('quartier'))),
        titre: String(data.get('titre') || 'Mon bien').trim() || 'Mon bien',
        surface: Number(data.get('surface')) || 0,
        pieces: Number(data.get('pieces')) || 0,
        chambres: Number(data.get('chambres')) || 0,
        sdb: Number(data.get('sdb')) || 0,
        etage: String(data.get('etage') || ''),
        dpe: data.get('dpe'),
        prix: Number(data.get('prix')) || 0,
        description: String(data.get('description') || ''),
        atouts: $$('.se-chip[aria-pressed="true"]', form).map((c) => c.getAttribute('data-id')),
        photos: photos,
        statut: data.get('statut'),
        adresseMasquee: data.get('adresseMasquee') === 'on',
        suiveurs: (state.monBien && state.monBien.suiveurs) || 0,
        cree: (state.monBien && state.monBien.cree) || nowISO(),
        mien: true
      };
      if (!obj.surface || !obj.prix) { toast('Surface et prix sont nécessaires.', 'warn'); return; }
      const first = !state.monBien;
      state.monBien = obj;
      if (first && obj.statut !== 'brouillon') seedInterest(obj);
      monBienEdit = false;
      draftPhotos = null;
      commit();
      toast(first ? 'Bien déposé. Bienvenue au club.' : 'Fiche mise à jour.', 'ok');
      location.hash = '#/mon-bien';
      return;
    }

    if (kind === 'visite') {
      const bienId = form.getAttribute('data-bien');
      const creneaux = ['creneau1', 'creneau2', 'creneau3'].map((k) => String(data.get(k) || '')).filter(Boolean);
      const creneau = creneaux.map((c) => c.replace('T', ' à ')).join(' · ');
      const note = String(data.get('note') || '');
      // La demande part vraiment vers le serveur (et donc vers l'agent dans
      // le CRM) depuis cette correction — avant, elle n'était écrite que
      // dans le localStorage du navigateur du membre et n'arrivait jamais
      // à l'agence. Le serveur refuse aussi la demande si le bien est
      // encore en avant-première (pas encore ouvert aux visites).
      try {
        if (!creneaux.length) { toast('Proposez au moins un créneau.', 'warn'); return; }
        const rep = await API.send('POST', '/api/visites', { bienId: bienId, creneaux: creneaux, note: note });
        state.visites.unshift({
          id: uid('v'), bienId: bienId, sens: 'envoyee', creneau: creneau,
          note: note, statut: 'demandee', at: nowISO(), demandeur: (state.profil.prenom + ' ' + state.profil.nom).trim()
        });
        commit();
        if (rep.mandatRequis) { await ouvrirMandat(); return; }
        modal = null;
        render();
        toast('Demande envoyée. Votre agent confirme le créneau et vous envoie l’adresse.');
      } catch (e) {
        toast((e && e.message) || 'Demande impossible pour l’instant.', 'warn');
      }
      return;
    }

    if (kind === 'mandat-signer') {
      const bouton = form.querySelector('button[type="submit"]');
      if (bouton) bouton.disabled = true;
      try {
        const res = await API.send('POST', '/api/mandat/signer', {
          adresse: String(data.get('adresse') || ''),
          accepte: data.get('accepte') === 'on',
          demarrageAnticipe: data.get('demarrage') === 'on',
          code: String(data.get('code') || '')
        });
        state.mandatActif = res.mandat;
        modal = mandatModal({ signeOk: true, mandat: res.mandat, visitePossible: res.visitePossible });
        render();
      } catch (err) {
        if (bouton) bouton.disabled = false;
        toast(err.message || 'Signature impossible.', 'warn');
      }
      return;
    }

    if (kind === 'offre') {
      const bienId = form.getAttribute('data-bien');
      const montant = Number(data.get('montant'));
      if (!montant) { toast('Indiquez un montant.', 'warn'); return; }
      try {
        await API.send('POST', '/api/offres', {
          bienId: bienId,
          montant: montant,
          message: String(data.get('message') || '')
        });
        modal = null;
        render();
        chargerJournal().then(() => render());
        toast('Votre offre a été transmise à l’agence (statut : en attente).', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
      return;
    }

    if (kind === 'message') {
      const texte = String(data.get('texte') || '').trim();
      if (!texte) return;
      state.messages.push({ de: 'moi', texte: texte, at: nowISO() });
      form.reset();
      save();
      render();
      setTimeout(() => {
        state.messages.push({ de: 'agent', texte: 'Bien noté. Je regarde et je reviens vers vous rapidement.', at: nowISO() });
        save();
        render();
      }, 1400);
      return;
    }

    if (kind === 'modification') {
      const type = String(data.get('type') || '');
      const message = String(data.get('message') || '');
      const prix = Number(data.get('prix')) || 0;
      if (!message && !prix) { toast('Décrivez la modification souhaitée.', 'warn'); return; }
      try {
        await API.send('POST', '/api/mon-bien/modification', { type: type, message: message, prix: prix });
        modal = null;
        toast('Demande envoyée à votre agent.', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
      return;
    }

    if (kind === 'profil') {
      state.profil.prenom = String(data.get('prenom') || '');
      state.profil.nom = String(data.get('nom') || '');
      state.profil.email = String(data.get('email') || '');
      state.profil.tel = String(data.get('tel') || '');
      state.profil.ville = String(data.get('ville') || '');
      commit();
      toast('Profil enregistré.', 'ok');
      return;
    }

    if (kind === 'simu') {
      const prix = Number(data.get('prix')) || 0;
      const apport = Number(data.get('apport')) || 0;
      const taux = Number(data.get('taux')) || 0;
      const annees = Number(data.get('duree')) || 0;
      const notaire = Math.round(prix * 0.075);
      const emprunt = Math.max(prix + notaire - apport, 0);
      const r = taux / 100 / 12;
      const n = annees * 12;
      const mensualite = r > 0 ? (emprunt * r) / (1 - Math.pow(1 + r, -n)) : emprunt / n;
      const total = mensualite * n;
      $('#simu-out').innerHTML = '<div class="se-grid cols-2">' +
        stat('Mensualité', euro(Math.round(mensualite))) +
        stat('Frais de notaire', euro(notaire)) +
        stat('Montant emprunté', euro(Math.round(emprunt))) +
        stat('Coût total du crédit', euro(Math.round(total - emprunt))) +
        '</div>';
      return;
    }

    if (kind === 'estim') {
      const q = QUARTIERS.find((x) => x.id === data.get('quartier'));
      const surface = Number(data.get('surface')) || 0;
      const pm2 = PRIX_M2[q.arrondissement] || 10000;
      const centre = Math.round((surface * pm2) / 1000) * 1000;
      $('#estim-out').innerHTML = '<div class="se-grid cols-2">' +
        stat('Prix conseillé', euro(centre)) +
        stat('Fourchette', euro(Math.round(centre * 0.92 / 1000) * 1000) + ' – ' + euro(Math.round(centre * 1.08 / 1000) * 1000)) +
        '</div><p class="se-hint" style="margin-top:10px">Ordre de grandeur : le prix réel dépend de l’étage, de la vue et de l’état.</p>';
      return;
    }

    if (kind === 'compare') {
      const ids = Array.prototype.slice.call(form.querySelector('[name="ids"]').selectedOptions).map((o) => o.value);
      state.compare = ids.slice(0, 4);
      commit();
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.__tour != null) { finirTour(); return; }
    if (e.key === 'Enter' && !e.shiftKey && e.target.closest && e.target.closest('.ed-chat-saisie')) {
      e.preventDefault();
      const f = e.target.closest('form'); if (f.requestSubmit) f.requestSubmit(); else f.querySelector('button').click();
      return;
    }
    if (e.key === 'Escape' && state.__chatOuvert) { actions['chat-fermer'](); return; }
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-arr-input')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const premier = e.target.parentNode.querySelector('[data-arr-suggest] button');
      if (premier) premier.click();
    }
  });

  // Photos des cartes : flèches, et défilement lent automatique au survol.
  function defilerPhotos(box, sens, aller) {
    if (!box) return;
    const imgs = box.querySelectorAll('.ed-slide');
    if (imgs.length < 2) return;
    let i = Array.prototype.findIndex.call(imgs, (x) => x.classList.contains('on'));
    i = aller != null ? aller : (i + sens + imgs.length) % imgs.length;
    imgs.forEach((x, k) => x.classList.toggle('on', k === i));
    box.querySelectorAll('.ed-slide-dots i').forEach((x, k) => x.classList.toggle('on', k === i));
    const compte = box.querySelector('.ed-slide-compte'); if (compte) compte.textContent = (i + 1) + ' / ' + imgs.length;
    const vig = box.parentNode && box.parentNode.querySelector('.ed-vignettes');
    if (vig && box.hasAttribute('data-galerie')) vig.querySelectorAll('button').forEach((x, k) => x.classList.toggle('on', k === i));
  }
  // Glisser pour changer de photo, au doigt comme à la souris, en plus des
  // flèches : photos des biens (catalogue, fiche) et bandeau de la Gazette.
  // Un glissement ne compte pas comme un clic (on ne quitte pas la page).
  let glisse = null; let glisseFin = 0;
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || (e.target.closest && e.target.closest('button'))) return;
    const box = e.target.closest && e.target.closest('.ed-card-photo[data-slides], .ed-gallery-main, [data-une]');
    if (!box) return;
    glisse = { box: box, x: e.clientX, y: e.clientY };
  }, true);
  document.addEventListener('pointerup', (e) => {
    const g = glisse; glisse = null;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (Math.abs(dx) < 34 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const sens = dx < 0 ? 1 : -1;
    if (g.box.hasAttribute('data-une')) uneAller(g.box, (g.box.__index || 0) + sens);
    else defilerPhotos(g.box, sens);
    glisseFin = Date.now();
  }, true);
  document.addEventListener('pointercancel', () => { glisse = null; }, true);
  document.addEventListener('click', (e) => {
    if (Date.now() - glisseFin < 377 && e.target.closest && e.target.closest('.ed-card-photo, .ed-gallery-main, [data-une]')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.ed-card-photo, .ed-gallery-main, [data-une]')) e.preventDefault(); });
  // Toutes les photos remplissent un cadre horizontal (recadrage centré) ;
  // une photo verticale est simplement cadrée un peu plus haut que le centre.
  function ajusterCadre(img) {
    if (!img || !img.naturalWidth) return;
    img.parentNode.classList.toggle('vertical', img.naturalWidth / img.naturalHeight < 1);
  }
  document.addEventListener('load', (e) => { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-cadre')) ajusterCadre(e.target); }, true);
  let survolPhotos = null;
  document.addEventListener('pointerenter', (e) => {
    const box = e.target && e.target.classList && e.target.classList.contains('ed-card-photo') ? e.target : null;
    if (!box || e.pointerType === 'touch' || Number(box.getAttribute('data-slides')) < 2) return;
    clearInterval(survolPhotos);
    survolPhotos = setInterval(() => { if (box.isConnected) defilerPhotos(box, 1); else clearInterval(survolPhotos); }, 2200);
  }, true);
  document.addEventListener('pointerleave', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('ed-card-photo')) clearInterval(survolPhotos);
  }, true);
  window.addEventListener('resize', () => { if (state.__tour != null) afficherTour(); });

  document.addEventListener('input', (e) => {
    { const fm = e.target && e.target.closest && e.target.closest('form[data-form="mon-recherche"]'); const z = fm && fm.querySelector('[data-compteur-membre]'); if (z) z.innerHTML = compteurMembreTexte(criteresMembreFormulaire(fm)); }
    const live = e.target.getAttribute('data-live');
    if (live === 'prix') {
      const form = e.target.closest('form');
      const q = form.querySelector('[name="quartier"]').value;
      const surface = Number(form.querySelector('[name="surface"]').value) || 0;
      const prix = Number(form.querySelector('[name="prix"]').value) || 0;
      const out = $('#prix-conseil');
      if (!out) return;
      const info = QUARTIERS.find((x) => x.id === q);
      const pm2 = PRIX_M2[info.arrondissement] || 10000;
      const conseil = Math.round((surface * pm2) / 1000) * 1000;
      out.textContent = conseil
        ? 'Conseil : environ ' + euro(conseil) + ' (' + euro(pm2) + '/m² dans ' + info.label + ')' + (prix ? ' · vous êtes à ' + pct(prix, conseil) + ' % de cette référence' : '')
        : 'Renseignez la surface et le quartier.';
    }

    if (e.target.hasAttribute('data-arr-input')) {
      const boite = e.target.parentNode.querySelector('[data-arr-suggest]');
      const sugg = suggestionsArr(e.target.value);
      boite.innerHTML = sugg.map((x, i) => '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-act="f-arr-add" data-id="' + x.id + '">' + esc(x.libelle) + '</button>').join('') ||
        (e.target.value.trim() ? '<span class="se-hint">Aucun secteur ne correspond.</span>' : '');
      boite.hidden = !e.target.value.trim();
      return;
    }

    const filter = e.target.getAttribute('data-filter');
    if (filter) {
      state.__filtres = state.__filtres || {};
      state.__filtres[filter] = e.target.value;
      const texte = e.target.tagName === 'INPUT';
      clearTimeout(window.__filtreT);
      window.__filtreT = setTimeout(() => {
        save(); render();
        const el = $('[data-filter="' + filter + '"]');
        if (el && texte) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (err) { /* champ numérique */ } }
      }, texte ? 350 : 0);
    }
  });

  // Photos de Mon bien déplacées à la souris ou au doigt (tri-photos.js).
  document.addEventListener('tri-photos', async (e) => {
    if (e.detail.cle !== 'mon-bien' || !state.monBien) return;
    const ordre = window.TriPhotos.reordonner(state.monBien.photos || [], e.detail.de, e.detail.vers);
    try {
      const r = await API.send('PATCH', '/api/mon-bien/photos', { ordre: ordre });
      state.monBien.photos = r.photos;
    } catch (err) { toast(err.message, 'warn'); }
    render();
  });
  document.addEventListener('change', async (e) => {
    { const fm = e.target && e.target.closest && e.target.closest('form[data-form="mon-recherche"]'); const z = fm && fm.querySelector('[data-compteur-membre]'); if (z) z.innerHTML = compteurMembreTexte(criteresMembreFormulaire(fm)); }
    const docType = e.target.getAttribute('data-doc');
    if (docType) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('type', docType);
      fd.append('fichier', file);
      try {
        await API.upload('/api/documents', fd);
        const d = await API.get('/api/documents');
        state.docs = d.documents || [];
        render();
        toast('Document reçu. L’agence va le vérifier.', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
      return;
    }

    if (e.target.hasAttribute('data-photos')) {
      const files = Array.prototype.slice.call(e.target.files || []);
      if (!files.length) return;
      const fd = new FormData();
      files.slice(0, 8).forEach((f) => fd.append('photos', f));
      try {
        const r = await API.upload('/api/mon-bien/photos', fd);
        state.monBien.photos = r.photos;
        render();
        toast('Photos ajoutées.', 'ok');
      } catch (err) { toast(err.message || 'Envoi impossible.', 'warn'); }
      return;
    }

    if (e.target.getAttribute('name') === 'exterieur') {
      const box = document.getElementById('champ-surf-ext');
      if (box) box.style.display = e.target.value && e.target.value !== 'Aucun' ? '' : 'none';
    }

    const notif = e.target.getAttribute('data-notif');
    if (notif) {
      state.profil.notifs[notif] = e.target.checked;
      save();
      toast('Notification ' + (e.target.checked ? 'activée' : 'désactivée') + '.');
      return;
    }

    if (e.target.getAttribute('data-upload') === 'photos') {
      const files = Array.prototype.slice.call(e.target.files || []).slice(0, 8);
      if (draftPhotos === null) draftPhotos = [];
      const list = draftPhotos;
      let pending = files.length;
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const max = 1100;
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            list.push(canvas.toDataURL('image/jpeg', 0.72));
            pending--;
            if (pending <= 0) render();
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      return;
    }

    if (e.target.getAttribute('data-upload') === 'import') {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          state = Object.assign(seedState(), parsed);
          save();
          render();
          toast('Données importées.', 'ok');
        } catch (err) { toast('Fichier illisible.', 'warn'); }
      };
      reader.readAsText(file);
      return;
    }

    if (e.target.matches('[data-filter]')) {
      state.__filtres = state.__filtres || {};
      state.__filtres[e.target.getAttribute('data-filter')] = e.target.value;
      save();
      render();
    }
  });

  window.addEventListener('hashchange', () => { modal = null; render(); });

  /* ---------------------------- données de départ -------------------------- */

  function seedInterest(b) {
    // Quand le bien est publié, le club réagit : 2 offres reçues + 1 demande de visite.
    const acheteurs = ['Membre vérifié · Paris 6ᵉ', 'Membre vérifié · Neuilly', 'Membre vérifié · Lyon'];
    b.suiveurs = Math.max(b.suiveurs || 0, 3);
    for (let i = 0; i < 2; i++) {
      state.offres.push({
        id: uid('o'), bienId: b.id, sens: 'recue', montant: Math.round(b.prix * (0.96 - i * 0.02)),
        message: i === 0 ? 'Financement validé, disponible rapidement.' : 'Offre ferme, sous réserve de la visite.',
        statut: 'recue', at: nowISO(), auteur: acheteurs[i]
      });
    }
    state.visites.push({
      id: uid('v'), bienId: b.id, sens: 'recue', creneau: 'Samedi 8 novembre, 10 h',
      note: '', statut: 'demandee', at: nowISO(), demandeur: acheteurs[2]
    });
  }

  /* -------------------------------- démarrage ------------------------------ */

  demarrer();
})();

setInterval(() => {
  const hero = document.querySelector('[data-hero]');
  if (!hero) return;
  const slides = Array.prototype.slice.call(hero.querySelectorAll('.ed-hero-slide'));
  const dots = Array.prototype.slice.call(hero.querySelectorAll('[data-hero-dot]'));
  if (!slides.length) return;
  const cur = slides.findIndex((x) => x.classList.contains('on'));
  const next = (cur + 1) % slides.length;
  slides.forEach((x) => x.classList.remove('on'));
  dots.forEach((x) => x.classList.remove('on'));
  slides[next].classList.add('on');
  if (dots[next]) dots[next].classList.add('on');
}, 4500);
