const $ = s => document.querySelector(s), A = ANGKATAN;
const esc = s => String(s == null ? '' : s).replace(g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

/* app.js kept minimal - page-specific logic moved to:
   - home.js (index.html)
   - santri.js (santri.html)
   - galeri.js (galeri.html)
   - organisasi.js (organisasi.html)
   - prestasi.js (prestasi.html)
   This file only ensures no crashes from legacy references.
*/

/* ---- Navbar (delegated to common.js) ---- */
// common.js handles nav solid toggle, burger, scroll spy

/* ---- Hero stats counter (fallback if home.js not loaded) ---- */
const statsEl = $('#hStats');
if (statsEl && !statsEl.querySelector('[data-to]')) {
  const total = SANTRI.length + SANTRIWATI.length;
  statsEl.innerHTML = [
    [total, 'Anggota', 1],
    [A.tahunLulus, 'Lulus', 0]
  ].map(([v, l, c]) => `<div><b ${c ? `data-to="${v}"` : ''}>${c ? 0 : v}</b><span>${l}</span></div>`).join('');
  
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const to = +e.target.dataset.to, t0 = performance.now();
    (function f(t) {
      const p = Math.min((t - t0) / 1400, 1);
      e.target.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }));
  document.querySelectorAll('[data-to]').forEach(e => co.observe(e));
}