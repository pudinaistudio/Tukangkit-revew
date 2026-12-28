const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
assert.ok(html.includes('./engine/plan-project-store.js?v=0.1.0'), 'Mesin penyimpanan denah harus dimuat.');
assert.ok(html.includes('id="planSaveProject"'), 'Tombol simpan proyek denah harus tersedia.');
assert.match(html, /result\.warnings&&result\.warnings\.length[\s\S]*?Perlu pemeriksaan ukuran/, 'Peringatan ukuran aset yang dikeluarkan dari RAB harus terlihat oleh pengguna.');
assert.match(html, /function closePlanEditor\(\)\{var saved=savePlanProject\(true\);/, 'Menutup editor harus menyimpan proyek.');
assert.match(html, /restorePlanProject\(\);/, 'Proyek terakhir harus dipulihkan saat aplikasi dimuat.');
const editor = html.match(/<div id="planEditor"[\s\S]*?<div class="plan-editor-controls"/);
assert.ok(editor, 'Editor denah harus memiliki header dan panel kontrol.');

const close = editor[0].match(/<button\b[^>]*id="planClose"[^>]*>([\s\S]*?)<\/button>/);
assert.ok(close, 'Tombol penutup editor harus tersedia.');
assert.match(close[0], /aria-label="Tutup editor denah"/);
assert.match(close[0], /title="Tutup editor denah"/);
assert.match(close[1].trim(), /^✕$/u);
assert.doesNotMatch(editor[0], /←\s*Kembali|>Kembali</);

const closeFn = html.match(/function closePlanEditor\(\)\{([\s\S]*?)\}/);
assert.ok(closeFn, 'Fungsi menutup editor harus tersedia.');
assert.match(closeFn[1], /el\.hidden\s*=\s*true/);
assert.doesNotMatch(closeFn[1], /marks\s*=|base\s*=|localStorage\.removeItem/, 'Menutup editor tidak boleh menghapus gambar/coretan atau data proyek.');

const localScripts = Array.from(html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/gi))
  .map(match => match[1])
  .filter(src => src.startsWith('./'));
for (const src of localScripts) {
  const path = src.split('?')[0].replace(/^\.\//, '');
  assert.ok(fs.existsSync(path), 'File script lokal tidak ditemukan: ' + path);
}

const inlineScripts = Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
let checked = 0;
for (const match of inlineScripts) {
  if (/\bsrc\s*=/.test(match[1])) continue;
  const code = match[2].trim();
  if (!code) continue;
  new vm.Script(code, { filename: 'index.html:inline-' + (++checked) });
}
assert.ok(checked > 0, 'Harus ada skrip inline yang diperiksa.');

const sectionIds = new Set(
  Array.from(html.matchAll(/<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi), match => match[1])
);
const navButtons = Array.from(html.matchAll(/<button\b([^>]*\bdata-t=["']([^"']+)["'][^>]*)>([\s\S]*?)<\/button>/gi));
assert.ok(navButtons.length >= 3, 'Navigasi utama harus menyediakan tiga tab inti Mesin Baru, RAB, dan Alat.');
for (const match of navButtons) {
  const target = match[2];
  assert.ok(sectionIds.has(target), 'Tujuan navigasi tidak memiliki section: ' + target);
  assert.ok(/data-t=["'][^"']+["']/.test(match[1]), 'Tombol navigasi harus memiliki tujuan data-t.');
  assert.ok(match[3].replace(/<[^>]*>/g, '').trim(), 'Tombol navigasi harus memiliki nama yang terlihat.');
}

const goControls = Array.from(html.matchAll(/<[^>]+\bdata-go=["']([^"']+)["'][^>]*>/gi), match => match[1]);
for (const target of goControls) {
  assert.ok(sectionIds.has(target), 'Tujuan pintasan data-go tidak ditemukan: ' + target);
}

const allButtons = Array.from(html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi));
for (const match of allButtons) {
  const visibleName = match[2].replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const hasAccessibleName = visibleName || /\baria-label=["'][^"']+["']|\btitle=["'][^"']+["']/i.test(match[1]);
  assert.ok(hasAccessibleName, 'Tombol tanpa nama aksesibel: ' + match[0].slice(0, 180));
}


const noteHandler = html.match(/\$\('planAddNote'\)\.addEventListener\('click',function\(\)\{([\s\S]*?)\}\);/);
assert.ok(noteHandler, 'Tombol tambah catatan harus tersedia.');
assert.ok(noteHandler[1].indexOf('savePlanHistory()') < noteHandler[1].indexOf('marks.push'), 'Tambah catatan harus masuk ke undo history sebelum mengubah denah.');

const keyboardDelete = html.match(/else if\(\(e\.key==='Delete'\|\|e\.key==='Backspace'\)[\s\S]*?\}\);/);
assert.ok(keyboardDelete, 'Hapus objek dengan keyboard harus tersedia.');
assert.ok(keyboardDelete[0].indexOf('savePlanHistory()') < keyboardDelete[0].indexOf('marks.splice'), 'Hapus dengan keyboard harus dapat dibatalkan melalui undo.');

console.log('PASS: kontrol editor, navigasi/pintasan, nama aksesibel tombol, riwayat undo untuk tambah/hapus, file skrip lokal, dan sintaks skrip inline.');
