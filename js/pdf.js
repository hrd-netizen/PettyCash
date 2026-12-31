/* pdf.js — Pembuat PDF kecil tanpa pustaka: teks, garis, tabel, dan foto JPEG. Dibuat di perangkat, jadi foto nota tidak perlu dikirim ulang ke server. */
(function (w) {
  'use strict';
  const L = 595.28, T = 841.89, W = {
    n: [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    b: [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]
  }, KHUSUS = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 };
  /* huruf di luar WinAnsi disederhanakan agar tidak menjadi kotak kosong */
  const kode = (s) => [...String(s == null ? '' : s).replace(/[\u00a0\u202f\t]/g, ' ').replace(/[\u0000-\u001f\u200b-\u200f\ufe0f]/g, '')].flatMap((c) => { const n = c.codePointAt(0); if (n < 127 || (n > 160 && n < 256)) return [n]; if (KHUSUS[c]) return [KHUSUS[c]]; const d = c.normalize('NFKD').replace(/[^\x20-\x7e]/g, ''); return d ? [...d].map((x) => x.charCodeAt(0)) : [63]; });
  const lebar = (s, u, tebal) => kode(s).reduce((a, c) => a + (c < 127 ? W[tebal ? 'b' : 'n'][c - 32] : c === 151 || c === 133 || c === 153 ? 1000 : c === 150 ? 556 : c === 149 ? 350 : c > 144 && c < 147 ? 222 : 556), 0) * u / 1000;
  const warna = (h, op) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ') + ' ' + op, a = (n) => +n.toFixed(2);
  function bungkus(s, maks, u, tebal) {
    const o = []; String(s == null ? '' : s).split(/\r?\n/).forEach((p) => { let b = ''; p.split(/\s+/).filter(Boolean).forEach((k) => { while (lebar(k, u, tebal) > maks) { let n = k.length - 1; while (n > 1 && lebar(k.slice(0, n), u, tebal) > maks) n--; if (b) { o.push(b); b = ''; } o.push(k.slice(0, n)); k = k.slice(n); } const c = b ? b + ' ' + k : k; if (lebar(c, u, tebal) > maks) { o.push(b); b = k; } else b = c; }); o.push(b); }); return o.length ? o : [''];
  }
  /** Koordinat dalam poin dari kiri atas halaman A4. */
  class Pdf {
    constructor(judul) { this.judul = judul; this.hal = []; this.foto = []; this.baru(); }
    baru() { this.hal.push({ s: [], f: [] }); return this.h = this.hal[this.hal.length - 1]; }
    teks(s, x, y, o) { o = o || {}; const u = o.u || 9.5, l = lebar(s, u, o.b); if (o.rata === 'kanan') x -= l; if (o.rata === 'tengah') x -= l / 2; this.h.s.push(`BT ${warna(o.w || '#1A2433', 'rg')} /${o.b ? 'B' : 'N'} ${u} Tf ${a(x)} ${a(T - y)} Td (${kode(s).map((c) => (c === 40 || c === 41 || c === 92 ? '\\' : '') + String.fromCharCode(c)).join('')}) Tj ET`); return l; }
    garis(x1, y1, x2, y2, o) { o = o || {}; this.h.s.push(`${warna(o.w || '#CBD5E1', 'RG')} ${o.t || .7} w ${a(x1)} ${a(T - y1)} m ${a(x2)} ${a(T - y2)} l S`); }
    kotak(x, y, l, t, o) { this.h.s.push((o.isi ? `${warna(o.isi, 'rg')} ` : '') + (o.tepi ? `${warna(o.tepi, 'RG')} .7 w ` : '') + `${a(x)} ${a(T - y - t)} ${a(l)} ${a(t)} re ${o.isi && o.tepi ? 'B' : o.isi ? 'f' : 'S'}`); }
    /** g: {b: Uint8Array JPEG, l, t} — dipaskan ke dalam kotak tanpa mengubah perbandingan sisi */
    gambar(g, x, y, l, t) { let n = this.foto.indexOf(g); if (n < 0) n = this.foto.push(g) - 1; if (!this.h.f.includes(n)) this.h.f.push(n); const s = Math.min(l / g.l, t / g.t), p = g.l * s, q = g.t * s; this.h.s.push(`q ${a(p)} 0 0 ${a(q)} ${a(x + (l - p) / 2)} ${a(T - y - (t + q) / 2)} cm /G${n} Do Q`); }
    blob() {
      const by = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), bg = [], pos = []; let p = 0; const tulis = (x) => { const b = typeof x === 'string' ? by(x) : x; bg.push(b); p += b.length; }, ob = (i, x) => { pos[i] = p; tulis(`${i} 0 obj\n`); [].concat(x).forEach(tulis); tulis('\nendobj\n'); };
      const H0 = 5, F0 = H0 + this.hal.length * 2, jml = F0 + this.foto.length; tulis('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
      ob(1, '<</Type/Catalog/Pages 2 0 R>>'); ob(2, `<</Type/Pages/Count ${this.hal.length}/Kids[${this.hal.map((h, i) => `${H0 + i * 2} 0 R`).join(' ')}]>>`); ['Helvetica', 'Helvetica-Bold'].forEach((n, i) => ob(3 + i, `<</Type/Font/Subtype/Type1/BaseFont/${n}/Encoding/WinAnsiEncoding>>`));
      this.hal.forEach((h, i) => { const s = h.s.join('\n'); ob(H0 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${L} ${T}]/Resources<</Font<</N 3 0 R/B 4 0 R>>/XObject<<${h.f.map((n) => `/G${n} ${F0 + n} 0 R`).join('')}>>>>/Contents ${H0 + i * 2 + 1} 0 R>>`); ob(H0 + i * 2 + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); });
      this.foto.forEach((g, n) => ob(F0 + n, [`<</Type/XObject/Subtype/Image/Width ${g.l}/Height ${g.t}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.b.length}>>\nstream\n`, g.b, '\nendstream']));
      ob(jml, `<</Title(${kode(this.judul).map((c) => (c === 40 || c === 41 || c === 92 ? '\\' : '') + String.fromCharCode(c < 127 ? c : 45)).join('')})/Producer(PettyCash)>>`); const x = p;
      tulis(`xref\n0 ${jml + 1}\n0000000000 65535 f \n` + pos.slice(1).map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${jml + 1}/Root 1 0 R/Info ${jml} 0 R>>\nstartxref\n${x}\n%%EOF\n`); return new Blob(bg, { type: 'application/pdf' });
    }
  }
  /** Foto apa pun → JPEG RGB dengan sisi terpanjang tertentu, supaya PDF tetap ringan untuk dikirim. */
  async function jpeg(src, maks) { const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('Foto tidak dapat dibuka.')); i.src = src; }); const s = Math.min(1, (maks || 1200) / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return { b: Uint8Array.from(atob(c.toDataURL('image/jpeg', .74).split(',')[1]), (q) => q.charCodeAt(0)), l: c.width, t: c.height }; }
  const SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const bilang = (n) => n < 12 ? SAT[n] : n < 20 ? bilang(n - 10) + ' belas' : n < 100 ? bilang(Math.floor(n / 10)) + ' puluh ' + bilang(n % 10) : n < 200 ? 'seratus ' + bilang(n - 100) : n < 1000 ? bilang(Math.floor(n / 100)) + ' ratus ' + bilang(n % 100) : n < 2000 ? 'seribu ' + bilang(n - 1000) : n < 1e6 ? bilang(Math.floor(n / 1e3)) + ' ribu ' + bilang(n % 1e3) : n < 1e9 ? bilang(Math.floor(n / 1e6)) + ' juta ' + bilang(n % 1e6) : n < 1e12 ? bilang(Math.floor(n / 1e9)) + ' miliar ' + bilang(n % 1e9) : bilang(Math.floor(n / 1e12)) + ' triliun ' + bilang(n % 1e12);
  w.PC.terbilang = (n) => { const s = n ? bilang(Math.round(n)).replace(/\s+/g, ' ').trim() + ' rupiah' : 'nol rupiah'; return s[0].toUpperCase() + s.slice(1); };
  Object.assign(w.PC, { Pdf, pdfAlat: { L, T, lebar, bungkus, jpeg } });
})(window);
