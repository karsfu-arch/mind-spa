/* Nagrywanie rozmów, na dwa sposoby:
   1. W aplikacji „CRM z nagrywaniem” na Macu (adres 127.0.0.1): dzwoni przez Telefon i nagrywa obie strony osobno, także w słuchawkach.
   2. W zwykłej przeglądarce: mikrofonem komputera, z telefonem na głośniku, bez zamiany na tekst.
   Co 5 sekund kawałek nagrania ląduje w przeglądarce, więc zamknięta karta albo brak internetu nie kasuje rozmowy. */
window.CRM_NAGRANIE = (function () {
  var n = null, mac = null;

  function moze() { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  // webm pierwszy: oddaje kawałki na bieżąco. mp4 w Chrome trzyma je do końca, a raz wyszedł z niego pusty plik.
  function typ() { return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4'].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0] || ''; }

  /* ---------- kopia w przeglądarce ---------- */
  function baza(tryb, fn) {
    return new Promise(function (ok, zle) {
      var o = indexedDB.open('msc-nagrania', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('kawalki', { autoIncrement: true }); };
      o.onerror = function () { zle(o.error); };
      o.onsuccess = function () { var t = o.result.transaction('kawalki', tryb), w = fn(t.objectStore('kawalki')); t.oncomplete = function () { o.result.close(); ok(w && w.result); }; t.onerror = function () { zle(t.error); }; };
    });
  }
  function usun(sesja) {
    return baza('readwrite', function (s) { s.openCursor().onsuccess = function (z) { var k = z.target.result; if (!k) return; if (k.value.sesja === sesja) k.delete(); k.continue(); }; }).catch(function () {});
  }
  /** Nagrania, których nie udało się zapisać na Dysku. */
  function niezapisane() {
    return baza('readonly', function (s) { return s.getAll(); }).then(function (w) {
      var m = {}; (w || []).forEach(function (k) { (m[k.sesja] = m[k.sesja] || { sesja: k.sesja, klucz: k.klucz, klient: k.klient, kiedy: k.kiedy, typ: k.typ, b: [] }).b.push(k.b); m[k.sesja].sekundy = k.sekundy; });
      return Object.keys(m).filter(function (s) { return !n || n.sesja !== s; }).map(function (s) { return gotowe(m[s]); });
    }).catch(function () { return []; });
  }
  function gotowe(x) { return { sesja: x.sesja, klucz: x.klucz, klient: x.klient, kiedy: x.kiedy, sekundy: x.sekundy, blob: new Blob(x.b, { type: x.typ.split(';')[0] }) }; }

  /* ---------- nagrywanie ---------- */
  function sekundy() { return n ? Math.round((Date.now() - n.start) / 1000) : 0; }
  function zacznij(klucz, klient) {
    if (!moze()) return Promise.reject(new Error('Ta przeglądarka nie umie nagrywać.'));
    // Bez tłumienia echa i szumu, bo przeglądarka uznałaby głos klienta z głośnika za echo i go wycięła.
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } }).then(function (s) {
      var t = typ(), r = new MediaRecorder(s, Object.assign({ audioBitsPerSecond: 48000 }, t ? { mimeType: t } : {}));
      n = { klucz: klucz, klient: klient, sesja: klucz + '|' + Date.now(), start: Date.now(), kiedy: new Date().toISOString(), typ: t || 'audio/webm', b: [], r: r, s: s, sekundy: 0, slychac: 0 };
      var ja = n;
      r.ondataavailable = function (z) {
        if (!z.data || !z.data.size || ja.porzucone) return;
        ja.b.push(z.data); if (n === ja) ja.sekundy = sekundy();
        baza('readwrite', function (m) { m.add({ sesja: ja.sesja, klucz: ja.klucz, klient: ja.klient, kiedy: ja.kiedy, typ: ja.typ, sekundy: ja.sekundy, b: z.data }); }).catch(function () {});
      };
      r.start(5000);
      try { var c = new AudioContext(), a = c.createAnalyser(); a.fftSize = 1024; c.createMediaStreamSource(s).connect(a); ja.c = c; ja.a = a; } catch (b) {}
    }, function (b) { throw new Error(b && b.name === 'NotAllowedError' ? 'Przeglądarka nie ma zgody na mikrofon. Kliknij ikonę przy adresie strony i zezwól.' : 'Nie widzę mikrofonu.'); });
  }
  function stop(ja) { ja.s.getTracks().forEach(function (t) { t.stop(); }); if (ja.c) ja.c.close().catch(function () {}); }
  function zakoncz() {
    var ja = n; if (!ja) return Promise.resolve(null);
    ja.sekundy = sekundy(); n = null;
    return new Promise(function (ok, zle) { ja.r.onstop = function () { stop(ja); var g = gotowe(ja); if (g.blob.size < 1000) { usun(ja.sesja); zle(new Error('Nagranie jest puste, mikrofon nic nie nagrał.')); } else ok(g); }; if (ja.r.state === 'inactive') ja.r.onstop(); else { ja.r.stop(); setTimeout(ja.r.onstop, 4000); } }); // gdyby przeglądarka nie potwierdziła końca
  }
  function porzuc() {
    var ja = n; if (!ja) return Promise.resolve();
    ja.porzucone = true; n = null; try { ja.r.stop(); } catch (b) {} stop(ja); ja.b = [];
    return usun(ja.sesja);
  }
  /** Głośność 0–1, żeby było widać, że mikrofon słyszy. */
  function poziom() {
    if (!n || !n.a) return 0;
    var d = new Float32Array(n.a.fftSize), s = 0; n.a.getFloatTimeDomainData(d);
    for (var i = 0; i < d.length; i++) s += d[i] * d[i];
    var p = Math.max(0, Math.min(1, (20 * Math.log10(Math.sqrt(s / d.length) + 1e-6) + 60) / 50));
    n.slychac = Math.max(n.slychac, p); return p;
  }

  /** Po 8 sekundach zupełnej ciszy coś jest nie tak z mikrofonem. */
  function cisza() { return !!n && !!n.a && sekundy() > 8 && n.slychac < 0.12; }

  /* ---------- aplikacja na Macu ---------- */
  function doMaca(co, dane) {
    return fetch(co, dane ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) } : {}).then(function (r) { return r.json(); }, function () { throw new Error('Aplikacja „CRM z nagrywaniem” jest zamknięta. Otwórz ją jeszcze raz.'); })
      .then(function (w) { if (w.blad) throw new Error(w.blad); return w; });
  }
  /** Sprawdza raz, czy CRM jest otwarty w aplikacji. */
  function start() {
    if (location.hostname !== '127.0.0.1') return Promise.resolve(false);
    return doMaca('/stan').then(function (w) { mac = w.nagrywarka ? w : null; return !!mac; }, function () { return false; });
  }
  function stan() { return doMaca('/stan').then(function (w) { return mac = w; }); }
  function zadzwon(klucz, klient, numer, nagraj) { return doMaca('/zadzwon', { klucz: klucz, klient: klient, numer: numer, nagraj: nagraj }).then(stan); }
  function zMaca(d) { return fetch('/nagranie/' + d.id).then(function (r) { return r.blob(); }).then(function (b) { return { sesja: d.id, klucz: d.klucz, klient: d.klient, kiedy: d.kiedy, sekundy: d.sekundy, slychacKlienta: d.slychacKlienta, blob: new Blob([b], { type: 'audio/mp4' }) }; }); }
  var MAC = {
    moze: function () { return true; },
    zacznij: function (klucz, klient) { return doMaca('/nagraj', { klucz: klucz, klient: klient }).then(stan); },
    zakoncz: function () { mac.trwa = false; return doMaca('/koniec', {}).then(function (w) { if (w.nagranie && w.nagranie.bezRozmowy) throw new Error('Nikt nie odebrał, więc nagrania nie zapisuję.'); return w.nagranie && w.nagranie.sekundy ? zMaca(w.nagranie) : null; }); },
    porzuc: function () { mac.trwa = false; return doMaca('/porzuc', {}); },
    sekundy: function () { return Math.round(mac.sekundy || 0); },
    poziom: function () { return glosnosc(mac.ja); },
    poziomKlienta: function () { return glosnosc(mac.klient); },
    cisza: function () { return false; },
    niezapisane: function () { return doMaca('/niezapisane').then(function (w) { return Promise.all(w.nagrania.map(zMaca)); }).catch(function () { return []; }); },
    usun: function (id) { return doMaca('/usun', { id: id }).catch(function () {}); },
    trwa: function () { return mac.trwa ? { klucz: mac.klucz, klient: mac.imie } : null; }
  };
  function glosnosc(rms) { return Math.max(0, Math.min(1, (20 * Math.log10((rms || 0) + 1e-6) + 60) / 50)); }

  /* ---------- dźwięk na tekst ---------- */
  function przepisz(blob, ja) {
    if (!mac) return Promise.reject(Object.assign(new Error('Tekst powstaje w aplikacji na Macu.'), { brakProgramu: true }));
    return fetch('/przepisz?ja=' + encodeURIComponent(ja || ''), { method: 'POST', headers: { 'Content-Type': blob.type || 'audio/mp4' }, body: blob })
      .then(function (r) { return r.json(); }, function () { var b = new Error('Program do przepisywania nie działa.'); b.brakProgramu = true; throw b; })
      .then(function (w) { if (w.blad) throw new Error(w.blad); return w.zapis; });
  }
  function base64(blob) { return new Promise(function (ok, zle) { var f = new FileReader(); f.onload = function () { ok(String(f.result).split('base64,')[1] || ''); }; f.onerror = zle; f.readAsDataURL(blob); }); }
  function zBase64(t, typ) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: typ }); }

  var WEB = { moze: moze, zacznij: zacznij, zakoncz: zakoncz, porzuc: porzuc, sekundy: sekundy, poziom: poziom, cisza: cisza, niezapisane: niezapisane, usun: usun,
    trwa: function () { return n ? { klucz: n.klucz, klient: n.klient } : null; } };
  var w = { start: start, stan: stan, zadzwon: zadzwon, przepisz: przepisz, base64: base64, zBase64: zBase64, poziomKlienta: MAC.poziomKlienta, mac: function () { return mac; } };
  Object.keys(WEB).forEach(function (k) { w[k] = function () { return (mac ? MAC : WEB)[k].apply(null, arguments); }; });
  return w;
})();
