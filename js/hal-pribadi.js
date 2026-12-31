/* hal-pribadi.js — Pemakaian pribadi: foto nota → AI membaca → langsung tercatat. Form hanya muncul bila ada yang meragukan. */
(function () {
  'use strict'; const P = PC, { $, esc, ik, rp, tgl, D, A, R, API, toast, tanya, kartuKlaim, kosong, kepala, opsi, N } = P;
  const perlu = () => D.klaim(P.perluCek), flagLihat = (f) => (f || []).filter((x) => x.k !== 'V-05' || /mirip/.test(x.p));

  /* ---------- pilihan kas dan proyek di layar kamera: dipilih sekali, lalu diingat ---------- */
  P.pilihanFoto = () => {
    if (!P.pribadi()) return ''; const f = P.formAwal(), ks = D.s.kas.filter((k) => k.aktif === 'Ya'), pr = D.jenis('proyek'); if (ks.length < 2 && pr.length < 2) return '';
    const s = (n, a, v, kos, l) => `<select data-kam="${n}" aria-label="${l}" class="pilihKam">${opsi(a, v, kos)}</select>`; return `<div class="b" style="margin-top:8px">${ks.length > 1 ? s('id_kas', ks, f.id_kas, undefined, 'Kas') : ''}${pr.length > 1 ? s('id_proyek', pr, f.id_proyek, 'Tanpa proyek', 'Proyek') : ''}</div>`;
  };
  document.addEventListener('change', (e) => { const k = e.target.dataset.kam; if (k) P.simpan.tulis('pc_akhir', Object.assign({ id_kas: P.formAwal().id_kas, id_proyek: P.formAwal().id_proyek }, { [k]: e.target.value })); });

  /* ---------- baca dan catat ---------- */
  function pasangHasil(n, k, tersimpan) {
    const a = k.ai || [], bd = []; n.k = k; n.id = k.id_klaim; n.versi = k.versi; n.f = P.dariKlaim(k); if (!n.f.id_kas) n.f.id_kas = P.formAwal().id_kas; n.sentuh = {}; n.ubah = 0; n.tahap = tersimpan ? 'tersimpan' : 'cek';
    if (a.length > 1) { if (a[0].t !== a[1].t) bd.push(['tanggal_nota', tgl(a[1].t)]); if (a[0].n !== a[1].n) bd.push(['total', a[1].n == null ? 'tidak terbaca' : rp(a[1].n)]); if (String(a[0].m).toLowerCase() !== String(a[1].m).toLowerCase()) bd.push(['merchant', a[1].m || 'tidak terbaca']); } n.beda = bd;
    n.ragu = (k.ragu || []).concat(['tanggal_nota', 'merchant', 'total'].filter((x) => !n.f[x]));
  }
  const dilihat = (n) => R.kini && R.kini.n === 'nota' && (R.kini.id === n.lid || R.kini.id === n.id);
  P.otomatis = async (n, jenis) => {
    n.tahap = 'baca'; n.galat = ''; P.gambarNota(n); const sesi = D.sesi; let k = null, ok = false;
    try {
      const r = await API.panggil('nota.otomatis', { id: n.id, jenis: jenis || '', id_kas: n.f.id_kas, id_proyek: n.f.id_proyek }, { diam: true, batas: 180000, sesudah: [['data.utama', {}]] }); if (D.sesi !== sesi) return;
      k = r.data.klaim; ok = r.data.tersimpan; const s = r.sesudah && r.sesudah[0]; if (s && s.ok) D.pasang(s.data);
    } catch (e) {
      if (D.sesi !== sesi) return; if (e.kode === 'JARINGAN') { await D.segarkan(true); const x = D.satu(n.id); if (x && x.status === 'Dibayar') { k = await P.lengkap(n.id).catch(() => null); ok = !!k; } }      // server mungkin sudah selesai walau jawabannya tidak sampai
      if (!k) { n.tahap = e.kode === 'BANYAK_NOTA' ? 'banyak' : 'gagalBaca'; n.galat = e.message; if (dilihat(n)) P.gambarNota(n); else toast(`${n.id}: ${e.message}`, 'gagal', { t: 'Buka', f: () => R.pergi('#/nota/' + n.id) }); return; }
    }
    pasangHasil(n, k, ok); if (dilihat(n)) R.gambar(); else toast(`${k.merchant || n.id} ${k.total ? rp(k.total) : ''} ${ok ? 'tersimpan.' : 'perlu dicek.'}`, ok ? 'ok' : '', { t: 'Lihat', f: () => R.pergi('#/' + (ok ? 'klaim/' : 'nota/') + n.id) });
  };
  A.pBaca = (id) => { const n = cari(id); P.otomatis(n, n.sentuh && n.sentuh.jenis_nota ? n.f.jenis_nota : ''); };
  A.pManual = (id) => { const n = cari(id); n.tahap = 'cek'; n.ragu = []; R.gambar(); };
  const cari = (id) => N[id] || Object.values(N).find((x) => x.id === id);

  const langkah = (a) => `<div class="kartu tumpuk rapat">${a.map((x) => `<div class="b" style="${x[1] === 2 ? 'color:var(--teks2)' : ''}">${x[1] === 0 ? `<span class="hj" style="display:grid">${ik('circle-check')}</span>` : x[1] === 1 ? '<span class="putar" style="color:var(--hijau)"></span>' : '<span class="langkahNanti"></span>'}<span class="${x[1] === 1 ? 'tebal' : ''}">${x[0]}</span></div>`).join('')}</div>`;
  P.notaPribadi = (id) => {
    let n = cari(id); const k0 = D.satu(n ? n.id : id); if (n && n.versi && k0 && k0.versi !== n.versi && !n.ubah && n.tahap === 'cek') { delete N[n.lid]; n = null; }
    if (!n && /^baru-/.test(id)) { setTimeout(() => R.pergi('#/beranda', true), 0); return ''; }                       // halaman dimuat ulang: nota yang belum selesai ada di daftar "Perlu dicek"
    if (!n) {
      if (!k0 || ['Direkonsiliasi', 'Ditolak'].includes(k0.status)) return `<div class="tumpuk sempit">${kepala('Nota', '', { kembali: 1 })}${kosong('receipt', 'Nota tidak dapat diubah', 'Nota mungkin sudah dihapus atau periodenya sudah ditutup.', '<a class="t u" href="#/riwayat">Lihat riwayat</a>')}</div>`;
      const k = k0.lengkap ? k0 : D.detail[id]; if (!k) { P.lengkap(id).then(() => { if (R.kini.n === 'nota' && R.kini.id === id) R.gambar(); }, (e) => { toast(e.message, 'gagal'); R.pergi('#/riwayat', true); }); return `<div class="tumpuk sempit">${kepala('Nota', id, { kembali: 1 })}<div class="rangka" style="height:260px"></div></div>`; }
      n = N[id] = { lid: id, kunci: k.kunci_permintaan }; pasangHasil(n, k, false); if (k.status === 'Draft OCR' && !k.merchant) { n.f = Object.assign(P.formAwal(), { id_kas: k.id_kas || P.formAwal().id_kas }); n.tahap = 'gagalBaca'; n.galat = 'Nota ini belum dibaca.'; }
    }
    P.formAktif = n; const src = n.foto ? `src="${n.foto}"` : `data-foto="${n.id}"`, besar = `<img class="fotoNota" ${src} data-a="perbesar" alt="Foto nota" style="min-height:160px">`, lain = `<a class="t u penuh" href="#/foto">${ik('camera')}Foto nota lagi</a>`, W = (h) => `<div class="tumpuk sempit">${h}</div>`;
    if (n.tahap === 'simpan' || n.tahap === 'baca') { const b = n.tahap === 'baca'; return W(`${kepala('Membaca nota', n.id || '', { kembali: 1 })}${besar}${langkah([[b ? 'Foto tersimpan' : 'Menyimpan foto…', b ? 0 : 1], ['AI membaca nota' + (b ? '…' : ''), b ? 1 : 2], ['Hitungan diperiksa, lalu dicatat', 2]])}${b ? `<a class="t g penuh" href="#/foto">${ik('camera')}Foto nota berikutnya</a><p class="ket" style="text-align:center">Tidak perlu ditunggu. Nota ini tetap diproses.</p>` : ''}`); }
    if (n.tahap === 'gagalSimpan') return W(`${kepala('Foto belum tersimpan', '', { kembali: 1 })}${besar}<div class="kotakInfo i-merah">${ik('circle-alert')}<span>${esc(n.galat)}</span></div><button class="t u penuh" data-a="notaUnggah" data-id="${n.lid}">Coba lagi</button>`);
    if (n.tahap === 'blokir') return W(`${kepala('Nota sudah tercatat', '', { kembali: 1 })}${besar}<div class="kotakInfo i-merah">${ik('ban')}<span><b>Foto ini sudah pernah dipakai</b>${esc(n.galat)}</span></div>${n.dobel ? `<a class="t g penuh" href="#/klaim/${n.dobel}">Lihat ${n.dobel}</a>` : ''}${lain}`);
    if (n.tahap === 'banyak' || n.tahap === 'gagalBaca') return W(`${kepala(n.tahap === 'banyak' ? 'Lebih dari satu nota' : 'Nota belum terbaca', n.id, { kembali: 1 })}${besar}<div class="kotakInfo i-kuning">${ik('triangle-alert')}<span>${esc(n.galat)}</span></div>${n.tahap === 'gagalBaca' ? `<button class="t u penuh" data-a="pBaca" data-id="${n.lid}">${ik('refresh-cw')}Baca dengan AI</button>` : ''}<div class="aksi"><a class="t g" href="#/foto/${n.id}">Foto ulang</a><button class="t g" data-a="pManual" data-id="${n.lid}">Isi manual</button></div><button class="t p penuh mrh" data-a="pHapus" data-id="${n.id}">Hapus nota</button>`);
    if (n.tahap === 'tersimpan') {
      const k = n.k, f = flagLihat(k.flag), kas = D.idx[k.id_kas] || {}, bg = (a, b) => b ? `<div><span>${a}</span><span>${b}</span></div>` : '';
      return W(`${kepala('Nota tersimpan', k.id_klaim, { kembali: 1 })}<div class="hero"><div class="b antar"><span class="b">${ik('circle-check')}Tercatat otomatis</span><span class="lencana">${k.jenis_nota === 'cetak' ? 'Cetak' : 'Tulisan tangan'}</span></div><div class="besar ang">${rp(k.total)}</div><b class="putus">${esc(k.merchant)}</b></div><div class="kartu tumpuk rapat"><div class="b atas"><img class="jempol" style="width:84px;height:104px" ${src} data-a="perbesar" alt="Foto nota"><div class="dl lebar">${bg('Tanggal', tgl(k.tanggal_nota))}${bg('Akun', esc(D.nama(k.id_akun)))}${bg('Proyek', k.id_proyek && esc(D.nama(k.id_proyek)))}</div></div><div class="dl">${bg('Keperluan', esc(k.keperluan))}${k.rincian.map((i) => bg(`${esc(i.nama_item)} <span class="utuh">× ${String(i.qty).replace('.', ',')}</span>`, `<span class="ang">${rp(i.subtotal)}</span>`)).join('')}${bg('Saldo ' + esc(kas.nama || ''), kas.saldo !== undefined ? `<span class="ang">${rp(kas.saldo)}</span>` : '')}</div></div><div class="kotakInfo i-hijau">${ik('badge-check')}<span>Hitungan barang cocok dengan total${(k.ai || []).length > 1 ? ', dan dua pembacaan AI menghasilkan data yang sama' : ''}.</span></div>${f.length ? P.flag(f) : ''}${lain}<div class="aksi"><button class="t g" data-a="pUbah" data-id="${k.id_klaim}">Ubah</button><button class="t m" data-a="pHapus" data-id="${k.id_klaim}">Hapus</button></div>`);
    }
    const k = n.k || {}, sudah = k.status === 'Dibayar', f = sudah ? [] : flagLihat(k.flag);
    return `<div class="tumpuk sempit" style="padding-bottom:60px">${kepala(sudah ? 'Ubah nota' : 'Cek nota', n.id, { kembali: 1 })}${sudah || !(n.k && n.k.merchant) ? '' : `<div class="kotakInfo i-kuning">${ik('eye')}<span><b>Belum dicatat</b>Cocokkan bagian ini dengan foto, lalu tekan Simpan.</span></div>`}${P.flag(f)}${besar}${P.formNota(n.f, { ragu: sudah ? [] : n.ragu, beda: sudah ? [] : n.beda })}<div class="b antar bungkus">${sudah ? '' : `<button class="t p kecil" data-a="pBaca" data-id="${n.lid}">${ik('refresh-cw', 's')}Baca ulang</button><a class="t p kecil" href="#/foto/${n.id}">Foto ulang</a>`}<button class="t p kecil mrh" data-a="pHapus" data-id="${n.id}">${ik('trash-2', 's')}Hapus</button></div></div><div class="kakiTetap"><span><span class="ket">Total</span><b class="ang" style="display:block;font-size:18px" id="fJml">${rp(n.f.total)}</b></span><button class="t u" data-a="pSimpan" data-id="${n.lid}">Simpan</button></div>`;
  };
  A.pUbah = async (id) => { const x = cari(id); if (x) delete N[x.lid]; const k = await P.lengkap(id); const n = N[id] = { lid: id }; pasangHasil(n, k, false); R.pergi('#/nota/' + id); };
  A.pSimpan = (id) => {
    const n = cari(id), f = n.f, kurang = [['tanggal_nota', 'Tanggal'], ['merchant', 'Merchant'], ['total', 'Total'], ['id_akun', 'Akun biaya']].filter((x) => !f[x[0]] || !String(f[x[0]]).trim()); if (kurang.length) { kurang.forEach((x) => { const i = $(`[data-f=${x[0]}]:not([data-i])`); if (i) i.classList.add('salah'); }); const i = $(`[data-f=${kurang[0][0]}]:not([data-i])`); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } return toast('Lengkapi: ' + kurang.map((x) => x[1]).join(', ') + '.', 'gagal'); }
    delete N[n.lid]; const b = perlu().find((k) => k.id_klaim !== n.id && k.status !== 'Draft OCR');
    D.optimis(n.id, { status: 'Dibayar', merchant: f.merchant, total: f.total, tanggal_nota: f.tanggal_nota, id_akun: f.id_akun, id_proyek: f.id_proyek, keperluan: f.keperluan }, 'nota.simpan', Object.assign({}, f, { id: n.id, versi: n.versi }), () => { N[n.lid] = n; toast('Isian Anda masih tersimpan.', '', { t: 'Buka lagi', f: () => R.pergi('#/nota/' + n.lid) }); });
    R.pergi(n.k && n.k.status === 'Dibayar' ? '#/klaim/' + n.id : b ? '#/nota/' + b.id_klaim : '#/beranda', true);
  };
  A.pHapus = async (id) => {
    const k = D.satu(id) || {}; if (!await tanya('Hapus nota ini?', k.status === 'Dibayar' ? `${esc(k.merchant)} ${rp(k.total)} dikeluarkan dari laporan dan saldonya dikembalikan.` : 'Nota ini belum masuk laporan.', { ya: 'Hapus', bahaya: 1 })) return;
    const x = cari(id); if (x) delete N[x.lid]; const lama = D.s.klaim; D.s.klaim = lama.filter((y) => y.id_klaim !== id); R.pergi('#/riwayat', true); API.tulis('nota.hapus', { id }, { diam: true }).then((r) => toast(r.pesan, 'ok'), (e) => { D.segarkan(true); toast(e.message, 'gagal'); });
  };
  P.aksiNota = (k) => k.status === 'Dibayar' ? `<div class="aksi">${k.id_pengisian ? '' : `<button class="t m" data-a="pHapus" data-id="${k.id_klaim}">Hapus</button>`}<button class="t g" data-a="pUbah" data-id="${k.id_klaim}">Ubah data</button></div>` : P.perluCek(k) ? `<a class="t u penuh" href="#/nota/${k.id_klaim}">Cek dan simpan</a>` : '';

  /* ---------- beranda ---------- */
  P.berandaPribadi = (salam) => {
    const u = D.s.saya, b = +D.s.hariIni.slice(0, 7).replace('-', ''), r = D.s.rekap.filter((x) => x[0] === b), pl = perlu(), nama = /^(finance admin|pemilik)$/i.test(u.nama) ? '' : ', ' + esc(u.nama.split(' ')[0]), lebar = innerWidth >= 768, akhir = D.klaim((k) => !P.perluCek(k)).slice(0, 5);
    const cek = pl.length ? `<div class="b antar"><h2>Perlu dicek</h2><span class="ket">${pl.length} nota</span></div><div class="daftar ${lebar ? 'tiga' : ''}">${pl.slice(0, lebar ? 6 : 3).map((k) => kartuKlaim(k)).join('')}</div>${pl.length > 3 && !lebar ? '<a class="tebal" style="font-size:14px" href="#/riwayat">Lihat semua yang perlu dicek</a>' : ''}` : '';
    if (lebar) return `<div class="tumpuk"><div class="kepala" style="margin:0"><div class="lebar"><h1>${salam}${nama}</h1><div class="ket">${tgl(D.s.hariIni)}</div></div><a class="t u" href="#/foto">${ik('camera')}Foto Nota</a></div>${cek}<div class="tiga">${P.barisAjuan()}</div>${P.H.dashboard.isi()}</div>`;
    return `<div class="tumpuk sempit"><div class="kepala" style="margin:0"><div class="lebar"><div class="ket">${tgl(D.s.hariIni)}</div><h1>${salam}${nama}</h1></div><a href="#/lainnya" class="avatar" aria-label="Akun">${nama ? esc(P.inisial(u.nama)) : ik('user')}</a></div>${D.kasKu().map((k) => { const p = Math.max(0, Math.min(100, Math.round(k.saldo / k.plafon * 100))); return `<a href="#/buku" class="hero" style="display:block;color:#fff"><div class="b antar"><span>Saldo ${esc(k.nama)}</span>${ik('chevron-right')}</div><div class="besar ang">${rp(k.saldo)}</div><div class="batang"><i style="width:${p}%"></i></div><span class="ket">dari plafon ${rp(k.plafon)}</span></a>${k.kosong ? `<button class="t g" data-a="saldoAwal" data-id="${k.id}">Isi saldo awal ${esc(k.nama)}</button>` : k.saldo < k.min ? `<a href="#/isi" class="kotakInfo i-kuning">${ik('triangle-alert')}<span class="lebar">Saldo di bawah batas minimum</span>${ik('chevron-right')}</a>` : ''}`; }).join('')}<a class="t u penuh fotoBesar" href="#/foto">${ik('camera', 'l')}Foto Nota</a>${cek}${P.barisAjuan()}<div class="dua"><a class="kartu" style="display:block" href="#/laporan"><span class="ket">Pengeluaran bulan ini</span><b class="ang" style="display:block;font-size:18px">${rp(r.reduce((a, x) => a + x[4], 0))}</b></a><a class="kartu" style="display:block" href="#/laporan"><span class="ket">Nota tercatat</span><b class="ang" style="display:block;font-size:18px">${r.reduce((a, x) => a + x[5], 0)}</b></a></div><div class="b antar"><h2>Nota terbaru</h2><a href="#/riwayat" class="tebal" style="font-size:14px">Lihat semua</a></div><div class="daftar">${akhir.map((k) => kartuKlaim(k)).join('') || kosong('receipt', 'Belum ada nota', 'Foto nota pertama Anda. Sisanya diisi AI.')}</div></div>`;
  };
})();
