// Applies the saved theme before first paint to avoid a flash.
try {
  var p = JSON.parse(localStorage.getItem('scores.prefs.v1') || '{}').theme || 'dark';
  var d = p === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p;
  document.documentElement.dataset.theme = d;
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', d === 'dark' ? '#0d0d0f' : '#f2f2f6');
} catch (e) {}
