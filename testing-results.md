# Frontend Retest Results

Retested on 2026-12-26 against the current frontend, the running local backend, the university handout, `frontend/frontend-issues.md`, and `frontend/required_tabs.md`.

## Test environment and safety

- Frontend: `http://localhost:5173`; backend API: `http://127.0.0.1:8000/api`.
- Used `localhost` for the frontend origin because the backend CORS configuration allows it; `http://127.0.0.1:5173` is not an equivalent browser origin for this backend setup.
- Browser checks covered guest, customer, and admin sessions. API checks covered successful reads, invalid inputs, access restrictions, reversible cart operations, and failed checkout requests.
- No source code was changed for this retest. Temporary cart lines and contributor records were removed; Maps was restored to its original inactive state.
- Final data check: Maps is inactive with stock `0`, threshold `3`, and restock amount `10`; publisher-order count remains `6`; Hady still has `7` orders and an empty cart; temporary author and publisher records are absent.
- A successful real checkout, real signup, new-book creation, publisher-order receipt, stock-threshold crossing, password change, or account deletion was not performed. Those actions create lasting orders/accounts, change stock, or otherwise alter the supplied demo dataset. The checkout confirmation screen was tested with an intercepted success response instead.

## 1. Against the university handout

| Requirement area | Result | Retest evidence and limits |
|---|---|---|
| Book/catalog data and search | **Pass** | Public search returned books by title, ISBN, and author; category, author, and publisher filters worked together. Search cards and Book Details showed names, ISBN, price, publication year, and availability rather than relation IDs. |
| Five specified categories | **Pass for seeded data** | The demo data provides the five handout categories. Search and admin forms load category options from the backend rather than hardcoding IDs. The frontend itself does not enforce a fixed category list if the backend data were changed. |
| Publisher and author information | **Pass** | Admin added a temporary author and publisher with address and phone; both appeared in their lists and were removed after the test. The book form supports selecting a publisher and multiple authors. |
| Admin adds and modifies books | **Partial** | ISBN search, automatic search from `?isbn=`, author-required validation, threshold/restock fields, and live category/publisher/author selectors were checked. Maps was restored and then returned to inactive without changing stock. No valid new book or stock-changing edit was saved. |
| Non-negative stock and restock trigger | **Partial / backend-dependent** | The UI prevents negative form values; invalid book API input returned 400. A cart quantity above stock was rejected at checkout with 400, and stock/order counts remained unchanged. The actual threshold-crossing trigger was not fired because it would create a persistent publisher order. |
| Publisher orders and confirmation | **Partial** | Pending and received lists, ISBN filtering, quantities, titles, order dates, received dates, and the pending confirmation action were checked. The positive confirmation action was not submitted because it changes stock and permanently updates the demo order. The UI/API use “Received” where the handout describes the confirmed state. |
| Five admin reports | **Pass** | Sales range, top five customers, top three books by category, replenishment count for an ISBN, and pending publisher orders all returned and rendered results. Invalid date range and missing/invalid report inputs produced visible validation errors. |
| Customer accounts and profile | **Pass with a write limitation** | Invalid and valid seeded logins, profile view, password-mismatch validation, and a no-op profile save worked. Registration fields and the eight-character password boundary were checked, with the signup request intercepted as a server rejection so no account was created. No real password or contact-detail change was saved. |
| Cart, checkout, orders, logout | **Partial for live checkout** | Cart add/update/remove, line and total prices, stock cap, order history details, customer/admin access, and logout cart clearing were checked. Invalid/expired cards, empty-cart checkout, and overstock checkout were rejected without changing stock or orders. The confirmation UI was tested with a mocked successful response; a real order and stock deduction were intentionally not created. |
| Database integrity constraints | **Not fully verifiable from frontend** | Invalid book/order inputs and checkout stock failures were rejected by the API. Database constraints and trigger behavior ultimately belong to the backend/database; the successful trigger/checkout paths were not invoked in this non-destructive retest. |

**Handout assessment:** The tested frontend flows are consistent with the system’s core user and administrator tasks. No handout-level functional contradiction was found in the exercised flows. The main unverified paths are the backend state-changing success cases listed above. The presentation term “Received” differs from the handout’s “Confirmed,” but the UI action confirms receipt and the backend contract uses the `received` status.

## 2. Against `frontend/frontend-issues.md`

| Checklist area | Result |
|---|---|
| Navigation and layout (items 1–8) | **Pass** — visible Home/Catalog links; navigation on Login/Register; role-aware landing links; guest catalog messaging; catalog destinations from cart/checkout/orders; signed-in Login/Register redirect; Order History is separate from Profile’s delete section. |
| Auth and role loading (items 1–3) | **Pass with a dev-mode note** — role-based controls rendered for customer/admin, the Cart control did not appear for an admin, and the token survived reload. User state is centralized in `AuthContext`. With the development server and React `StrictMode`, a reload issued two `/users/me` requests; this is development-only effect replay, not separate page-level requests. |
| API usage (items 1–16) | **Pass for exercised behavior** — live categories and searchable relation selectors, `book__isbn` filtering, publisher-order title/received date, date-only formatting, report count and list sizing, named categories/authors, inactive-book restore, `?isbn=` auto-search, untrimmed profile password payload, and the eight-character signup rule were reviewed or exercised. Invalid book/order writes returned API errors; no mutation remained afterward. |
| Search page (items 1–3) | **Pass** — text and filters submitted together; ISBN/title/author searches and category/author/publisher filters worked; URL state was preserved through Book Details and Back to search; the placeholder is “Search catalog.” |
| Searchable dropdowns | **Pass** — async category, author, and publisher options were searched and selected; multiple authors were selectable as removable tags. |
| Cart and Book Details | **Pass** — cart titles link to details; empty-cart summary is hidden; Cart increment stops at stock; Book Details quantity is capped and sent with Add to cart. |
| Admin Books | **Pass for tested paths** — saved results update, ISBN auto-search works, restock fields are present, and inactive Maps can be restored/deactivated. New-book required-author validation worked without sending a create request. |
| Code consistency | **Pass by runtime/build review** — affected pages use the shared API root/error helpers, CartButton routes to Cart, and Error page imports avoid shadowing the built-in `Error`. |

The original issue checklist remains unedited; its “open” status is not a retest result.

## 3. Against `frontend/required_tabs.md`

| # | Planned tab/view | Result | Retest notes |
|---:|---|---|---|
| 1 | Index | **Plan divergence** | `/` renders the public landing page instead of redirecting to Login. This matches the issue checklist’s public-browsing requirement and the public catalog API, but not the tab’s stated redirect. |
| 2 | Log in | **Pass** | Invalid credentials show an error; seeded customer/admin logins work and produce role-appropriate navigation. |
| 3 | Sign up | **Partial** | All requested fields and validation are present, including the eight-character boundary. Server-error display was tested with a mocked rejection; no real user was added. |
| 4 | Main UI / App Shell | **Partial** | Shared navigation, theme persistence, role links, Cart link, and logout were checked. The search field is on the landing page, not in the shared navbar as the plan specifies. |
| 5 | Access Denied / Error Alerts | **Pass** | Customer admin-route access shows 403; unknown routes show 404; invalid form/API feedback is visible. |
| 6 | Edit profile | **Pass with write limitation** | View/edit, mismatched-password feedback, and no-op save worked. No lasting account changes were made. |
| 7 | Search books | **Pass** | Query and category/author/publisher filters, result names/availability, ISBN search, URL state, and back navigation were checked. |
| 8 | Book Details | **Pass** | Full displayed book details and stock; customer Add to Cart and admin Edit book entry points were checked. |
| 9 | Shopping cart | **Partial presentation difference** | Cart values, totals, quantity edits, stock cap, remove, and empty state work. It is a dedicated `/cart` page rather than a pop-out/drawer. |
| 10 | Check out | **Partial** | Invalid/expired card, empty cart, and overstock errors were tested live. A valid backend checkout was not submitted because it permanently creates an order and changes stock. |
| 11 | Order confirmation / receipt | **Partial** | Confirmation fields and links were verified with a mocked order response; no real receipt/order was created. |
| 12 | Order history | **Pass** | Customer history and admin all-orders history, order totals/dates, filters, and pagination (20 of 41 initial admin orders) were checked. |
| 13 | Order details | **Partial presentation difference** | Order line details (ISBN, title, quantity, unit/line price) render inline in each order card; there is no separate modal or expandable row. |
| 14 | Add/Modify books | **Partial** | Search, form fields, validation, multi-author selection, inactive restoration, and result updates were checked. A valid create or stock-changing save was not performed. |
| 15 | Manage Publishers & Authors | **Pass** | UI creation and display of a temporary author/publisher were verified; temporary rows were deleted after testing. |
| 16 | Order books | **Partial** | Existing automatically generated replenishment orders can be viewed and filtered. There is no manual publisher-order creation form; the UI relies on the database trigger after a qualifying stock update. |
| 17 | Confirm order | **Partial** | Pending orders expose “Confirm received”; received orders show their received date and no confirmation action. The button was not activated to preserve stock and order state. |
| 18 | Reports (5 views) | **Pass** | All five report types returned the expected shape and rendered; report validation and the top-five/top-three result counts were checked. |

## Final validation

- `npm run build`: passed.
- `npm run lint`: passed with advisory React warnings (Fast Refresh export and intentional effect/state synchronization warnings).
- `git diff --check`: passed.
- Expected negative-test HTTP errors (400/401/404) appeared in browser diagnostics. Logout/cart-delete requests sometimes appeared as `ERR_ABORTED` during immediate route transitions, but the final UI and API checks confirmed signed-out/empty-cart state.

