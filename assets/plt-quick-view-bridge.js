/**
 * Quick View bridge (WP-05, cycle C32): fills the body of a DS <plt-quick-view> rendered by
 * card-product-quick-add with the product page's <product-info>, the way Dawn's quick-add-modal did.
 *
 * <plt-quick-view> (DS web component) owns the dialog: showModal(), focus, Escape, backdrop, scroll
 * lock and focus return. The DS never fetches; the theme does it here, on `plt:quick-view-open`:
 * - fetch `data-product-url` and take its `product-info`;
 * - Dawn preprocessing: section ids prefixed with `quickadd-` (and `data-original-section` kept, so
 *   product-info.js renders variants with the real section), `data-update-url="false"`, no pickup
 *   availability, media modal or nested modal dialogs, no `quick-add-hidden` blocks (description,
 *   disclosures, complementary products), legacy gallery list without list semantics;
 * - the product title is a link to the product page instead of the page's h1 (Dawn showed the
 *   `product__title` link and hid the h1 with quick-add.css);
 * - on `plt:quick-view-close` the body goes back to its loading state, so the next open is fresh.
 * product-form.js closes the quick view after a successful add and then opens the cart drawer.
 * If the product page cannot be loaded, the trigger's own destination (the product page) is opened.
 */
(() => {
  if (window.PltQuickViewBridge) return;

  const BODY = '[data-plt-quick-view-body]';
  const REMOVE = 'pickup-availability, product-modal, modal-dialog, .quick-add-hidden';

  const bodyOf = (quickView) => quickView?.querySelector?.(BODY) || null;

  function preventDuplicatedIds(productElement) {
    const sectionId = productElement.dataset.section;
    if (!sectionId || productElement.dataset.originalSection) return;
    const newId = `quickadd-${sectionId}`;
    productElement.innerHTML = productElement.innerHTML.replaceAll(sectionId, newId);
    Array.from(productElement.attributes).forEach((attribute) => {
      if (attribute.value.includes(sectionId)) {
        productElement.setAttribute(attribute.name, attribute.value.replaceAll(sectionId, newId));
      }
    });
    productElement.dataset.originalSection = sectionId;
  }

  function linkTitle(node) {
    node.querySelectorAll('.product__title').forEach((title) => {
      const h1 = title.querySelector(':scope > h1');
      const link = title.querySelector(':scope > a[href]');
      if (!h1 || !link) return;
      const heading = link.querySelector('h2') || document.createElement('h2');
      const anchor = document.createElement('a');
      anchor.href = link.getAttribute('href');
      anchor.className = 'd-link d-link-hover';
      anchor.textContent = (heading.textContent || h1.textContent).trim();
      if (!heading.className) heading.className = h1.className;
      heading.replaceChildren(anchor);
      h1.replaceWith(heading);
      link.remove();
    });
  }

  function removeGalleryListSemantic(node) {
    const galleryList = node.querySelector('[id^="Slider-Gallery"]');
    if (!galleryList) return;
    galleryList.setAttribute('role', 'presentation');
    galleryList.querySelectorAll('[id^="Slide-"]').forEach((li) => li.setAttribute('role', 'presentation'));
  }

  /** Runs on the fetched product-info and, through product-info.js, on every variant re-render. */
  function preprocess(node) {
    if (!node?.querySelectorAll) return;
    if (node.matches?.('product-info')) {
      preventDuplicatedIds(node);
      node.setAttribute('data-update-url', 'false');
    }
    node.querySelectorAll(REMOVE).forEach((element) => element.remove());
    removeGalleryListSemantic(node);
    linkTitle(node);
  }

  const initial = new WeakMap();

  async function load(quickView) {
    const body = bodyOf(quickView);
    if (!body || body.dataset.loaded === 'true' || body.dataset.loading === 'true') return;
    if (!initial.has(body)) initial.set(body, { html: body.innerHTML, className: body.className });
    const url = body.dataset.productUrl;
    body.dataset.loading = 'true';
    body.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Quick view: ${response.status}`);
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const productElement = html.querySelector('product-info');
      if (!productElement) throw new Error('Quick view: no product-info');
      preprocess(productElement);
      if (!quickView.open) return;
      body.className = '';
      if (window.HTMLUpdateUtility) HTMLUpdateUtility.setInnerHTML(body, productElement.outerHTML);
      else body.innerHTML = productElement.outerHTML;
      body.dataset.loaded = 'true';
      body.setAttribute('aria-busy', 'false');
      window.Shopify?.PaymentButton?.init?.();
      window.ProductModel?.loadShopifyXR?.();
    } catch (error) {
      console.error(error);
      if (quickView.open && url) window.location.href = url;
    } finally {
      delete body.dataset.loading;
    }
  }

  function reset(quickView) {
    const body = bodyOf(quickView);
    if (!body || !initial.has(body)) return;
    const { html, className } = initial.get(body);
    body.innerHTML = html;
    body.className = className;
    body.setAttribute('aria-busy', 'true');
    delete body.dataset.loaded;
  }

  document.addEventListener('plt:quick-view-open', (event) => {
    if (!bodyOf(event.target)) return;
    void load(event.target);
  });

  document.addEventListener('plt:quick-view-close', (event) => {
    const quickView = event.target;
    if (!bodyOf(quickView)) return;
    const trigger = quickView.querySelector('[data-quick-view-open]');
    window.PltCartDrawerHost?.setActiveElement?.(trigger);
    reset(quickView);
  });

  // Variant re-renders inside the quick view go through the same preprocessing (Dawn did it in
  // QuickAddModal on `product-info:loaded`).
  document.addEventListener('product-info:loaded', (event) => {
    const productInfo = event.target;
    if (!productInfo?.closest?.(`plt-quick-view ${BODY}`)) return;
    productInfo.addPreProcessCallback?.(preprocess);
  });

  window.PltQuickViewBridge = { preprocess };
})();
