const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');

// The new editor is the only denah workspace. The removed canvas must not return.
assert.ok(html.includes('id="denah3d-baru"'), 'Workspace 2D/3D utama harus tersedia.');
assert.ok(html.includes('Editor Denah 2D dan 3D PUDIMAX ARCH'), 'Iframe editor harus memiliki judul aksesibel.');
assert.ok(html.includes('src="./denah3d-engine/'), 'Workspace harus memuat hasil build editor OpenPlan3D yang terisolasi.');
assert.ok(html.includes('?embed=1&'), 'Editor harus memakai kanal embed resmi untuk sinkronisasi host.');
assert.ok(html.includes("event.origin!==location.origin") && html.includes('event.source!==frame.contentWindow'), 'Pesan editor harus memeriksa origin dan sumber iframe.');
assert.ok(html.includes("kind:'load'") && html.includes("kind==='changed'"), 'Editor harus mendukung pemuatan dan sinkronisasi proyek.');
assert.ok(html.includes('openPlan3D:project'), 'Denah editor harus disimpan di data proyek akun tanpa menimpa data lama.');
assert.ok(html.includes('data-open-editor='), 'Daftar proyek harus menyediakan aksi membuka denah di editor.');
assert.ok(html.includes('tk_openplan3d_project'), 'Proyek terakhir harus dapat dipulihkan setelah halaman dibuka kembali.');
assert.ok(html.includes("activeEditorHostId") && html.includes("(m.id||null)!==activeEditorHostId"), 'Pesan terlambat dari proyek sebelumnya tidak boleh menimpa proyek yang sedang dibuka.');
assert.ok(html.includes("tukangkit:account-ready"), 'Editor harus memulihkan proyek setelah sesi akun dimuat atau login.');
assert.ok(!html.includes('id="planEditor"') && !html.includes('planCanvas') && !html.includes('openPlanEditor'), 'Editor kanvas lama harus tetap tidak tersedia.');
assert.ok(html.includes("show('denah3d-baru')"), 'Tombol utama harus membuka editor 2D/3D baru.');

// Existing project account data and backup tools remain available; no records are cleared here.
assert.ok(html.includes('/rest/v1/projek?select=id'), 'Penyimpanan proyek akun harus tetap tersedia.');
assert.ok(html.includes('data-export-project=') && html.includes('projectImportFile'), 'Cadangan proyek harus dapat diekspor dan diimpor.');
assert.ok(html.includes('data-duplicate=') && html.includes('data-rename='), 'Pengelolaan proyek harus tetap tersedia.');
assert.ok(html.includes('data:data'), 'Data proyek yang sudah tersimpan harus tetap dipertahankan saat dibaca.');

// Every local script referenced by the app must exist in the repository.
const localScripts = Array.from(html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/gi))
  .map(match => match[1])
  .filter(src => src.startsWith('./'));
for (const src of localScripts) {
  const path = src.split('?')[0].replace(/^\.\//, '');
  assert.ok(fs.existsSync(path), 'File script lokal tidak ditemukan: ' + path);
}

// Inline JavaScript must remain syntactically valid.
const inlineScripts = Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
let checked = 0;
for (const match of inlineScripts) {
  if (/\bsrc\s*=/.test(match[1])) continue;
  const code = match[2].trim();
  if (!code) continue;
  new vm.Script(code, { filename: 'index.html:inline-' + (++checked) });
}
assert.ok(checked > 0, 'Harus ada skrip inline yang diperiksa.');

// All main navigation and shortcut targets must resolve to real sections.
const sectionIds = new Set(
  Array.from(html.matchAll(/<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi), match => match[1])
);
const navButtons = Array.from(html.matchAll(/<button\b([^>]*\bdata-t=["']([^"']+)["'][^>]*)>([\s\S]*?)<\/button>/gi));
assert.ok(navButtons.length >= 3, 'Navigasi utama harus menyediakan tab inti.');
for (const match of navButtons) {
  assert.ok(sectionIds.has(match[2]), 'Tujuan navigasi tidak memiliki section: ' + match[2]);
  assert.ok(match[3].replace(/<[^>]*>/g, '').trim(), 'Tombol navigasi harus memiliki nama yang terlihat.');
}
const goControls = Array.from(html.matchAll(/<[^>]+\bdata-go=["']([^"']+)["'][^>]*>/gi), match => match[1]);
for (const target of goControls) assert.ok(sectionIds.has(target), 'Tujuan pintasan data-go tidak ditemukan: ' + target);

// Every button must have a visible or explicit accessible name.
const allButtons = Array.from(html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi));
for (const match of allButtons) {
  const visibleName = match[2].replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const hasAccessibleName = visibleName || /\baria-label=["'][^"']+["']|\btitle=["'][^"']+["']/i.test(match[1]);
  assert.ok(hasAccessibleName, 'Tombol tanpa nama aksesibel: ' + match[0].slice(0, 180));
}

console.log('PASS: editor OpenPlan3D tunggal, data proyek dan backup, navigasi, nama aksesibel tombol, file skrip lokal, dan sintaks skrip inline.');
