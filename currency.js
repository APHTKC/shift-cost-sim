(() => {
  const picker = $('displayCurrency');
  const note = $('exchangeRateStatus');
  const reportNote = $('reportCurrency');
  const quoteLink = $('exchangeQuote');
  let request = 0;

  function paintCurrency(currency, quote) {
    displayCurrency = currency;
    displayRate = quote?.rate ?? 1;
    if (activeMode === 'scenario') {
      if (scLatest) scShow(scLatest);
    } else {
      renderResults();
    }
  }

  picker.addEventListener('change', async () => {
    const revision = ++request;
    const currency = picker.value;
    quoteLink.hidden = currency === 'TWD';
    if (currency === 'TWD') {
      paintCurrency(currency);
      note.textContent = '';
      reportNote.textContent = '金額以新台幣計';
      return;
    }
    quoteLink.href = 'https://frankfurter.dev/';
    note.textContent = '正在取得 Frankfurter 參考匯率…';
    try {
      const url = 'https://raw.githubusercontent.com/APHTKC/shift-cost-sim/exchange-rates/exchange-rates.json';
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const quote = data.quotes?.[currency];
      const timestamp = Date.parse(quote?.quotedAt);
      if (data.base !== 'TWD' || data.source !== 'Frankfurter' ||
          !Number.isFinite(quote?.rate) || quote.rate <= 0 || !Number.isFinite(timestamp) ||
          timestamp > Date.now() + 300000 || timestamp < Date.now() - 7 * 86400000) {
        throw new Error('Invalid quote');
      }
      if (revision !== request) return;
      paintCurrency(currency, quote);
      const rateDate = quote.date ?? new Date(timestamp).toISOString().slice(0, 10);
      const message = '1 TWD = ' + quote.rate + ' ' + currency + '｜Frankfurter 參考匯率日期 ' + rateDate;
      note.textContent = message;
      reportNote.textContent = message;
    } catch {
      if (revision !== request) return;
      picker.value = 'TWD';
      paintCurrency('TWD');
      note.textContent = '目前無法取得匯率，金額以新台幣顯示。';
      reportNote.textContent = '金額以新台幣計';
    }
  });
})();
