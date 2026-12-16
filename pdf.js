/* Karta klienta: jedna treść, dwa wyjścia (podgląd na ekranie i PDF A4). */
(function () {
  var STATUSY = { P: 'potwierdzone', PR: 'preferencja klienta', U: 'do ustalenia', ND: 'nie dotyczy' };

  /** Wartość na karcie: treść ze statusem w nawiasie, puste pole to „U”. */
  function wartosc(pole, w) {
    var t = String(w && w.w || '').trim(), s = w && w.s || '';
    if (s === 'ND') return t ? t + ' (nie dotyczy)' : 'Nie dotyczy';
    if (pole.sekcja === '04' || pole.bezStatusu) return t || (pole.sekcja === '04' ? 'Ustalone w rozmowie' : pole.puste || 'Brak');
    if (!t) return 'U';
    if (pole.bezP && s === 'P') return t;
    return s && !/\((P|PR|U)\)\.?$/.test(t) ? t + ' (' + s + ')' : t;
  }

  function tresc(karta) {
    var w = function (id) { return String(karta[id] && karta[id].w || '').trim(); };
    return {
      tytul: 'KARTA KLIENTA | MIND & SPA',
      podtytul: [w('klient'), w('rodzaj') || 'Sauna', (w('etap') || 'Po pierwszej rozmowie').split(/[.,]/)[0]].filter(Boolean).join(' • '),
      sekcje: CRM_SEKCJE.map(function (s) {
        return { nr: s.nr, tytul: s.tytul, wiersze: s.pola.map(function (p) { return [p.e, wartosc(p, karta[p.id])]; }) };
      }),
      uwaga: 'Statusy: P potwierdzone, PR preferencja klienta, U do ustalenia. Dane z formularza nie zostały jeszcze potwierdzone, chyba że zaznaczono P.'
    };
  }

  /** Zwraca dokument jsPDF. Rozmiary w milimetrach. */
  function pdf(karta) {
    var J = window.jspdf.jsPDF, d = new J({ unit: 'mm', format: 'a4', compress: true }), t = tresc(karta);
    d.addFileToVFS('z.ttf', CRM_CZCIONKI.zwykla); d.addFont('z.ttf', 'Deja', 'normal');
    d.addFileToVFS('g.ttf', CRM_CZCIONKI.gruba); d.addFont('g.ttf', 'Deja', 'bold');
    d.setProperties({ title: 'Karta klienta', creator: 'Mind & Spa CRM' });
    var L = 18, P = 192, KOL = 52, DOL = 280, y = 22, MM = 0.3528;
    var zielony = [47, 74, 62], tusz = [34, 40, 37], szary = [110, 120, 114];
    function pismo(styl, pt, kolor) { d.setFont('Deja', styl); d.setFontSize(pt); d.setTextColor(kolor[0], kolor[1], kolor[2]); }
    // Znaki spoza osadzonej czcionki (np. emotikony wklejone z wiadomości) zamieniamy, żeby nie psuły wiersza.
    function czysty(s) { return s.replace(/[‐-‒]/g, '-').replace(/ /g, ' ').replace(/[^\n -ɏ–—‘-„•…€×]/g, ''); }
    function strona(ile) { if (y + ile > DOL) { d.addPage(); y = 20; return true; } return false; }

    pismo('bold', 19, zielony); d.text(t.tytul, L, y); y += 7;
    pismo('normal', 9.5, szary);
    d.splitTextToSize(czysty(t.podtytul), P - L).forEach(function (l) { d.text(l, L, y); y += 4.6; });
    y += 4;

    t.sekcje.forEach(function (s) {
      strona(26);
      pismo('bold', 12, zielony); d.text(s.nr + '  ' + s.tytul, L, y + 4); y += 7;
      d.setDrawColor(47, 74, 62); d.setLineWidth(0.4); d.line(L, y, P, y);
      s.wiersze.forEach(function (w, i) {
        pismo('normal', 9, tusz);
        var linie = [];
        czysty(w[1]).split('\n').forEach(function (a) { linie = linie.concat(d.splitTextToSize(a, P - L - KOL - 3)); });
        while (linie.length) {
          if (y + 8 > DOL) strona(8);
          var miesci = Math.max(1, Math.floor((DOL - y - 3.4) / 4.4)), teraz = linie.splice(0, miesci), h = teraz.length * 4.4 + 3.2;
          if (i % 2 === 0) { d.setFillColor(240, 242, 241); d.rect(L, y, P - L, h, 'F'); }
          if (w[0]) { pismo('bold', 9, tusz); d.text(w[0], L + 2, y + 4.6); w[0] = ''; }
          pismo('normal', 9, tusz);
          teraz.forEach(function (l, n) { d.text(l, L + KOL, y + 4.6 + n * 4.4); });
          y += h;
        }
      });
      y += 6;
    });
    strona(12);
    pismo('normal', 8, szary);
    d.splitTextToSize(t.uwaga, P - L).forEach(function (l) { d.text(l, L, y + 2); y += 4; });

    var ile = d.getNumberOfPages();
    for (var n = 1; n <= ile; n++) {
      d.setPage(n); pismo('normal', 8, szary);
      d.text('MIND & SPA | Karta robocza klienta', L, 289);
      d.text('Strona ' + n, P, 289, { align: 'right' });
    }
    return d;
  }

  window.CRM_KARTA = {
    statusy: STATUSY, tresc: tresc, pdf: pdf,
    base64: function (karta) { return pdf(karta).output('datauristring').split('base64,')[1]; }
  };
})();
