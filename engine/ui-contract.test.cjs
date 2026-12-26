const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const editor = html.match(/<div id="planEditor"[\\s\\S]*?<div class="plan-editor-controls"/);
assert.ok(editor, 'Editor denah harus memiliki header dan panel kontrol.');

const close = editor[0].match(/<button\\b[^>]*id="planClose"[^>]*>([\\s\\S]*?)<\\/button>/);
assert.ok(close, 'Tombol penutup editor harus tersedia.');
assert.match(close[0], /aria-label="Tutup editor denah"/);
assert.match(close[0], /title="Tutup editor denah"/);
assert.match(close[1].trim(), /^✕$/u);
assert.doesNotMatch(editor[0], /←\\s*Kembali|>Kembali</i, 'Header editor tidak boleh menampilkan tombol kembali.');

const closeFn = html.match(/function closePlanEditor\\(\\)\\{([\\s\\S]*?)\\}/);
assert.ok(closeFn, 'Fungsi menutup editor harus tersedia.');
assert.match(closeFn[1], /el\\.hidden\\s*=\\s*true/);
assert.doesNotMatch(closeFn[1], /marks\\s*=|base\\s*=|localStorage\\.removeItem/, 'Menutup editor tidak boleh menghapus gambar/coretan atau data proyek.');

const localScripts = Array.from(html.matchAll(/<script\\b[^>]*src="([^"]+)"[^>]*>/gi))
  .map(match => match[1])
  .filter(src => src.startsWith('./'));
for (const src of localScripts) {
  const path = src.split('?')[0].replace(/^\\.\\//, '');
  assert.ok(fs.existsSync(path), 'File script lokal tidak ditemukan: ' + path);
}

const inlineScripts = Array.from(html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi));
let checked = 0;
for (const match of inlineScripts) {
  if (/\\bsrc\\s*=/.test(match[1])) continue;
  const code = match[2].trim();
  if (!code) continue;
  new vm.Script(code, { filename: 'index.html:inline-' + (++checked) });
}
assert.ok(checked > 0, 'Harus ada skrip inline yang diperiksa.');
console.log('PASS: kontrol tutup editor, pelestarian isi, file skrip lokal, dan sintaks skrip inline.');
