/* Nagrywanie rozmowy mikrofonem komputera (telefon na głośniku) i przepisywanie jej na tekst programem na tym samym Macu.
   Co 5 sekund kawałek nagrania ląduje w przeglądarce, więc zamknięta karta albo brak internetu nie kasuje rozmowy. */
window.CRM_NAGRANIE = (function () {
  var PROGRAM = 'http://127.0.0.1:47811', n = null;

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

  /* ---------- dźwięk na tekst ---------- */
  function przepisz(blob) {
    return fetch(PROGRAM + '/przepisz', { method: 'POST', headers: { 'Content-Type': blob.type || 'audio/mp4' }, body: blob })
      .then(function (r) { return r.json(); }, function () { var b = new Error('Program do przepisywania nie działa.'); b.brakProgramu = true; throw b; })
      .then(function (w) { if (w.blad) throw new Error(w.blad); return w.zapis; });
  }
  function base64(blob) { return new Promise(function (ok, zle) { var f = new FileReader(); f.onload = function () { ok(String(f.result).split('base64,')[1] || ''); }; f.onerror = zle; f.readAsDataURL(blob); }); }
  function zBase64(t, typ) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: typ }); }

  return { moze: moze, zacznij: zacznij, zakoncz: zakoncz, porzuc: porzuc, sekundy: sekundy, poziom: poziom, cisza: cisza, przepisz: przepisz, base64: base64, zBase64: zBase64, niezapisane: niezapisane, usun: usun,
    trwa: function () { return n ? { klucz: n.klucz, klient: n.klient } : null; } };
})();
