// C63: the snippet is fully on the DS Faq anatomy — plt-faq wrapper, DS headline, plt-prose answers inside
// d-collapse-content, JSON-LD FAQPage and the collection-faq-* checkbox ids unchanged.
import assert from 'node:assert/strict';

const faqs = {
  title: [{language: 'en-US', value: 'Frequently asked questions'}],
  items: [
    {
      question: [{language: 'en-US', value: 'What is harness testing?'}],
      answer: [{language: 'en-US', value: 'Fixture render without Shopify runtime.'}],
    },
    {
      question: [{language: 'en-US', value: 'Is JSON-LD preserved?'}],
      answer: [{language: 'en-US', value: 'Yes — FAQPage block unchanged.'}],
    },
  ],
};

export default async ({engine}) => {
  const html = await engine.parseAndRender(
    `{% render '_collection-seo-faqs', faqs: faqs, locale: 'en-US' %}`,
    {faqs},
  );
  assert.doesNotMatch(html, /class="[^"]*\brte\b/, 'no rte class (C63)');
  assert.match(html, /<h2 class="theme-headline-lg m-0">/, 'DS headline on the FAQ title (C63)');
  assert.match(html, /<div class="plt-faq mt-4">/, 'plt-faq wrapper without rte (C63)');
  assert.equal((html.match(/<div class="d-collapse d-collapse-arrow /g) || []).length, 2, 'one d-collapse per item');
  assert.equal((html.match(/<div class="d-collapse-content">\s*<div class="plt-prose">/g) || []).length, 2, 'answers in plt-prose (C63)');
  assert.match(html, /id="collection-faq-1"/, 'checkbox ids kept');
  assert.match(html, /<script type="application\/ld\+json">[\s\S]*?"@type": "FAQPage"[\s\S]*?<\/script>/, 'JSON-LD FAQPage intact');
  return `<section class="case"><h3>_collection-seo-faqs (plt-faq + d-collapse)</h3>${html}</section>`;
};