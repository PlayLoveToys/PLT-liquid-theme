(function () {
  'use strict';

  function initWagtailRootIndex(root) {
    var searchInput = root.querySelector('input[type="search"]');
    if (!searchInput || root.dataset.indexInitialized) return;
    root.dataset.indexInitialized = 'true';

    var minChars = parseInt(root.dataset.minChars || '0', 10);
    var noResultsEl = root.querySelector('[data-wagtail-no-results]');
    var countEl = root.querySelector('[data-wagtail-index-count]');
    var listRoot = root.querySelector('[data-wagtail-index-list]');
    if (!listRoot) return;

    var items = listRoot.querySelectorAll('[data-item-title]');
    var sections = listRoot.querySelectorAll('[data-wagtail-section]');
    var totalCount = items.length;
    var noResultsMessage = root.dataset.noResults || '';

    function normalize(value) {
      return (value || '').toLowerCase().trim();
    }

    function updateCount(visible) {
      if (!countEl) return;
      var template = countEl.dataset.countLabel || '';
      if (template.indexOf('__COUNT__') !== -1) {
        countEl.textContent = template.replace('__COUNT__', String(visible));
      }
    }

    function filterItems() {
      var query = normalize(searchInput.value);
      var shouldFilter = query.length >= minChars;
      var visibleCount = 0;
      var anyVisible = false;

      items.forEach(function (item) {
        var title = normalize(item.dataset.itemTitle);
        var matches = !shouldFilter || title.indexOf(query) !== -1;
        item.hidden = !matches;
        if (matches) {
          visibleCount += 1;
          anyVisible = true;
        }
      });

      sections.forEach(function (section) {
        var sectionItems = section.querySelectorAll('[data-item-title]');
        var sectionVisible = false;
        sectionItems.forEach(function (item) {
          if (!item.hidden) sectionVisible = true;
        });
        section.hidden = shouldFilter && !sectionVisible;
      });

      if (noResultsEl) {
        noResultsEl.hidden = !shouldFilter || anyVisible;
        if (!noResultsEl.hidden && noResultsMessage) {
          noResultsEl.textContent = noResultsMessage;
        }
      }

      updateCount(shouldFilter ? visibleCount : totalCount);
    }

    searchInput.addEventListener('input', filterItems);
    updateCount(totalCount);
  }

  function initAll() {
    document.querySelectorAll('[data-wagtail-index]').forEach(initWagtailRootIndex);
  }

  document.addEventListener('shopify:section:load', function (event) {
    event.target.querySelectorAll('[data-wagtail-index]').forEach(initWagtailRootIndex);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
