// The static site downloads binary assets in parallel instead of parsing a
// multi-megabyte base64 payload. The game's bootstrap reads the FILES binding.
const FILES = Object.create(null);
(async () => {
  const urls = __ASSET_URLS__;
  const game = __GAME_URL__;
  const status = document.getElementById('loadingStatus');
  const items = Object.entries(urls);
  let complete = 0;
  const showProgress = () => {
    status.textContent = `LOADING TOKYO  •  ${complete} / ${items.length}`;
  };
  try {
    showProgress();
    await Promise.all(
      items.map(async ([key, url]) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${key}: HTTP ${response.status}`);
        FILES[key] = new Uint8Array(await response.arrayBuffer());
        complete++;
        showProgress();
      }),
    );
    status.textContent = 'STARTING ENGINE';
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = () => reject(new Error('Game script unavailable'));
      script.src = game;
      document.body.append(script);
    });
  } catch (error) {
    console.error(error);
    status.textContent = 'DOWNLOAD INTERRUPTED · ';
    const retry = document.createElement('button');
    retry.textContent = 'RETRY';
    retry.style.color = 'var(--accent)';
    retry.onclick = () => location.reload();
    status.append(retry);
  }
})();
