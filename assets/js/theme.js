// Set the saved theme before paint; the site stays usable if storage is blocked.
(() => {
  try {
    const theme = localStorage.getItem('marqicci-theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = theme === 'dark' || (theme !== 'light' && systemDark) ? 'dark' : 'light';
  } catch { /* Private browsing can block storage. */ }
})();
