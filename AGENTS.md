# Repository Guidelines

## Project Structure & Module Organization

The application lives in `ShopLedger-main/`, one directory below the Git root. Run application commands there.

- `server.js`: Express setup, static assets, `/api` routers, and printable invoice endpoint.
- `routes/`: HTTP handlers for products, orders, customers, reports, and pricing previews.
- `lib/`: business logic for pricing, GST, coupons, invoices, inventory, Khata, orders, reports, dates, and storage.
- `public/`: browser HTML, CSS, and JavaScript; no frontend build pipeline.
- `config.js`: shop details, GST slabs, coupons, inventory defaults, and port configuration.
- `data/db.json`: mutable application data, including customer balances and orders.
- `docs/architecture.svg`: module map and numbered order flow.

## Build, Test, and Development Commands

From the repository root, run `cd ShopLedger-main` first.

- `npm install`: installs the declared Express and body-parser dependencies; no lockfile is currently tracked.
- `npm start`: runs `node server.js`, defaulting to port 3000; override with `PORT`.
- `npm test`: currently prints “Error: no test specified” and exits unsuccessfully.

There is no build, lint, or formatting command. Follow any task-specific restrictions on installing dependencies or starting the server.

## Coding Style & Naming Conventions

Match existing JavaScript: two-space indentation, single-quoted strings, semicolons, CommonJS `require`/`exports`, and camelCase functions and variables. Existing code uses `var` and function expressions. Keep module filenames lowercase, such as `pricing.js`. Put reusable calculations in `lib/` and request handling in `routes/`; avoid unrelated style rewrites.

## Testing Guidelines

No test framework, test suite, coverage threshold, or naming convention is configured. For new automated tests, document the runner and use a consistent pattern such as `*.test.js`.

Prioritize mixed GST slabs, coupon limits, monetary rounding, invoice/checkout agreement, duplicate items, cancellation stock restoration, and numeric Khata settlements. Use disposable data: order and settlement endpoints rewrite `data/db.json`. Report checks performed and any untested behavior.

## Commit & Pull Request Guidelines

The short history uses `chore:` and `docs:` prefixes, including a “Ticket 1 solved” description. Keep commits focused and reference the relevant ticket. PR descriptions should explain the problem, resulting behavior, validation, and data implications; include screenshots for UI or invoice layout changes.

## Security & Configuration

Do not introduce credentials or real customer data into commits. Review the existing hardcoded admin key before deployment. Checkout and invoices currently calculate totals separately; investigate both paths when changing billing behavior.
