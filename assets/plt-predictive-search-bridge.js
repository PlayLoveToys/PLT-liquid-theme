/**
 * Theme bridge for <plt-predictive-search> (WP-04, C21).
 *
 * The element never fetches. Inside a `[data-plt-predictive-search-bridge]` wrapper this bridge answers
 * `plt:predictive-search-query` with the Section Rendering API:
 *   GET {data-search-url}?q=<query>&section_id={data-section-id}
 * The section (sections/plt-predictive-search-results.liquid) prints the PredictiveSearch results contract
 * as JSON plus the live-region labels for that response. The bridge sets `loading`, then `results` and
 * `labels`, and clears `loading`. Responses are cached per query; a newer query aborts the older fetch.
 *
 * `[data-search-prefix]` adds the hidden `options[prefix]` field to the element's form on submit, as the
 * Dawn header form did (the DS form has no slot for extra fields).
 */
(() => {
  const WRAPPER = '[data-plt-predictive-search-bridge]';
  const PREFIX_WRAPPER = '[data-search-prefix]';
  const cache = new Map();
  const state = new WeakMap();

  function parseSection(text) {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const script = doc.querySelector('script[data-plt-predictive-search-results]');
    if (!script) return { results: { groups: [] }, labels: {} };
    return JSON.parse(script.textContent);
  }

  async function fetchResults(wrapper, query, signal) {
    const url = wrapper.dataset.searchUrl || '/search/suggest';
    const section = wrapper.dataset.sectionId || 'plt-predictive-search-results';
    const key = `${url}|${section}|${query.toLowerCase()}`;
    if (cache.has(key)) return cache.get(key);
    const response = await fetch(`${url}?q=${encodeURIComponent(query)}&section_id=${encodeURIComponent(section)}`, {
      signal,
    });
    if (!response.ok) throw new Error(`predictive search ${response.status}`);
    const data = parseSection(await response.text());
    cache.set(key, data);
    return data;
  }

  async function onQuery(event) {
    const element = event.target;
    if (!(element instanceof HTMLElement) || element.localName !== 'plt-predictive-search') return;
    const wrapper = element.closest(WRAPPER);
    if (!wrapper) return;
    const query = String(event.detail?.query ?? '').trim();
    if (!query) return;

    const previous = state.get(element);
    previous?.controller.abort();
    const current = { query, controller: new AbortController() };
    state.set(element, current);

    element.loading = true;
    try {
      const data = await fetchResults(wrapper, query, current.controller.signal);
      if (state.get(element) !== current) return;
      element.labels = { ...(element.labels || {}), ...(data.labels || {}) };
      element.results = data.results || { groups: [] };
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (state.get(element) === current) element.results = null;
      console.error(error);
    } finally {
      if (state.get(element) === current) element.loading = false;
    }
  }

  function onSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const wrapper = form.closest(PREFIX_WRAPPER);
    if (!wrapper || !form.closest('plt-predictive-search')) return;
    if (form.querySelector('input[name="options[prefix]"]')) return;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'options[prefix]';
    input.value = wrapper.dataset.searchPrefix;
    form.append(input);
  }

  document.addEventListener('plt:predictive-search-query', onQuery);
  document.addEventListener('submit', onSubmit, true);
})();
