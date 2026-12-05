(() => {
  const renderCountryFlags = (root = document) => {
    root.querySelectorAll('[data-country-flag]').forEach((flag) => {
      const code = flag.dataset.countryFlag?.trim().toUpperCase();
      if (!code || !/^[A-Z]{2}$/.test(code)) return;

      const regionalIndicatorOffset = 0x1f1e6 - 65;
      flag.textContent = String.fromCodePoint(
        ...Array.from(code, (letter) => letter.charCodeAt(0) + regionalIndicatorOffset)
      );
    });
  };

  renderCountryFlags();
  document.addEventListener('shopify:section:load', (event) => renderCountryFlags(event.target));
})();
