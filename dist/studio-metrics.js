(() => {
  if (location.origin !== 'https://neugeumma-studio.slopedhyacinth8.chatgpt.site') return;
  const endpoint = 'https://niemi-share-store.slopedhyacinth8.chatgpt.site/studio-metrics';
  const storageKey = 'niemi-metrics-daily';
  let daily;
  let visitSent = false;

  function record(event) {
    try {
      const day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
      if (daily?.day !== day) {
        let saved;
        try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
        daily = saved?.day === day && /^[a-f0-9-]{36}$/.test(saved.id)
          ? saved : { day, id: crypto.randomUUID() };
        try { localStorage.setItem(storageKey, JSON.stringify(daily)); } catch {}
        visitSent = false;
      }
      if (event === 'visit' && visitSent) return;
      if (event === 'visit') visitSent = true;
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: event + ' ' + daily.id,
        keepalive: true,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      }).then(response => {
        if (event === 'visit' && !response.ok) visitSent = false;
      }).catch(() => {
        if (event === 'visit') visitSent = false;
      });
    } catch {}
  }

  function recordVisibleVisit() {
    if (document.visibilityState === 'visible' && !document.prerendering) record('visit');
  }

  window.niemiMetrics = record;
  document.addEventListener('visibilitychange', recordVisibleVisit);
  document.addEventListener('prerenderingchange', recordVisibleVisit);
  window.addEventListener('pageshow', recordVisibleVisit);
  setInterval(recordVisibleVisit, 60000);
  recordVisibleVisit();
})();
