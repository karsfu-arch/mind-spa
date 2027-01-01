/* Mind & Spa CRM: ekran do dzwonienia. */
(function () {
'use strict';

/* ---------- drobiazgi ---------- */
var $ = function (s, o) { return (o || document).querySelector(s); };
var app = $('#app'), okno = $('#okno');
function e(t) { return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (z) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]; }); }
function dwa(n) { return (n < 10 ? '0' : '') + n; }
function duza(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
function cyfry(t) { return String(t || '').replace(/\D/g, ''); }
function schowek(n, w) { try { if (w === undefined) return localStorage.getItem(n); if (w === null) localStorage.removeItem(n); else localStorage.setItem(n, w); } catch (b) {} return null; }
var DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
var DNI2 = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];

/** Telefon w czytelnej postaci i do wybrania. W arkuszu bywa „p:+48…”, „48…” albo same 9 cyfr. */
function telefon(t) {
  var c = cyfry(t);
  if (!c) return { tekst: '', link: '' };
  if (c.length === 11 && c.slice(0, 2) === '48') c = c.slice(2);
  if (c.length === 9) return { tekst: c.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3'), link: '+48' + c };
  return { tekst: '+' + c, link: '+' + c };
}
function budzet(t, krotko) {
  var s = String(t || '').replace(/_/g, ' ').trim(), l = (s.match(/\d[\d ]*\d/g) || []).map(function (x) { return Number(cyfry(x)); });
  if (!l.length) return s;
  if (/ponad|powyżej/i.test(s)) return krotko ? 'ponad ' + l[0] / 1000 + ' tys.' : 'ponad ' + zl(l[0]) + ' zł';
  if (l.length > 1) return krotko ? l[0] / 1000 + '–' + l[1] / 1000 + ' tys.' : zl(l[0]) + '–' + zl(l[1]) + ' zł';
  return krotko ? l[0] / 1000 + ' tys.' : zl(l[0]) + ' zł';
}
function zl(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ' '); }
function ludzkie(t) { return duza(String(t || '').replace(/_/g, ' ').trim().toLowerCase()); }
function km(l) { return l.km === null || l.km === undefined || l.km === '' ? '' : String(l.km).replace('.', ',') + '\u00a0km'; }

/** „18.9.2026”, „2026-12-02 08:44:08” albo ISO. */
function data(t) {
  var s = String(t || ''), m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?(.*)$/);
  if (m && !/Z$/.test(s)) return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  var d = new Date(s); return isNaN(d) ? null : d;
}
function poczatekDnia(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function ileDni(d) { return Math.round((poczatekDnia(d) - poczatekDnia(new Date())) / 864e5); }
function godzina(d) { return dwa(d.getHours()) + ':' + dwa(d.getMinutes()); }
function kiedy(d, zGodzina) {
  var n = ileDni(d), g = zGodzina ? ' ' + godzina(d) : '';
  if (n === 0) return 'dziś' + g;
  if (n === 1) return 'jutro' + g;
  if (n === -1) return 'wczoraj' + g;
  return (Math.abs(n) < 7 ? DNI2[d.getDay()] + ' ' : '') + d.getDate() + '.' + dwa(d.getMonth() + 1) + g;
}
function dataPelna(d) { return dwa(d.getDate()) + '.' + dwa(d.getMonth() + 1) + '.' + d.getFullYear(); }
// Na kartę i do wiadomości pełna data, bo „jutro” jutro znaczy już co innego.
function terminSlownie(d) { return DNI[d.getDay()] + ' ' + dataPelna(d) + ', ' + godzina(d); }
function doPola(d) { return d.getFullYear() + '-' + dwa(d.getMonth() + 1) + '-' + dwa(d.getDate()) + 'T' + godzina(d); }

/* ---------- łączność ---------- */
var stan = { token: schowek('msc.token') || '', osoba: '', leady: [], skrypt: null, statusy: [], baza: '', wybrany: '', widok: 'dzis', szukaj: '', fStatus: '', fBudzet: '', fKm: '', etap: 0, zakladka: 'rozmowa', karta: {}, zapis: '', termin: null, gatunki: {}, rozmowy: {}, wTle: 0, audio: {} };
var demo = !window.CRM_API;

function api(akcja, dane) {
  var z = Object.assign({ akcja: akcja, token: stan.token }, dane || {});
  var p = demo ? window.CRM_DEMO(akcja, z)
    // text/plain, żeby przeglądarka nie wysyłała zapytania wstępnego, którego Apps Script nie obsługuje
    : fetch(window.CRM_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(z) })
      .then(function (r) { return r.json(); }, function () { throw new Error('Brak połączenia. Sprawdź internet i spróbuj jeszcze raz.'); });
  return p.then(function (w) {
    if (w.ok) return w;
    if (w.kod === 'logowanie') { wyloguj(true); }
    throw new Error(w.blad || 'Nie udało się.');
  });
}

/* ---------- logowanie i start ---------- */
function ekranLogowania(blad) {
  document.title = 'Mind & Spa CRM';
  app.className = 'wejscie';
  app.innerHTML = '<form id="f-login"><div class="znak">Mind &amp; Spa</div><h1>Zaloguj się</h1>' +
    '<label for="kod">Twój kod dostępu</label><input id="kod" name="kod" type="password" autocomplete="current-password" autocapitalize="characters" required>' +
    (blad ? '<p class="blad">' + e(blad) + '</p>' : '') + '<button class="glowny">Wejdź</button></form>';
  $('#kod').focus();
}
function wyloguj(sesja) {
  schowek('msc.token', null); stan.token = ''; stan.leady = []; stan.wybrany = '';
  ekranLogowania(sesja ? 'Zaloguj się ponownie.' : '');
}
function start() {
  app.className = 'wejscie'; app.innerHTML = '<p class="czekaj">Wczytuję leady…</p>';
  return api('start').then(function (w) {
    stan.osoba = w.osoba; stan.leady = w.leady; stan.skrypt = w.skrypt; stan.statusy = w.statusy; stan.baza = w.baza;
    app.className = 'praca';
    app.innerHTML = '<aside id="lista"></aside><main id="lead"></main>';
    rysujListe(); rysujLead(); if (NAG) NAG.start().then(function () { rysujNagranie(); odzyskajNagrania(); });
    if (window.innerWidth >= 900) { var p = grupy()[0]; if (p) otworz(p.leady[0].klucz); }
    uzupelnijKm();
  }).catch(function (b) { if (stan.token || demo) app.innerHTML = '<div class="czekaj"><p>' + e(b.message) + '</p><button class="glowny" data-a="od-nowa">Spróbuj jeszcze raz</button></div>'; });
}

/* ---------- lista ---------- */
function lead(k) { return stan.leady.filter(function (l) { return l.klucz === (k || stan.wybrany); })[0]; }
function proby(l) { return l.ptaszki.nieodebrane3 ? 3 : l.ptaszki.nieodebrane2 ? 2 : l.ptaszki.nieodebrane1 ? 1 : 0; }
function nowe(l) { return !l.status && !l.oddzwon; }
// Telefon umówiony w samym arkuszu: CRM nie zna godziny, ale osoba nie może zniknąć z listy.
function umowionyWArkuszu(l) { return !l.oddzwon && /^(DO ODDZWONIENIA|UMÓWIONA ROZMOWA|PONOWNY KONTAKT)/i.test(l.status); }
// Zielony wiersz w arkuszu = pilny. Schodzi z grupy, gdy ma termin telefonu, gotową kartę albo sprawa jest zamknięta.
function pilny(l) { return l.pilne && !l.kartaLink && !l.ptaszki.umowa && !l.ptaszki.sprzedaz && !/^(REZYGNACJA|WYSŁANA WYCENA)$/.test(l.status); }
/** Lista na dziś: osoba zostaje na niej, także następnego dnia, dopóki nie wpiszesz wyniku rozmowy. */
function dzienISO(d) { return d.getFullYear() + '-' + dwa(d.getMonth() + 1) + '-' + dwa(d.getDate()); }
function naDzis(l) { return !!l.plan && !l.plan.zrobione && l.plan.dzien <= dzienISO(new Date()); }
function wgPlanu(a, b) { return a.plan.dzien < b.plan.dzien ? -1 : a.plan.dzien > b.plan.dzien ? 1 : a.plan.nr - b.plan.nr; }
function postepPlanu() {
  var t = dzienISO(new Date()), w = stan.leady.filter(function (l) { return l.plan && (naDzis(l) || (l.plan.zrobione && dzienISO(new Date(l.plan.zrobione)) === t)); });
  var z = w.filter(function (l) { return l.plan.zrobione; }).length;
  return z ? 'zrobione ' + z + ' z ' + w.length : '';
}
function wgDaty(a, b) { return (data(b.data) || 0) - (data(a.data) || 0) || b.wiersz - a.wiersz; }
function wgOddzwonienia(a, b) { return new Date(a.oddzwon) - new Date(b.oddzwon); }

function grupy() {
  var t = new Date(), plan = [], pil = [], zal = [], dzis = [], poz = [], now = [], pon = [], ark = [];
  stan.leady.forEach(function (l) {
    if (naDzis(l)) plan.push(l);
    else if (l.oddzwon) { var d = new Date(l.oddzwon); (d < t - 6e5 ? zal : ileDni(d) <= 0 ? dzis : poz).push(l); }
    else if (pilny(l)) pil.push(l);
    else if (umowionyWArkuszu(l)) ark.push(l);
    else if (nowe(l)) now.push(l);
    else if (l.status === 'NIE ODEBRAŁ' && proby(l) < 3) pon.push(l);
  });
  return [
    { id: 'plan', t: 'Na dziś', dop: postepPlanu(), leady: plan.sort(wgPlanu) },
    { id: 'pilne', t: 'Pilne', leady: pil.sort(function (a, b) { return proby(a) - proby(b) || wgDaty(a, b); }) },
    { id: 'zalegle', t: 'Zaległe telefony', leady: zal.sort(wgOddzwonienia) },
    { id: 'dzis', t: 'Dzwonisz dziś', leady: dzis.sort(wgOddzwonienia) },
    { id: 'arkusz', t: 'Do oddzwonienia, bez godziny', leady: ark.sort(wgDaty) },
    { id: 'nowe', t: 'Nowe, bez kontaktu', leady: now.sort(wgDaty) },
    { id: 'ponow', t: 'Nie odebrali, ponów próbę', leady: pon.sort(wgDaty) },
    { id: 'pozniej', t: 'W kolejnych dniach', leady: poz.sort(wgOddzwonienia) }
  ].filter(function (g) { return g.leady.length; });
}
function pasuje(l) {
  var s = stan.szukaj.toLowerCase().trim(), c = cyfry(s);
  if (s && (l.imie + ' ' + l.miejscowosc + ' ' + l.mail + ' ' + l.notatki).toLowerCase().indexOf(s) < 0 && !(c.length > 2 && cyfry(l.telefon).indexOf(c) >= 0)) return false;
  if (stan.widok === 'dzis' && !s) return true;
  if (stan.fStatus && (stan.fStatus === 'nowe' ? l.status : l.status !== stan.fStatus)) return false;
  if (stan.fBudzet && budzet(l.budzet, true) !== stan.fBudzet) return false;
  if (stan.fKm && !(l.km !== null && l.km <= Number(stan.fKm))) return false;
  return true;
}
function wierszListy(l, powtorki, grupa) {
  var d = l.oddzwon && new Date(l.oddzwon), t = new Date(), spoz = d && d < t - 6e5;
  var prawy = d ? '<time class="' + (spoz ? 'zalegly' : 'plan') + '">' + e(ileDni(d) === 0 ? godzina(d) : kiedy(d, true)) + '</time>'
    : nowe(l) ? '<time>' + e(data(l.data) ? kiedy(data(l.data)) : '') + '</time>' : '<span class="st">' + e(duza(l.status.toLowerCase())) + '</span>';
  var info = [l.miejscowosc, km(l), budzet(l.budzet, true)].filter(Boolean).join(' · ');
  return '<li><button class="poz' + (l.klucz === stan.wybrany ? ' tu' : '') + '" data-a="otworz" data-k="' + e(l.klucz) + '"' + (l.klucz === stan.wybrany ? ' aria-current="true"' : '') + '>' +
    '<b>' + (grupa === 'plan' ? l.plan.nr + '. ' : '') + e(l.imie || 'Bez imienia') + (l.pilne && grupa !== 'pilne' ? ' <em class="pil">Pilne</em>' : '') + '</b>' + prawy + '<span class="info">' + e(info) + '</span>' +
    (grupa === 'plan' ? '<span class="dop">' + e(duza(l.plan.zadanie)) + '</span>' : l.oddzwonNotatka ? '<span class="dop">' + e(l.oddzwonNotatka) + '</span>' : umowionyWArkuszu(l) && l.dataDzialania ? '<span class="dop">Data w arkuszu: ' + e(l.dataDzialania) + '</span>' : powtorki[cyfry(l.telefon).slice(-9)] > 1 ? '<span class="dop">Ten numer zgłosił się więcej niż raz</span>' : '') + '</button></li>';
}
function rysujListe() {
  var el = $('#lista'); if (!el) return;
  var g = grupy(), powt = {}, aktywne = document.activeElement && document.activeElement.id, przew = $('.przewijak', el) ? $('.przewijak', el).scrollTop : 0;
  stan.leady.forEach(function (l) { var c = cyfry(l.telefon).slice(-9); if (c) powt[c] = (powt[c] || 0) + 1; });
  var pilne = g.reduce(function (s, x) { return s + (x.id === 'plan' || x.id === 'zalegle' || x.id === 'dzis' ? x.leady.length : 0); }, 0);
  document.title = (pilne ? '(' + pilne + ') ' : '') + 'Mind & Spa CRM';
  var srodek;
  if (stan.widok === 'dzis' && !stan.szukaj) {
    srodek = g.length ? g.map(function (x) {
      var w = x.leady.map(function (l) { return wierszListy(l, powt, x.id); }).join('');
      return '<section class="g-' + x.id + '"><h2>' + e(x.t) + ' <span>' + x.leady.length + (x.dop ? ', ' + e(x.dop) : '') + '</span></h2><ul>' + w + '</ul></section>';
    }).join('') : '<p class="pusto">Wszystko obdzwonione. Nowe leady pojawią się tu same.</p>';
  } else {
    var w = stan.leady.filter(pasuje).sort(wgDaty);
    srodek = '<section><h2>' + (stan.szukaj ? 'Znalezione' : 'Wszystkie leady') + ' <span>' + w.length + '</span></h2><ul>' + w.map(function (l) { return wierszListy(l, powt); }).join('') + '</ul></section>' +
      (w.length ? '' : '<p class="pusto">Nic tu nie pasuje. Zmień filtr albo wyszukiwanie.</p>');
  }
  var budzety = {}; stan.leady.forEach(function (l) { var b = budzet(l.budzet, true); if (b) budzety[b] = 1; });
  var op = function (w, t, akt) { return '<option value="' + e(w) + '"' + (w === akt ? ' selected' : '') + '>' + e(t) + '</option>'; };
  el.innerHTML = '<header><div class="znak">Mind &amp; Spa</div><button class="cichy" data-a="nowy">Dodaj leada</button></header>' +
    (demo ? '<p class="proba">Podgląd. Osoby i numery są zmyślone.</p>' : '') +
    '<input id="szukaj" type="search" placeholder="Szukaj: nazwisko, telefon, miasto" aria-label="Szukaj leada" value="' + e(stan.szukaj) + '">' +
    '<div class="przel" role="group" aria-label="Widok"><button data-a="widok" data-w="dzis" aria-pressed="' + (stan.widok === 'dzis') + '">Do zrobienia</button><button data-a="widok" data-w="wszystkie" aria-pressed="' + (stan.widok !== 'dzis') + '">Wszystkie ' + stan.leady.length + '</button></div>' +
    (stan.widok === 'wszystkie' ? '<div class="filtry"><select id="fStatus" aria-label="Status">' + op('', 'Każdy status', stan.fStatus) + op('nowe', 'Bez statusu', stan.fStatus) + stan.statusy.map(function (s) { return op(s, duza(s.toLowerCase()), stan.fStatus); }).join('') + '</select>' +
      '<select id="fBudzet" aria-label="Budżet">' + op('', 'Każdy budżet', stan.fBudzet) + Object.keys(budzety).sort().map(function (b) { return op(b, b, stan.fBudzet); }).join('') + '</select>' +
      '<select id="fKm" aria-label="Odległość">' + op('', 'Cała Polska', stan.fKm) + ['50', '100', '200', '300'].map(function (k) { return op(k, 'do ' + k + ' km', stan.fKm); }).join('') + '</select></div>' : '') +
    '<div class="przewijak">' + srodek + '</div><footer><span>' + e(stan.osoba) + '</span><button class="cichy" data-a="wyloguj">Wyloguj</button></footer>';
  $('.przewijak', el).scrollTop = przew;
  if (aktywne === 'szukaj') { var i = $('#szukaj'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- karta: dane startowe, zapis ---------- */
function kartaZLeada(l) {
  var d = data(l.data), zai = ludzkie(l.zainteresowanie).toLowerCase(), k = {};
  var wpisz = function (id, w) { if (w) k[id] = { w: w, s: '' }; };
  wpisz('klient', l.imie); wpisz('telefon', telefon(l.telefon).tekst); wpisz('email', l.mail); wpisz('miejscowosc', l.miejscowosc);
  wpisz('zrodlo', 'Formularz klienta' + (d ? ', ' + dataPelna(d) : '') + (zai ? ' (zainteresowanie: ' + zai + ')' : ''));
  if (l.termin) wpisz('termin', ludzkie(l.termin) + ' (z formularza)');
  if (l.budzet) wpisz('budzet', duza(budzet(l.budzet)) + ' (z formularza)');
  wpisz('etap', 'Po pierwszej rozmowie, przed wyceną');
  return k;
}
function wczytajKarte(l) {
  var k = kartaZLeada(l), lok = schowek('msc.szkic.' + l.klucz);
  Object.assign(k, l.karta || {});
  if (lok) try { lok = JSON.parse(lok); if (!l.kartaZmieniono || lok.czas > l.kartaZmieniono) { Object.assign(k, lok.karta); stan.zapis = 'czeka'; zaplanujZapis(); } } catch (b) {}
  return k;
}
function wypelnione(k) {
  var n = 0, r = 0;
  CRM_SEKCJE.filter(function (s) { return s.nr !== '04'; }).forEach(function (s) { s.pola.forEach(function (p) { r++; var x = k[p.id]; if (x && (String(x.w || '').trim() || x.s === 'ND') && x.s !== 'U') n++; }); });
  return [n, r];
}
function tresc(id) { return String(stan.karta[id] && stan.karta[id].w || '').trim(); }
function brakuje(id) {
  var x = stan.karta[id], t = tresc(id);
  // Gatunek bywa wpisany od razu w „Wygląd wnętrza”: wtedy nie wołamy o niego drugi raz.
  if ((id === 'drewno_scian' || id === 'drewno_lawek') && !t && !(x && x.s === 'U') && CRM_WYBOR.gatunek(tresc('wnetrze'))) return false;
  if (!x || x.s === 'U' || (!t && x.s !== 'ND')) return true;
  if (id === 'materialy') return /^brak/i.test(t);
  if (id === 'wymiary' || id === 'budzet') { if (x.s === 'ND') return false; if (!/\d/.test(t)) return true; }
  if (id === 'pomieszczenia' && x.s !== 'ND') return CRM_POKOJE.bezWymiaru(tresc('zakres'), t).length > 0;
  // Wykończenie najmocniej zmienia cenę, więc samo „inne niż na zewnątrz” nie wystarczy do wyceny.
  if (id === 'wnetrze' && x.s !== 'ND') return !/jasn|ciemn|ciepł/i.test(t) && !CRM_WYBOR.gatunek(t);
  // Dane z formularza liczą się dopiero po potwierdzeniu w rozmowie.
  return !x.s && (id === 'termin' || id === 'budzet' || id === 'miejscowosc');
}
/** Sekcja 04 wypełnia się sama z pól pustych i oznaczonych U. Ręczna poprawka wyłącza podpowiedź dla danego wiersza. */
function podpowiedzBraki() {
  var l = lead(), kon = stan.karta.kontakt;
  if (!kon || kon.auto || !String(kon.w || '').trim()) stan.karta.kontakt = { w: l && l.oddzwon ? terminSlownie(new Date(l.oddzwon)) : '', s: '', auto: true };
  CRM_SEKCJE[3].pola.forEach(function (p) {
    var x = stan.karta[p.id]; if (x && !x.auto && String(x.w || '').trim()) return;
    var b = p.v.filter(brakuje).map(function (id) { return CRM_BRAKI[id]; });
    if (p.id === 'v_piec' && b.indexOf(CRM_BRAKI.ogrzewanie) < 0 && stan.karta.ogrzewanie.s !== 'ND') b.unshift('dobór mocy do kubatury');
    stan.karta[p.id] = { w: b.length ? duza(b.join(', ')) + '.' : '', s: '', auto: true };
  });
}
/** Czego zespół potrzebuje do wyceny, a czego jeszcze nie ma na karcie. */
function doDopisania() {
  return CRM_DO_WYCENY.filter(function (x) { return brakuje(x[0]); }).map(function (x) {
    var p = x[0] === 'pomieszczenia' ? CRM_POKOJE.bezWymiaru(tresc('zakres'), tresc('pomieszczenia')) : [];
    return p.length ? 'wymiary wewnątrz: ' + p.map(function (n) { return n === 'WC' ? n : n.toLowerCase(); }).join(', ') : x[1];
  });
}
/** Krótka wiadomość do zespołu zaraz po rozmowie: kto, co wysłać, kiedy kolejny kontakt. */
function dlaZespolu() {
  var w = function (id) { return String(stan.karta[id] && stan.karta[id].w || '').trim().replace(/[.]$/, ''); }, z = stan.skrypt.wiadomosci.zespol;
  var male = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };
  var gat = [['drewno_scian', 'ściany: '], ['drewno_sufitu', 'sufit: '], ['drewno_lawek', 'ławki: ']].filter(function (g) { return w(g[0]); }).map(function (g) { return g[1] + male(w(g[0])); }).join('; ');
  return z.tresc.replace('{klient}', w('klient') || lead().imie).replace('{co}', (male(w('wyslac')) || 'do ustalenia') + (w('platne') ? ' (' + male(w('platne')) + ')' : ''))
    .replace('{drewno}', (male(w('wnetrze')) || (gat ? '' : 'do ustalenia')) + (gat ? (w('wnetrze') ? ' (' + gat + ')' : gat) : '')).replace('{kiedy}', male(w('kontakt')) || 'termin do ustalenia');
}
function oknoZespol() {
  podpowiedzBraki();
  var b = doDopisania();
  pokazOkno('Wiadomość do zespołu', (b.length ? '<p class="wsk uwaga">Brakuje jeszcze: ' + e(b.join('; ')) + '.</p>' : '') + wiadZespol());
}
function wiadZespol() { return '<div class="wiad"><p><b>Dla: ' + e(stan.skrypt.wiadomosci.zespol.dla) + '</b></p><p class="list">' + e(dlaZespolu()) + '</p><div><button data-a="kopiuj" data-t="' + e(dlaZespolu()) + '">Kopiuj wiadomość</button></div></div>'; }
var zegarZapisu = null;
function zaplanujZapis() { clearTimeout(zegarZapisu); zegarZapisu = setTimeout(zapisz, 1200); }
function zapisz() {
  clearTimeout(zegarZapisu); zegarZapisu = null;
  var l = lead(); if (!l || stan.zapis !== 'czeka') return Promise.resolve();
  var karta = JSON.parse(JSON.stringify(stan.karta)), k = l.klucz;
  stan.zapis = 'trwa'; rysujZapis();
  return api('kartaSzkic', { klucz: k, karta: karta }).then(function (w) {
    var x = lead(k); if (x) { x.karta = karta; x.kartaZmieniono = w.zmieniono; }
    if (stan.wybrany === k && stan.zapis === 'trwa') { stan.zapis = 'ok'; stan.zapisCzas = godzina(new Date()); schowek('msc.szkic.' + k, null); }
    rysujZapis();
  }).catch(function () { if (stan.wybrany === k) { stan.zapis = 'czeka'; stan.blad = true; rysujZapis(); clearTimeout(zegarZapisu); zegarZapisu = setTimeout(zapisz, 8000); } });
}
function rysujZapis() {
  var el = $('#zapis'); if (!el) return;
  el.textContent = stan.zapis === 'ok' ? 'Zapisano ' + stan.zapisCzas : stan.zapis === 'trwa' ? 'Zapisuję…' : stan.zapis === 'czeka' ? (stan.blad ? 'Brak połączenia, spróbuję za chwilę' : 'Zapisuję…') : '';
  if (stan.zapis === 'ok') stan.blad = false;
  var w = wypelnione(stan.karta), n = $('#ile'); if (n) n.textContent = w[0] + ' z ' + w[1];
}
function zmiana(id, w, s) {
  var stary = stan.karta[id] || { w: '', s: '' }, p = CRM_POLA[id];
  var x = { w: w === undefined ? stary.w : w, s: s === undefined ? stary.s : s };
  // Pierwszy wpis ustawia domyślny status. Dane z formularza zostają bez statusu, dopóki klient ich nie potwierdzi.
  if (s === undefined && w !== undefined && p.dom && String(w).trim() && (!stary.s || stary.s === 'U')) x.s = p.dom;
  if (s === undefined && w !== undefined && !String(w).trim()) x.s = '';
  stan.karta[id] = x; stan.zapis = 'czeka';
  schowek('msc.szkic.' + stan.wybrany, JSON.stringify({ czas: new Date().toISOString(), karta: stan.karta }));
  var pole = document.querySelector('[data-blok="' + id + '"]');
  if (pole) pole.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === x.s); });
  odswiezWybory(); rysujPostep(); zaplanujZapis(); rysujZapis();
}

/* ---------- ekran leada ---------- */
function rysujLead() {
  var el = $('#lead'), l = lead(); if (!el) return;
  document.body.classList.toggle('ma-lead', !!l);
  if (!l) { el.innerHTML = '<p class="pusto">Wybierz osobę z listy. Numer, skrypt i karta otworzą się od razu.</p>'; return; }
  el.innerHTML = '<div id="glowa"></div><div id="nagranie"></div><nav id="zakladki"></nav><div id="tresc"></div><div id="akcje"></div>';
  rysujGlowe(); rysujNagranie(); rysujZakladki(); rysujTresc(); rysujAkcje();
}
function rysujGlowe() {
  var l = lead(), el = $('#glowa'); if (!l || !el) return;
  var t = telefon(l.telefon), odd = l.oddzwon && new Date(l.oddzwon), d = data(l.data);
  var fakty = [
    ['Miejscowość', (l.miejscowosc || 'brak') + (km(l) ? ', ' + km(l) + ' od bazy' : ''), '<button class="link" data-a="km">' + (km(l) ? 'zmień' : 'policz km') + '</button>'],
    ['Budżet', budzet(l.budzet) || 'brak'], ['Interesuje się', ludzkie(l.zainteresowanie) || 'brak'], ['Termin', ludzkie(l.termin) || 'brak'],
    ['Kiedy dzwonić', l.kiedy || 'nie podano'], ['Zgłoszenie', d ? kiedy(d, /:/.test(l.data)) : '']
  ];
  var op = [''].concat(stan.statusy); if (l.status && op.indexOf(l.status) < 0) op.push(l.status);
  el.innerHTML = '<button class="wroc" data-a="lista">Lista</button>' +
    '<div class="kto"><div><h1>' + e(l.imie || 'Bez imienia') + '</h1>' + (l.pilne ? '<em class="pil">Pilne</em>' : '') +
    '<label class="status">Status <select id="status">' + op.map(function (s) { return '<option value="' + e(s) + '"' + (s === l.status ? ' selected' : '') + '>' + e(s ? duza(s.toLowerCase()) : 'Nowy') + '</option>'; }).join('') + '</select></label></div>' +
    '<div class="tel">' + (t.link ? '<a class="dzwon" href="tel:' + e(t.link) + '">' + '<span>Zadzwoń</span> ' + e(t.tekst) + '</a><div><button data-a="kopiuj" data-t="' + e(t.link) + '">Kopiuj numer</button><button data-a="sms">SMS</button>' : '<span class="brak">Brak telefonu</span><div>') + (l.mail ? '<button data-a="mail">E-mail</button>' : '') + '</div></div></div>' +
    (odd ? '<p class="przyp' + (odd < new Date() - 6e5 ? ' zalegly' : '') + '"><b>' + (l.status === 'UMÓWIONA ROZMOWA' ? 'Umówiona rozmowa' : 'Zadzwonić') + ' ' + e(kiedy(odd, true)) + '</b>' + (l.oddzwonNotatka ? ' ' + e(l.oddzwonNotatka) : '') + '<button class="link" data-a="anuluj">usuń przypomnienie</button></p>' : '') +
    (naDzis(l) ? '<p class="przyp"><b>Na dziś, nr ' + l.plan.nr + '</b> ' + e(duza(l.plan.zadanie)) + '<button class="link" data-a="odhacz">odhacz bez rozmowy</button></p>' : '') +
    '<dl>' + fakty.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + e(f[1]) + (f[2] ? ' ' + f[2] : '') + '</dd></div>'; }).join('') + '</dl>' +
    (l.notatki ? '<details class="notatki"' + (l.notatki.length < 320 ? ' open' : '') + '><summary>Notatki z arkusza</summary><p>' + linki(l.notatki) + '</p></details>' : '');
}
function linki(t) { return e(t).replace(/https:\/\/(?:drive|docs)\.google\.com\/[^\s<&]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">plik na Dysku</a>'; }); }
function rysujZakladki() {
  var l = lead(), w = wypelnione(stan.karta);
  $('#zakladki').innerHTML = [['rozmowa', 'Rozmowa'], ['karta', 'Cała karta <span id="ile">' + w[0] + ' z ' + w[1] + '</span>'], ['nagrania', 'Nagrania' + (l.rozmow ? ' <span>' + l.rozmow + '</span>' : '')], ['historia', 'Historia' + (l.historia.length ? ' <span>' + l.historia.length + '</span>' : '')]].map(function (z) {
    return '<button data-a="zakladka" data-z="' + z[0] + '" aria-pressed="' + (stan.zakladka === z[0]) + '">' + z[1] + '</button>';
  }).join('') + '<span id="zapis"></span>';
  rysujZapis();
}
function rysujTresc() {
  var el = $('#tresc'); el.className = stan.zakladka;
  el.innerHTML = stan.zakladka === 'karta' ? widokKarty() : stan.zakladka === 'historia' ? widokHistorii() : stan.zakladka === 'nagrania' ? widokNagran() : widokRozmowy();
  if (stan.zakladka === 'rozmowa') { var t = $('.etapy [aria-current]'); if (t && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollLeft = t.offsetLeft - 60; }
  el.querySelectorAll('textarea').forEach(dopasuj);
}
function dopasuj(t) { t.style.height = 'auto'; t.style.height = Math.max(46, t.scrollHeight + 2) + 'px'; }

function poleHtml(id) {
  var p = CRM_POLA[id], x = stan.karta[id] || { w: '', s: '' }, st = p.sekcja === '04' || p.bezStatusu ? '' :
    '<div class="statusy" role="group" aria-label="Status pola ' + e(p.e) + '">' + Object.keys(CRM_KARTA.statusy).map(function (s) {
      return '<button data-a="pstatus" data-id="' + id + '" data-s="' + s + '" title="' + e(CRM_KARTA.statusy[s]) + '" aria-pressed="' + (x.s === s) + '">' + s + '</button>'; }).join('') + '</div>';
  return '<div class="pole" data-blok="' + id + '"><div class="pg"><label for="p-' + id + '">' + e(p.e) + '</label>' + st + '</div>' +
    '<textarea id="p-' + id + '" data-pole="' + id + '" rows="1"' + (p.p ? ' placeholder="' + e(p.p) + '"' : '') + '>' + e(x.w) + '</textarea>' +
    (p.wybory ? '<div class="wybory" data-wybory="' + id + '">' + wyboryHtml(id) + '</div>' : '') + '</div>';
}
function wyboryHtml(id) {
  var p = CRM_POLA[id], t = tresc(id), gr = CRM_WYBOR.grupy(p, tresc, stan.gatunki[id]);
  var guzik = function (o, g) {
    var d = g.drewno && CRM_GATUNKI.filter(function (x) { return x.n === o; })[0], spoza = d && d.konf.indexOf(p.drewno) < 0;
    return '<button data-a="opcja" data-id="' + id + '" data-o="' + e(o) + '" aria-pressed="' + CRM_WYBOR.wybrane(t, o) + '"' + (spoza ? ' class="spoza" title="Spoza konfiguratora, sprawdzamy u dostawcy"' : '') + '>' + (d ? '<i style="background:' + d.b + '"></i>' : '') + e(o) + '</button>';
  };
  var ile = gr.filter(function (g) { return g.drewno; }).length, ost = p.zwin ? gr.length - 1 : ile - 1;
  var rozpisz = p.rozpisz && CRM_POKOJE.rozpisz(tresc('zakres'), t) !== t ? '<button class="link" data-a="rozpisz" data-id="' + id + '">Rozpisz pomieszczenia</button>' : '';
  var wiecej = p.drewno && ile < 3 ? '<button class="link" data-a="gatunki" data-id="' + id + '">' + (p.zwin || 'Pokaż inne odcienie') + '</button>' : '';
  return rozpisz + gr.map(function (g, i) {
    return '<div class="grupa' + (g.g ? '' : ' bez') + '"' + (g.g ? ' role="group" aria-label="' + e(g.g) + '"' : '') + '>' + (g.g ? '<span>' + e(g.g) + '</span>' : '') + '<div class="szybkie">' + g.o.map(function (o) { return guzik(o, g); }).join('') + '</div></div>' + (i === ost ? wiecej : '');
  }).join('');
}
/** Zaznaczenia i grupy zależą od siebie nawzajem (np. gatunki od koloru), więc odświeżamy wszystkie widoczne. */
function odswiezWybory() {
  var a = document.activeElement, id = a && a.dataset.id, o = a && a.dataset.o;
  document.querySelectorAll('[data-wybory]').forEach(function (d) { var h = wyboryHtml(d.dataset.wybory); if (d.innerHTML !== h) d.innerHTML = h; });
  if (o && document.activeElement !== a) document.querySelectorAll('[data-wybory="' + id + '"] [data-o]').forEach(function (b) { if (b.dataset.o === o) b.focus({ preventScroll: true }); });
}
/** Pola etapu razem z tymi, które mają się pokazać zaraz po nich. */
function polaEtapu(et) {
  return et.pola.reduce(function (w, id) {
    return w.concat(id, Object.keys(CRM_POLA).filter(function (x) { return CRM_POLA[x].po === id && et.pola.indexOf(x) < 0; }));
  }, []);
}
function tekstSkryptu(t) { return e(t).replace(/\{ja\}/g, '<b>' + e(stan.osoba) + '</b>').replace(/\[([^\]]+)\]/g, '<mark>$1</mark>'); }
function etapZrobiony(et) { return et.pola.every(function (id) { return !brakuje(id) || (stan.karta[id] && stan.karta[id].s === 'U'); }); }
function widokRozmowy() {
  var s = stan.skrypt, et = s.etapy[stan.etap];
  if (et.koniec) podpowiedzBraki();
  var w = '', lista = [];
  var zrzut = function () { if (lista.length) { w += '<ul class="dopytaj">' + lista.map(function (x) { return '<li>' + tekstSkryptu(x) + '</li>'; }).join('') + '</ul>'; lista = []; } };
  et.wiersze.forEach(function (x) {
    if (x.r === 'p') { lista.push(x.t); return; } zrzut();
    if (x.r === 'm') w += '<p class="mow">' + tekstSkryptu(x.t) + '</p>';
    if (x.r === 'g') w += '<div class="gdy"><b>' + e(x.g) + '</b><p>' + tekstSkryptu(x.t) + '</p>' + (x.akcja ? '<button data-a="oddzwon">Ustaw, kiedy oddzwonić</button>' : '') + '</div>';
    if (x.r === 'w') w += '<p class="wsk">' + e(x.t) + '</p>';
    if (x.r === 'u') w += '<p class="wsk uwaga">' + e(x.t) + '</p>';
  }); zrzut();
  return '<ol class="etapy">' + s.etapy.map(function (x, i) { return '<li' + (i === stan.etap ? ' aria-current="step"' : '') + '><button data-a="etap" data-i="' + i + '" class="' + (etapZrobiony(x) ? 'ok' : '') + '"><i>' + (i + 1) + '</i>' + e(x.tytul) + '</button></li>'; }).join('') + '</ol>' +
    '<section class="skrypt"><h2>' + e(et.tytul) + '</h2>' + (et.koniec && doDopisania().length ? '<div class="brakuje"><b>Zanim się rozłączysz, dopytaj:</b><ul>' + doDopisania().map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>' : '') + w +
    '<div class="pomoc"><button data-a="trudne">Trudne pytania</button>' + (et.drewno ? '<button data-a="drewno">Gatunki drewna</button>' : '') + '<button data-a="zasady">Zasady rozmowy</button>' + (et.koniec ? '<button data-a="zespol">Wiadomość do zespołu</button>' : '') + '</div></section>' +
    '<section class="pola"><h2>Na kartę</h2>' + polaEtapu(et).map(poleHtml).join('') +
    '<p class="legenda">P potwierdzone, PR preferencja, U do ustalenia, ND nie dotyczy. Zapisuje się samo.' + (et.drewno ? ' Przerywana ramka: gatunek spoza konfiguratora. Barwa kropki jest poglądowa.' : '') + '</p>' +
    '<div class="dalej">' + (stan.etap ? '<button data-a="etap" data-i="' + (stan.etap - 1) + '">Wstecz</button>' : '') +
    (et.koniec ? '<button class="glowny" data-a="podglad">Zobacz gotową kartę</button>' : '<button class="glowny" data-a="etap" data-i="' + (stan.etap + 1) + '">Dalej: ' + e(s.etapy[stan.etap + 1].tytul) + '</button>') + '</div></section>';
}
function rysujPostep() {
  if (stan.zakladka !== 'rozmowa') return;
  document.querySelectorAll('.etapy button').forEach(function (b, i) { b.classList.toggle('ok', etapZrobiony(stan.skrypt.etapy[i])); });
}
function widokKarty() {
  podpowiedzBraki();
  return CRM_SEKCJE.map(function (s) {
    return '<section><h2>' + e(s.tytul) + '</h2>' + (s.nr === '04' ? '<p class="wsk">Wypełnia się samo z pól pustych i oznaczonych U. Możesz poprawić.</p>' : '') + '<div class="siatka">' + s.pola.map(function (p) { return poleHtml(p.id); }).join('') + '</div></section>';
  }).join('') + '<p class="legenda">P potwierdzone, PR preferencja klienta, U do ustalenia, ND nie dotyczy. Pole bez statusu to dane z formularza, jeszcze niepotwierdzone.</p>';
}
var ETYKIETY = { odebral: 'Odebrał telefon', nieodebrane1: 'Nieodebrane + SMS wysłany', nieodebrane2: 'Nieodebrane 2x', nieodebrane3: 'Próba kontaktu 3x bez odbioru + SMS', kwalifikowany: 'Lead kwalifikowany', przypadkowy: 'Lead przypadkowy', oferta: 'Wysłana oferta', umowiony: 'Umówiony ponowny kontakt', ponowna: 'Przeprowadzona ponowna rozmowa', umowa: 'Wysłana umowa', sprzedaz: 'Sprzedaż' };
function widokHistorii() {
  var l = lead();
  return '<section><h2>Co się działo</h2><form id="f-notatka"><label for="nowa-notatka">Nowa notatka</label><textarea id="nowa-notatka" rows="2" placeholder="Trafi też do kolumny Notatki w arkuszu"></textarea><button class="glowny">Dodaj notatkę</button></form>' +
    (l.historia.length ? '<ol class="os">' + l.historia.slice().reverse().map(function (h) { var d = new Date(h.kiedy); return '<li><time>' + e(kiedy(d, true)) + '</time><div><b>' + e(h.co) + '</b>' + (h.notatka ? '<p>' + linki(h.notatka) + '</p>' : '') + '<small>' + e(h.kto) + '</small></div></li>'; }).join('') + '</ol>' : '<p class="pusto">Jeszcze nic. Pierwszy telefon pojawi się tutaj.</p>') +
    '</section><section><h2>Postęp w arkuszu</h2><div class="ptaszki">' + Object.keys(ETYKIETY).map(function (p) { return '<label><input type="checkbox" data-ptaszek="' + p + '"' + (l.ptaszki[p] ? ' checked' : '') + '> ' + e(ETYKIETY[p]) + '</label>'; }).join('') + '</div></section>';
}
function rysujAkcje() {
  var l = lead(), t = telefon(l.telefon);
  $('#akcje').innerHTML = (t.link ? '<a class="dzwon tylko-tel" href="tel:' + e(t.link) + '">Zadzwoń</a>' : '') + '<button class="tylko-tel" data-a="wynik">Wynik rozmowy</button>' +
    '<button class="tylko-duzy" data-a="nieodebral">Nie odebrał</button><button class="tylko-duzy" data-a="oddzwon">Zadzwonić później</button><button class="tylko-duzy" data-a="rezygnacja">Rezygnacja</button>' +
    '<button class="glowny" data-a="podglad">' + (l.kartaLink ? 'Nowa wersja karty' : 'Karta gotowa') + '</button>';
}

/* ---------- okna ---------- */
function pokazOkno(tytul, srodek, klasa) {
  okno.className = klasa || ''; okno.innerHTML = '<div class="ok-g"><h2 id="okno-tytul">' + e(tytul) + '</h2><button class="cichy" data-a="zamknij">Zamknij</button></div>' + srodek;
  if (!okno.open) okno.showModal();
}
function zamknij() { if (okno.open) okno.close(); }
function propozycje() {
  var t = new Date(), w = [], dod = function (dni, g, opis) { var d = poczatekDnia(t); d.setDate(d.getDate() + dni); d.setHours(g); if (d - t > 6e5) w.push([opis || kiedy(d, true), d]); };
  var za2 = new Date(Math.ceil((t.getTime() + 72e5) / 3e5) * 3e5); if (za2.getHours() >= 8 && za2.getHours() < 21) w.push(['za 2 godziny', za2]);
  dod(0, 17); dod(1, 10); dod(1, 16); dod(2, 10, DNI[(t.getDay() + 2) % 7] + ' 10:00');
  var pn = (8 - t.getDay()) % 7 || 7; if (pn > 2) dod(pn, 10, 'po weekendzie, pn 10:00');
  return w;
}
function wyborTerminu(bezTerminu) {
  stan.termin = null;
  return '<div class="terminy" role="group" aria-label="Termin">' + propozycje().map(function (p) { return '<button type="button" data-a="termin" data-t="' + p[1].toISOString() + '" aria-pressed="false">' + e(p[0]) + '</button>'; }).join('') +
    (bezTerminu ? '<button type="button" data-a="termin" data-t="" aria-pressed="true">bez terminu</button>' : '') + '</div>' +
    '<label for="wlasny">Albo dokładnie</label><input id="wlasny" type="datetime-local" min="' + doPola(new Date()) + '">';
}
var kalendarz = '<label class="haczyk"><input type="checkbox" id="kal" checked> Dodaj do Kalendarza Google, z przypomnieniem 10 minut wcześniej</label>';
function oknoOddzwon() {
  pokazOkno('Kiedy zadzwonić?', '<form id="f-oddzwon">' + wyborTerminu() + '<label for="o-not">O czym pamiętać</label><input id="o-not" maxlength="300" placeholder="np. sprawdzi szerokość bramy">' +
    '<label class="haczyk"><input type="checkbox" id="umowiona"> To umówiona rozmowa, klient czeka o tej godzinie</label>' + kalendarz + '<p class="blad" id="o-blad"></p><button class="glowny">Zapisz termin</button></form>');
}
function oknoNieodebral() {
  var l = lead(), nr = Math.min(3, proby(l) + 1);
  pokazOkno('Nie odebrał, ' + nr + '. próba', (nr === 3 ? '<p class="wsk">To trzecia próba. Według Waszego procesu teraz idzie e-mail z linkiem do formularza.</p>' : '') +
    '<div class="wiad"><p>' + e(sms()) + '</p><div><a class="przycisk" href="' + e(smsLink(l)) + '">Wyślij SMS</a><button type="button" data-a="kopiuj" data-t="' + e(sms()) + '">Kopiuj treść</button>' + (nr === 3 && l.mail ? '<button type="button" data-a="mail">E-mail z formularzem</button>' : '') + '</div></div>' +
    '<form id="f-nieodebral"><h3>Następna próba</h3>' + wyborTerminu(true) + kalendarz + '<p class="blad" id="o-blad"></p><button class="glowny">Zapisz, że nie odebrał</button></form>');
}
function sms() { return stan.skrypt.wiadomosci.sms.replace('{ja}', stan.osoba); }
function smsLink(l) { return 'sms:' + telefon(l.telefon).link + '?&body=' + encodeURIComponent(sms()); }
function mailTresc() { var w = stan.skrypt.wiadomosci; return w.mail.replace('{formularz}', w.formularz).replace('{telefonFirmy}', w.telefonFirmy); }
function oknoMail() {
  var l = lead(), w = stan.skrypt.wiadomosci;
  pokazOkno('E-mail z formularzem', '<div class="wiad"><p><b>Do:</b> ' + e(l.mail) + '<br><b>Temat:</b> ' + e(w.mailTemat) + '</p><p class="list">' + e(mailTresc()) + '</p><div><a class="przycisk" target="_blank" rel="noopener" href="mailto:' + encodeURIComponent(l.mail) + '?subject=' + encodeURIComponent(w.mailTemat) + '&body=' + encodeURIComponent(mailTresc()) + '">Otwórz w poczcie</a><button data-a="kopiuj" data-t="' + e(mailTresc()) + '">Kopiuj treść</button></div></div>' +
    '<p class="wsk">CRM sam nic nie wysyła. Po wysłaniu oznacz to w arkuszu.</p><button class="glowny" data-a="mail-wyslany">Wysłane, oznacz w arkuszu</button>');
}
function oknoPodglad() {
  var l = lead();
  wczytajRozmowy(l.klucz).then(function () { if (stan.wybrany === l.klucz) pokazPodglad(); }, function (b) { dymek(b.message); });
}
function pokazPodglad() {
  podpowiedzBraki();
  var roz = stan.rozmowy[stan.wybrany] || [], zap = roz.filter(function (r) { return r.zapis; }).length, nag = window.CRM_NAGRANIE && CRM_NAGRANIE.trwa(), brak = doDopisania();
  if (!zap && !roz.some(function (r) { return r.link; })) brak.push('nagranie albo ' + 'zapis rozmowy' + (nag && nag.klucz === stan.wybrany ? ' (nagranie jeszcze trwa, najpierw je zakończ)' : stan.wTle ? ' (nagranie jeszcze się przepisuje)' : ''));
  var t = CRM_KARTA.tresc(stan.karta, roz), w = wypelnione(stan.karta);
  pokazOkno('Karta klienta', '<div class="papier"><h3>' + e(t.tytul) + '</h3><p>' + e(t.podtytul) + '</p>' + t.sekcje.map(function (s) {
    return '<h4>' + s.nr + '&nbsp; ' + e(s.tytul) + '</h4><dl>' + s.wiersze.map(function (r) { return '<div><dt>' + e(r[0]) + '</dt><dd>' + e(r[1]) + '</dd></div>'; }).join('') + '</dl>'; }).join('') + '<p class="stopka">' + e(t.uwaga) + '</p></div>' +
    '<div class="wyslij">' + (brak.length ? '<div class="brakuje"><b>Do wyceny brakuje jeszcze:</b><ul>' + brak.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>' : '') + '<p>Wypełnione ' + w[0] + ' z ' + w[1] + ' pól. Puste pola trafią na kartę jako U.' + (zap ? ' Zapis rozmowy jest dołączony na końcu.' : roz.length ? ' Na końcu karty jest informacja o nagraniu, bez tekstu rozmowy.' : '') + '</p><label class="haczyk"><input type="checkbox" id="do-wyceny" checked> Ustaw status „Do wyceny”</label><p class="blad" id="o-blad"></p>' + (brak.length ? '<div class="dalej"><button data-a="wyslij">Wyślij mimo braków</button><button class="glowny" data-a="zamknij">Wróć i dopytaj</button></div>' : '<button class="glowny" data-a="wyslij">Wyślij na Dysk Google</button>') + '</div>', 'szerokie');
}
function oknoPomoc(a) {
  var s = stan.skrypt;
  if (a === 'trudne') pokazOkno('Trudne pytania', '<div class="qa">' + s.trudne.map(function (t) { return '<details><summary>' + e(t[0]) + '</summary><p>' + e(t[1]) + '</p><p class="wsk uwaga">Nie mów: ' + e(t[2]) + '</p></details>'; }).join('') + '</div>');
  if (a === 'zasady') pokazOkno('Zasady rozmowy', '<ul class="zasady">' + s.zasady.map(function (z) { return '<li>' + e(z) + '</li>'; }).join('') + '</ul>');
  if (a === 'drewno') pokazOkno('Gatunki drewna', '<p class="wsk">Pokaż najwyżej 2–3 propozycje. Zaznacz od razu, gdzie klient chce dany gatunek.</p>' + s.drewno.map(function (g) {
    return '<h3>' + e(g.grupa) + '</h3>' + g.gatunki.map(function (d) {
      var n = d[0].split(' / ')[0], x = CRM_GATUNKI.filter(function (y) { return y.n === n || y.n === n + ' jasne' || y.n === 'Termo ' + n.toLowerCase(); })[0];
      return '<div class="drewno"><div><b>' + (x ? '<i style="background:' + x.b + '"></i>' : '') + e(d[0]) + '</b><p>' + e(d[2]) + '</p><small>' + e(duza(d[1])) + '. <a href="' + e(d[3]) + '" target="_blank" rel="noopener">zdjęcia i źródło</a></small></div>' +
        (x ? '<div class="szybkie">' + [['drewno_scian', 'Ściany'], ['drewno_sufitu', 'Sufit'], ['drewno_lawek', 'Ławki']].filter(function (y) { return x.r.indexOf(CRM_POLA[y[0]].drewno) >= 0; }).map(function (y) {
          return '<button data-a="gatunek" data-id="' + y[0] + '" data-o="' + e(x.n) + '" aria-pressed="' + CRM_WYBOR.wybrane(tresc(y[0]), x.n) + '" aria-label="' + e(x.n + ': ' + y[1].toLowerCase()) + '">' + y[1] + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }).join(''); }).join('') + '<button class="glowny" data-a="zamknij">Gotowe</button>', 'szerokie');
}
function oknoNowy() {
  var p = function (id, t, d) { return '<div><label for="n-' + id + '">' + t + '</label><input id="n-' + id + '" name="' + id + '" ' + (d || '') + '></div>'; };
  var sel = function (id, t, o) { return '<div><label for="n-' + id + '">' + t + '</label><select id="n-' + id + '" name="' + id + '"><option value="">nie wiem</option>' + o.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>'; };
  pokazOkno('Dodaj leada', '<form id="f-nowy"><div class="siatka">' + p('imie', 'Imię i nazwisko', 'required') + p('telefon', 'Telefon', 'type="tel"') + p('mail', 'E-mail', 'type="email"') + p('miejscowosc', 'Miejscowość') +
    sel('budzet', 'Budżet', ['25 000 PLN-35 000 PLN', '35 000 PLN-45 000 PLN', '45 000 PLN-60 000 PLN', 'ponad 60 000 PLN']) + sel('zainteresowanie', 'Interesuje się', ['Sauna ogrodowa', 'Sauna domowa', 'Kompleks spa']) +
    sel('termin', 'Termin', ['Do miesiąca', '1-2 miesiące', 'Do 6 miesięcy', 'Ponad 6 miesięcy']) + p('kiedy', 'Kiedy dzwonić') + '</div><label for="n-notatki">Notatka</label><textarea id="n-notatki" name="notatki" rows="2" placeholder="np. napisał na Facebooku"></textarea><p class="blad" id="o-blad"></p><button class="glowny">Dodaj do arkusza</button></form>');
}
function oknoKm() {
  var l = lead();
  pokazOkno('Odległość od bazy', '<form id="f-km"><p class="wsk">Liczona samochodem, baza: ' + e(stan.baza) + '. Jeśli miejscowości o tej nazwie jest kilka, dopisz powiat albo kod pocztowy.</p><label for="km-m">Miejscowość</label><input id="km-m" value="' + e(l.miejscowosc) + '" required><p class="blad" id="o-blad"></p><button class="glowny">Policz i zapisz</button></form>');
}

/* ---------- nagrywanie i zapis rozmów ---------- */
var NAG = window.CRM_NAGRANIE, telefonem = window.matchMedia && matchMedia('(pointer:coarse)').matches;
function samoNagrywa() { return NAG && NAG.moze() && !telefonem && schowek('msc.nagrywaj') !== 'nie'; }
function dodajAudio(id, blob) { stan.audio[id] = { u: URL.createObjectURL(blob), r: /webm/.test(blob.type) ? '.webm' : '.m4a' }; }
function naTekstSamo() { return schowek('msc.tekst') !== 'nie'; }
function czas(s) { return Math.floor(s / 60) + ':' + dwa(s % 60); }
function miernik(id, podpis) { return (podpis ? '<small>' + podpis + '</small>' : '') + '<span class="miernik" aria-hidden="true"><i id="' + id + '"></i></span>'; }
function radaNagrania() {
  var m = NAG.mac();
  if (m && m.mikrofon === false) return 'Brak zgody na mikrofon. Ustawienia systemowe, Prywatność, Mikrofon.';
  if (m) return m.rozmowa && m.sekundy > 25 && !m.slychacKlienta ? 'Nie słyszę klienta. Ustawienia systemowe, Prywatność, Nagrywanie dźwięku systemowego.' : m.rozmowa ? 'Skończy się samo, gdy się rozłączysz. Mów w pobliżu Maca.' : 'Czekam na połączenie.';
  return NAG.cisza() ? 'Mikrofon nic nie słyszy. Sprawdź, który mikrofon jest włączony.' : 'Telefon na głośnik, blisko komputera.';
}
function rysujNagranie() {
  var el = $('#nagranie'), t = NAG && NAG.trwa(); if (!el) return;
  el.className = t ? 'trwa' : '';
  if (t) el.innerHTML = '<span class="kropka"></span><b>Nagrywam' + (t.klucz === stan.wybrany ? '' : ': ' + e(t.klient)) + ' <span id="n-czas">' + czas(NAG.sekundy()) + '</span></b>' + miernik('n-poziom', NAG.mac() ? 'Ty' : '') + (NAG.mac() ? miernik('n-klient', 'Klient') : '') + '<span class="wsk" id="n-rada">' + e(radaNagrania()) + '</span><div><button data-a="nagr-usun">Brak zgody, usuń</button><button class="glowny" data-a="nagr-koniec">Zakończ i zapisz</button></div>';
  else if (NAG && NAG.moze() && !telefonem) el.innerHTML = '<button data-a="nagraj">Nagrywaj rozmowę</button><label class="haczyk"><input type="checkbox" id="samo-nagr"' + (samoNagrywa() ? ' checked' : '') + '> ' + (NAG.mac() ? 'Nagrywaj, gdy dzwonię' : 'Włączaj samo po kliknięciu numeru') + '</label>' + (NAG.mac() ? '<label class="haczyk"><input type="checkbox" id="tekst-samo"' + (naTekstSamo() ? ' checked' : '') + '> Zamieniaj na tekst</label>' : '') + (stan.wTle ? '<span class="wsk">Zapisuję poprzednią rozmowę…</span>' : '') + (demo || NAG.mac() ? '' : '<span class="wsk">Tu nagra się tylko Twój głos. Obie strony nagrasz w <a href="' + APKA + '">CRM z nagrywaniem</a>.</span>');
  else el.innerHTML = '';
}
setInterval(function () {
  var t = NAG && NAG.trwa(); if (!t) return;
  if (NAG.mac()) NAG.stan().then(function (s) { if (s.trwa && s.koniec) zakonczNagranie(); }, function (b) { NAG.mac().trwa = false; rysujNagranie(); dymek(b.message); });
  var c = $('#n-czas'), p = $('#n-poziom'), k = $('#n-klient'); if (c) c.textContent = czas(NAG.sekundy()); if (p) p.style.width = Math.round(NAG.poziom() * 100) + '%'; if (k) k.style.width = Math.round(NAG.poziomKlienta() * 100) + '%';
  var r = $('#n-rada'), rada = radaNagrania(); if (r && r.textContent !== rada) r.textContent = rada;
  if (NAG.sekundy() > 5400) zakonczNagranie();
}, 250);
function nagraj() {
  var l = lead(), t = NAG.trwa(); if (!l || (t && t.klucz === l.klucz)) return;
  if (t) zakonczNagranie();
  NAG.zacznij(l.klucz, l.imie).then(rysujNagranie, function (b) { dymek(b.message); });
}
/** Przeglądarka na Macu słyszy tylko mikrofon: klienta w słuchawkach nie nagra. Aplikacja ma stały adres na tym samym komputerze. */
var APKA = 'http://127.0.0.1:47811/';
function tylkoMojGlos() { return !demo && samoNagrywa() && !NAG.mac() && /Mac/.test(navigator.platform); }
function oknoPrzegladarka(numer) {
  pokazOkno('Tu nagra się tylko Twój głos', '<p>To zwykła przeglądarka i nie słyszy klienta w słuchawkach. Zadzwoń z „CRM z nagrywaniem”, wtedy nagrają się obie strony.</p><p class="wsk">Jeśli strona się nie otworzy, najpierw włącz na tym Macu aplikację „CRM z nagrywaniem”.</p><div class="dalej"><a class="przycisk" data-mimo="1" href="' + e(numer) + '">Zadzwoń mimo to</a><a class="przycisk glowny" href="' + APKA + '">Otwórz CRM z nagrywaniem</a></div>');
}
/** Aplikacja na Macu: jedno kliknięcie dzwoni przez iPhone'a i od razu nagrywa. */
function zadzwon(l, numer) {
  var t = NAG.trwa(), przed = t ? zakonczNagranie() : Promise.resolve();
  przed.then(function () { return NAG.zadzwon(l.klucz, l.imie, numer, samoNagrywa()); }).then(rysujNagranie, function (b) { dymek(b.message); });
}
function zakonczNagranie() { return NAG.zakoncz().then(function (n) { rysujNagranie(); if (n) return zapiszNagranie(n); }, function (b) { rysujNagranie(); dymek(b.message); }); }
function zapiszNagranie(n) {
  if (n.sekundy < 3) { NAG.usun(n.sesja); return Promise.resolve(); }
  if (n.slychacKlienta === false) dymek('W nagraniu nie ma głosu klienta.');
  stan.wTle++; rysujNagranie();
  return NAG.base64(n.blob).then(function (a) { return api('nagranie', { klucz: n.klucz, audio: a, typ: n.blob.type, sekundy: n.sekundy, kiedy: n.kiedy }); }).then(function (w) {
    NAG.usun(n.sesja); dodajAudio(w.id, n.blob); noweRozmowy(n.klucz, w);
    if (NAG.mac() && !naTekstSamo()) { dymek('Nagranie zapisane, bez zamiany na tekst.'); return; }
    return naTekst(n.klucz, w.id, n.blob);
  }, function (b) { dymek('Nagranie zostało w przeglądarce, ale nie trafiło na Dysk. ' + b.message, 'Ponów', function () { zapiszNagranie(n); }); })
    .then(function () { stan.wTle--; rysujNagranie(); });
}
function naTekst(klucz, id, blob) {
  return NAG.przepisz(blob, stan.osoba).then(function (t) {
    if (!t) { dymek('W nagraniu nie słychać rozmowy.'); return; }
    return api('zapisRozmowy', { klucz: klucz, id: id, zapis: t }).then(function (w) { noweRozmowy(klucz, w); dymek('Rozmowa przepisana i dołączona do karty.'); });
  }).catch(function (b) { dymek(b.brakProgramu ? 'Nagranie jest zapisane. Na tekst przepiszesz je w aplikacji „CRM z nagrywaniem” na Macu.' : b.message); });
}
function noweRozmowy(klucz, w) {
  stan.rozmowy[klucz] = w.rozmowy; podmien(w.lead);
  if (stan.wybrany === klucz && stan.zakladka === 'nagrania') rysujTresc();
}
function wczytajRozmowy(k) {
  var l = lead(k), m = stan.rozmowy[k];
  if (m && m.length === (l.rozmow || 0)) return Promise.resolve(m);
  if (!l.rozmow) return Promise.resolve(stan.rozmowy[k] = []);
  return api('rozmowy', { klucz: k }).then(function (w) { return stan.rozmowy[k] = w.rozmowy; });
}
function odzyskajNagrania() {
  if (NAG && NAG.moze()) NAG.niezapisane().then(function (w) { w.forEach(function (n) { dymek('Niezapisane nagranie: ' + n.klient + ', ' + czas(n.sekundy), 'Zapisz', function () { zapiszNagranie(n); }, true); }); });
}
function widokNagran() {
  var l = lead(), r = stan.rozmowy[l.klucz];
  if (!r || r.length !== (l.rozmow || 0)) {
    wczytajRozmowy(l.klucz).then(function () { if (stan.wybrany === l.klucz && stan.zakladka === 'nagrania') rysujTresc(); }, function (b) { dymek(b.message); });
    if (l.rozmow) return '<p class="czekaj">Wczytuję zapis rozmów…</p>'; r = [];
  }
  return '<section><h2>Nagrania rozmów</h2><p class="wsk">Nagranie odsłuchasz tutaj, a tekst rozmowy trafia na koniec karty klienta w PDF. Przed wysłaniem rzuć okiem na liczby i nazwy, bo program czasem się myli.' + (telefonem ? ' Rozmowę nagrasz na komputerze, z telefonem na głośniku.' : '') + '</p>' +
    r.slice().reverse().map(function (x) {
      return '<article class="rozm"><div class="pg"><b>' + e(kiedy(new Date(x.kiedy), true)) + (x.sekundy ? ', ' + czas(x.sekundy) : '') + '</b>' + (x.link ? '<a href="' + e(x.link) + '" target="_blank" rel="noopener">plik na Dysku</a>' : '') + '</div>' +
        (x.link ? '<div class="gra">' + (stan.audio[x.id] ? '<audio controls preload="metadata" src="' + e(stan.audio[x.id].u) + '"></audio><a class="przycisk" download="' + e('Rozmowa ' + l.imie + ' ' + dataPelna(new Date(x.kiedy)) + stan.audio[x.id].r) + '" href="' + e(stan.audio[x.id].u) + '">Pobierz</a>' : '<button data-a="graj" data-id="' + e(x.id) + '">Odsłuchaj nagranie</button>') + '</div>' : '') +
        (x.zapis || !x.link ? '<textarea data-zapis="' + e(x.id) + '" aria-label="Zapis rozmowy">' + e(x.zapis) + '</textarea>' : '') + '<div class="pomoc">' +
        (x.zapis || !x.link ? '<button data-a="zapis-popraw" data-id="' + e(x.id) + '">Zapisz poprawki</button>' : '') + (x.link && !telefonem ? '<button data-a="na-tekst" data-id="' + e(x.id) + '">' + (x.zapis ? 'Przepisz od nowa' : 'Przepisz na tekst') + '</button>' : '') + '<button data-a="rozm-usun" data-id="' + e(x.id) + '">Usuń</button></div></article>'; }).join('') +
    (r.length ? '' : '<p class="wsk">Nie ma jeszcze żadnej rozmowy.</p>') +
    '<form id="f-zapis"><label for="nowy-zapis">Wklej zapis innej rozmowy</label><textarea id="nowy-zapis" rows="3" placeholder="0:05 Karol: Dzień dobry…"></textarea><button class="glowny">Dołącz do karty</button></form></section>';
}

/* ---------- dymki ---------- */
function dymek(t, przycisk, akcja, trwaly) {
  var d = document.createElement('div'); d.innerHTML = '<span>' + e(t) + '</span>' + (przycisk ? '<button>' + e(przycisk) + '</button>' : '');
  if (przycisk) $('button', d).onclick = function () { d.remove(); akcja(); };
  dymki().appendChild(d);
  if (!trwaly) setTimeout(function () { d.remove(); }, przycisk ? 12000 : Math.max(4000, t.length * 70));
}
/** Otwarte okno zakrywa stronę, więc dymki przenoszą się do jego środka. */
function dymki() {
  var d = $('#dymki');
  if (!d) { d = document.createElement('div'); d.id = 'dymki'; d.setAttribute('role', 'status'); }
  (okno.open ? okno : document.body).appendChild(d);
  return d;
}
okno.addEventListener('close', dymki);

/* ---------- zdarzenia ---------- */
function ustawOpcje(id, o) {
  var t = $('#p-' + id), w = CRM_WYBOR.klik(CRM_POLA[id], t ? t.value : tresc(id), o);
  if (t) { t.value = w; dopasuj(t); }
  zmiana(id, w);
}
function podmien(l) {
  if (!l) return;
  var i = stan.leady.findIndex(function (x) { return x.klucz === l.klucz; });
  if (i < 0) stan.leady.push(l); else stan.leady[i] = l;
  rysujListe();
  if (l.klucz === stan.wybrany) { rysujGlowe(); rysujZakladki(); if (stan.zakladka === 'historia') rysujTresc(); }
}
function otworz(k) {
  zapisz();
  stan.wybrany = k; stan.etap = 0; stan.zakladka = 'rozmowa'; stan.zapis = ''; stan.blad = false; stan.gatunki = {};
  var l = lead(k); if (!l) return;
  stan.karta = wczytajKarte(l);
  if (window.innerWidth < 900 && !(history.state && history.state.lead)) try { history.pushState({ lead: 1 }, ''); } catch (b) {}
  rysujListe(); rysujLead(); $('#lead').scrollTop = 0; window.scrollTo(0, 0);
}
function doListy() { zapisz(); stan.wybrany = ''; rysujLead(); rysujListe(); }
window.addEventListener('popstate', function () { if (stan.wybrany && window.innerWidth < 900) { zamknij(); doListy(); } });

function wykonaj(przycisk, obietnica, komunikat) {
  var t = przycisk && przycisk.textContent; if (przycisk) { przycisk.disabled = true; przycisk.textContent = 'Chwila…'; }
  return obietnica.then(function (w) { zamknij(); podmien(w.lead); if (komunikat) dymek(komunikat); return w; })
    .catch(function (b) { if (przycisk) { przycisk.disabled = false; przycisk.textContent = t; } var m = okno.open && $('#o-blad', okno); if (m) m.textContent = b.message; else dymek(b.message); });
}
function nastepny() {
  var g = grupy().filter(function (x) { return x.id !== 'pozniej'; }), n = g[0] && g[0].leady.filter(function (l) { return l.klucz !== stan.wybrany; })[0];
  if (n) dymek('Następna osoba: ' + n.imie, 'Otwórz', function () { otworz(n.klucz); });
}

document.addEventListener('click', function (z) {
  var tel = z.target.closest('a.dzwon,a[data-mimo]');
  if (tel && NAG && NAG.mac()) { z.preventDefault(); zadzwon(lead(), tel.getAttribute('href').slice(4)); }
  else if (tel && tylkoMojGlos() && !tel.dataset.mimo) { z.preventDefault(); oknoPrzegladarka(tel.getAttribute('href')); }
  else if (tel && samoNagrywa()) { if (tel.dataset.mimo) zamknij(); nagraj(); }
  var b = z.target.closest('[data-a]'); if (!b) { if (z.target === okno) zamknij(); return; }
  var a = b.dataset.a, l = lead();
  if (a === 'otworz') otworz(b.dataset.k);
  else if (a === 'lista') { if (history.state && history.state.lead) history.back(); else doListy(); }
  else if (a === 'widok') { stan.widok = b.dataset.w; rysujListe(); }
  else if (a === 'nowy') oknoNowy();
  else if (a === 'wyloguj') { zapisz(); if (demo) dymek('W podglądzie nie ma logowania.'); else wyloguj(); }
  else if (a === 'od-nowa') start();
  else if (a === 'zamknij') zamknij();
  else if (a === 'zakladka') { stan.zakladka = b.dataset.z; rysujZakladki(); rysujTresc(); }
  else if (a === 'etap') { stan.etap = +b.dataset.i; rysujTresc(); var s = $('#tresc'); if (s.getBoundingClientRect().top < 0) s.scrollIntoView(); }
  else if (a === 'pstatus') { var id = b.dataset.id; zmiana(id, undefined, stan.karta[id] && stan.karta[id].s === b.dataset.s ? '' : b.dataset.s); }
  else if (a === 'opcja') ustawOpcje(b.dataset.id, b.dataset.o);
  else if (a === 'rozpisz') { var po = $('#p-' + b.dataset.id), nowa = CRM_POKOJE.rozpisz(tresc('zakres'), po.value); po.value = nowa; dopasuj(po); zmiana(b.dataset.id, nowa); po.focus(); var gdzie = nowa.search(/: *(\n|$)/); po.setSelectionRange(gdzie + 2, gdzie + 2); }
  else if (a === 'nagraj') nagraj();
  else if (a === 'nagr-koniec') zakonczNagranie();
  else if (a === 'nagr-usun') NAG.porzuc().then(function () { rysujNagranie(); dymek('Nagranie usunięte.'); });
  else if (a === 'odhacz') wykonaj(null, api('planOdhacz', { klucz: l.klucz }), 'Odhaczone.').then(function (w) { if (w) nastepny(); });
  else if (a === 'zapis-popraw') wykonaj(b, api('zapisRozmowy', { klucz: l.klucz, id: b.dataset.id, zapis: $('[data-zapis="' + b.dataset.id + '"]').value }), 'Zapis poprawiony.').then(function (w) { if (w) noweRozmowy(l.klucz, w); });
  else if (a === 'graj') { b.disabled = true; b.textContent = 'Wczytuję nagranie…'; api('nagraniePlik', { id: b.dataset.id }).then(function (w) { dodajAudio(b.dataset.id, NAG.zBase64(w.audio, /webm|ogg/.test(w.typ) ? w.typ : 'audio/mp4')); if (stan.wybrany === l.klucz && stan.zakladka === 'nagrania') { rysujTresc(); var g = document.querySelector('audio[src="' + stan.audio[b.dataset.id].u + '"]'); if (g) g.play().catch(function () {}); } }).catch(function (x) { b.disabled = false; b.textContent = 'Odsłuchaj nagranie'; dymek(x.message); }); }
  else if (a === 'na-tekst') { b.disabled = true; b.textContent = 'Przepisuję…'; api('nagraniePlik', { id: b.dataset.id }).then(function (w) { return naTekst(l.klucz, b.dataset.id, NAG.zBase64(w.audio, w.typ)); }).catch(function (x) { dymek(x.message); }).then(function () { if (stan.wybrany === l.klucz && stan.zakladka === 'nagrania') rysujTresc(); }); }
  else if (a === 'rozm-usun') pokazOkno('Usunąć rozmowę?', '<p>Zniknie zapis, a nagranie trafi do kosza na Dysku.</p><p class="blad" id="o-blad"></p><div class="dalej"><button data-a="zamknij">Zostaw</button><button class="glowny" data-a="rozm-usun-tak" data-id="' + e(b.dataset.id) + '">Usuń</button></div>');
  else if (a === 'rozm-usun-tak') wykonaj(b, api('usunRozmowe', { id: b.dataset.id }), 'Usunięte.').then(function (w) { if (w) noweRozmowy(l.klucz, w); });
  else if (a === 'gatunki') { stan.gatunki[b.dataset.id] = true; odswiezWybory(); }
  else if (a === 'kopiuj') kopiuj(b.dataset.t);
  else if (a === 'sms') pokazOkno('SMS do klienta', '<div class="wiad"><p>' + e(sms()) + '</p><div><a class="przycisk" href="' + e(smsLink(l)) + '">Wyślij SMS</a><button data-a="kopiuj" data-t="' + e(sms()) + '">Kopiuj treść</button></div></div>');
  else if (a === 'mail') oknoMail();
  else if (a === 'mail-wyslany') wykonaj(b, api('wynik', { klucz: l.klucz, wynik: 'mail' }), 'Oznaczone w arkuszu.');
  else if (a === 'km') oknoKm();
  else if (a === 'anuluj') wykonaj(null, api('anulujOddzwonienie', { klucz: l.klucz }), 'Przypomnienie usunięte.');
  else if (a === 'wynik') pokazOkno('Jak poszło?', '<div class="wybor"><button data-a="nieodebral">Nie odebrał</button><button data-a="oddzwon">Zadzwonić później</button><button data-a="mail">Wyślę e-mail z formularzem</button><button data-a="rezygnacja">Rezygnacja</button><button class="glowny" data-a="podglad">Karta gotowa</button></div>');
  else if (a === 'oddzwon') oknoOddzwon();
  else if (a === 'nieodebral') oknoNieodebral();
  else if (a === 'rezygnacja') pokazOkno('Rezygnacja', '<form id="f-rezygnacja"><label for="o-not">Powód, przyda się przy reklamach</label><input id="o-not" maxlength="300" placeholder="np. za drogo, wybrał inną firmę"><label class="haczyk"><input type="checkbox" id="przypadkowy"> Lead przypadkowy, nie szukał sauny</label><p class="blad" id="o-blad"></p><button class="glowny">Zapisz rezygnację</button></form>');
  else if (a === 'termin') { stan.termin = b.dataset.t; $('#wlasny').value = b.dataset.t ? doPola(new Date(b.dataset.t)) : ''; okno.querySelectorAll('[data-a=termin]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
  else if (a === 'podglad') oknoPodglad();
  else if (a === 'zespol') oknoZespol();
  else if (a === 'wyslij') wyslijKarte(b);
  else if (a === 'trudne' || a === 'zasady' || a === 'drewno') oknoPomoc(a);
  else if (a === 'gatunek') { ustawOpcje(b.dataset.id, b.dataset.o); b.setAttribute('aria-pressed', CRM_WYBOR.wybrane(tresc(b.dataset.id), b.dataset.o)); }
});
document.addEventListener('input', function (z) {
  var t = z.target;
  if (t.dataset.pole) { dopasuj(t); zmiana(t.dataset.pole, t.value); }
  else if (t.id === 'szukaj') { stan.szukaj = t.value; rysujListe(); }
  else if (t.id === 'wlasny') { stan.termin = t.value ? new Date(t.value).toISOString() : ''; okno.querySelectorAll('[data-a=termin]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); }
});
document.addEventListener('change', function (z) {
  var t = z.target, l = lead();
  if (t.id === 'fStatus' || t.id === 'fBudzet' || t.id === 'fKm') { stan[t.id] = t.value; rysujListe(); }
  else if (t.id === 'tekst-samo') schowek('msc.tekst', t.checked ? 'tak' : 'nie');
  else if (t.id === 'samo-nagr') schowek('msc.nagrywaj', t.checked ? 'tak' : 'nie');
  else if (t.id === 'status') wykonaj(null, api('status', { klucz: l.klucz, status: t.value }), 'Status zmieniony w arkuszu.');
  else if (t.dataset.ptaszek) wykonaj(null, api('ptaszek', { klucz: l.klucz, pole: t.dataset.ptaszek, wartosc: t.checked }));
});
document.addEventListener('submit', function (z) {
  z.preventDefault();
  var f = z.target, b = $('button.glowny', f), l = lead(), not = $('#o-not', f), k = $('#kal', f);
  if (f.id === 'f-login') { b.disabled = true; api('login', { kod: $('#kod').value }).then(function (w) { stan.token = w.token; schowek('msc.token', w.token); start(); }).catch(function (x) { ekranLogowania(x.message); }); }
  if (f.id === 'f-oddzwon' || f.id === 'f-nieodebral') {
    var d = stan.termin ? new Date(stan.termin) : null, bl = $('#o-blad', f);
    if (f.id === 'f-oddzwon' && !d) { bl.textContent = 'Wybierz termin.'; return; }
    if (d && d < new Date()) { bl.textContent = 'Ten termin już minął. Wybierz późniejszy.'; return; }
    // Nikt nie odebrał, więc nie ma czego nagrywać.
    var na = NAG && NAG.trwa(); if (f.id === 'f-nieodebral' && na && na.klucz === l.klucz) NAG.porzuc().then(rysujNagranie);
    var wy = f.id === 'f-nieodebral' ? 'nieodebral' : $('#umowiona', f).checked ? 'umowiona' : 'oddzwon';
    wykonaj(b, api('wynik', { klucz: l.klucz, wynik: wy, odebral: wy !== 'nieodebral', kiedy: d ? d.toISOString() : '', notatka: not ? not.value : '', kalendarz: k.checked }), d ? 'Zapisane: ' + kiedy(d, true) + '.' : 'Zapisane.').then(function (w) { if (w) nastepny(); });
  }
  if (f.id === 'f-rezygnacja') wykonaj(b, api('wynik', { klucz: l.klucz, wynik: $('#przypadkowy').checked ? 'przypadkowy' : 'rezygnacja', notatka: not.value }), 'Zapisane.').then(function (w) { if (w) nastepny(); });
  if (f.id === 'f-notatka') { var t = $('#nowa-notatka').value.trim(); if (t) wykonaj(b, api('notatka', { klucz: l.klucz, notatka: t }), 'Notatka dodana.'); }
  if (f.id === 'f-zapis') { var tz = $('#nowy-zapis').value.trim(); if (tz) wykonaj(b, api('zapisRozmowy', { klucz: l.klucz, zapis: tz }), 'Zapis dołączony do karty.').then(function (w) { if (w) noweRozmowy(l.klucz, w); }); }
  if (f.id === 'f-km') wykonaj(b, api('odleglosc', { klucz: l.klucz, miejscowosc: $('#km-m').value }).then(function (w) { if (w.km === null) throw new Error('Mapy nie znają tej miejscowości. Dopisz powiat albo kod pocztowy.'); return w; }), 'Odległość zapisana.');
  if (f.id === 'f-nowy') { var n = {}; new FormData(f).forEach(function (w, i) { n[i] = w; }); wykonaj(b, api('nowyLead', { lead: n }), 'Dodane do arkusza.').then(function (w) { if (w) otworz(w.lead.klucz); }); }
});
document.addEventListener('keydown', function (z) { if (z.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !okno.open && $('#szukaj')) { z.preventDefault(); $('#szukaj').focus(); } });
window.addEventListener('beforeunload', function (z) { if (NAG && (NAG.trwa() || stan.wTle)) z.preventDefault(); if (!demo && (stan.zapis === 'czeka' || stan.zapis === 'trwa')) { zapisz(); z.preventDefault(); } });

function kopiuj(t) {
  var ok = function () { dymek('Skopiowane.'); };
  var recznie = function () { var p = document.createElement('textarea'); p.value = t; (okno.open ? okno : document.body).appendChild(p); p.select(); try { document.execCommand('copy'); ok(); } catch (b) { dymek(t); } p.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, recznie); else recznie();
}
function wyslijKarte(b) {
  var l = lead(), pdf; clearTimeout(zegarZapisu);
  if (!window.jspdf || !window.CRM_CZCIONKI) { $('#o-blad', okno).textContent = 'Moduł PDF jeszcze się wczytuje. Spróbuj za chwilę.'; return; }
  try { pdf = CRM_KARTA.base64(stan.karta, stan.rozmowy[l.klucz]); } catch (x) { $('#o-blad', okno).textContent = 'Nie udało się przygotować pliku PDF.'; return; }
  var t = b.textContent; b.disabled = true; b.textContent = 'Wysyłam na Dysk…';
  api('kartaGotowa', { klucz: l.klucz, karta: stan.karta, pdf: pdf, klientNaKarcie: stan.karta.klient && stan.karta.klient.w || l.imie, doWyceny: $('#do-wyceny').checked }).then(function (w) {
    stan.zapis = 'ok'; stan.zapisCzas = godzina(new Date()); schowek('msc.szkic.' + l.klucz, null);
    podmien(w.lead); rysujZapis(); rysujAkcje();
    pokazOkno('Karta jest na Dysku', '<p class="nazwa">' + e(w.nazwa) + '</p><p>Link do karty jest w notatkach w arkuszu' + ($('#do-wyceny') && !$('#do-wyceny').checked ? '' : ', a status zmienił się na „Do wyceny”') + '.</p>' +
      (demo ? '<p class="wsk">To podgląd, więc plik powstał, ale nigdzie nie został wysłany.</p>' : '<div class="wiad"><div><a class="przycisk" href="' + e(w.link) + '" target="_blank" rel="noopener">Otwórz kartę</a><button data-a="kopiuj" data-t="' + e(w.link) + '">Kopiuj link</button></div></div>') +
      wiadZespol() + '<div class="dalej"><button data-a="oddzwon">Umów następny telefon</button><button class="glowny" data-a="zamknij">Gotowe</button></div>');
  }).catch(function (x) { b.disabled = false; b.textContent = t; $('#o-blad', okno).textContent = x.message; });
}

/* ---------- w tle ---------- */
function odswiez() {
  if (document.hidden || !stan.leady.length || (!stan.token && !demo)) return;
  api('dane').then(function (w) {
    var znane = {}; stan.leady.forEach(function (l) { znane[l.klucz] = 1; });
    var stary = JSON.stringify(lead() || ''), n = w.leady.filter(function (l) { return !znane[l.klucz]; });
    stan.leady = w.leady; rysujListe();
    if (stan.wybrany && JSON.stringify(lead() || '') !== stary && lead()) rysujGlowe();
    n.slice(0, 3).forEach(function (l) { dymek('Nowy lead: ' + l.imie + (l.miejscowosc ? ', ' + l.miejscowosc : ''), 'Otwórz', function () { otworz(l.klucz); }); });
    if (n.length) uzupelnijKm();
  }).catch(function () {});
}
function uzupelnijKm() {
  if (demo) return;
  var b = stan.leady.filter(function (l) { return l.km === null && l.miejscowosc && !l.bezKm; }).slice(-8);
  b.reduce(function (p, l) { return p.then(function () { return api('odleglosc', { klucz: l.klucz }).then(function (w) { if (w.lead) podmien(w.lead); else l.bezKm = true; }); }); }, Promise.resolve()).catch(function () {});
}
var ogloszone = {};
function przypomnij() {
  stan.leady.forEach(function (l) {
    if (!l.oddzwon || ogloszone[l.klucz + l.oddzwon]) return;
    var r = new Date() - new Date(l.oddzwon);
    if (r >= 0 && r < 3e5) { ogloszone[l.klucz + l.oddzwon] = 1; rysujListe(); dymek('Teraz telefon: ' + l.imie, 'Otwórz', function () { otworz(l.klucz); }); }
  });
}
setInterval(odswiez, 60000); setInterval(przypomnij, 20000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) odswiez(); else zapisz(); });

// Reszta skryptów (karta, dane przykładowe) jest wczytana dopiero po tym pliku.
window.addEventListener('DOMContentLoaded', function () { if (demo || stan.token) start(); else ekranLogowania(); });
})();
