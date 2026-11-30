// Synchronisation du planning avec le calendrier iPhone (iCloud, CalDAV).
//
// - Le CRM tient un calendrier « Seecret » dans iCloud : visites confirmées et
//   rendez-vous du planning y sont écrits, avec un UID stable.
// - Ce que l'agent crée ou modifie dans ce calendrier sur l'iPhone revient au
//   planning (les rendez-vous ; une visite confirmée reste pilotée par le CRM,
//   car l'acquéreur et le propriétaire ont reçu l'horaire).
// - Les autres calendriers iCloud servent à afficher les créneaux occupés.
//
// Identifiants : ICLOUD_EMAIL et ICLOUD_MOT_DE_PASSE_APP (mot de passe pour
// application, créé sur appleid.apple.com), uniquement dans les variables du
// serveur. ICLOUD_CALDAV_URL permet de tester contre un autre serveur CalDAV.
'use strict';

const TZ = 'Europe/Paris';
const NOM_CALENDRIER = 'Seecret';

function configIcloud() {
  const user = String(process.env.ICLOUD_EMAIL || '').trim();
  const pass = String(process.env.ICLOUD_MOT_DE_PASSE_APP || '').trim();
  if (!user || !pass) return null;
  return { user: user, pass: pass, url: String(process.env.ICLOUD_CALDAV_URL || 'https://caldav.icloud.com/').trim() };
}

// ---- Dates : le CRM manipule des heures locales de Paris « AAAA-MM-JJTHH:MM ».
function pad(n) { return String(n).padStart(2, '0'); }
// Décalage de Paris (en minutes) à un instant UTC donné.
function decalageParis(dateUtc) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(dateUtc);
  const v = {}; p.forEach((x) => { v[x.type] = x.value; });
  const commeUtc = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute);
  return Math.round((commeUtc - Math.floor(dateUtc.getTime() / 60000) * 60000) / 60000);
}
function utcVersParis(dateUtc) {
  const d = new Date(dateUtc.getTime() + decalageParis(dateUtc) * 60000);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
}
function parisVersUtc(local) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local || '');
  if (!m) return null;
  const approx = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
  return new Date(approx.getTime() - decalageParis(approx) * 60000);
}
function icsUtc(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; }
function ajouterMinutes(local, min) { const u = parisVersUtc(local); return u ? utcVersParis(new Date(u.getTime() + min * 60000)) : local; }

// ---- ICS
function echapper(t) { return String(t == null ? '' : t).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
function plier(ligne) { const out = []; let l = ligne; while (Buffer.byteLength(l) > 74) { let n = 74; while (Buffer.byteLength(l.slice(0, n)) > 74) n--; out.push(l.slice(0, n)); l = ' ' + l.slice(n); } out.push(l); return out.join('\r\n'); }
function versIcs(ev) {
  const debut = parisVersUtc(ev.debut); const fin = parisVersUtc(ev.fin || ajouterMinutes(ev.debut, 60));
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Seecret//CRM//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    'UID:' + ev.uid, 'DTSTAMP:' + icsUtc(new Date()), 'LAST-MODIFIED:' + icsUtc(new Date(ev.modifie || Date.now())),
    'DTSTART:' + icsUtc(debut), 'DTEND:' + icsUtc(fin), 'SUMMARY:' + echapper(ev.titre || 'Rendez-vous')];
  if (ev.lieu) lignes.push('LOCATION:' + echapper(ev.lieu));
  if (ev.notes) lignes.push('DESCRIPTION:' + echapper(ev.notes));
  if (ev.rappelMin) lignes.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + echapper(ev.titre || 'Rappel'), 'TRIGGER:-PT' + Math.max(0, Number(ev.rappelMin) || 0) + 'M', 'END:VALARM');
  lignes.push('END:VEVENT', 'END:VCALENDAR');
  return lignes.map(plier).join('\r\n') + '\r\n';
}
function desechapper(t) { return String(t || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1'); }
function dateIcs(valeur, params) {
  // 20261205T130000Z, 20261205T130000 (avec TZID ou flottante), 20261205 (journée)
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(valeur || '').trim());
  if (!m) return null;
  if (!m[4]) return { local: m[1] + '-' + m[2] + '-' + m[3] + 'T00:00', journee: true };
  if (m[7]) return { local: utcVersParis(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]))) };
  const tzid = (/TZID=([^;:]+)/.exec(params || '') || [])[1];
  if (tzid && tzid !== TZ) {
    // Fuseau étranger : on l'interprète via Intl (approximation à la minute près).
    try {
      const approx = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: tzid, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(approx);
      const v = {}; p.forEach((x) => { v[x.type] = x.value; });
      const dec = (Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute) - approx.getTime()) / 60000;
      return { local: utcVersParis(new Date(approx.getTime() - dec * 60000)) };
    } catch (e) { /* fuseau inconnu : heure prise telle quelle */ }
  }
  return { local: m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] };
}
// Lit le premier VEVENT d'un objet iCalendar (les répétitions ne sont pas développées).
function lireIcs(texte) {
  const brut = String(texte || '').replace(/\r?\n[ \t]/g, '');
  const bloc = (/BEGIN:VEVENT([\s\S]*?)END:VEVENT/.exec(brut) || [])[1];
  if (!bloc) return null;
  const champ = (nom) => { const m = new RegExp('^' + nom + '((?:;[^:\\n]*)?):(.*)$', 'mi').exec(bloc.replace(/BEGIN:VALARM[\s\S]*?END:VALARM/g, '')); return m ? { params: m[1], val: m[2].replace(/\r$/, '') } : null; };
  const uid = champ('UID'); const d = champ('DTSTART'); const f = champ('DTEND'); const dur = champ('DURATION');
  if (!uid || !d) return null;
  const debut = dateIcs(d.val, d.params); if (!debut) return null;
  let fin = f ? dateIcs(f.val, f.params) : null;
  if (!fin && dur) { const m = /PT?(?:(\d+)H)?(?:(\d+)M)?/.exec(dur.val); fin = { local: ajouterMinutes(debut.local, (+(m && m[1]) || 0) * 60 + (+(m && m[2]) || 0)) }; }
  const alarme = /TRIGGER[^:]*:-PT(?:(\d+)H)?(?:(\d+)M)?/.exec(bloc);
  const modif = champ('LAST-MODIFIED') || champ('DTSTAMP');
  return {
    uid: uid.val.trim(), titre: desechapper((champ('SUMMARY') || {}).val || ''), lieu: desechapper((champ('LOCATION') || {}).val || ''),
    notes: desechapper((champ('DESCRIPTION') || {}).val || ''), debut: debut.local, fin: fin ? fin.local : ajouterMinutes(debut.local, 60),
    journee: !!debut.journee, rappelMin: alarme ? (+alarme[1] || 0) * 60 + (+alarme[2] || 0) : 0,
    repete: /^RRULE/mi.test(bloc), modifieIcs: modif ? (dateIcs(modif.val, modif.params) || {}).local : ''
  };
}

// ---- Synchronisation
let etat = { derniere: null, ok: null, erreur: '', calendrier: '', autres: 0 };
function etatSync() { return Object.assign({ configure: !!configIcloud() }, etat); }

async function client(cfg) {
  const { DAVClient } = require('tsdav');
  const c = new DAVClient({ serverUrl: cfg.url, credentials: { username: cfg.user, password: cfg.pass }, authMethod: 'Basic', defaultAccountType: 'caldav' });
  await c.login();
  return c;
}

// evenementsCrm : [{ uid, titre, debut, fin, lieu, notes, rappelMin, modifie, pilote: 'crm'|'deux_sens' }]
// appliquer(changements) : reçoit { modifies: [...], nouveaux: [...], supprimes: [uid] } venant de l'iPhone.
async function synchroniser({ evenementsCrm, memo, appliquer, journal }) {
  const cfg = configIcloud();
  if (!cfg) { etat = { derniere: new Date().toISOString(), ok: false, erreur: 'non configuré', calendrier: '', autres: 0 }; return { occupes: [] }; }
  memo = memo || {}; memo.objets = memo.objets || {}; // uid -> { url, etag, empreinte }
  try {
    const c = await client(cfg);
    let cals = await c.fetchCalendars();
    let cal = cals.find((x) => String(x.displayName || '').trim() === NOM_CALENDRIER);
    if (!cal) {
      await c.makeCalendar({ url: c.account.homeUrl + 'seecret-' + Date.now().toString(36) + '/', props: { displayname: NOM_CALENDRIER } });
      cals = await c.fetchCalendars();
      cal = cals.find((x) => String(x.displayName || '').trim() === NOM_CALENDRIER);
      if (!cal) throw new Error('création du calendrier « Seecret » impossible');
    }
    const debutFen = new Date(Date.now() - 30 * 864e5).toISOString(); const finFen = new Date(Date.now() + 365 * 864e5).toISOString();
    // 1. Lire le calendrier Seecret (ce qui a pu changer sur l'iPhone).
    const objets = await c.fetchCalendarObjects({ calendar: cal, timeRange: { start: debutFen, end: finFen } });
    const surIcloud = {};
    objets.forEach((o) => { const ev = lireIcs(o.data); if (ev) surIcloud[ev.uid] = { ev: ev, url: o.url, etag: o.etag }; });
    const parUid = {}; evenementsCrm.forEach((e) => { parUid[e.uid] = e; });
    const changements = { modifies: [], nouveaux: [], supprimes: [] };
    Object.keys(surIcloud).forEach((uid) => {
      const ic = surIcloud[uid]; const crm = parUid[uid]; const m = memo.objets[uid];
      if (!crm) { if (!m && !/@seecret\.fr$/.test(uid)) changements.nouveaux.push(Object.assign({ href: ic.url, etag: ic.etag }, ic.ev)); return; }
      // Modifié sur l'iPhone depuis notre dernier envoi (etag différent).
      if (m && ic.etag && m.etag && ic.etag !== m.etag && crm.pilote === 'deux_sens') changements.modifies.push(Object.assign({ href: ic.url, etag: ic.etag }, ic.ev));
    });
    Object.keys(memo.objets).forEach((uid) => { if (!surIcloud[uid] && parUid[uid] && parUid[uid].pilote === 'deux_sens') changements.supprimes.push(uid); });
    const appliques = appliquer(changements) || {};
    // 2. Écrire ce que le CRM a de plus récent.
    let ecrits = 0;
    for (const e of evenementsCrm) {
      if ((appliques.ignorer || []).indexOf(e.uid) > -1 || changements.supprimes.indexOf(e.uid) > -1) continue;
      const ics = versIcs(e); const empreinte = require('crypto').createHash('sha1').update(ics.replace(/^DTSTAMP:.*$/m, '')).digest('hex');
      const ic = surIcloud[e.uid]; const m = memo.objets[e.uid];
      if (ic && m && m.empreinte === empreinte && ic.etag === m.etag) continue;
      if (ic && e.pilote === 'deux_sens' && m && ic.etag !== m.etag) continue; // l'iPhone a la main sur ce rendez-vous
      if (ic) {
        const r = await c.updateCalendarObject({ calendarObject: { url: ic.url, data: ics, etag: ic.etag } });
        memo.objets[e.uid] = { url: ic.url, etag: (r.headers && r.headers.get && r.headers.get('etag')) || '', empreinte: empreinte };
      } else {
        const nom = e.uid.replace(/[^a-zA-Z0-9-]/g, '-') + '.ics';
        const r = await c.createCalendarObject({ calendar: cal, filename: nom, iCalString: ics });
        memo.objets[e.uid] = { url: cal.url + nom, etag: (r.headers && r.headers.get && r.headers.get('etag')) || '', empreinte: empreinte };
      }
      ecrits++;
    }
    // Rendez-vous retirés du CRM : retirés aussi d'iCloud.
    for (const uid of Object.keys(memo.objets)) {
      if (parUid[uid]) continue; // suivi mais retiré du CRM (supprimé) : on le retire aussi de l'iPhone
      const ic = surIcloud[uid];
      if (ic) { try { await c.deleteCalendarObject({ calendarObject: { url: ic.url, etag: ic.etag } }); } catch (e) { /* déjà retiré */ } }
      delete memo.objets[uid];
    }
    // Les etags après écriture : relecture rapide pour être exact.
    if (ecrits) {
      const apres = await c.fetchCalendarObjects({ calendar: cal, timeRange: { start: debutFen, end: finFen } });
      apres.forEach((o) => { const ev = lireIcs(o.data); if (ev && memo.objets[ev.uid]) { memo.objets[ev.uid].etag = o.etag; memo.objets[ev.uid].url = o.url; } });
    }
    // Les nouveaux venus de l'iPhone sont désormais suivis.
    (appliques.suivis || []).forEach((x) => { memo.objets[x.uid] = { url: x.href, etag: x.etag, empreinte: '' }; });
    // 3. Créneaux occupés dans les autres calendriers (affichage seulement).
    const occupes = [];
    const autres = cals.filter((x) => x.url !== cal.url && (!x.components || x.components.indexOf('VEVENT') > -1));
    for (const a of autres) {
      try {
        const objs = await c.fetchCalendarObjects({ calendar: a, timeRange: { start: new Date(Date.now() - 7 * 864e5).toISOString(), end: new Date(Date.now() + 90 * 864e5).toISOString() } });
        objs.forEach((o) => { const ev = lireIcs(o.data); if (ev && !ev.journee) occupes.push({ uid: ev.uid, titre: ev.titre, debut: ev.debut, fin: ev.fin, calendrier: a.displayName || '' }); });
      } catch (e) { /* calendrier illisible : ignoré */ }
    }
    etat = { derniere: new Date().toISOString(), ok: true, erreur: '', calendrier: cal.displayName, autres: autres.length, ecrits: ecrits, recus: changements.nouveaux.length + changements.modifies.length };
    return { occupes: occupes, memo: memo };
  } catch (err) {
    const msg = /401|Unauthorized/i.test(err.message) ? 'identifiants iCloud refusés (vérifiez l’email et le mot de passe d’application)' : err.message;
    etat = { derniere: new Date().toISOString(), ok: false, erreur: msg, calendrier: '', autres: 0 };
    if (journal) journal('[agenda] synchro iCloud échouée : ' + msg);
    return { occupes: null, memo: memo };
  }
}

module.exports = { configIcloud, synchroniser, etatSync, versIcs, lireIcs, ajouterMinutes, parisVersUtc, utcVersParis };
