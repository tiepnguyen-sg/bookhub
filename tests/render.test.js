import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { books } from '../src/data.js';

test('React pages render from the preserved catalog and layout', async () => {
  for (const book of books) assert.ok(book.filters.includes(book.category), `${book.title} must appear in its own category`);
  globalThis.localStorage = { getItem: () => null };
  globalThis.location = { hash: '#/' };
  const vite = await createServer({ optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
    const pages = [
      ['#/', 'Find the right book for your mood and budget'],
      ['#/search?q=Hobbit', 'Results for'],
      ['#/categories', 'Browse by category'],
      ['#/book/hobbit', 'The Hobbit'],
      ['#/cart', 'Your next chapter, ready.'],
      ['#/confirmed', 'View order history'],
      ['#/about', 'Books with a second story'],
      ['#/login', 'Welcome back']
    ];
    for (const [hash, heading] of pages) {
      globalThis.location.hash = hash;
      const html = renderToString(React.createElement(App));
      assert.ok(html.includes(heading), `${hash} should render ${heading}`);
      assert.ok(html.includes('BookHub'), `${hash} should keep the shared header`);
    }
    globalThis.location.hash = '#/search';
    const listing = renderToString(React.createElement(App));
    for (const category of ['Nonfiction', 'Technology', 'Science fiction']) {
      assert.ok(listing.includes(category), `Books listing should offer ${category}`);
    }
    assert.ok(listing.includes('#/categories'), 'Categories should have its own navigation route');
    assert.ok(listing.includes('Search by title, author, or category'), 'Search hint should match supported fields');
    assert.ok(!listing.includes('ISBN'), 'Search should not claim ISBN support');
    globalThis.location.hash = '#/register';
    const registration = renderToString(React.createElement(App));
    assert.ok(registration.includes('Confirm password'), 'Registration should ask for password confirmation');
    globalThis.location.hash = '#/login';
    const login = renderToString(React.createElement(App));
    assert.ok(!login.includes('Confirm password'), 'Login should only ask for the existing password');
  } finally {
    await vite.close();
    delete globalThis.localStorage;
    delete globalThis.location;
  }
});
