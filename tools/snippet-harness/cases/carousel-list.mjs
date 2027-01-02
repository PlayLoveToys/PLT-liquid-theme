// DS Carousel with `list: true`: the track is a <ul role="list">, so <li> slides
// have a list parent (axe/Lighthouse `listitem`, featured collection and blog).
export default async ({engine}) => {
  const slides = [1, 2, 3]
    .map((n) => `<li id="Slide-fixture-${n}" class="min-w-0 shrink-0 w-4/5 md:w-2/5 lg:w-auto"><p>Product ${n}</p></li>`)
    .join('');

  const html = await engine.parseAndRender(
    `{% render 'ds-carousel', slides: slides, interval_ms: 0, class: 'plt-carousel--grid-lg', columns: 3, list: true, list_label: 'Slider' %}`,
    {slides},
  );

  const track = html.match(/<(\w+)[^>]*data-plt-carousel-track[^>]*>/);
  if (!track || track[1] !== 'ul' || !/role="list"/.test(track[0]) || !/aria-label="Slider"/.test(track[0])) {
    throw new Error(`carousel-list: track must be <ul role="list" aria-label>, got ${track && track[0]}`);
  }

  return `<section class="case">
    <h3>DS Carousel with list: true (ul track, li slides)</h3>
    ${html}
  </section>`;
};
