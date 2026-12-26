# Frontend Issue Fixes

The updates below address the items in [`frontend-issues.md`](./frontend-issues.md) while keeping the university handout and the backend API contract as the source of truth. Public catalog browsing remains available without signing in; cart, checkout, profile, and order history remain authenticated; staff-only operations remain protected.

## Navigation and account state

- Added visible Home and Catalog links to the shared navigation and placed the navigation on Login and Register. Guest landing content now invites visitors to browse without an account. Landing tiles link to their destinations; customers see cart and order history, while staff see book, publisher-order, and report links.
- Moved the Order history link out of Profile's account-deletion section. Cart, checkout, and empty order-history links now point to the catalog.
- Login and Register routes redirect an already-authenticated user to Home.
- `AuthContext` now loads `/users/me` once, exposes the user and loading/error state, and stores the token in `localStorage`. Navigation and protected routes use that shared role rather than issuing their own role requests, preventing the customer Cart control from flashing for staff.

## Catalog search and dropdowns

- Replaced the native catalog/admin author, publisher, and category controls with a shared `AsyncCatalogSelect` built on `react-select/async`. It queries the backend's `q` search and requests up to 100 options; author selections are removable tags and book payloads continue to submit IDs.
- Search results now show `category_name` and `authors_detail`. Search terms and selected filters are applied together on submit, and the query, filters, and page are kept in the URL and passed through book details so the back link preserves the search.
- Book Details sends the signed-in token on book reads, allowing admins to inspect soft-deleted titles while public visitors continue to see only active titles.
- Book Details uses `category_name` and `publisher_name` from the book response, removing its extra catalog-list lookups. Cart titles link to a book route using the ISBN; Book Details resolves the ID-based route first and falls back to an exact ISBN search for those cart links.
- Book Details accepts a quantity bounded by current stock and sends that quantity when adding the item to the cart.

## Cart, orders, reports, and admin books

- Cart's increment control is disabled at the returned stock limit. Titles link to the book page, and the total/checkout summary is only shown when the cart has items.
- Publisher-order ISBN filtering now uses `book__isbn`. The table reads the API's `title` field, shows `received_date`, and formats date-only values as local dates without inventing a time.
- Replenishment-count reports display the response count instead of an order list. Pending-order and count requests use `page_size=100` (the API maximum).
- Admin Books now searches when opened with an ISBN query (including the Book Details edit link), uses live categories, authors, and publishers, edits `restock_amount`, and can restore inactive books with `is_active`. Its result list is updated after saving or deactivating a book.
- Admin Order History omits the customer-only user filter and shows each order's returned username.

## Consistency and validation

- Replaced hardcoded API roots with `API_ROOT` and page-specific error parsers with the shared API helpers in the affected pages. The CartButton now links to Cart rather than containing a TODO. Imports of the Error page use the unambiguous `ErrorPage` name.
- Login and Register preserve password whitespace rather than trimming it, and Register's minimum length now matches the backend's eight-character rule.
- Installed `react-select` in the frontend package manifest and lockfile.

### Backend changes

None required. The documented API already provides the fields and filters used by these fixes (`category_name`, `publisher_name`, order `title`, cart `stock`, order `username`, `book__isbn`, and list `page_size`).

### Notes and verification

- ISBN-based Cart links need the exact-ISBN search fallback because Cart responses contain an ISBN but not the book's primary-key ID; the existing detail endpoint is keyed by ID.
- The backend allows the documented frontend origin `http://localhost:5173`; using `http://127.0.0.1:5173` is blocked by its CORS configuration. Testing used `localhost`, as specified in the frontend README. No backend change is needed when using that documented origin.
- `npm run build` succeeds. `npm run lint` exits successfully; Oxlint reports advisory React warnings for Fast Refresh exports and intentional URL/effect state synchronization.
- Browser/API checks against the running backend verified public catalog data and names, searchable author/category options, category filtering, details, URL-preserving return navigation, admin authentication/navigation, inactive-book search and restoration controls, publisher-order titles/dates/ISBN filtering, sales/top-books/top-customers/count reports, and admin order usernames.
- Customer checks verified Hady's order history and empty-cart view. A temporary four-copy SPQR cart item verified the stock cap; it was removed immediately. Cart add/remove, checkout validation, and cart-empty behavior were exercised. A successful checkout confirmation was checked with a mocked order response, so no order or stock was changed in the backend.
- Additional browser coverage exercised guest-only pages and redirects, protected-route redirects, the not-found page, theme persistence across reloads, landing-page search routing, and the checkout confirmation screen. Search filters/details/back navigation, admin book management, contributor creation and cleanup, publisher orders, all report modes, admin order-history filtering/paging, and profile validation/no-op save were also checked.
- API checks exercised auth and role access, cart duplicate-add/update/invalid quantity/delete, inactive-book rejection, invalid/expired-card and empty-cart checkout errors, own/foreign order access, invalid profile password, user/book search, invalid admin writes, publisher-order filters/count, reports, and duplicate received-order handling.
- Temporary changes were cleaned up. Final checks confirmed Hady's cart is empty, Maps remains inactive with stock `0` and restock amount `10`, and the publisher-order count remains `6`. Temporary contributor records were deleted. No successful backend checkout, new account/book, publisher-order receipt, account deletion, or other persistent order/stock mutation was performed to preserve the demo data.
- Browser diagnostics occasionally reported `ERR_ABORTED` for logout or cart-delete requests during immediate route transitions; the UI reached the expected signed-out/empty-cart state, and the backend cart was confirmed empty afterward.
