# BookHub

BookHub is a small bookshop website I built for COMP 2002. The layout follows my desktop and mobile Figma designs. You can browse the catalogue, save books, and place a demonstration order. The live site is https://comp-2002.tiep-nguyen-thanh.workers.dev.

## Run the project

You need Node.js 22 or newer. In the project folder, run:

```sh
npm ci
npm run build
npm run db:local
npm run dev:server
```

Open http://localhost:8787. The database created by these commands is local to your computer. To run the automated checks, use `npm test` after building the site.

## What works

The site has home, category, book listing, book detail, cart, account, order confirmation, and order history pages. Search matches titles, authors, and categories and shows matching books while you type. The listing also has category and price filters and sorting. Visitors can register, log in, save books to a wishlist, and place a demonstration order. Accounts, sessions, and orders remain in D1 after a redeploy. The cart and wishlist are stored in the visitor's browser.

## What is still missing

BookHub does not take payments or arrange delivery. The sixteen book listings are sample data in `src/data.js`, so adding or editing a book still requires a code change. Search does not support ISBN. A new visitor's cart includes two sample books to reflect the original design; these can be removed before placing an order.

## Technologies

I used React and Vite for the interface. A Cloudflare Worker serves the built site and handles the API. Cloudflare D1 stores accounts, sessions, and demonstration orders. Passwords are stored as salted hashes. The site uses CSS for its responsive layout and does not require Docker.
