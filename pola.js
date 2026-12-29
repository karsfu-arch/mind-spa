/* Pola karty klienta. Układ i nazwy jak w istniejących kartach PDF na Dysku.
   dom    = status wpisywany sam przy pierwszym wpisaniu treści (P potwierdzone, PR preferencja)
   wybory = przyciski do kliknięcia w trakcie rozmowy, w grupach:
            g podpis grupy, o opcje, jeden: tylko jedna naraz, ogolna: pierwsza opcja ustępuje dokładniejszym,
            gdy: kiedy pokazać grupę (w = funkcja zwracająca treść pola)
   sam    = opcje, które wykluczają wszystkie pozostałe
   drewno = lista gatunków: S ściany i sufit, L ławki i oparcia
   po     = w skrypcie pole pokazuje się zaraz po wskazanym polu
   rozpisz = przycisk, który wstawia osobny wiersz na każde pomieszczenie z pola „Zakres pomieszczeń” */

/* Gatunki z przewodnika Mind & Spa. k = odcień, r = gdzie wolno, konf = gdzie jest w konfiguratorze
   (reszta: „sprawdzimy u dostawcy”), b = barwa poglądowa kropki. */
window.CRM_GATUNKI = [
  { n: 'Abachi jasne', k: 'Jasne', r: 'SL', konf: 'SL', b: '#ead9ae' },
  { n: 'Osika', k: 'Jasne', r: 'SL', konf: 'S', b: '#f1e6cd' },
  { n: 'Świerk skandynawski', k: 'Jasne', r: 'S', konf: 'S', b: '#e8cd92' },
  { n: 'Lipa', k: 'Jasne', r: 'SL', konf: '', b: '#eedfbd' },
  { n: 'Hemlock', k: 'Jasne', r: 'S', konf: '', b: '#dcc39b' },
  { n: 'Olcha', k: 'Ciepłe', r: 'SL', konf: '', b: '#d3a07a' },
  { n: 'Cedr kanadyjski', k: 'Ciepłe', r: 'SL', konf: '', b: '#b9764a' },
  { n: 'Termo abachi', k: 'Ciemne', r: 'SL', konf: 'SL', b: '#8f6238' },
  { n: 'Termo osika', k: 'Ciemne', r: 'SL', konf: 'S', b: '#9a6d44' },
  { n: 'Termo olcha', k: 'Ciemne', r: 'SL', konf: '', b: '#7d4c2e' },
  { n: 'Termoświerk', k: 'Ciemne', r: 'S', konf: '', b: '#8a5a32' },
  { n: 'Termo sosna radiata', k: 'Ciemne', r: 'SL', konf: '', b: '#94602f' },
  { n: 'Termo magnolia', k: 'Ciemne', r: 'SL', konf: '', b: '#7a5a3c' }
];

window.CRM_SEKCJE = [
  { nr: '01', tytul: 'Dane kontaktowe i projekt', pola: [
    { id: 'klient', e: 'Klient', dom: 'P', bezP: true },
    { id: 'telefon', e: 'Telefon', dom: 'P', bezP: true },
    { id: 'email', e: 'E-mail', dom: 'P', bezP: true },
    { id: 'miejscowosc', e: 'Miejscowość', dom: 'P', p: 'Adres montażu sauny' },
    { id: 'zrodlo', e: 'Źródło danych', dom: '', bezStatusu: true },
    { id: 'termin', e: 'Termin realizacji', dom: 'P', wybory: [{ jeden: true, o: ['Jak najszybciej', 'Do 3 miesięcy', 'Do 6 miesięcy', 'W przyszłym roku'] }] },
    { id: 'etap', e: 'Etap', dom: '', bezStatusu: true, wybory: [{ jeden: true, o: ['Po pierwszej rozmowie, przed wyceną', 'Czeka na zdjęcia od klienta', 'Do omówienia wycena'] }] }
  ] },
  { nr: '02', tytul: 'Wymiary i warunki montażu', pola: [
    { id: 'rodzaj', e: 'Rodzaj sauny', dom: 'P', wybory: [{ jeden: true, o: ['Ogrodowa, wolnostojąca', 'Na tarasie', 'W istniejącym budynku', 'Kompleks spa'] }] },
    { id: 'wymiary', e: 'Wymiary', dom: 'P', p: 'Z zewnątrz: długość × szerokość × wysokość, z jednostką', wybory: [
      { g: 'Zewnętrzne', jeden: true, o: ['Kompakt 200 × 200 cm (2–3 osoby)', 'Komfort 240 × 240 cm (około 4 osób)', 'Rodzinna 300 × 240 cm (5–6 osób)', 'Własne wymiary'] },
      { g: 'Wysokość', jeden: true, o: ['wysokość bez ograniczeń', 'wysokość ograniczona'] }] },
    { id: 'zakres', e: 'Zakres pomieszczeń', dom: 'P', wybory: [
      { g: 'W środku', o: ['Sauna', 'przedsionek', 'przebieralnia', 'wypoczywalnia', 'prysznic', 'WC'] },
      { g: 'Na zewnątrz', o: ['taras', 'zadaszenie'] }] },
    { id: 'pomieszczenia', e: 'Wymiary pomieszczeń', dom: 'P', po: 'zakres', rozpisz: true, p: 'Każde osobno, np. Sauna: 240 × 240 × 210 cm', wybory: [
      { g: 'Gdy nie wie', o: ['wymiary wewnątrz mamy zaproponować'] }] },
    { id: 'uklad', e: 'Układ i przeznaczenie', dom: 'P', po: 'zakres', p: 'Co jest obok czego i do czego służy każde pomieszczenie', wybory: [
      { g: 'Wejście', jeden: true, o: ['wejście z przodu', 'wejście z boku', 'wejście przez przedsionek'] },
      { g: 'Przejścia', jeden: true, o: ['pomieszczenia połączone w środku', 'osobne wejścia z zewnątrz'] },
      { g: 'Na później', o: ['chce móc coś dobudować'] }] },
    { id: 'wyposazenie', e: 'Dodatkowe wyposażenie', dom: 'P', po: 'zakres', sam: ['Nic dodatkowego'], p: 'Balia, schładzanie, meble: co, ile i jakie', wybory: [
      { g: 'Do wody', o: ['Balia', 'jacuzzi', 'strefa schładzania', 'prysznic zewnętrzny'] },
      { g: 'Inne', o: ['meble do wypoczynku', 'wieszaki i półki', 'Nic dodatkowego'] },
      { g: 'Kto daje', jeden: true, o: ['wycenia Mind & Spa', 'klient ma już własne'] }] },
    { id: 'podloze', e: 'Podłoże', dom: 'P', wybory: [
      { g: 'Stan', jeden: true, o: ['Gotowe: płyta betonowa', 'Gotowe: kostka', 'Gotowe: bloczki lub stopy', 'Trawnik, nic nie przygotowane'] },
      { g: 'Kto zrobi', jeden: true, o: ['przygotuje klient', 'klient prosi o wycenę przygotowania'] }] },
    { id: 'zasilanie', e: 'Zasilanie', dom: 'P', wybory: [
      { g: 'Prąd', jeden: true, o: ['Doprowadzone', 'Niedoprowadzone'] },
      { g: 'Napięcie', o: ['230 V', '400 V', 'dokumentacja od elektryka'] },
      { g: 'Woda', o: ['woda', 'ciepła woda', 'odpływ', 'używane też zimą'] }] },
    { id: 'dojazd', e: 'Dojazd i rozładunek', dom: 'P', p: 'szerokość bramy w metrach, miejsce rozładunku, przeszkody', wybory: [
      { g: 'Dojazd', o: ['Dojazd bez problemu', 'Wąska brama', 'ostry zakręt', 'drzewa lub przewody po drodze'] },
      { g: 'Rozładunek', jeden: true, o: ['auto stanie przy miejscu sauny', 'daleko od auta do miejsca sauny'] },
      { g: 'Materiał', o: ['wyśle film z dojazdu'] }] },
    { id: 'materialy', e: 'Materiały od klienta', dom: 'P', sam: ['Brak'], wybory: [{ o: ['Brak', 'Zdjęcia miejsca', 'Szkic z wymiarami', 'Projekt', 'Wizualizacja', 'Inspiracje'] }] }
  ] },
  { nr: '03', tytul: 'Preferencje dotyczące sauny', pola: [
    { id: 'uzytkowanie', e: 'Użytkowanie', dom: 'P', wybory: [
      { g: 'Dla kogo', jeden: true, o: ['Prywatne', 'Dla gości lub klientów'] },
      { g: 'Ile osób', jeden: true, o: ['2 osoby', '3 osoby', '4 osoby', '5 osób', '6 osób', 'ponad 6 osób'] },
      { g: 'Leżenie', jeden: true, o: ['bez leżenia', '1 miejsce leżące', '2 miejsca leżące', '3 miejsca leżące'] },
      { g: 'Kiedy', jeden: true, o: ['cały rok', 'głównie zimą'] }] },
    { id: 'typ', e: 'Typ sauny', dom: 'PR', wybory: [{ jeden: true, o: ['Tradycyjna z piecem', 'Infrared', 'Tradycyjna i infrared'] }, { g: 'Dodatkowo', o: ['piec z funkcją parową'] }] },
    { id: 'ogrzewanie', e: 'Ogrzewanie', dom: 'PR', wybory: [
      { g: 'Piec', jeden: true, o: ['Piec elektryczny', 'Piec na drewno'] },
      { g: 'Ustawienie', jeden: true, o: ['piec wolnostojący', 'piec w narożniku'] },
      { g: 'Dokładanie', jeden: true, o: ['dokładanie z kabiny', 'dokładanie z przedsionka', 'dokładanie z zewnątrz'], gdy: function (w) { return /na drewno/i.test(w('ogrzewanie')); } },
      { g: 'Ważniejsze', jeden: true, o: ['prosta obsługa', 'wygląd pieca', 'rozbudowane sterowanie'], gdy: function (w) { return /elektryczn/i.test(w('ogrzewanie')); } },
      { g: 'Infrared', jeden: true, o: ['promienniki dla 1 osoby', 'promienniki dla 2 osób', 'promienniki dla 3–4 osób'], gdy: function (w) { return /infrared|promiennik/i.test(w('typ') + w('ogrzewanie')); } },
      { g: 'Moc', o: ['moc do doboru'] }] },
    { id: 'sterowanie', e: 'Sterowanie', dom: 'PR', wybory: [
      { g: 'Obsługa', jeden: true, o: ['Panel na miejscu', 'Zdalne, przez aplikację', 'Do osobnego ustalenia'] },
      { g: 'Gdzie panel', jeden: true, o: ['panel przy saunie', 'panel w przedsionku', 'panel w domu'] },
      { g: 'Internet', jeden: true, o: ['jest stabilny internet', 'brak internetu przy saunie'] }] },
    { id: 'wnetrze', e: 'Wygląd wnętrza', dom: 'PR', p: 'Jasne, ciepłe czy ciemne drewno?', wybory: [
      { g: 'Kolor', jeden: true, o: ['Jasne drewno', 'Ciepły odcień', 'Ciemne drewno', 'Waha się: dwie wyceny, jasna i ciemna'] },
      { g: 'Sęki', jeden: true, o: ['bez sęków', 'z sękami'] },
      { g: 'Zapach', jeden: true, o: ['delikatny zapach', 'wyraźny zapach'] },
      { g: 'Względem elewacji', jeden: true, o: ['inne niż na zewnątrz', 'takie jak na zewnątrz'] }] },
    { id: 'drewno_scian', e: 'Drewno ścian', dom: 'PR', po: 'wnetrze', drewno: 'S', p: 'Gatunek na ściany', wybory: [
      { g: 'Deski', jeden: true, o: ['deski pionowo', 'deski poziomo'] }] },
    { id: 'drewno_sufitu', e: 'Drewno sufitu', dom: 'PR', po: 'wnetrze', drewno: 'S', sam: ['Jak ściany'], zwin: 'Inne niż ściany', p: 'Jak ściany czy inny gatunek?', wybory: [{ o: ['Jak ściany'] }] },
    { id: 'drewno_lawek', e: 'Drewno ławek i oparć', dom: 'PR', po: 'wnetrze', drewno: 'L', p: 'Gatunek na ławki i oparcia', wybory: [] },
    { id: 'podloga', e: 'Podłoga', dom: 'PR', po: 'wnetrze', p: 'Płytki czy podest? Kolor?', wybory: [
      { g: 'Materiał', o: ['Gres', 'Podest drewniany'] },
      { g: 'Kolor', jeden: true, o: ['jasna', 'szara', 'ciemna'] },
      { g: 'Odpływ', jeden: true, o: ['z odpływem', 'bez odpływu'] }] },
    { id: 'zewnatrz', e: 'Wygląd zewnętrzny', dom: 'PR', p: 'Materiał elewacji, kolor, dach', wybory: [
      { g: 'Drewno', ogolna: true, o: ['Naturalne drewno', 'Modrzew syberyjski', 'Świerk skandynawski', 'Cedr kanadyjski', 'Drewno opalane'] },
      { g: 'Termo', ogolna: true, o: ['Drewno termo', 'Termososna', 'Termoświerk', 'Termojesion', 'Termo ayous'] },
      { g: 'Metal', ogolna: true, o: ['Blacha', 'Blacha na rąbek', 'Blacha trapezowa', 'Panele aluminiowe'] },
      { g: 'Płyty', ogolna: true, o: ['Gładkie płyty', 'Płyty HPL', 'Włóknocement', 'Kompozyt WPC'] },
      { g: 'Forma', jeden: true, o: ['lamele', 'deski pionowo', 'deski poziomo'] },
      { g: 'Dach', jeden: true, o: ['dach czarny', 'dach biały'] },
      { g: 'Ważne', o: ['nawiązuje do domu', 'mało konserwacji', 'zmiana koloru drewna nie przeszkadza'] }] },
    { id: 'przeszklenia', e: 'Przeszklenia', dom: 'PR', wybory: [
      { g: 'Wielkość', jeden: true, o: ['Tylko szklane drzwi', 'Okno standard', 'Panorama', 'Duże przeszklenie'] },
      { g: 'Układ', jeden: true, o: ['cały front', 'narożnik'] },
      { g: 'Szkło', jeden: true, o: ['szkło bezbarwne', 'przyciemniane', 'matowe', 'refleksyjne'] },
      { g: 'Ramki', jeden: true, o: ['ramki czarne', 'ramki białe'] },
      { g: 'Ważne', o: ['potrzebna prywatność'] }] },
    { id: 'lawki', e: 'Ławki', dom: 'PR', wybory: [
      { g: 'Układ', jeden: true, o: ['Proste', 'Narożne L', 'Na dwóch ścianach'] },
      { g: 'Poziomy', jeden: true, o: ['jeden poziom', 'układ dwupoziomowy', 'trzy poziomy'] },
      { g: 'Leżanki', jeden: true, o: ['1 leżanka', '2 leżanki'] },
      { g: 'Front', jeden: true, o: ['otwarty front', 'zabudowany front'] },
      { g: 'Dodatki', o: ['oparcia', 'zagłówki', 'stopień'] }] },
    { id: 'oswietlenie', e: 'Oświetlenie i dodatki', dom: 'PR', wybory: [
      { g: 'W środku', o: ['Światło pod ławkami', 'za oparciami', 'gwiaździste niebo', 'ściemnianie'] },
      { g: 'Na zewnątrz', o: ['przy wejściu', 'elewacja', 'taras'] },
      { g: 'Dodatki', o: ['audio', 'kamienie solne', 'akcesoria'] }] },
    { id: 'budzet', e: 'Budżet', dom: 'P', wybory: [
      { g: 'Kwota', jeden: true, o: ['brutto', 'netto'] }] },
    { id: 'budzet_zakres', e: 'Co obejmuje budżet', dom: 'P', po: 'budzet', p: 'Co dokładnie ma się zmieścić w tej kwocie, a co klient płaci osobno', wybory: [
      { g: 'Obiekt', jeden: true, o: ['Sama sauna', 'sauna z pozostałymi pomieszczeniami'] },
      { g: 'W kwocie', o: ['transport', 'montaż', 'przygotowanie podłoża', 'przyłącze elektryczne', 'balia lub jacuzzi', 'oświetlenie i dodatki'] }] },
    { id: 'oczekiwania', e: 'Oczekiwania klienta', dom: 'P', p: 'Jego słowami: co musi być, czego nie chce, na czym się wzoruje', wybory: [
      { o: ['bez szczególnych oczekiwań'] }] },
    { id: 'uwagi', e: 'Dodatkowe uwagi', dom: '', bezStatusu: true, p: 'Dwa priorytety klienta, kto jeszcze decyduje', wybory: [
      { g: 'Priorytety', o: ['ważny komfort', 'ważny wygląd', 'ważna prosta obsługa', 'ważne mało konserwacji', 'ważny termin', 'ważny budżet'] },
      { g: 'Decyzja', jeden: true, o: ['decyduje samodzielnie', 'decyduje z drugą osobą'] }] }
  ] },
  { nr: '04', tytul: 'Do weryfikacji przed wyceną', pola: [
    { id: 'v_wymiary', e: 'Wymiary i układ', v: ['rodzaj', 'wymiary', 'zakres', 'pomieszczenia', 'uklad', 'uzytkowanie'] },
    { id: 'v_podloze', e: 'Podłoże', v: ['podloze'] },
    { id: 'v_dostawa', e: 'Dostawa', v: ['dojazd', 'miejscowosc'] },
    { id: 'v_piec', e: 'Piec i IR', v: ['typ', 'ogrzewanie', 'sterowanie', 'zasilanie'] },
    { id: 'v_materialy', e: 'Materiały i szkło', v: ['wnetrze', 'drewno_scian', 'drewno_lawek', 'podloga', 'zewnatrz', 'przeszklenia', 'lawki'] },
    { id: 'v_wyposazenie', e: 'Wyposażenie', v: ['wyposazenie', 'oswietlenie'] },
    { id: 'v_realizacja', e: 'Realizacja', v: ['termin', 'budzet', 'budzet_zakres', 'oczekiwania'] },
    { id: 'v_zdjecia', e: 'Zdjęcia / szkic', v: ['materialy'] }
  ] },
  // Konkrety dla zespołu: co przygotować, na czyj koszt i kiedy wracamy do klienta.
  { nr: '05', tytul: 'Co wysyłamy i następny krok', pola: [
    { id: 'wyslac', e: 'Co wysłać klientowi', dom: '', bezStatusu: true, puste: 'Nie ustalono', p: 'Konkretnie: co i na jaki adres', sam: ['Nic, czekamy na klienta'], wybory: [
      { o: ['Mail z realizacjami', 'Zdjęcia wybranego drewna', 'Wizualizacja', 'Nic, czekamy na klienta'] },
      { g: 'Wycena', jeden: true, o: ['Wycena', 'Dwie wyceny: jasne i ciemne drewno'] }] },
    { id: 'platne', e: 'W ofercie czy płatne', dom: '', bezStatusu: true, puste: 'Nie ustalono', wybory: [{ jeden: true, o: ['W ramach oferty', 'Odpłatnie'] }] },
    { id: 'kontakt', e: 'Następny kontakt', dom: '', bezStatusu: true, puste: 'Nie ustalono', p: 'np. piątek po 16' }
  ] }
];
window.CRM_POLA = {};
CRM_SEKCJE.forEach(function (s) { s.pola.forEach(function (p) { p.sekcja = s.nr; CRM_POLA[p.id] = p; }); });

/* Co dopisać do sekcji 04, gdy dane pole jest puste albo ma status U. */
window.CRM_BRAKI = {
  rodzaj: 'rodzaj sauny', wymiary: 'wymiary zewnętrzne', zakres: 'zakres pomieszczeń', uzytkowanie: 'liczba osób i miejsc leżących',
  podloze: 'zdjęcia miejsca, stan podłoża, kto przygotuje posadowienie',
  dojazd: 'szerokość bramy, miejsce rozładunku, film z dojazdu', miejscowosc: 'dokładny adres montażu',
  typ: 'typ sauny', ogrzewanie: 'rodzaj pieca, dobór mocy do kubatury', sterowanie: 'sterownik i miejsce panelu', zasilanie: 'przyłącze, odległość od rozdzielnicy, zabezpieczenia',
  wnetrze: 'drewno wewnątrz: jasne czy ciemne', drewno_scian: 'gatunek na ściany', drewno_lawek: 'gatunek na ławki', podloga: 'podłoga: gres czy podest',
  zewnatrz: 'materiał elewacji', przeszklenia: 'zakres przeszkleń i rodzaj szkła', lawki: 'układ ławek',
  pomieszczenia: 'wymiary każdego pomieszczenia', uklad: 'układ i przeznaczenie pomieszczeń', wyposazenie: 'balia, schładzanie i inne wyposażenie',
  budzet_zakres: 'co obejmuje budżet', oczekiwania: 'oczekiwania klienta',
  oswietlenie: 'oświetlenie i dodatki', termin: 'termin', budzet: 'budżet brutto czy netto', materialy: 'poprosić klienta o zdjęcia i szkic'
};

/* Bez tych odpowiedzi zespół nie zrobi wyceny i musiałby dzwonić drugi raz. */
window.CRM_DO_WYCENY = [
  ['wymiary', 'wymiary z zewnątrz'], ['pomieszczenia', 'wymiary każdego pomieszczenia'], ['uklad', 'układ pomieszczeń i do czego służą'],
  ['wyposazenie', 'dodatkowe wyposażenie, np. balia czy schładzanie'], ['budzet', 'budżet: kwota, brutto czy netto'], ['budzet_zakres', 'co dokładnie obejmuje budżet'],
  ['oczekiwania', 'czego klient oczekuje'], ['wnetrze', 'jakie drewno w środku: jasne, ciemne czy dwie wyceny'],
  ['wyslac', 'co wysłać klientowi'], ['platne', 'czy robimy to w ramach oferty, czy odpłatnie'], ['kontakt', 'kiedy wracasz do klienta']
];

/* Pomieszczenia z pola „Zakres” i ich wymiary w polu „Wymiary pomieszczeń”. */
window.CRM_POKOJE = (function () {
  var P = [['Sauna', 'saun'], ['Przedsionek', 'przedsion'], ['Przebieralnia', 'przebieraln'], ['Wypoczywalnia', 'wypoczywaln'], ['Prysznic', 'pryszni'], ['WC', 'wc|toalet|łazienk'], ['Taras', 'taras'], ['Zadaszenie', 'zadasz']];
  // Sauna jest zawsze, reszta tylko wtedy, gdy klient ją wymienił.
  function wZakresie(zakres) { return P.filter(function (p, i) { return !i || new RegExp('(^|[^a-ząćęłńóśźż])(' + p[1] + ')', 'i').test(zakres); }); }
  function bezWymiaru(zakres, t) {
    if (/mamy zaproponować/i.test(t)) return [];
    return wZakresie(zakres).filter(function (p) { return !new RegExp('(' + p[1] + ')[^\\n;\\d]{0,30}\\d', 'i').test(t); }).map(function (p) { return p[0]; });
  }
  function rozpisz(zakres, t) {
    var nowe = wZakresie(zakres).filter(function (p) { return !new RegExp(p[1], 'i').test(t); }).map(function (p) { return p[0] + ': '; });
    return [t.trim()].concat(nowe).filter(Boolean).join('\n');
  }
  return { bezWymiaru: bezWymiaru, rozpisz: rozpisz };
})();

/* Wybory działają na zwykłym tekście pola, więc można je mieszać z własnymi słowami i nic nie ginie. */
window.CRM_WYBOR = (function () {
  var FORMULARZ = /\s*\(z formularza\)$/;
  /** Pozycja opcji w tekście, ale tylko jako osobnego członu („doprowadzone” nie pasuje do „niedoprowadzone”). */
  function miejsce(t, o) {
    var a = t.toLowerCase(), b = o.toLowerCase(), i = -1;
    while ((i = a.indexOf(b, i + 1)) >= 0) if (/(^|[,;.\n])\s*$/.test(t.slice(0, i)) && /^\s*($|[,;.\n(])/.test(t.slice(i + b.length))) return i;
    return -1;
  }
  function duza(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function usun(t, o) {
    var i = miejsce(t, o); if (i < 0) return t;
    var przed = t.slice(0, i), po = t.slice(i + o.length).replace(/^\s*\((P|PR|U)\)/, '').replace(/^\s*[,;.]?[ \t]*/, '');
    var wiersz = /\n\s*$/.test(przed); przed = przed.replace(/[,;]?\s*$/, '');
    return przed && po ? przed + (wiersz ? '\n' : /\.$/.test(przed) ? ' ' : ', ') + po.replace(/^\n/, '') : przed || duza(po);
  }
  function dopisz(t, o) {
    t = t.trim().replace(/[.,;]$/, '');
    return t ? t + ', ' + (/^(WC|HPL)/.test(o) ? o : o.charAt(0).toLowerCase() + o.slice(1)) : duza(o);
  }
  /** Dane z formularza nie są jeszcze wyborem: kliknięcie dopiero je potwierdza. */
  function wybrane(t, o) { return !FORMULARZ.test(t) && miejsce(t, o) >= 0; }

  /** Tekst pola po kliknięciu opcji. */
  function klik(pole, t, o) {
    t = String(t || '').trim();
    if (wybrane(t, o)) return usun(t, o);
    // Odpowiedź z formularza zastępujemy potwierdzoną, tylko kwota budżetu zostaje.
    if (FORMULARZ.test(t)) t = pole.id === 'budzet' ? t.replace(FORMULARZ, '') : '';
    var sam = pole.sam || [], gr = (pole.wybory || []).filter(function (g) { return g.o.indexOf(o) >= 0; })[0] || { o: [] };
    if (sam.indexOf(o) >= 0) return duza(o);
    var precz = sam.slice();
    if (gr.jeden) precz = precz.concat(gr.o);
    if (gr.ogolna) precz = precz.concat(o === gr.o[0] ? gr.o : [gr.o[0]]);
    precz.forEach(function (x) { if (x !== o) t = usun(t, x); });
    return dopisz(t, o);
  }

  /** Odcienie, które mają sens przy tym, co klient powiedział o wnętrzu. Bez odpowiedzi pokazujemy wszystkie. */
  function odcienie(t) {
    if (/dwie wyceny/i.test(t)) return ['Jasne', 'Ciemne'];
    var w = []; t = t.replace(/nie za ciemn\S*/gi, '');
    if (/jasn/i.test(t)) w.push('Jasne'); if (/ciepł/i.test(t)) w.push('Ciepłe'); if (/ciemn/i.test(t)) w.push('Ciemne');
    return w.length ? w : ['Jasne', 'Ciepłe', 'Ciemne'];
  }
  /** Grupy przycisków dla pola. w(id) = treść pola, wszystkie = pokaż też gatunki w innych odcieniach. */
  function grupy(pole, w, wszystkie) {
    var wyn = (pole.wybory || []).filter(function (g) { return !g.gdy || g.gdy(w); }), t = w(pole.id);
    if (!pole.drewno) return wyn;
    var pokaz = wszystkie ? ['Jasne', 'Ciepłe', 'Ciemne'] : pole.zwin ? [] : odcienie(w('wnetrze'));
    var gat = ['Jasne', 'Ciepłe', 'Ciemne'].map(function (k) {
      return { g: k, drewno: true, o: CRM_GATUNKI.filter(function (x) { return x.k === k && x.r.indexOf(pole.drewno) >= 0; }).map(function (x) { return x.n; }) };
    }).filter(function (g) { return pokaz.indexOf(g.g) >= 0 || g.o.some(function (o) { return miejsce(t, o) >= 0; }); });
    return pole.zwin ? wyn.concat(gat) : gat.concat(wyn);
  }
  /** Czy w tekście jest konkretny gatunek, także wpisany z ręki i odmieniony. */
  function gatunek(t) { return /osik|lip[aęyo]|abachi|ayous|hemlock|olch|świerk|radiat|magnoli|cedr/i.test(t); }
  return { miejsce: miejsce, wybrane: wybrane, klik: klik, grupy: grupy, gatunek: gatunek };
})();
