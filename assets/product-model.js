if (!customElements.get('product-model')) {
  customElements.define(
    'product-model',
    class ProductModel extends DeferredMedia {
      constructor() {
        super();
      }

      loadContent() {
        super.loadContent();
        this.adoptGalleryPresentation();

        Shopify.loadFeatures([
          {
            name: 'model-viewer-ui',
            version: '1.0',
            onLoad: this.setupModelViewerUI.bind(this),
          },
        ]);
      }

      // DS product gallery (snippets/product-gallery.liquid): the poster image and its button sit
      // next to the viewer instead of behind Dawn's deferred-media CSS, so drop them once the
      // viewer is in and let it fill the gallery frame.
      adoptGalleryPresentation() {
        if (!this.closest('plt-product-gallery') || !this.hasAttribute('loaded')) return;
        this.querySelectorAll('[data-plt-model-poster]').forEach((poster) => poster.remove());
        this.querySelector('model-viewer')?.classList.add('block', 'w-full', 'h-full');
      }

      setupModelViewerUI(errors) {
        if (errors) return;

        this.modelViewerUI = new Shopify.ModelViewerUI(this.querySelector('model-viewer'));
      }
    }
  );
}

window.ProductModel = {
  loadShopifyXR() {
    Shopify.loadFeatures([
      {
        name: 'shopify-xr',
        version: '1.0',
        onLoad: this.setupShopifyXR.bind(this),
      },
    ]);
  },

  setupShopifyXR(errors) {
    if (errors) return;

    if (!window.ShopifyXR) {
      document.addEventListener('shopify_xr_initialized', () => this.setupShopifyXR());
      return;
    }

    document.querySelectorAll('[id^="ProductJSON-"]').forEach((modelJSON) => {
      window.ShopifyXR.addModels(JSON.parse(modelJSON.textContent));
      modelJSON.remove();
    });
    window.ShopifyXR.setupXRElements();
  },
};

// DS product gallery: the "View in your space" wrapper stays hidden until Shopify XR removes
// data-shopify-xr-hidden from its button (devices with AR support).
window.ProductModel.syncXRButtons = (root = document) => {
  root.querySelectorAll('[data-plt-xr]').forEach((wrapper) => {
    const button = wrapper.querySelector('[data-shopify-xr]');
    if (!button) return;
    const sync = () => {
      wrapper.hidden = button.hasAttribute('data-shopify-xr-hidden');
    };
    sync();
    if (wrapper.dataset.pltXrObserved) return;
    wrapper.dataset.pltXrObserved = 'true';
    new MutationObserver(sync).observe(button, { attributes: true, attributeFilter: ['data-shopify-xr-hidden'] });
  });
};

window.addEventListener('DOMContentLoaded', () => {
  if (window.ProductModel) {
    window.ProductModel.syncXRButtons();
    window.ProductModel.loadShopifyXR();
  }
});
