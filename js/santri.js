/* ==========================================================================
   GENERATION X8 - HALAMAN SANTRI (semua santri, tanpa batas jumlah)
   ========================================================================== */

/* Tunggu data Firestore siap (asinkron). Bila gagal/timeout, data bawaan tetap dipakai. */
(window.siap || function (fn) { fn(); })(function () {

let currentGender = new URLSearchParams(location.search).get('g') === 'putri' ? 'putri' : 'putra';
/* Urut abjad A-Z menurut nama (tidak peduli huruf besar/kecil), selalu, apa pun sumber datanya */
const urutAbjad = (a, b) => String(a.nama || '').trim().localeCompare(String(b.nama || '').trim(), 'id', { sensitivity: 'base' });
const getMembersData = () => (currentGender === 'putra' ? SANTRI : SANTRIWATI).slice().sort(urutAbjad);

function setTabUI() {
  $$('.tabs button').forEach(b => {
    const active = b.dataset.t === currentGender;
    b.classList.toggle('on', active);
    b.setAttribute('aria-selected', String(active));
  });
}

function populateClassFilter() {
  const classes = ['Semua', ...new Set(getMembersData().map(m => m.kelas))];
  $('#kelas').innerHTML = classes.map(c => `
    <option value="${c}">${c === 'Semua' ? 'Semua Kelas' : 'Kelas ' + c}</option>
  `).join('');
  $('#kelas').style.display = currentGender === 'putri' ? 'none' : '';
}

function renderMembers() {
  const q = $('#q').value.trim().toLowerCase();
  const k = $('#kelas').value;
  $('#clearQ').hidden = !q;

  const filtered = getMembersData().filter(m => {
    const matchName = m.nama.toLowerCase().includes(q) || ((m.alamat || m.asal || '').toLowerCase().includes(q));
    const matchClass = (k === 'Semua' || m.kelas === k);
    return matchName && matchClass;
  });

  $('#count').textContent = `Menampilkan ${filtered.length} dari ${getMembersData().length} ${currentGender === 'putra' ? 'santri putra' : 'santriwati putri'}`;

  if (!filtered.length) {
    html($('#members'), `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m14 8-6 6M8 8l6 6"/></svg>
        <h4>Tidak ditemukan santri yang cocok</h4>
        <p>Coba gunakan kata kunci nama atau filter kelas yang berbeda.</p>
      </div>
    `);
    return;
  }

  html($('#members'), filtered.map(m => `
    <div class="member-card rv" data-name="${esc(m.nama)}" tabindex="0" role="button" aria-label="Lihat profil ${esc(m.nama)}">
      <div class="member-photo">
        <img src="${cdn(m.foto, 600) || avatar(m.nama)}" alt="${esc(m.nama)}" loading="lazy"${fokusStyle(m)} onerror="avatarCadangan(this)">
      </div>
      <div class="member-info">
        <h4>${esc(m.nama)}</h4>
        <span class="member-sub">Kelas ${esc(m.kelas)}${(m.alamat || m.asal) ? ' · ' + esc(m.alamat || m.asal) : ''}</span>
      </div>
    </div>
  `).join(''));
}

function showMemberDetail(name) {
  const member = getMembersData().find(m => m.nama === name);
  if (member) openMemberModal(member, currentGender);
}

$('#members').onclick = e => {
  const card = e.target.closest('.member-card');
  if (card) showMemberDetail(card.dataset.name);
};

$('#members').onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest('.member-card');
    if (card) {
      e.preventDefault();
      showMemberDetail(card.dataset.name);
    }
  }
};

$$('.tabs button').forEach(btn => {
  btn.onclick = () => {
    currentGender = btn.dataset.t;
    history.replaceState(null, '', '?g=' + currentGender);
    setTabUI();
    populateClassFilter();
    renderMembers();
  };
});

$('#q').oninput = renderMembers;
$('#clearQ').onclick = () => {
  $('#q').value = '';
  renderMembers();
  $('#q').focus();
};
$('#kelas').onchange = renderMembers;

setTabUI();
populateClassFilter();
renderMembers();
});
