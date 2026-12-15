import React, { useEffect, useMemo, useRef, useState } from 'react';
import { books, byId, money } from './data.js';
import { Icon } from './icons.jsx';

const emptyFilters = () => ({ categories: [], minPrice: 0, maxPrice: 50, sort: 'featured' });
const categories = [...new Set(books.flatMap(book => book.filters || [book.category]))].sort();

function stored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function currentRoute() {
  const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
  return { path, params: new URLSearchParams(query) };
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function Cover({ book, compact = false }) {
  return <div className={`book-cover cover-${book.color}${compact ? ' compact-cover' : ''}`} role="img" aria-label={`Illustrated cover for ${book.title}`}>
    <span className="cover-author">{book.author}</span><span className="cover-title">{book.title}</span>
    <span className={`cover-art art-${book.art}`} /><span className="cover-imprint">BOOKHUB · READING EDITION</span>
  </div>;
}

function Card({ book, variant = 'listing' }) {
  return <article className="book-card">
    <a className="cover-link" href={`#/book/${book.id}`}><Cover book={book} /></a>
    <div className="book-card-body"><span className="mood-pill">{book.tag}</span>
      <a className="book-title-link" href={`#/book/${book.id}`}><h3>{book.title}</h3></a>
      <p className="author">{book.author}</p>
      {variant === 'listing' && <p className="card-rating" aria-label={`Rated ${book.rating || 4.8} out of 5`}>★★★★★ <span>{book.rating || '4.8'}</span></p>}
      <div className="card-bottom"><strong>{money(book.price)}</strong>{variant === 'featured' && <a href={`#/book/${book.id}`} aria-label={`View ${book.title}`}><Icon name="arrow" /></a>}</div>
      {variant === 'listing' && <a className="button secondary card-view" href={`#/book/${book.id}`}>View detail</a>}
    </div>
  </article>;
}

function Header({ cartCount, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const close = () => setMenuOpen(false);
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, []);
  return <header className="site-header"><div className="container header-inner">
    <button className="icon-button menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}><Icon name={menuOpen ? 'close' : 'menu'} /></button>
    <a className="brand" href="#/" aria-label="BookHub home"><span className="brand-mark"><Icon name="book" /></span>BookHub</a>
    <nav className="desktop-nav" aria-label="Main navigation"><a href="#/">Home</a><a href="#/search">Books</a><a href="#/categories">Categories</a><a href="#/about">About</a></nav>
    <div className="header-actions">
      <a className="icon-button mobile-search" href="#/search" aria-label="Search books"><Icon name="search" /></a>
      <a className="account-link" href={user ? '#/orders' : '#/login'} aria-label={user ? 'My orders' : 'Log in'}><Icon name="user" /><span className="account-text">{user ? 'My orders' : 'Log in'}</span></a>
      <a className="cart-link" href="#/cart" aria-label={`Cart, ${cartCount} items`}><Icon name="bag" /><span className="cart-word">Cart</span><span className="cart-count">{cartCount}</span></a>
    </div>
  </div>
  {menuOpen && <nav className="mobile-nav" aria-label="Mobile navigation"><a href="#/">Home</a><a href="#/search">Books</a><a href="#/categories">Categories</a><a href="#/about">About BookHub</a><a href="#/cart">Cart ({cartCount})</a>{user ? <><a href="#/orders">My orders</a><button className="mobile-logout" onClick={onLogout}>Log out</button></> : <a href="#/login">Log in / Sign up</a>}</nav>}
  </header>;
}

function Footer() {
  return <footer className="footer"><div className="container footer-grid">
    <div><div className="footer-brand">BookHub</div><p>Good books. Fair prices. A little room to get lost.</p></div>
    <nav className="footer-links" aria-label="Footer navigation"><a href="#/search">Books</a><a href="#/categories">Categories</a><a href="#/about">About</a><a href="#/info/contact">Contact</a><a href="#/info/shipping">Shipping &amp; returns</a><a href="#/info/privacy">Privacy</a></nav>
  </div><div className="container copyright">© 2026 BookHub. A new chapter starts here.</div></footer>;
}

function SearchForm({ query = '', variant = '', onSearch }) {
  const [value, setValue] = useState(query);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const wrap = useRef(null);
  useEffect(() => setValue(query), [query]);
  useEffect(() => {
    const closeOutside = event => { if (!wrap.current?.contains(event.target)) setShowSuggestions(false); };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);
  const term = value.trim().toLowerCase();
  const suggestions = term ? books.filter(book => `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(term)).slice(0, 5) : [];
  return <div className="search-wrap" ref={wrap}>
    <form className={`search-form ${variant}`} role="search" onSubmit={event => { event.preventDefault(); setShowSuggestions(false); onSearch(value.trim()); }}>
      <span className="search-symbol"><Icon name="search" /></span>
      <input value={value} onChange={event => { setValue(event.target.value); setShowSuggestions(true); }} onFocus={() => setShowSuggestions(true)} onKeyDown={event => { if (event.key === 'Escape') setShowSuggestions(false); }} type="search" placeholder="Search by title, author, or category" aria-label="Search by title, author, or category" aria-expanded={showSuggestions && !!term} />
      <button type="submit" className="button primary search-submit">Search books</button>
    </form>
    {showSuggestions && term && <div className="search-suggestions" aria-label="Matching books">
      {suggestions.length ? suggestions.map(book => <a key={book.id} href={`#/book/${book.id}`}><strong>{book.title}</strong><span>{book.author}</span></a>) : <p>No matching books. Press Enter to see all results.</p>}
    </div>}
  </div>;
}

function Home({ onSearch }) {
  return <main id="main"><section className="container home-search"><SearchForm onSearch={onSearch} /></section>
    <section className="container hero"><div className="hero-copy"><p className="eyebrow">Your next chapter starts here</p>
      <h1>Find the right book for your mood and budget</h1>
      <p className="lede">Discover handpicked, pre-loved books at fair prices. Clear condition grades help you choose each copy with confidence.</p>
      <a className="button primary" href="#/search"><Icon name="arrow" />Explore the books</a>
      <p className="hero-note">Stories for every shelf. Paperbacks from $14.99.</p>
    </div><figure className="hero-image"><picture><source media="(max-width: 600px)" srcSet="/assets/hero-figma-mobile.png" /><img src="/assets/hero-figma-desktop.png" alt="Open books and coffee on a sunlit table. Make a little time for a good book." /></picture></figure></section>
    <section className="container featured"><div className="section-heading"><div><h2>Worth a spot on your shelf</h2><p>Four favorites. Pick the mood, then turn the page.</p></div><a href="#/search">Browse all books <Icon name="arrow" /></a></div>
      <div className="book-grid">{['hobbit', 'atomic', 'clean', 'dune'].map(id => <Card key={id} book={byId(id)} variant="featured" />)}</div>
    </section>
  </main>;
}

function CategoriesPage({ onSelect }) {
  return <main id="main" className="container categories-page"><p className="breadcrumb"><a href="#/">Home</a> / Categories</p>
    <h1>Browse by category</h1><p className="categories-intro">Choose a shelf and find a book for your next read.</p>
    <div className="category-grid">{categories.map(category => {
      const count = books.filter(book => book.filters?.includes(category)).length;
      return <a className="category-card" href="#/search" key={category} onClick={event => { event.preventDefault(); onSelect(category); }}>
        <h2>{category}</h2><p>{count} {count === 1 ? 'book' : 'books'}</p><span aria-hidden="true">Browse books →</span>
      </a>;
    })}</div>
  </main>;
}

function FilterControls({ filters, setFilters, onApply }) {
  function setPrice(key, value) {
    const number = Math.min(50, Math.max(0, Number(value) || 0));
    setFilters(previous => ({ ...previous, [key]: key === 'minPrice' ? Math.min(number, previous.maxPrice) : Math.max(number, previous.minPrice) }));
  }
  return <><div className="filter-group"><h3>Category</h3>
    <label className="check-row"><input type="checkbox" checked={!filters.categories.length} onChange={() => setFilters(previous => ({ ...previous, categories: [] }))} /><span>All books</span></label>
    {categories.map(category => <label className="check-row" key={category}>
      <input type="checkbox" checked={filters.categories.includes(category)} onChange={event => setFilters(previous => ({ ...previous, categories: event.target.checked ? [...previous.categories, category] : previous.categories.filter(item => item !== category) }))} />
      <span>{category}</span></label>)}
  </div>
  <div className="filter-group"><h3>Price range</h3><div className="price-inputs">
    <label><span>Minimum price</span><input type="number" min="0" max="50" value={filters.minPrice} onChange={event => setPrice('minPrice', event.target.value)} /></label>
    <label><span>Maximum price</span><input type="number" min="0" max="50" value={filters.maxPrice} onChange={event => setPrice('maxPrice', event.target.value)} /></label>
  </div><div className="range-inputs"><input type="range" min="0" max="50" value={filters.minPrice} onChange={event => setPrice('minPrice', event.target.value)} aria-label="Minimum price" /><input type="range" min="0" max="50" value={filters.maxPrice} onChange={event => setPrice('maxPrice', event.target.value)} aria-label="Maximum price" /></div><p className="filter-hint">Find a read within your budget.</p></div>
  <button className="button primary full-width apply-filters" onClick={onApply}>Apply filters</button>
  <button className="text-button reset-button" onClick={() => setFilters(emptyFilters())}>Clear all filters</button></>;
}

function SearchPage({ query, onSearch, filters, setFilters }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    if (!filtersOpen) return;
    const onKeyDown = event => { if (event.key === 'Escape') setFiltersOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtersOpen]);
  const result = useMemo(() => {
    const list = books.filter(book => {
      const match = !query || `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(query.toLowerCase());
      const categoryMatch = !filters.categories.length || filters.categories.some(category => book.filters?.includes(category));
      const priceMatch = book.price >= filters.minPrice && book.price <= filters.maxPrice;
      return match && categoryMatch && priceMatch;
    });
    if (filters.sort === 'low') list.sort((a, b) => a.price - b.price);
    if (filters.sort === 'high') list.sort((a, b) => b.price - a.price);
    if (filters.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [query, filters]);
  const priceActive = filters.minPrice > 0 || filters.maxPrice < 50;
  const activeCount = filters.categories.length + (priceActive ? 1 : 0);
  return <><main id="main" className="container listing-page"><p className="breadcrumb"><a href="#/">Home</a> / Books{query && ' / Search results'}</p>
    <SearchForm query={query} variant="listing-search" onSearch={onSearch} />
    <p className="eyebrow">A little magic for your shelf</p><h1>{query ? `Results for “${query}”` : 'Explore the books'}</h1>
    <p className="listing-count">{result.length} {result.length === 1 ? 'book' : 'books'} found. Your next adventure awaits.</p>
    <div className="listing-layout"><aside className="filter-sidebar"><h2>Refine your search</h2><FilterControls filters={filters} setFilters={setFilters} onApply={() => document.querySelector('.results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} /></aside>
      <div className="results"><div className="results-tools"><button className="button secondary filter-trigger" onClick={() => setFiltersOpen(true)}><Icon name="sliders" /> Filters{activeCount ? ` · ${activeCount}` : ''}</button>
        <div className="active-filters">{filters.categories.map(category => <button className="filter-chip" key={category} onClick={() => setFilters(previous => ({ ...previous, categories: previous.categories.filter(item => item !== category) }))}>{category} ×</button>)}
          {priceActive && <button className="filter-chip" onClick={() => setFilters(previous => ({ ...previous, minPrice: 0, maxPrice: 50 }))}>{filters.minPrice ? `$${filters.minPrice}–$${filters.maxPrice}` : `Under $${filters.maxPrice}`} ×</button>}</div>
        <label className="sort-label">Sort: <select value={filters.sort} onChange={event => setFilters(previous => ({ ...previous, sort: event.target.value }))}>
          <option value="featured">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="title">Title A to Z</option>
        </select></label></div>
        {result.length ? <><div className="book-grid result-grid">{result.map(book => <Card key={book.id} book={book} />)}</div><p className="results-end">You’ve reached the end of these results.</p></> : <div className="empty-state"><div className="empty-icon"><Icon name="search" /></div><h2>No books found this time.</h2><p>Try another title or clear your filters.</p><button className="button primary" onClick={() => setFilters(emptyFilters())}>Clear filters</button></div>}
      </div></div></main>
    {filtersOpen && <><button className="sheet-backdrop" onClick={() => setFiltersOpen(false)} aria-label="Close filters" /><aside className="filter-sheet" role="dialog" aria-modal="true" aria-label="Filter books"><div className="sheet-heading"><h2>Filter books</h2><button className="icon-button" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><Icon name="close" /></button></div><FilterControls filters={filters} setFilters={setFilters} onApply={() => setFiltersOpen(false)} /></aside></>}
  </>;
}

function Detail({ book, wishlist, toggleWishlist, addToCart }) {
  const [quantity, setQuantity] = useState(1);
  useEffect(() => setQuantity(1), [book?.id]);
  if (!book) return <NotFound />;
  const liked = wishlist.includes(book.id);
  return <main id="main" className="container detail-page"><p className="breadcrumb"><a href="#/">Home</a> / <a href="#/search">Books</a> / {book.title}</p>
    <div className="detail-layout"><div className="detail-cover-wrap"><Cover book={book} /></div><div className="detail-info"><span className="mood-pill">{book.tag}</span>
      <h1>{book.title}</h1><p className="detail-author">by {book.author}</p><div className="rating" aria-label={`Rated ${book.rating || 4.8} out of 5`}>★★★★★ <span>{book.rating || '4.8'}{book.reviews ? ` · ${book.reviews.toLocaleString()} reviews` : ''}</span></div>
      <p className="detail-price">{money(book.price)}</p><p className="detail-blurb">{book.blurb}</p>
      <div className="stock-row"><span>Paperback · {book.pages} pages · {book.condition} condition</span><span className="in-stock">● In stock</span></div>
      <div className="detail-quantity"><span>Quantity</span><div className="quantity-control"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button onClick={() => setQuantity(Math.min(20, quantity + 1))} aria-label="Increase quantity">+</button></div></div>
      <div className="detail-actions"><button className="button primary" onClick={() => addToCart(book.id, quantity)}><Icon name="bag" />Add to cart</button><button className="button secondary" onClick={() => toggleWishlist(book.id)} aria-pressed={liked}><Icon name="heart" />{liked ? 'Saved to wishlist' : 'Add to wishlist'}</button></div>
      <p className="detail-note"><Icon name="truck" /> Demo order only. No shipping or payment is processed.</p></div></div>
    <section className="between-covers"><h2>Between the covers</h2><div><p><span>Category</span>{book.category}{book.id.startsWith('harry') ? ' · Children’s fiction' : ''}</p><p><span>Language</span>English</p><p><span>Format</span>Paperback</p></div></section>
  </main>;
}

function CartRow({ book, quantity, updateCart }) {
  return <article className="cart-row"><a href={`#/book/${book.id}`} className="cart-cover"><Cover book={book} compact /></a>
    <div className="cart-row-info"><a href={`#/book/${book.id}`}><h2>{book.title}</h2></a><p>{book.author}</p><small>Paperback</small><strong className="cart-row-price">{money(book.price * quantity)}</strong>
      <div className="cart-row-controls"><div className="quantity-control"><button onClick={() => updateCart(book.id, quantity - 1)} aria-label={`Decrease quantity of ${book.title}`}>−</button><span>{quantity}</span><button onClick={() => updateCart(book.id, Math.min(20, quantity + 1))} aria-label={`Increase quantity of ${book.title}`}>+</button></div><button className="remove-button" onClick={() => updateCart(book.id, 0)}><Icon name="trash" />Remove</button></div>
    </div><strong className="line-total">{money(book.price * quantity)}</strong></article>;
}

function Summary({ count, total, checkout, onOrder, busy, error }) {
  return <aside className="order-summary"><h2>Order summary</h2><div className="summary-line"><span>Subtotal ({count} {count === 1 ? 'book' : 'books'})</span><strong>{money(total)}</strong></div>
    <div className="summary-line shipping"><span>Shipping<small>Not applicable to demo orders</small></span></div><div className="summary-total"><strong>Demo total</strong><strong>{money(total)}</strong></div>
    {checkout ? <button className="button primary full-width" onClick={onOrder} disabled={busy}><Icon name="arrow" />{busy ? 'Placing order…' : 'Place order'}</button> : <a className="button primary full-width" href="#/checkout"><Icon name="arrow" />Checkout</a>}
    {error && <p className="form-error" role="alert">{error}</p>}<p className="summary-note"><Icon name="lock" /> Demo checkout. No payment is taken.</p></aside>;
}

function CartPage({ cart, updateCart, checkout, user, onOrder, busy, error }) {
  const items = Object.entries(cart).map(([id, quantity]) => [byId(id), quantity]).filter(([book, quantity]) => book && quantity > 0);
  const count = items.reduce((sum, [, quantity]) => sum + quantity, 0);
  const total = items.reduce((sum, [book, quantity]) => sum + book.price * quantity, 0);
  if (!items.length) return <main id="main" className="container empty-page"><p className="breadcrumb"><a href="#/">Home</a> / Your cart</p><h1>Your cart is empty</h1><p>Find your next good read from our handpicked shelves.</p><a className="button primary" href="#/search">Explore more books</a></main>;
  if (checkout && !user) return <main id="main" className="container empty-page"><div className="empty-icon"><Icon name="book" /></div><h1>Log in to finish your order</h1><p>Your books are saved in this browser while you sign in.</p><a className="button primary" href="#/login?next=%2Fcheckout">Log in or create an account</a></main>;
  return <main id="main" className="container cart-page"><p className="breadcrumb"><a href="#/">Home</a> / {checkout ? <><a href="#/cart">Cart</a> / Checkout</> : 'Shopping cart'}</p>
    <h1>{checkout ? 'Checkout · review your order' : 'Your next chapter, ready.'}</h1><p className="cart-intro">{checkout ? 'Review your books before placing this demo order. No payment or delivery is processed.' : `${count} ${count === 1 ? 'book' : 'books'} in your cart. Make some room on the shelf.`}</p>
    <div className="cart-layout"><div className="cart-items">{items.map(([book, quantity]) => <CartRow key={book.id} book={book} quantity={quantity} updateCart={updateCart} />)}<a className="button secondary continue-button" href="#/search"><Icon name="left" />Continue shopping</a></div>
      <Summary count={count} total={total} checkout={checkout} onOrder={onOrder} busy={busy} error={error} /></div>
  </main>;
}

function Confirmed({ orderId }) {
  return <main id="main" className="container confirmation-page"><p className="breadcrumb"><a href="#/">Home</a> / Order confirmed</p><h1>Order confirmed!</h1><p>Thanks for choosing BookHub. Your demo order{orderId ? ` #${orderId}` : ''} has been saved to your account.</p><div className="confirmation-actions"><a className="button primary" href="#/orders">View order history</a><a className="button secondary" href="#/search">Explore more books</a></div></main>;
}

function About() {
  return <main id="main" className="container about-page"><p className="breadcrumb"><a href="#/">Home</a> / About</p><h1>Books with a second story</h1><p className="about-lede">Affordable, pre-loved books with clear condition grades.<br />Each listing tells you what to expect from your next read.</p></main>;
}

function InfoPage({ topic }) {
  const content = {
    contact: ['Contact', 'BookHub is a course demonstration. There is no customer support inbox for purchases.'],
    shipping: ['Shipping & returns', 'Orders on this website are demonstrations. No payment is taken, and no books are shipped.'],
    privacy: ['Privacy', 'BookHub stores your username, a password hash, login sessions, and demo orders in Cloudflare D1. The cart and wishlist are saved in this browser.']
  }[topic];
  if (!content) return <NotFound />;
  return <main id="main" className="container about-page"><p className="breadcrumb"><a href="#/">Home</a> / {content[0]}</p><h1>{content[0]}</h1><p className="about-lede">{content[1]}</p></main>;
}

function AuthPage({ mode, next, onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  async function submit(event) {
    event.preventDefault(); setError('');
    if (register && password !== confirmPassword) {
      setError('Passwords do not match. Please try again.');
      return;
    }
    setBusy(true);
    try {
      const data = await api(register ? '/register' : '/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      onAuthenticated(data.user, next);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }
  return <main id="main" className="container auth-page"><div className="auth-panel"><p className="eyebrow">Your BookHub account</p><h1>{register ? 'Create an account' : 'Welcome back'}</h1><p>{register ? 'Save your demo orders in one place.' : 'Log in to complete your demo order and view order history.'}</p>
    <form onSubmit={submit}><label>Username<input autoComplete="username" minLength="3" maxLength="32" pattern="(?:[A-Za-z0-9_]|-)+" title="Use 3–32 English letters (A–Z), digits (0–9), underscores (_) or hyphens (-). No spaces." required value={username} onChange={event => setUsername(event.target.value)} /></label>
      <label>Password<input type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength="8" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {register && <label>Confirm password<input type="password" autoComplete="new-password" minLength="8" required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>}
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button primary full-width" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
    </form><p className="auth-switch">{register ? 'Already have an account?' : 'New to BookHub?'} <a href={`#/${register ? 'login' : 'register'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>{register ? 'Log in' : 'Create an account'}</a></p></div></main>;
}

function OrdersPage({ user, onLogout }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user) return;
    api('/orders').then(data => setOrders(data.orders)).catch(cause => setError(cause.message));
  }, [user]);
  if (!user) return <main id="main" className="container empty-page"><h1>Log in to view orders</h1><a className="button primary" href="#/login?next=%2Forders">Log in</a></main>;
  return <main id="main" className="container orders-page"><p className="breadcrumb"><a href="#/">Home</a> / My orders</p><p className="eyebrow">Your BookHub account</p><div className="orders-heading"><h1>My orders</h1><button className="button secondary" onClick={onLogout}>Log out</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {orders === null && !error && <p>Loading orders…</p>}
    {orders?.length === 0 && <div className="empty-state"><h2>No orders yet</h2><p>Your demo orders will appear here.</p><a className="button primary" href="#/search">Explore books</a></div>}
    {orders?.map(order => <article className="order-record" key={order.id}><div><h2>Order #{order.id}</h2><p>{new Date(order.createdAt).toLocaleDateString()} · {order.items.length} {order.items.length === 1 ? 'book' : 'books'}</p></div><strong>{money(order.totalCents / 100)}</strong><ul>{order.items.map(item => <li key={item.bookId}>{item.title} × {item.quantity}</li>)}</ul></article>)}
  </main>;
}

function NotFound() {
  return <main id="main" className="container empty-page"><h1>Page not found</h1><p>That page is not on our shelf.</p><a className="button primary" href="#/">Back home</a></main>;
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [cart, setCart] = useState(() => stored('bookhub-cart', { harry1: 1, atomic: 1 }));
  const [wishlist, setWishlist] = useState(() => stored('bookhub-wishlist', []));
  const [filters, setFilters] = useState(emptyFilters);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderId, setOrderId] = useState(null);

  useEffect(() => {
    const update = () => { setRoute(currentRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => { localStorage.setItem('bookhub-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('bookhub-wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { api('/me').then(data => setUser(data.user)).catch(() => setUser(null)).finally(() => setAuthReady(true)); }, []);
  useEffect(() => { document.title = route.path === '/' ? 'BookHub | Find your next good read' : `BookHub | ${route.path.split('/')[1]?.replace(/^./, letter => letter.toUpperCase()) || 'Books'}`; }, [route]);

  function navigate(path) {
    if (location.hash === `#${path}`) setRoute(currentRoute());
    else location.hash = path;
  }
  function onSearch(query) { setFilters(emptyFilters()); navigate(`/search${query ? `?q=${encodeURIComponent(query)}` : ''}`); }
  function onCategorySelect(category) { setFilters({ ...emptyFilters(), categories: [category] }); navigate('/search'); }
  function addToCart(id, quantity = 1) { setCart(previous => ({ ...previous, [id]: Math.min(20, (previous[id] || 0) + quantity) })); navigate('/cart'); }
  function updateCart(id, quantity) { setCart(previous => { const next = { ...previous }; if (quantity > 0) next[id] = quantity; else delete next[id]; return next; }); }
  function toggleWishlist(id) { setWishlist(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]); }
  async function logout() { try { await api('/logout', { method: 'POST' }); } catch { /* Clear local view if the session has expired. */ } setUser(null); navigate('/'); }
  async function placeOrder() {
    setOrderError(''); setBusy(true);
    try {
      const items = Object.entries(cart).map(([bookId, quantity]) => ({ bookId, quantity }));
      const result = await api('/orders', { method: 'POST', body: JSON.stringify({ items }) });
      setOrderId(result.orderId); setCart({}); navigate('/confirmed');
    } catch (cause) { setOrderError(cause.message); }
    finally { setBusy(false); }
  }
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const path = route.path;
  const next = route.params.get('next');
  const safeNext = next && /^\/(checkout|orders)$/.test(next) ? next : '/';
  let page;
  if (path === '/') page = <Home onSearch={onSearch} />;
  else if (path === '/search') page = <SearchPage query={route.params.get('q') || ''} onSearch={onSearch} filters={filters} setFilters={setFilters} />;
  else if (path === '/categories') page = <CategoriesPage onSelect={onCategorySelect} />;
  else if (path.startsWith('/book/')) page = <Detail book={byId(path.split('/')[2])} wishlist={wishlist} toggleWishlist={toggleWishlist} addToCart={addToCart} />;
  else if (path === '/cart' || path === '/checkout') page = path === '/cart' || authReady ? <CartPage cart={cart} updateCart={updateCart} checkout={path === '/checkout'} user={user} onOrder={placeOrder} busy={busy} error={orderError} /> : <main id="main" className="container empty-page"><p>Loading…</p></main>;
  else if (path === '/confirmed') page = <Confirmed orderId={orderId} />;
  else if (path === '/about') page = <About />;
  else if (path.startsWith('/info/')) page = <InfoPage topic={path.split('/')[2]} />;
  else if (path === '/login' || path === '/register') page = <AuthPage key={path} mode={path.slice(1)} next={safeNext} onAuthenticated={(account, destination) => { setUser(account); navigate(destination); }} />;
  else if (path === '/orders') page = authReady ? <OrdersPage user={user} onLogout={logout} /> : <main id="main" className="container empty-page"><p>Loading…</p></main>;
  else page = <NotFound />;
  return <><a className="skip-link" href="#main" onClick={event => { event.preventDefault(); const main = document.getElementById('main'); main?.setAttribute('tabindex', '-1'); main?.focus(); }}>Skip to content</a><Header cartCount={count} user={user} onLogout={logout} />{page}<Footer /></>;
}
