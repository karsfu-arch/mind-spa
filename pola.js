/* Pola karty klienta. Układ i nazwy jak w istniejących kartach PDF na Dysku.
   dom  = status wpisywany sam przy pierwszym wpisaniu treści (P potwierdzone, PR preferencja)
   szybkie = podpowiedzi do kliknięcia w trakcie rozmowy */
window.CRM_SEKCJE = [
  { nr: '01', tytul: 'Dane kontaktowe i projekt', pola: [
    { id: 'klient', e: 'Klient', dom: 'P', bezP: true },
    { id: 'telefon', e: 'Telefon', dom: 'P', bezP: true },
    { id: 'email', e: 'E-mail', dom: 'P', bezP: true },
    { id: 'miejscowosc', e: 'Miejscowość', dom: 'P', p: 'Adres montażu sauny' },
    { id: 'zrodlo', e: 'Źródło danych', dom: '', bezStatusu: true },
    { id: 'termin', e: 'Termin realizacji', dom: 'P', szybkie: ['Jak najszybciej', 'Do 3 miesięcy', 'Do 6 miesięcy', 'W przyszłym roku'] },
    { id: 'etap', e: 'Etap', dom: '', bezStatusu: true, szybkie: ['Po pierwszej rozmowie, przed wyceną', 'Czeka na zdjęcia od klienta', 'Do omówienia wycena'] }
  ] },
  { nr: '02', tytul: 'Wymiary i warunki montażu', pola: [
    { id: 'rodzaj', e: 'Rodzaj sauny', dom: 'P', szybkie: ['Ogrodowa, wolnostojąca', 'W istniejącym budynku', 'Kompleks spa'] },
    { id: 'wymiary', e: 'Wymiary', dom: 'P', p: 'długość × szerokość × wysokość, z jednostką' },
    { id: 'zakres', e: 'Zakres pomieszczeń', dom: 'P', szybkie: ['Sauna', 'przedsionek', 'przebieralnia', 'wypoczywalnia', 'prysznic', 'WC', 'taras', 'balia', 'jacuzzi', 'schładzanie'] },
    { id: 'podloze', e: 'Podłoże', dom: 'P', szybkie: ['Gotowe: płyta betonowa', 'Gotowe: kostka', 'Trawnik, nic nie przygotowane', 'Przygotuje klient'] },
    { id: 'zasilanie', e: 'Zasilanie', dom: 'P', szybkie: ['Doprowadzone', 'Niedoprowadzone', '400 V', '230 V', 'woda', 'odpływ', 'dokumentacja od elektryka'] },
    { id: 'dojazd', e: 'Dojazd i rozładunek', dom: 'P', p: 'szerokość bramy, miejsce rozładunku, przeszkody', szybkie: ['Dojazd bez problemu', 'Wąska brama', 'Drzewa lub przewody po drodze', 'Wyśle film z dojazdu'] },
    { id: 'materialy', e: 'Materiały od klienta', dom: 'P', szybkie: ['Brak', 'Zdjęcia miejsca', 'Szkic z wymiarami', 'Projekt', 'Wizualizacja'] }
  ] },
  { nr: '03', tytul: 'Preferencje dotyczące sauny', pola: [
    { id: 'uzytkowanie', e: 'Użytkowanie', dom: 'P', szybkie: ['Prywatne', 'Dla gości lub klientów', '2 osoby', '4 osoby', '6 osób', '1 miejsce leżące', '2 miejsca leżące', 'cały rok'] },
    { id: 'typ', e: 'Typ sauny', dom: 'PR', szybkie: ['Tradycyjna z piecem', 'Infrared', 'Tradycyjna i infrared', 'Piec z funkcją parową'] },
    { id: 'ogrzewanie', e: 'Ogrzewanie', dom: 'PR', szybkie: ['Piec elektryczny', 'Piec na drewno', 'Promienniki infrared', 'moc do doboru'] },
    { id: 'sterowanie', e: 'Sterowanie', dom: 'PR', szybkie: ['Zdalne, przez aplikację', 'Panel przy saunie', 'Panel w domu', 'jest stabilny internet'] },
    { id: 'wnetrze', e: 'Wygląd wnętrza', dom: 'PR', p: 'Jasne czy ciemne drewno? Jaki gatunek?', szybkie: ['Jasne drewno', 'Ciemne drewno', 'Waha się: dwie wyceny, jasna i ciemna', 'inne niż na zewnątrz', 'bez sęków', 'z sękami', 'delikatny zapach', 'wyraźny zapach'] },
    { id: 'zewnatrz', e: 'Wygląd zewnętrzny', dom: 'PR', szybkie: ['Naturalne drewno', 'Drewno termo', 'Blacha', 'Gładkie płyty', 'nawiązuje do domu', 'mało konserwacji'] },
    { id: 'przeszklenia', e: 'Przeszklenia', dom: 'PR', szybkie: ['Duże, panoramiczne', 'Kameralne wnętrze', 'szkło bezbarwne', 'przyciemniane', 'matowe', 'potrzebna prywatność'] },
    { id: 'lawki', e: 'Ławki', dom: 'PR', szybkie: ['1 leżanka', '2 leżanki', 'wizualnie lekkie', 'zabudowany front', 'układ dwupoziomowy'] },
    { id: 'oswietlenie', e: 'Oświetlenie i dodatki', dom: 'PR', szybkie: ['Światło pod ławkami', 'za oparciami', 'gwiaździste niebo', 'elewacja', 'taras', 'zagłówki', 'audio', 'kamienie solne'] },
    { id: 'budzet', e: 'Budżet', dom: 'P', szybkie: ['brutto', 'netto', 'z transportem', 'bez transportu', 'z przygotowaniem miejsca'] },
    { id: 'uwagi', e: 'Dodatkowe uwagi', dom: '', bezStatusu: true, p: 'Dwa priorytety klienta, kto jeszcze decyduje', szybkie: ['Najważniejsze: komfort', 'wygląd', 'prosta obsługa', 'mało konserwacji', 'termin', 'budżet'] }
  ] },
  { nr: '04', tytul: 'Do weryfikacji przed wyceną', pola: [
    { id: 'v_wymiary', e: 'Wymiary i układ', v: ['rodzaj', 'wymiary', 'zakres', 'uzytkowanie'] },
    { id: 'v_podloze', e: 'Podłoże', v: ['podloze'] },
    { id: 'v_dostawa', e: 'Dostawa', v: ['dojazd', 'miejscowosc'] },
    { id: 'v_piec', e: 'Piec i IR', v: ['typ', 'ogrzewanie', 'sterowanie', 'zasilanie'] },
    { id: 'v_materialy', e: 'Materiały i szkło', v: ['wnetrze', 'zewnatrz', 'przeszklenia', 'lawki'] },
    { id: 'v_wyposazenie', e: 'Wyposażenie', v: ['oswietlenie'] },
    { id: 'v_realizacja', e: 'Realizacja', v: ['termin', 'budzet'] },
    { id: 'v_zdjecia', e: 'Zdjęcia / szkic', v: ['materialy'] }
  ] },
  // Konkrety dla zespołu: co przygotować, na czyj koszt i kiedy wracamy do klienta.
  { nr: '05', tytul: 'Co wysyłamy i następny krok', pola: [
    { id: 'wyslac', e: 'Co wysłać klientowi', dom: '', bezStatusu: true, puste: 'Nie ustalono', p: 'Konkretnie: co i na jaki adres', szybkie: ['Mail z realizacjami', 'Wizualizacja', 'Wycena', 'Dwie wyceny: jasne i ciemne drewno', 'Nic, czekamy na klienta'] },
    { id: 'platne', e: 'W ofercie czy płatne', dom: '', bezStatusu: true, jeden: true, puste: 'Nie ustalono', szybkie: ['W ramach oferty', 'Odpłatnie'] },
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
  wnetrze: 'drewno wewnątrz: jasne czy ciemne, gatunek', zewnatrz: 'materiał elewacji', przeszklenia: 'zakres przeszkleń i rodzaj szkła', lawki: 'układ ławek',
  oswietlenie: 'oświetlenie i dodatki', termin: 'termin', budzet: 'budżet brutto czy netto i co obejmuje', materialy: 'poprosić klienta o zdjęcia i szkic'
};
