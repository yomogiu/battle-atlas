const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const attr = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
function download(filename, text, type) {
  const src = URL.createObjectURL(new Blob([text], { type })),
    a = document.createElement('a');
  a.href = src;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(src), 5000);
}

export { $, $$, attr, download };
