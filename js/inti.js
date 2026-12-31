/* inti.js — Klien API, penyimpanan data, router, dan komponen dasar. Semua layar digambar dari satu paket data di memori. */
(function (w) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ik = (n, k) => `<svg class="ik ${k || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const rp = (n) => { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  const singkat = (n) => n >= 1e9 ? 'Rp' + (n / 1e9).toFixed(1).replace('.', ',') + 'M' : n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(1).replace('.', ',') + 'jt' : n >= 1e3 ? 'Rp' + Math.round(n / 1e3) + 'rb' : rp(n);
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tgl = (s) => s ? `${+s.slice(8, 10)} ${BLN[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : '-', jam = (s) => String(s || '').slice(11, 16), bln = (b) => BLNP[b % 100 - 1] + ' ' + Math.floor(b / 100), blnS = (b) => BLN[b % 100 - 1];
  const geser = (b, n) => { const t = Math.floor(b / 100) * 12 + b % 100 - 1 + n; return Math.floor(t / 12) * 100 + t % 12 + 1; };
  const angka = (s) => Number(String(s == null ? '' : s).replace(/[^\d]/g, '')) || 0, ribu = (n) => n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  const inisial = (n) => String(n || '?').split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const tidur = (ms) => new Promise((r) => setTimeout(r, ms)), acak = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const simpan = { baca(k, s) { try { return JSON.parse((s || localStorage).getItem(k)); } catch (e) { return null; } }, tulis(k, v, s) { try { (s || localStorage).setItem(k, JSON.stringify(v)); } catch (e) { } }, buang(k, s) { try { (s || localStorage).removeItem(k); } catch (e) { } } };

  /* ---------- komponen ---------- */
  function toast(p, j, aksi) { const e = document.createElement('div'); e.className = j || ''; e.setAttribute('role', j === 'gagal' ? 'alert' : 'status'); e.innerHTML = `<span class="lebar">${esc(p)}</span>`; if (aksi) { const b = document.createElement('button'); b.className = 'tebal'; b.textContent = aksi.t; b.onclick = () => { e.remove(); aksi.f(); }; e.append(b); } $('#toast').append(e); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); setTimeout(() => e.remove(), j === 'gagal' ? 6500 : 3200); }
  function lembar(judul, isi, o) {
    o = o || {}; const t = document.createElement('div'), sebelum = document.activeElement; t.className = 'tirai'; t.innerHTML = `<div class="lembar" role="dialog" aria-modal="true" aria-label="${esc(judul)}" ${o.lebar ? `style="max-width:${o.lebar}px"` : ''}><div class="b antar"><h1>${esc(judul)}</h1><button data-tutup aria-label="Tutup" class="kembali">${ik('x')}</button></div>${isi}</div>`;
    const kunci = (e) => { if (e.key === 'Escape') tutup(); }, tutup = () => { if (!t.isConnected) return; t.remove(); document.removeEventListener('keydown', kunci); if (o.saatTutup) o.saatTutup(); if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); };
    t.addEventListener('mousedown', (e) => { if (e.target === t) tutup(); }); t.addEventListener('click', (e) => { if (e.target.closest('[data-tutup]')) tutup(); }); document.addEventListener('keydown', kunci); document.body.append(t); const f = $('input:not([type=checkbox]):not([type=hidden]),textarea', t); if (f && matchMedia('(min-width:768px)').matches) f.focus(); return { el: t, tutup };
  }
  function tanya(judul, isi, o) {
    o = o || {}; return new Promise((ok) => { let h = null; const l = lembar(judul, `<div class="tumpuk rapat">${isi ? `<p>${isi}</p>` : ''}${o.input ? `<div class="f"><label for="tInp">${esc(o.input)}</label><textarea class="in" id="tInp" maxlength="500"></textarea><span class="catat mrh" id="tSal"></span></div>` : ''}</div><div class="aksi"><button class="t g" data-tutup>Batal</button><button class="t ${o.bahaya ? 'x' : 'u'}" id="tYa">${esc(o.ya || 'Ya')}</button></div>`, { saatTutup: () => ok(h) }); $('#tYa', l.el).onclick = () => { if (o.input) { const v = $('#tInp', l.el).value.trim(); if (v.length < 5) { $('#tSal', l.el).textContent = 'Tulis minimal 5 huruf.'; return; } h = v; } else h = true; l.tutup(); }; });
  }
  async function sibuk(b, f) { if (!b) return f(); if (b.disabled) return; const h = b.innerHTML; b.disabled = true; b.style.minWidth = b.offsetWidth + 'px'; b.innerHTML = '<span class="putar"></span>'; try { return await f(); } finally { b.disabled = false; b.innerHTML = h; b.style.minWidth = ''; } }
  const garis = { n: 0, mulai() { const g = $('#garisMuat'); if (this.n++ === 0 && g) { g.className = ''; void g.offsetWidth; g.className = 'on'; } }, usai() { if (--this.n <= 0) { this.n = 0; const g = $('#garisMuat'); if (g) g.className = 'usai'; } } };

  /* ---------- API ---------- */
  class Galat extends Error { constructor(k, p, d) { super(p); this.kode = k; this.data = d; } }
  const BACA = /^(data|klaim|laporan|log|crm\.(data|interaksi)|opname\.pdf|isi\.foto|ajuan\.detail|auth\.cara|admin|periksa|notif\.antrean|ai\.(list|katalog|model))/;
  const API = {
    token: simpan.baca('pc_token') || '', antre: Promise.resolve(),
    async panggil(aksi, data, o) {
      o = o || {}; if (!/^https?:/.test(w.CONFIG.GAS_URL) && !w.PETTY_DEMO) throw new Galat('CONFIG', 'Alamat server belum diisi di js/config.js.');
      const token = this.token, baca = BACA.test(aksi), isi = JSON.stringify({ aksi, data: data || {}, token, sesudah: o.sesudah }); if (!o.diam) garis.mulai();
      try {
        for (let n = 0; ; n++) {
          let r; const c = new AbortController(), t = setTimeout(() => c.abort(), o.batas || 60000);
          try { if (w.PETTY_DEMO) r = await w.PETTY_DEMO(isi); else { const q = await fetch(w.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: isi, signal: c.signal }); if (!q.ok) throw new Error('HTTP ' + q.status); r = JSON.parse(await q.text()); } }
          catch (e) { if (baca && n < 2) { await tidur(700 * (n + 1)); continue; } throw new Galat('JARINGAN', navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Server tidak dapat dihubungi. Coba lagi.'); } finally { clearTimeout(t); }
          if (!r.ok && r.galat.kode === 'SIBUK' && n < 3) { await tidur(900 * (n + 1) + Math.random() * 600); continue; }
          if (r.tokenBaru && token === this.token) this.setToken(r.tokenBaru); if (r.nq) kuras();
          if (!r.ok) { if (r.galat.kode === 'SESI' && token === this.token) D.keluar(r.galat.pesan); throw new Galat(r.galat.kode, r.galat.pesan, r.galat.data); }
          return r;
        }
      } finally { if (!o.diam) garis.usai(); }
    },
    async baca(aksi, data, o) { return (await this.panggil(aksi, data, o)).data; },
    /* Tulis lalu ambil data terbaru dalam SATU perjalanan. Penulisan dari perangkat ini berurutan agar tidak berebut kunci. */
    tulis(aksi, data, o) {
      const sesi = D.sesi, jalan = async () => { if (D.sesi !== sesi) throw new Galat('SESI_LAMA', 'Sesi sudah berganti. Tindakan tidak dikirim.'); try { const r = await this.panggil(aksi, data, Object.assign({ sesudah: [['data.utama', {}]] }, o)); const s = r.sesudah && r.sesudah[0]; if (o && o.idTunda) delete D.tunda[o.idTunda]; if (s && s.ok && D.sesi === sesi) D.pasang(s.data); return r; } catch (e) { if (o && o.idTunda) delete D.tunda[o.idTunda]; if (D.sesi === sesi && ['KONFLIK', 'SUDAH_DIBAYAR', 'AIRTABLE', 'SIBUK', 'SERVER'].includes(e.kode)) D.segarkan(true); throw e; } };
      const p = this.antre.then(jalan, jalan); this.antre = p.catch(() => { }); return p;
    },
    setToken(t) { this.token = t; if (t) simpan.tulis('pc_token', t); else simpan.buang('pc_token'); }
  };
  let tk; const kuras = () => { clearTimeout(tk); tk = setTimeout(() => API.panggil('notif.kuras', {}, { diam: true }).catch(() => { }), 800); };

  /* ---------- data ---------- */
  const D = {
    s: null, sesi: 0, tunda: {}, foto: new Map(), detail: {}, kapan: 0, saatKeluar: [],
    pasang(d, diam) { if (!d || d.sama) { this.kapan = Date.now(); return; } this.s = d; this.kapan = Date.now(); const lama = this.detail; this.detail = {}; d.klaim.forEach((k) => { const x = lama[k.id_klaim]; if (x && x.versi === k.versi) this.detail[k.id_klaim] = x; }); this.idx = {}; d.master.forEach((m) => this.idx[m.id] = m); d.kas.forEach((k) => this.idx[k.id] = k); clearTimeout(this.ts); this.ts = setTimeout(() => simpan.tulis('pc_data', d, sessionStorage), 400); if (!diam) R.segarkan(); },
    async segarkan(paksa) { if (!API.token) return; const sesi = this.sesi; try { const d = await API.baca('data.utama', paksa || !this.s ? {} : { v: this.s.v }, { diam: true }); if (this.sesi === sesi) this.pasang(d); } catch (e) { if (e.kode === 'JARINGAN') return; } },
    /* Tampilkan hasil seketika, kirim di latar, kembalikan bila server menolak. */
    optimis(id, patch, aksi, data, gagal) { this.tunda[id] = Object.assign({ _kirim: 1 }, patch); R.segarkan(true); return API.tulis(aksi, data, { diam: true, idTunda: id }).then((r) => { toast(r.pesan || 'Tersimpan.', 'ok'); return r; }, (e) => { R.segarkan(true); toast(`${id}: ${e.message}`, 'gagal'); if (gagal) gagal(e); }); },
    klaim(f) { return this.s.klaim.map((k) => this.tunda[k.id_klaim] ? Object.assign({}, k, this.tunda[k.id_klaim]) : k).filter(f || (() => true)); },
    satu(id) { return this.klaim((k) => k.id_klaim === id)[0]; },
    nama(id) { return this.s.orang[id] || (this.idx[id] || {}).nama || '-'; },
    jenis(j, id) { return this.s.master.filter((m) => m.jenis === j && (m.aktif === 'Ya' || m.id === id)); },
    kasKu() { return this.s.kas.filter((k) => k.saldo !== undefined && k.aktif === 'Ya'); },
    peran(p) { return this.s.saya.peran.includes(p); },
    async ambilFoto(id, aksi) { const k = (aksi || '') + id; if (!this.foto.has(k)) { this.foto.set(k, API.baca(aksi || 'klaim.foto', { id }, { diam: true }).then((r) => r.foto)); this.foto.get(k).catch(() => this.foto.delete(k)); if (this.foto.size > 40) this.foto.delete(this.foto.keys().next().value); } return this.foto.get(k); },
    keluar(p) { this.sesi++; clearTimeout(this.ts); API.setToken(''); this.s = null; this.tunda = {}; this.foto.clear(); simpan.buang('pc_data', sessionStorage); simpan.buang('pc_admin', sessionStorage); simpan.buang('pc_ai'); this.saatKeluar.forEach((f) => f()); $$('.tirai,.kamera,.lihat').forEach((x) => x.remove()); H.masuk.tampil(p); }
  };

  /* ---------- router ---------- */
  const H = {}, A = {}; let kini = null, tj;
  const R = {
    q: {}, pergi(h, ganti) { if (location.hash === h) this.gambar(); else if (ganti) { history.replaceState(null, '', h); this.gambar(); } else location.hash = h; },
    gambar(diam) {
      if (!D.s) return; let [n, id] = (location.hash.replace(/^#\/?/, '') || 'beranda').split('/'); let h = H[n]; if (!h || !h.html || (h.boleh && !h.boleh()) || (MENU[n] && !boleh(n))) { if (h && h.boleh && !h.boleh()) toast('Anda tidak memiliki akses ke layar itu.', 'gagal'); n = 'beranda'; h = H.beranda; history.replaceState(null, '', '#/beranda'); id = ''; }
      const ganti = !kini || kini.n !== n || kini.id !== id; if (diam && h.jaga && !ganti && h.jaga()) { kerangka(n); return; } if (kini && ganti && H[kini.n].lepas) H[kini.n].lepas();
      const y = w.scrollY; kini = { n, id: id && decodeURIComponent(id) }; kerangka(n); const el = $('#isi'); el.innerHTML = h.html(kini.id); if (ganti) { el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim'); w.scrollTo(0, 0); } else w.scrollTo(0, y); if (h.pasang) h.pasang(el, kini.id); muatFoto(el);
    },
    segarkan(cepat) { clearTimeout(tj); tj = setTimeout(() => { const a = document.activeElement; if (!cepat && a && a.closest('#isi') && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { kerangka(kini && kini.n); return; } this.gambar(true); }, cepat ? 0 : 30); }, get kini() { return kini; }
  };
  function muatFoto(el) { const f = (x) => D.ambilFoto(x.dataset.foto, x.dataset.sumber).then((s) => { x.src = s; }).catch(() => { x.alt = 'Foto belum dapat dimuat'; }); if (!w.IntersectionObserver) return $$('img[data-foto]', el).forEach(f); const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { o.unobserve(e.target); f(e.target); } }), { rootMargin: '300px' }); $$('img[data-foto]', el).forEach((x) => o.observe(x)); }

  /* ---------- menu ---------- */
  const MENU = { beranda: ['Beranda', 'house'], riwayat: ['Klaim', 'file-text'], verifikasi: ['Verifikasi', 'badge-check', ['ADMIN']], setuju: ['Persetujuan', 'square-check-big', ['APPROVER']], bayar: ['Bayar', 'banknote', ['KASIR']], buku: ['Buku Kas', 'book-open', ['KASIR', 'ADMIN']], isi: ['Pengisian Kas', 'wallet', ['KASIR', 'ADMIN']], opname: ['Cash Opname', 'calculator', ['KASIR', 'ADMIN']], laporan: ['Laporan', 'chart-column'], master: ['Master Data', 'database', ['ADMIN']], pesan: ['Notifikasi & CRM', 'message-circle', ['ADMIN']], notif: ['Notifikasi', 'bell'], profil: ['Profil', 'user'], lainnya: ['Lainnya', 'menu', ['ADMIN']] };
  const pribadi = () => !!(D.s && D.s.saya.pribadi), TUTUP = ['verifikasi', 'setuju', 'bayar', 'notif'];
  const boleh = (n) => !(pribadi() && TUTUP.includes(n)) && (!MENU[n][2] || MENU[n][2].some((p) => D.peran(p)));
  const utama = () => ['ADMIN', 'KASIR', 'APPROVER', 'STAF'].find((p) => D.peran(p)) || 'STAF';
  const BAWAH = { STAF: ['beranda', 'riwayat', 'foto', 'notif', 'profil'], KASIR: ['beranda', 'bayar', 'foto', 'buku', 'profil'], APPROVER: ['beranda', 'setuju', 'foto', 'laporan', 'profil'], ADMIN: ['beranda', 'verifikasi', 'foto', 'laporan', 'lainnya'], PRIBADI: ['beranda', 'riwayat', 'foto', 'laporan', 'lainnya'] };
  const PERLU = ['Draft OCR', 'Perlu Cek', 'Dikembalikan', 'Terverifikasi', 'Disetujui'], perluCek = (k) => !k._kirim && PERLU.includes(k.status);
  const bisaSetuju = (k) => { if (pribadi()) return false; const u = D.s.saya, t = k.id_setuju1 ? '2' : '1'; return k.status === 'Terverifikasi' && !k._kirim && D.peran('APPROVER') && k.id_pemohon !== u.id && k.id_setuju1 !== u.id && u.tingkat.includes(t) && (!u.kas.length || u.kas.includes(k.id_kas)) && (!u.proyek.length || u.proyek.includes(k.id_proyek)); };
  const bisaBayar = (k) => !pribadi() && k.status === 'Disetujui' && D.peran('KASIR') && D.s.saya.kas.includes(k.id_kas);
  const jumlah = (n) => pribadi() ? (n === 'riwayat' ? D.klaim(perluCek).length : 0) : n === 'verifikasi' ? D.klaim((k) => k.status === 'Perlu Cek').length : n === 'setuju' ? D.klaim(bisaSetuju).length : n === 'bayar' ? D.klaim(bisaBayar).length : n === 'notif' ? H.notif.baru() : 0;
  const titik = (n) => { const j = jumlah(n); return j ? `<i class="titik" style="font-style:normal">${j > 99 ? '99+' : j}</i>` : ''; };
  function kerangka(n) {
    let a = $('#app'); if (!$('#isi')) a.innerHTML = `<nav class="sisi" aria-label="Menu utama"></nav><main class="isiUtama"><div class="bungkusIsi" id="isi"></div></main><nav class="bawah" aria-label="Menu bawah"></nav>`;
    MENU.isi[0] = pribadi() ? 'Laporan Klaim' : 'Pengisian Kas'; const aktif = { klaim: 'riwayat', nota: 'foto', ajuan: 'isi' }[n] || n, sisi = ['beranda', 'verifikasi', 'setuju', 'bayar', 'riwayat', 'buku', 'isi', 'opname', 'laporan', 'master', 'pesan', 'notif', 'profil'].filter(boleh);
    $('.sisi').innerHTML = `<div class="merek">${ik('receipt', 'l')}<span>PettyCash</span></div><a href="#/foto" class="${aktif === 'foto' ? 'on' : ''}" title="Foto Nota">${ik('camera')}<span>Foto Nota</span></a>` + sisi.map((x) => `<a href="#/${x}" class="${aktif === x ? 'on' : ''}" title="${MENU[x][0]}" ${aktif === x ? 'aria-current="page"' : ''}>${ik(x === 'beranda' && utama() === 'ADMIN' && !pribadi() ? 'layout-dashboard' : MENU[x][1])}<span>${pribadi() && x === 'riwayat' ? 'Nota' : x === 'beranda' && utama() === 'ADMIN' && !pribadi() ? 'Dashboard' : MENU[x][0]}</span>${titik(x)}</a>`).join('') + `<button class="dorong" data-a="keluar" title="Keluar">${ik('log-out')}<span>Keluar</span></button>`;
    $('.bawah').hidden = n === 'nota' || /^#\/ajuan\/(baru|ubah)$/.test(location.hash); $('.bawah').innerHTML = BAWAH[pribadi() ? 'PRIBADI' : utama()].map((x) => x === 'foto' ? `<a class="kam" href="#/foto" aria-label="Foto nota">${ik('camera', 'l')}</a>` : `<a href="#/${x}" class="${aktif === x ? 'on' : ''}">${ik(x === 'riwayat' ? 'history' : MENU[x][1])}${x === 'riwayat' ? 'Riwayat' : x === 'setuju' ? 'Persetujuan' : MENU[x][0]}${titik(x)}</a>`).join('');
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (!f) return; if (b.tagName === 'A') e.preventDefault(); const r = f(b.dataset.id, b, e); if (r && r.catch) r.catch((x) => toast(x.message, 'gagal')); });
  document.addEventListener('submit', (e) => { const f = e.target, a = f.dataset.kirim; if (!a) return; e.preventDefault(); const b = $('[type=submit]', f); Promise.resolve(A[a](f.dataset.id, b, f)).catch((x) => { const g = $('.galatForm', f); if (g) { g.textContent = x.message; g.hidden = false; } else toast(x.message, 'gagal'); }); });
  document.addEventListener('input', (e) => { const t = e.target; if (t.classList.contains('uang')) { const v = ribu(angka(t.value)); if (t.value !== v) t.value = v; } });

  /* ---------- pecahan tampilan yang dipakai bersama ---------- */
  const STAT = { 'Draft OCR': ['draft', 'file-pen'], 'Perlu Cek': ['cek', 'clock'], Dikembalikan: ['kembali', 'corner-up-left'], Terverifikasi: ['verif', 'badge-check'], Disetujui: ['setuju', 'circle-check'], Dibayar: ['bayar', 'banknote'], Direkonsiliasi: ['rekon', 'lock'], Ditolak: ['tolak', 'circle-x'] };
  const lencana = (k) => { const s = typeof k === 'string' ? k : k.status, tulis = s === 'Draft OCR' && pribadi() ? (Object.values(w.PC.N || {}).some((n) => n.id === k.id_klaim && n.tahap === 'baca') ? 'Sedang dibaca' : 'Belum dibaca') : s, x = STAT[s] || ['draft', 'clock']; return k._kirim ? `<span class="st s-${x[0]}"><span class="putar" style="width:12px;height:12px;border-width:2px"></span>${esc(tulis)}</span>` : `<span class="st s-${x[0]}">${ik(x[1])}${esc(tulis)}</span>`; };
  const ikAkun = (id) => { const n = (D.idx[id] || {}).nama || ''; return /material|pemeliharaan|bangun/i.test(n) ? 'hammer' : /transport|bbm|bensin/i.test(n) ? 'fuel' : /konsum|makan/i.test(n) ? 'utensils' : /atk|kantor|cetak/i.test(n) ? 'printer' : 'receipt'; };
  const kartuKlaim = (k, o) => `<a class="kartu b baris" href="#/${(pribadi() && perluCek(k)) || k.status === 'Draft OCR' || (k.status === 'Dikembalikan' && k.id_pemohon === D.s.saya.id && o && o.lanjut) ? 'nota' : 'klaim'}/${k.id_klaim}"><span class="kotakIk">${ik(ikAkun(k.id_akun))}</span><span class="lebar"><span class="tebal putus" style="display:block">${esc(k.merchant || (k.status === 'Draft OCR' ? (pribadi() ? 'Nota baru' : 'Belum dibaca') : 'Merchant tidak terbaca'))}</span><span class="ket">${o && o.orang ? esc(D.nama(k.id_pemohon)) + ' · ' : ''}${tgl(k.tanggal_nota || k.dibuat_pada)}${o && o.id ? ` · <span class="utuh">${k.id_klaim}</span>` : ''}</span></span><span class="kanan"><span class="tebal ang" style="display:block;margin-bottom:4px">${k.total ? rp(k.total) : '-'}</span>${lencana(k)}</span></a>`;
  const kosong = (i, t, k, b) => `<div class="kartu kosong"><span class="kotakIk">${ik(i)}</span><b style="color:var(--teks)">${t}</b><span class="ket">${k || ''}</span>${b || ''}</div>`;
  const kepala = (j, sub, o) => `<div class="kepala">${o && o.kembali ? `<button class="kembali" data-a="kembali" aria-label="Kembali">${ik('arrow-left')}</button>` : ''}<div class="lebar"><h1>${j}</h1>${sub ? `<div class="ket">${sub}</div>` : ''}</div>${(o && o.kanan) || ''}</div>`;
  const opsi = (a, v, kos) => (kos !== undefined ? `<option value="">${kos}</option>` : '') + a.map((x) => `<option value="${esc(x.id)}" ${x.id === v ? 'selected' : ''}>${esc(x.nama)}</option>`).join('');
  function unduh(nama, isi) { const a = document.createElement('a'); if (typeof isi === 'string') { const [h, b] = isi.split(','); isi = new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: h.match(/:(.*?);/)[1] }); } a.href = URL.createObjectURL(isi); a.download = nama.replace(/[^\p{L}\p{N} ._-]/gu, ''); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function lihatFoto(src) { let z = 1, r = 0, x = 0, y = 0, g = null; const e = document.createElement('div'); e.className = 'lihat'; e.innerHTML = `<img src="${src}" alt="Foto nota"><div class="alat"><button class="bulat" data-z="1.4" aria-label="Perbesar">${ik('zoom-in')}</button><button class="bulat" data-z=".7" aria-label="Perkecil">${ik('zoom-out')}</button><button class="bulat" data-r aria-label="Putar">${ik('rotate-cw')}</button><button class="bulat" data-x aria-label="Tutup">${ik('x')}</button></div>`; const i = $('img', e), t = () => i.style.transform = `translate(${x}px,${y}px) scale(${z}) rotate(${r}deg)`, kunci = (v) => { if (v.key === 'Escape') { e.remove(); document.removeEventListener('keydown', kunci); } }; e.onclick = (v) => { const b = v.target.closest('button'); if (!b) return; if ('x' in b.dataset) { e.remove(); return; } if ('r' in b.dataset) r += 90; else z = Math.min(6, Math.max(.5, z * b.dataset.z)); t(); }; e.onpointerdown = (v) => { if (!v.target.closest('button')) g = [v.clientX - x, v.clientY - y]; }; e.onpointermove = (v) => { if (g) { x = v.clientX - g[0]; y = v.clientY - g[1]; t(); } }; e.onpointerup = () => g = null; i.draggable = false; document.addEventListener('keydown', kunci); document.body.append(e); }
  Object.assign(A, { kembali: () => { if (history.length > 1) history.back(); else R.pergi('#/beranda'); }, keluar: async () => { if (pribadi() && D.s.saya.pin === false) { toast('Buat PIN dulu supaya Anda bisa masuk lagi.'); return A.gantiPin(); } if (await tanya('Keluar dari PettyCash?', pribadi() ? 'Untuk membukanya lagi, ketik PIN Anda.' : '', { ya: 'Keluar' })) D.keluar(); }, perbesar: (id, b) => { if (b.src) lihatFoto(b.src); } });

  w.PC = { $, $$, esc, ik, rp, singkat, tgl, jam, bln, blnS, geser, angka, ribu, inisial, acak, tidur, simpan, toast, lembar, tanya, sibuk, API, D, H, A, R, MENU, boleh, utama, bisaSetuju, bisaBayar, pribadi, perluCek, lencana, ikAkun, kartuKlaim, kosong, kepala, opsi, unduh, lihatFoto, muatFoto, Galat };

  /* ---------- ambil lebih dulu: saat senggang, dan saat jari atau kursor baru menyentuh tautan (sebelum klik selesai) ---------- */
  const DULU = w.PC.dulu = {}, niat = {}; let tn;
  const ambilDulu = (kunci) => { const [n, id] = kunci.split('/'), f = DULU[n + '/' + id] || DULU[n]; if (!f || !D.s || Date.now() - (niat[kunci] || 0) < 20000) return; niat[kunci] = Date.now(); Promise.resolve(f(id && decodeURIComponent(id))).catch(() => { }); };
  const sasaran = (e) => { const x = e.target.closest && e.target.closest('a[href^="#/"],[data-dulu]'); return x && (x.dataset.dulu || x.getAttribute('href').slice(2)); };
  document.addEventListener('pointerdown', (e) => { const k = sasaran(e); if (k) ambilDulu(k); }, { passive: true });
  document.addEventListener('focusin', (e) => { const k = sasaran(e); if (k) ambilDulu(k); });
  document.addEventListener('mouseover', (e) => { clearTimeout(tn); const k = sasaran(e); if (k) tn = setTimeout(() => ambilDulu(k), 90); }, { passive: true });      // kursor hanya lewat: tidak dihitung
  const siapkan = w.PC.siapkan = () => { const f = () => { if (D.s && D.peran('ADMIN')) ambilDulu('master'); }; if (w.requestIdleCallback) requestIdleCallback(() => setTimeout(f, 600), { timeout: 2000 }); else setTimeout(f, 1200); };

  /* ---------- mulai ---------- */
  w.PC.mulai = async function () {
    if (!API.token) return H.masuk.tampil();
    const lama = simpan.baca('pc_data', sessionStorage); if (lama) { D.pasang(lama, true); R.gambar(); D.segarkan(); siapkan(); return; }
    $('#app').innerHTML = `<div class="bungkusIsi tumpuk"><div class="b"><span class="merek">${ik('receipt', 'l')}PettyCash</span></div><div class="rangka" style="height:140px"></div><div class="rangka" style="height:56px"></div><div class="rangka" style="height:80px"></div><div class="rangka" style="height:80px"></div></div>`;
    try { const r = await API.panggil('data.utama', {}, { sesudah: [['admin.data', {}]] }); D.pasang(r.data, true); w.PC.terimaM(r.sesudah && r.sesudah[0]); R.gambar(); siapkan(); } catch (e) { if (e.kode !== 'SESI') { $('#app').innerHTML = `<div class="masuk"><div class="tumpuk">${kosong('wifi-off', 'Belum dapat memuat data', esc(e.message), '<button class="t u" id="lagi">Coba lagi</button>')}</div></div>`; $('#lagi').onclick = () => w.PC.mulai(); } }
  };
  w.addEventListener('hashchange', () => { if (D.s) R.gambar(); });
  /* pembaruan hemat: hanya saat tab terlihat; server menjawab "sama" bila tidak ada perubahan */
  let sentuh = Date.now(); ['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, () => sentuh = Date.now(), { passive: true }));
  setInterval(() => { if (document.hidden || !D.s) return; const diam = Date.now() - sentuh > 120000; if (Date.now() - D.kapan > (diam ? 180000 : 60000)) { D.kapan = Date.now(); D.segarkan(); } }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && D.s && Date.now() - D.kapan > 30000) D.segarkan(); });
  w.addEventListener('beforeunload', (e) => { if (Object.keys(D.tunda).length) e.preventDefault(); });
})(window);
