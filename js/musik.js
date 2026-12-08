/* ==========================================================================
   GENERATION X8 - PEMUTAR MUSIK LATAR
   Pemutar mengambang di pojok kanan bawah. Daftar lagu ada di js/data/musik.js.

   Perilaku:
   - Saat website dibuka, lagu langsung dicoba diputar otomatis. Browser sering
     memblokir suara otomatis; di kunjungan pertama tampil intro animasi tanpa
     tombol, lalu lagu diputar saat intro selesai. Jika browser menolak,
     sentuhan pertama di mana saja langsung memutar lagu.
   - Setelah dimulai, lagu + posisinya disimpan di sessionStorage. Saat pindah
     halaman, lagu terus berbunyi sampai halaman lama dilepas lalu didilanjutkan
     dari posisi terakhir. Volume diturunkan halus saat meninggalkan halaman lama
     dan dinaikkan halus di halaman baru (crossfade), jadi perpindahan menu
     tidak terdengar terpotong.
   - Lagu yang filenya tidak ada dilewati; kalau semuanya gagal, pemutar
     menampilkan pesan singkat dan website tetap berjalan normal.
   ========================================================================== */
(function () {
  'use strict';

  if (window.__x8MusikAktif) return;
  window.__x8MusikAktif = true;

  const CFG = (typeof MUSIK !== 'undefined' && MUSIK) || null;
  if (!CFG || CFG.aktif === false || !Array.isArray(CFG.lagu)) return;
  const LIST = CFG.lagu.filter(t => t && t.judul && t.file);
  if (!LIST.length) return;

  /* ---------- Penyimpanan ---------- */
  const KEY_SESI = 'x8-musik-sesi';      // per tab: lagu, posisi, status putar
  const KEY_VOL = 'x8-musik-volume';     // permanen: volume & senyap

  const store = (area, key) => ({
    get() { try { return JSON.parse(area.getItem(key)) || {}; } catch (e) { return {}; } },
    set(p) { try { area.setItem(key, JSON.stringify(Object.assign(this.get(), p))); } catch (e) { /* mode privat / diblokir */ } }
  });
  let sesi, pref;
  try { sesi = store(sessionStorage, KEY_SESI); pref = store(localStorage, KEY_VOL); }
  catch (e) {
    const mem = {}; // storage diblokir total: tetap jalan tanpa menyimpan
    sesi = { get: () => mem, set: p => Object.assign(mem, p) };
    pref = { get: () => ({}), set: () => {} };
  }

  /* ---------- Util ---------- */
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const fmt = s => {
    if (!isFinite(s) || s < 0) return '--:--';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 640px)');

  /* ---------- Audio ---------- */
  const audio = new Audio();
  audio.preload = 'none';

  // iOS mengabaikan audio.volume (selalu 1). Deteksi, lalu sembunyikan slider-nya.
  const VOL_OK = (() => { try { const t = new Audio(); t.volume = 0.5; return t.volume === 0.5; } catch (e) { return false; } })();
  const FADE = CFG.fadeMs == null ? 600 : Math.max(0, +CFG.fadeMs || 0);

  const P = pref.get();
  let vol = clamp(typeof P.vol === 'number' ? P.vol : (+CFG.volumeAwal || 0.7), 0, 1);
  let muted = !!P.muted;

  /* ---------- State ---------- */
  const S = sesi.get();
  let index = Number.isInteger(S.index) && S.index >= 0 && S.index < LIST.length ? S.index : 0;
  let started = !!S.started;
  let ui = started ? (S.ui === 'mini' || S.ui === 'full' ? S.ui : (mobile.matches ? 'mini' : 'full')) : 'intro';
  let wantPlay = false;          // niat pengunjung (bukan sekadar audio.paused)
  let loadedIndex = -1;
  let pendingSeek = null;
  let status = '';               // pesan singkat (info / error)
  let statusKind = '';
  let allBad = false;
  let dragging = false;
  let unloading = false;
  let lastSave = 0;
  let fadeRaf = 0;
  let rafId = 0;
  let resumeFade = false;          // lanjutan setelah pindah halaman: naikkan volume halus (crossfade)
  const RESUME_FADE = 450;         // lama fade-in di halaman baru (ms)
  const bad = new Array(LIST.length).fill(false);

  /* ---------- Ikon (gaya sama dengan ikon situs: garis bulat) ---------- */
  const I = {
    play: '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.4-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6Z" fill="currentColor"/></svg>',
    pause: '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6.4v11.2a.8.8 0 0 1-1.25.66l-8.1-5.6a.8.8 0 0 1 0-1.32l8.1-5.6A.8.8 0 0 1 19 6.4Z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 5.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 6.4v11.2a.8.8 0 0 0 1.25.66l8.1-5.6a.8.8 0 0 0 0-1.32l-8.1-5.6A.8.8 0 0 0 5 6.4Z" fill="currentColor"/></svg>',
    vol: '<svg class="i-vol" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6.6 9H3v6h3.6L11 19V5Z" fill="currentColor" stroke="none"/><path d="M15.4 8.8a4.6 4.6 0 0 1 0 6.4M18.3 5.9a8.7 8.7 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mute: '<svg class="i-mute" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6.6 9H3v6h3.6L11 19V5Z" fill="currentColor" stroke="none"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5l10.5-2V16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.2" cy="18" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.7" cy="16" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  };
  const EQ = '<span class="xp-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
  const LOGO = 'foto/logo/logo.png';
  const IMG_COVER = (key) => '<img class="xp-cover is-logo" data-xp-el="' + key + '" src="' + LOGO + '" alt="" decoding="async">';

  /* ---------- DOM ---------- */
  const root = document.createElement('aside');
  root.className = 'xp';
  root.setAttribute('aria-label', 'Pemutar musik ' + (typeof ANGKATAN !== 'undefined' && ANGKATAN.nama ? ANGKATAN.nama : 'GENERATION X8'));
  root.innerHTML = `
    <button type="button" class="xp-intro" data-xp="start">
      <span class="xp-intro-ico">${I.note}</span>
      <span class="xp-intro-txt">Putar Kenangan</span>
    </button>

    <section class="xp-card" aria-label="Kontrol musik">
      <div class="xp-head">
        <span class="xp-state">${EQ}<span data-xp-el="state">Sedang diputar</span></span>
        <span class="xp-pos" data-xp-el="pos"></span>
        <button type="button" class="xp-ic xp-min" data-xp="min" aria-label="Kecilkan pemutar">${I.down}</button>
      </div>

      <div class="xp-hero">
        <span class="xp-frame">${IMG_COVER('cover')}</span>
        <div class="xp-meta">
          <p class="xp-title" data-xp-el="title"></p>
          <p class="xp-artist" data-xp-el="artist"></p>
          <p class="xp-album" data-xp-el="album" hidden></p>
        </div>
      </div>

      <p class="xp-status" data-xp-el="status" role="status" aria-live="polite" hidden></p>

      <div class="xp-prog">
        <div class="xp-bar" data-xp-el="bar" role="slider" tabindex="0" aria-label="Posisi lagu" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0:00">
          <span class="xp-fill" data-xp-el="fill"></span>
          <span class="xp-knob" data-xp-el="knob"></span>
        </div>
        <div class="xp-times"><span data-xp-el="cur">0:00</span><span data-xp-el="dur">--:--</span></div>
      </div>

      <div class="xp-ctrl">
        <div class="xp-transport">
          <button type="button" class="xp-ic" data-xp="prev" aria-label="Lagu sebelumnya">${I.prev}</button>
          <button type="button" class="xp-play" data-xp="toggle" aria-label="Putar">${I.play}${I.pause}</button>
          <button type="button" class="xp-ic" data-xp="next" aria-label="Lagu berikutnya">${I.next}</button>
        </div>
        <div class="xp-vol">
          <button type="button" class="xp-ic" data-xp="mute" aria-label="Senyapkan suara">${I.vol}${I.mute}</button>
          <input type="range" class="xp-range" data-xp-el="range" min="0" max="100" step="1" aria-label="Volume">
        </div>
      </div>

      <button type="button" class="xp-nextup" data-xp="next" data-xp-el="nextRow" hidden>
        <span class="xp-nextup-thumb">${IMG_COVER('nextCover')}</span>
        <span class="xp-nextup-txt"><b data-xp-el="nextTitle"></b><em data-xp-el="nextArtist"></em></span>
        <span class="xp-nextup-go" aria-hidden="true">${I.next}</span>
      </button>
    </section>

    <div class="xp-mini">
      <button type="button" class="xp-mini-open" data-xp="expand" aria-label="Buka pemutar musik">
        <span class="xp-thumb">${IMG_COVER('coverMini')}</span>
        <span class="xp-mini-txt">
          <span class="xp-mini-title" data-xp-el="miniTitle"></span>
          <span class="xp-mini-artist" data-xp-el="miniArtist"></span>
        </span>
        ${EQ}
      </button>
      <button type="button" class="xp-play xp-play-sm" data-xp="toggle" aria-label="Putar">${I.play}${I.pause}</button>
    </div>
  `;
  document.body.appendChild(root);
  document.body.classList.add('has-xplayer');

  const el = {};
  root.querySelectorAll('[data-xp-el]').forEach(n => { el[n.dataset.xpEl] = n; });
  const toggleBtns = root.querySelectorAll('[data-xp="toggle"]');
  const muteBtn = root.querySelector('[data-xp="mute"]');
  if (!VOL_OK) root.classList.add('xp-novol');

/* ---------- Cover album ----------
     Urutan: 1) field  cover  di js/data/musik.js (manual, paling akurat)
             2) cover album asli dari iTunes Search API (otomatis, perlu internet)
             3) foto/cover/<nama-file-mp3>.jpg  (hanya bila MUSIK.coverLokal = true)
             4) logo angkatan                                                    */
  const KEY_COVER = 'x8-cover-v1';
  const covers = new Array(LIST.length).fill(null);   // { url, album }
  let coverCache = {};
  try { coverCache = JSON.parse(localStorage.getItem(KEY_COVER)) || {}; } catch (e) { coverCache = {}; }
  const saveCoverCache = () => { try { localStorage.setItem(KEY_COVER, JSON.stringify(coverCache)); } catch (e) { /* abaikan */ } };
  const norm = s => String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, '');
  const trackKey = t => norm(t.artis) + '|' + norm(t.judul);
  const localCover = t => 'foto/cover/' + t.file.split('/').pop().replace(/\.[^.]+$/, '') + '.jpg';

  function setImg(img, url) {
    const u = url || LOGO;
    if (img.dataset.src === u) return;
    img.dataset.src = u;
    img.classList.toggle('is-logo', !url);
    img.src = u;
    img.classList.remove('is-swap'); void img.offsetWidth; img.classList.add('is-swap');
  }
  function canLoad(url) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => res(true);
      im.onerror = () => res(false);
      im.src = url;
    });
  }
  async function itunes(t) {
    const want = { t: norm(t.judul), a: norm(t.artis) };
    const tryQuery = async (country) => {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => ctl && ctl.abort(), 5000);
      try {
        const url = 'https://itunes.apple.com/search?media=music&entity=song&limit=15' + (country ? '&country=' + country : '') +
          '&term=' + encodeURIComponent((t.artis ? t.artis + ' ' : '') + t.judul);
        const r = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
        if (!r.ok) return null;
        const j = await r.json();
        const hits = (j.results || []).filter(x => x.artworkUrl100);
        const ok = x => {
          const xt = norm(x.trackName), xa = norm(x.artistName);
          const titleOk = xt === want.t || xt.includes(want.t) || want.t.includes(xt);
          const artistOk = !want.a || xa.includes(want.a) || want.a.includes(xa);
          return titleOk && artistOk;
        };
        const hit = hits.find(x => norm(x.trackName) === want.t && ok(x)) || hits.find(ok);
        if (!hit) return null;
        return { url: hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\./, '/600x600bb.'), album: hit.collectionName || '' };
      } catch (e) { return null; }
      finally { clearTimeout(timer); }
    };
    return (await tryQuery('id')) || (await tryQuery(''));
  }
  async function resolveCover(i) {
    const t = LIST[i];
    if (t.cover && await canLoad(t.cover)) return { url: t.cover, album: t.album || '' };
    const key = trackKey(t);
    const c = coverCache[key];
    if (c && c.url && await canLoad(c.url)) return { url: c.url, album: t.album || c.album || '' };
    if (navigator.onLine !== false) {
      const found = await itunes(t);
      if (found && await canLoad(found.url)) {
        coverCache[key] = found; saveCoverCache();
        return { url: found.url, album: t.album || found.album };
      }
    }
    if (MUSIK.coverLokal) {
      const lc = localCover(t);
      if (await canLoad(lc)) return { url: lc, album: t.album || '' };
    }
    return null;
  }
  LIST.forEach((t, i) => {
    resolveCover(i).then(c => {
      covers[i] = c;
      render();
      if (i === index) updateMediaSession();
    });
  });

  /* ---------- Render ---------- */
  function setStatus(msg, kind) { status = msg || ''; statusKind = kind || ''; }

  function render() {
    const t = LIST[index];
    root.classList.toggle('is-intro', ui === 'intro');
    root.classList.toggle('is-full', ui === 'full');
    root.classList.toggle('is-mini', ui === 'mini');
    root.classList.toggle('is-playing', wantPlay && !allBad);
    root.classList.toggle('is-muted', muted || vol === 0);
    root.classList.toggle('is-error', statusKind === 'error');
    root.classList.toggle('has-status', !!status);
    root.dataset.state = ui;
    document.body.classList.toggle('xp-open', ui === 'full');   // beri ruang ekstra di dasar footer

    el.title.textContent = t.judul;
    el.artist.textContent = t.artis || '';
    const cv = covers[index];
    setImg(el.cover, cv && cv.url);
    setImg(el.coverMini, cv && cv.url);
    el.album.hidden = !(cv && cv.album);
    el.album.textContent = cv && cv.album ? cv.album : '';

    const ni = LIST.length > 1 ? nextGood(index, 1) : -1;
    const hasNext = ni !== -1 && ni !== index && !allBad;
    el.nextRow.hidden = !hasNext;
    if (hasNext) {
      const nt = LIST[ni], nc = covers[ni];
      el.nextTitle.textContent = nt.judul;
      el.nextArtist.textContent = nt.artis || '';
      setImg(el.nextCover, nc && nc.url);
      el.nextRow.setAttribute('aria-label', 'Putar lagu berikutnya: ' + nt.judul + (nt.artis ? ' oleh ' + nt.artis : ''));
    }
    el.state.textContent = wantPlay && !allBad ? 'Sedang diputar' : 'Dijeda';
    el.pos.textContent = (index + 1) + ' / ' + LIST.length;
    el.miniTitle.textContent = status || t.judul;
    el.miniArtist.textContent = status ? '' : (t.artis || '');

    el.status.hidden = !status;
    el.status.textContent = status;
    el.status.dataset.kind = statusKind;

    const label = wantPlay && !allBad ? 'Jeda' : 'Putar';
    toggleBtns.forEach(b => b.setAttribute('aria-label', label));
    const silent = muted || vol === 0;
    muteBtn.setAttribute('aria-label', silent ? 'Aktifkan suara' : 'Senyapkan suara');
    el.range.value = Math.round((muted ? 0 : vol) * 100);
    el.range.style.setProperty('--v', el.range.value + '%');
    renderProgress();
  }

  function renderProgress(force) {
    const d = audio.duration;
    const hasDur = isFinite(d) && d > 0;
    const cur = dragging ? dragTime : audio.currentTime || 0;
    const pct = hasDur ? clamp(cur / d, 0, 1) * 100 : 0;
    el.fill.style.width = pct + '%';
    el.knob.style.left = pct + '%';
    const c = fmt(cur), dd = hasDur ? fmt(d) : '--:--';
    if (el.cur.textContent !== c) el.cur.textContent = c;
    if (el.dur.textContent !== dd) el.dur.textContent = dd;
    el.bar.setAttribute('aria-valuenow', String(Math.round(pct)));
    el.bar.setAttribute('aria-valuetext', c + (hasDur ? ' dari ' + dd : ''));
  }

  /* ---------- Penyimpanan sesi ---------- */
  function save(force) {
    if (unloading || !started) return;
    const now = Date.now();
    if (!force && now - lastSave < 500) return;
    lastSave = now;
    const pos = pendingSeek != null ? pendingSeek : (audio.currentTime || 0);   // metadata belum siap: jangan timpa posisi dengan 0
    sesi.set({
      started: true, index, ui,
      time: pos,
      playing: (wantPlay || gestureArmed) && !allBad,   // gestureArmed: menunggu ketukan pertama, niat putar tetap tercatat
      adv: wantPlay && !audio.paused && !allBad,        // true hanya jika lagu benar-benar sedang berjalan (dipakai untuk kompensasi waktu)
      ts: now
    });
  }

  /* ---------- Volume ---------- */
  function applyVolume() {
    cancelAnimationFrame(fadeRaf);
    audio.muted = muted;
    if (VOL_OK) audio.volume = vol;
  }
  function fadeIn(ms) {
    const dur = ms == null ? FADE : ms;
    cancelAnimationFrame(fadeRaf);
    if (!VOL_OK || !dur || muted || reduceMotion.matches) { applyVolume(); return; }
    const t0 = performance.now();
    const step = now => {
      const k = clamp((now - t0) / dur, 0, 1);
      audio.volume = vol * (k * k * (3 - 2 * k));            // kurva halus (smoothstep)
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }
  /* Turunkan volume halus sampai senyap (dipakai sesaat sebelum pindah halaman) */
  function fadeOut(ms) {
    cancelAnimationFrame(fadeRaf);
    if (!VOL_OK || !ms || muted || audio.paused || reduceMotion.matches) return;
    const t0 = performance.now(), v0 = audio.volume;
    const step = now => {
      const k = clamp((now - t0) / ms, 0, 1);
      audio.volume = v0 * (1 - k * k * (3 - 2 * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }
  function setVolume(v) {
    vol = clamp(v, 0, 1);
    if (vol > 0) muted = false;
    pref.set({ vol, muted });
    applyVolume();
    render();
  }
  function toggleMute() {
    if (muted || vol === 0) {
      muted = false;
      if (vol === 0) vol = 0.5;
    } else {
      muted = true;
    }
    pref.set({ vol, muted });
    applyVolume();
    render();
  }
  applyVolume();

  /* ---------- Memuat lagu ---------- */
  function load(i, seekTo) {
    index = i;
    loadedIndex = i;
    pendingSeek = seekTo > 0 ? seekTo : null;
    audio.preload = 'auto';
    audio.src = LIST[i].file;
    audio.load();
    if (pendingSeek) { try { audio.currentTime = pendingSeek; } catch (e) { /* diatur lagi di loadedmetadata */ } }
    updateMediaSession();
    renderProgress();
  }

  function nextGood(from, dir) {
    for (let n = 1; n <= LIST.length; n++) {
      const i = (from + dir * n + LIST.length * n) % LIST.length;
      if (!bad[i]) return i;
    }
    return -1;
  }

  function failTrack(i) {
    if (i !== index || bad[i]) return;
    bad[i] = true;
    if (window.console && console.warn) console.warn('[Musik GENERATION X8] File tidak bisa dimuat: ' + LIST[i].file + ' (cek nama file & folder audio/)');
    const n = nextGood(i, 1);
    if (n === -1) {
      allBad = true;
      wantPlay = false;
      audio.pause();
      index = 0;                                              // tampilkan lagu pertama, bukan yang terakhir dicoba
      setStatus('Musik belum bisa dimuat. Coba lagi nanti.', 'error');
      save(true);
      render();
      return;
    }
    if (wantPlay) {
      setStatus('Lagu ini belum tersedia, beralih ke lagu berikutnya.', 'info');
      goTo(n, true);
    } else {
      setStatus('Lagu ini belum tersedia.', 'error');
      render();
    }
  }

  function goTo(i, play) {
    load(i, 0);
    if (play) requestPlay();
    else { render(); save(true); }
  }

  /* ---------- Lanjut setelah pindah halaman ----------
     Beberapa browser menahan putar otomatis di halaman baru. Jika musik tadi
     sedang diputar, sentuhan/klik pertama pengunjung di halaman ini
     melanjutkannya. Tidak aktif di kunjungan pertama. */
  const GEST = ['pointerup', 'click', 'touchend', 'keydown'];   // pointerdown tidak dihitung sebagai interaksi oleh browser
  let gestureArmed = false;
  function onGesture(e) {
    if (wantPlay || root.contains(e.target)) { disarmGesture(); return; }  // pengunjung memakai kontrol sendiri
    requestPlay();
  }
  function armGestureResume() {
    if (gestureArmed) return;
    gestureArmed = true;
    GEST.forEach(n => document.addEventListener(n, onGesture, true));
  }
  function disarmGesture() {
    if (!gestureArmed) return;
    gestureArmed = false;
    GEST.forEach(n => document.removeEventListener(n, onGesture, true));
  }

/* ---------- Intro animasi (kunjungan pertama) ----------
     Animasi perkenalan berjalan sendiri tanpa tombol. Begitu selesai, website
     terbuka dan lagu otomatis diputar. Catatan: sebagian browser (terutama HP)
     menolak suara otomatis sebelum ada sentuhan sama sekali. Jika itu terjadi,
     di akhir intro muncul "Ketuk untuk masuk"; ketukan itu membuka web dan memutar lagu. */
  const INTRO_MS = reduceMotion.matches ? 1200 : 3600;
  let introEl = null;
  function showIntro() {
    if (introEl || !document.body) return;
    const nama = (typeof ANGKATAN !== 'undefined' && ANGKATAN.nama) || 'GENERATION X8';
    const sub = (typeof ANGKATAN !== 'undefined' && ANGKATAN.pesantren) || '';
    introEl = document.createElement('div');
    introEl.className = 'xp-intro-screen';
    introEl.setAttribute('role', 'presentation');
    introEl.style.setProperty('--intro-ms', INTRO_MS + 'ms');
    introEl.innerHTML =
      '<div class="xp-in-box">' +
        '<span class="xp-in-ring" aria-hidden="true"></span>' +
        '<img class="xp-in-logo" src="' + LOGO + '" alt="" decoding="async">' +
        '<p class="xp-in-eyebrow">Selamat datang di</p>' +
        '<h2 class="xp-in-title"></h2>' +
        (sub ? '<p class="xp-in-sub"></p>' : '') +
        '<span class="xp-in-line" aria-hidden="true"><i></i></span>' +
        '<p class="xp-in-hint">Ketuk untuk masuk</p>' +
      '</div>';
    introEl.querySelector('.xp-in-title').textContent = nama;
    if (sub) introEl.querySelector('.xp-in-sub').textContent = sub;
    document.body.appendChild(introEl);
    document.documentElement.classList.add('xp-intro-open');
    setTimeout(finishIntro, INTRO_MS);
  }
  function endIntro() {
    if (!introEl) return;
    const g = introEl;
    introEl = null;
    document.documentElement.classList.remove('xp-intro-open');
    g.classList.add('is-leaving');
    setTimeout(() => { if (g.parentNode) g.parentNode.removeChild(g); }, 700);
  }
  /* Animasi selesai: kalau lagu sudah berbunyi (browser mengizinkan atau pengunjung sudah menyentuh layar),
     langsung masuk. Kalau diblokir, tampilkan "Ketuk untuk masuk": ketukan itu membuka web DAN memutar lagu. */
  function finishIntro() {
    if (!introEl) return;
    if (!wantPlay && !allBad) requestPlay();
    setTimeout(() => {
      if (!introEl) return;
      if ((wantPlay && !audio.paused) || allBad) { endIntro(); return; }
      introEl.classList.add('is-wait');
      const tap = e => {
        if (e.type === 'keydown' && e.key === 'Tab') return;
        INTRO_EVENTS.forEach(n => document.removeEventListener(n, tap, true));
        if (!wantPlay) { setStatus('', ''); requestPlay(); }   // dipanggil di dalam event sentuhan, jadi diizinkan browser
        endIntro();
      };
      INTRO_EVENTS.forEach(n => document.addEventListener(n, tap, true));
    }, 450);
  }
  const INTRO_EVENTS = ['pointerup', 'click', 'touchend', 'keydown'];

  /* ---------- Putar / jeda ---------- */
  function requestPlay() {
    if (allBad) { bad.fill(false); allBad = false; loadedIndex = -1; setStatus('', ''); }
    if (bad[index]) {                                         // lagu ini sudah pernah gagal: cari yang lain
      const n = nextGood(index, 1);
      if (n !== -1) index = n; else bad.fill(false);
      loadedIndex = -1;
    }
    if (loadedIndex !== index) load(index, 0);
    wantPlay = true;
    const i = index;
    const fadeMs = resumeFade ? RESUME_FADE : FADE;   // lanjutan lintas halaman: fade-in lebih singkat
    resumeFade = false;
    if (VOL_OK && fadeMs && !muted && !reduceMotion.matches) audio.volume = 0;
    let p;
    try { p = audio.play(); } catch (e) { p = null; }
    render();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (i !== index) return;
        disarmGesture();
        fadeIn(fadeMs);
        save(true);
      }).catch(err => {
        if (i !== index) return;
        if (err && err.name === 'AbortError') return;       // diganti lagu lain, abaikan
        if (!audio.paused) return;                           // percobaan lain sudah berhasil, abaikan penolakan lama
        applyVolume();
        if (err && err.name === 'NotAllowedError') {          // browser menahan putar otomatis
          wantPlay = false;
          setStatus(autoFirst ? 'Ketuk di mana saja untuk memutar musik.' : 'Tekan play untuk lanjut.', 'info');
          armGestureResume();
          render();
          save(true);
        } else {
          failTrack(i);
        }
      });
    }
  }

  function pause() {
    disarmGesture();
    wantPlay = false;
    audio.pause();
    applyVolume();
    render();
    save(true);
  }

  function toggle() { wantPlay ? pause() : (setStatus('', ''), requestPlay()); }

  function step(dir) {
    if (allBad) { bad.fill(false); allBad = false; }
    if (dir < 0 && audio.currentTime > 3) {                  // seperti pemutar biasa: balik ke awal lagu dulu
      audio.currentTime = 0;
      renderProgress();
      if (!wantPlay) requestPlay();
      return;
    }
    const n = nextGood(index, dir);
    setStatus('', '');
    goTo(n === -1 ? index : n, true);
  }

  function start() {
    started = true;
    ui = 'mini';
    setStatus('', '');
    requestPlay();
    save(true);
  }

  /* ---------- Event audio ---------- */
  audio.addEventListener('loadedmetadata', () => {
    if (pendingSeek != null) {
      const d = audio.duration;
      if (isFinite(d) && d > 0) {
        const to = clamp(pendingSeek, 0, Math.max(0, d - 1));
        if (Math.abs(audio.currentTime - to) > 1) { try { audio.currentTime = to; } catch (e) { /* abaikan */ } }
      }
      pendingSeek = null;
    }
    renderProgress();
  });
  audio.addEventListener('durationchange', () => renderProgress());
  audio.addEventListener('timeupdate', () => { if (!dragging) renderProgress(); if (wantPlay) save(); });
  audio.addEventListener('waiting', () => { if (wantPlay && !status) { setStatus('Memuat lagu…', 'info'); render(); } });
  audio.addEventListener('playing', () => {
    if (statusKind === 'info' && status !== 'Lagu ini belum tersedia, beralih ke lagu berikutnya.') { setStatus('', ''); }
    cancelAnimationFrame(rafId);
    const loop = () => { if (!dragging) renderProgress(); rafId = requestAnimationFrame(loop); };
    rafId = requestAnimationFrame(loop);
    render();
  });
  const stopLoop = () => cancelAnimationFrame(rafId);
  audio.addEventListener('pause', stopLoop);
  audio.addEventListener('ended', () => {
    stopLoop();
    const n = nextGood(index, 1);
    goTo(n === -1 ? index : n, true);
  });
  audio.addEventListener('error', () => {
    const code = audio.error && audio.error.code;
    if (code === 1 || !audio.getAttribute('src')) return;     // dibatalkan sendiri
    failTrack(index);
  });

  // Pesan "beralih ke lagu berikutnya" hilang sendiri setelah lagu baru benar-benar berbunyi
  audio.addEventListener('playing', () => {
    if (status === 'Lagu ini belum tersedia, beralih ke lagu berikutnya.') {
      setTimeout(() => { if (statusKind === 'info') { setStatus('', ''); render(); } }, 3500);
    }
  });

  /* ---------- Progress bar: klik, geser, keyboard ---------- */
  let dragTime = 0;
  const ratioFromEvent = e => {
    const r = el.bar.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width, 0, 1);
  };
  el.bar.addEventListener('pointerdown', e => {
    const d = audio.duration;
    if (!isFinite(d) || d <= 0) return;
    dragging = true;
    dragTime = ratioFromEvent(e) * d;
    try { el.bar.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
    root.classList.add('is-seeking');
    renderProgress();
  });
  el.bar.addEventListener('pointermove', e => {
    if (!dragging) return;
    dragTime = ratioFromEvent(e) * audio.duration;
    renderProgress();
  });
  const endDrag = e => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('is-seeking');
    if (e.type === 'pointerup') { try { audio.currentTime = dragTime; } catch (err) { /* abaikan */ } }
    renderProgress();
    save(true);
  };
  el.bar.addEventListener('pointerup', endDrag);
  el.bar.addEventListener('pointercancel', endDrag);
  el.bar.addEventListener('keydown', e => {
    const d = audio.duration;
    if (!isFinite(d) || d <= 0) return;
    let to = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = audio.currentTime + 5;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = audio.currentTime - 5;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = d - 1;
    if (to == null) return;
    e.preventDefault();
    audio.currentTime = clamp(to, 0, d);
    renderProgress();
    save(true);
  });

  /* ---------- Tombol ---------- */
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-xp]');
    if (!b || !root.contains(b)) return;
    switch (b.dataset.xp) {
      case 'start': start(); break;
      case 'toggle': toggle(); break;
      case 'prev': step(-1); break;
      case 'next': step(1); break;
      case 'mute': toggleMute(); break;
      case 'min': ui = 'mini'; render(); save(true); break;
      case 'expand': ui = 'full'; baseY = window.scrollY; render(); save(true); break;
    }
  });

  /* Kartu penuh menutup (jadi bulatan) saat pengunjung mengetuk/klik di mana saja di luar pemutar */
  document.addEventListener('click', e => {
    if (ui !== 'full' || root.contains(e.target)) return;
    ui = 'mini'; baseY = null; render(); save(true);
  });

  /* Kartu penuh otomatis menutup (jadi bulatan) saat halaman di-scroll ke bawah */
  let baseY = null;                                   // titik awal scroll saat kartu terbuka
  window.addEventListener('scroll', () => {
    if (ui !== 'full') { baseY = null; return; }
    const y = window.scrollY;
    if (baseY === null) { baseY = y; return; }
    if (y < baseY) { baseY = y; return; }             // scroll ke atas: geser titik awal
    if (y - baseY > 40) { ui = 'mini'; baseY = null; render(); save(true); }
  }, { passive: true });
  el.range.addEventListener('input', () => setVolume(el.range.value / 100));

  /* ---------- Media Session (tombol di layar kunci / headset) ---------- */
  function updateMediaSession() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      const t = LIST[index];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.judul,
        artist: t.artis || '',
        album: (covers[index] && covers[index].album) || (typeof ANGKATAN !== 'undefined' && ANGKATAN.nama) || 'GENERATION X8',
        artwork: [{ src: new URL((covers[index] && covers[index].url) || LOGO, location.href).href, sizes: '600x600' }]
      });
    } catch (e) { /* abaikan */ }
  }
  if ('mediaSession' in navigator) {
    const h = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (e) { /* tidak didukung */ } };
    h('play', () => { if (!wantPlay) toggle(); });
    h('pause', () => { if (wantPlay) toggle(); });
    h('previoustrack', () => step(-1));
    h('nexttrack', () => step(1));
    h('seekto', d => { if (d && isFinite(d.seekTime)) { audio.currentTime = d.seekTime; renderProgress(); save(true); } });
  }

  /* ---------- Simpan saat pindah halaman ---------- */
  /* Pindah halaman dibuat mulus untuk telinga: volume turun halus saat halaman
     lama memudar keluar, lalu di halaman baru lagu dilanjutkan dari posisi yang
     sudah dikompensasi dengan fade-in singkat (crossfade). Halaman tetap memudar secara visual lewat css/layout.css.
     Tautan juga di-prefetch saat disentuh/di-hover supaya halaman berikutnya
     terbuka lebih cepat dan jeda suara makin pendek. */
  const LEAVE_MS = 260;   // = lama halaman memudar keluar (css/layout.css)
  let leaving = false;
  const internalUrl = a => {
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    let u; try { u = new URL(a.href, location.href); } catch (err) { return null; }
    if (!/^(https?|file):$/.test(u.protocol) || u.origin !== location.origin) return null;
    if (u.pathname === location.pathname && u.search === location.search) return null;   // hash / halaman yang sama
    return u;
  };
  // Tautan ke halaman yang sedang dibuka (mis. menu aktif atau logo): jangan muat
  // ulang halaman, cukup gulir ke atas supaya musik tidak terputus sama sekali.
  const samePageNoHash = a => {
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
    let u; try { u = new URL(a.href, location.href); } catch (err) { return false; }
    return u.origin === location.origin && u.pathname === location.pathname && u.search === location.search && !u.hash;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    save(true);                                             // simpan posisi tepat sebelum pindah halaman lewat tautan
    if (leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const u = internalUrl(a);
    if (!u) {
      if (samePageNoHash(a)) {                              // halaman ini juga: gulir ke atas, lagu tetap jalan
        e.preventDefault();
        if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* abaikan */ } }
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
      return;
    }
    if (reduceMotion.matches) return;                       // gerakan dikurangi: pindah biasa
    e.preventDefault();
    leaving = true;
    document.documentElement.classList.add('pt-leave');     // halaman memudar keluar (lihat css/layout.css)
    fadeOut(LEAVE_MS);                                      // lagu ikut mengecil halus, tidak terpotong tiba-tiba
    const go = () => {
      save(true);
      location.href = u.href;
      setTimeout(() => {                                    // navigasi batal/gagal: kembalikan tampilan
        leaving = false;
        document.documentElement.classList.remove('pt-leave');
        applyVolume();                                      // batal pindah: volume kembali normal
      }, 2500);
    };
    setTimeout(go, LEAVE_MS);                               // lagu tetap berbunyi sampai halaman berganti
  }, true);
  const prefetched = new Set();
  const prefetch = e => {
    const u = internalUrl(e.target.closest && e.target.closest('a[href]'));
    if (!u || prefetched.has(u.href)) return;
    prefetched.add(u.href);
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = u.href;
    document.head.appendChild(l);
  };
  document.addEventListener('pointerover', prefetch, { passive: true });
  document.addEventListener('touchstart', prefetch, { passive: true });
  window.addEventListener('pagehide', () => { save(true); unloading = true; });
  window.addEventListener('beforeunload', () => { save(true); unloading = true; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(true); });
  window.addEventListener('pageshow', e => {                 // kembali via bfcache (tombol Back): browser menjeda audio, lanjutkan dari posisi terakhir
    if (!e.persisted) return;
    unloading = false;
    leaving = false;
    document.documentElement.classList.remove('pt-leave');
    applyVolume();
    const T = sesi.get();
    if (Number.isInteger(T.index) && T.index >= 0 && T.index < LIST.length && T.started) {
      const resumeAt = (+T.time || 0) + (T.adv && T.ts ? Math.min(Math.max(0, (Date.now() - T.ts) / 1000), 30) : 0);
      if (T.index !== index) {
        load(T.index, resumeAt);
      } else {
        pendingSeek = resumeAt > 0 ? resumeAt : null;           // elemen audio & buffer masih hidup: cukup geser posisi
        try { audio.currentTime = resumeAt; } catch (err) { /* diatur lagi saat metadata siap */ }
        renderProgress();
      }
      if (T.playing) { resumeFade = true; requestPlay(); }
    }
  });

  /* ---------- Mulai ---------- */
  let autoFirst = false;
  if (!started && CFG.putarOtomatis !== false) {      // kunjungan pertama: coba langsung putar
    autoFirst = true;
    started = true;
    ui = 'mini';                                       // awal masuk: bar kecil, kartu besar muncul setelah diketuk
    load(index, 0);
    showIntro();                                       // intro animasi, lagu dicoba diputar sejak awal & lagi saat intro selesai
    requestPlay();
  } else if (started) {
    const elapsed = S.adv && S.ts ? Math.max(0, (Date.now() - S.ts) / 1000) : 0;
    const resumeAt = (+S.time || 0) + Math.min(elapsed, 30);   // kompensasi jeda pindah halaman
    load(index, resumeAt);
    if (S.playing) {
      resumeFade = !!S.adv;                                    // lanjutan lintas halaman: fade-in halus
      requestPlay();
    }
  }
  updateMediaSession();
  render();
})();