(() => {
  const publisherId = '';

  if (!publisherId) return;
  if (!/^ca-pub-\d{16}$/.test(publisherId)) {
    throw new Error('Google AdSense publisher ID must look like ca-pub-1234567890123456.');
  }

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`;
  document.head.appendChild(script);
})();
