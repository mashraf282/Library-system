# Frontend Issues

Audit of `frontend/src`, checked against the backend views and serializers. Paths below are relative to `frontend/src`.

Status: open, nothing fixed yet. Already fixed earlier: the author filter name on the search page, and the hardcoded categories on the reports page.

## Backend Changes Available

The backend now has the following. The frontend still needs to start using it. All new fields are read-only.

- Book responses (`/books`, for everyone) include `category_name` and `publisher_name` next to the `category` and `publisher` IDs. Use these for Bugs in API Usage 8, 10 and 11, and the extra `/categories` and `/publishers` lookups in `BookDetails` can be removed.
- Publisher order responses (`/book_orders`) include `title`. Use it for Bugs in API Usage 3.
- Cart item responses (`/cart`) include `stock`. Use it to cap the "+" button for Cart and Book Details 1.
- User order responses (`/user_orders`) include `user` (ID) and `username`, so an admin can see whose order each one is.
- Every list endpoint takes `?page_size=`, up to 100 (the default is still 20). The reports in Bugs in API Usage 7 can use it, and so can any dropdown that isn't switched to `react-select` yet (Bugs in API Usage 12).
- Deleting the last active admin account now returns 400 with `{"detail": "Can't delete the last admin account."}`. The Profile page already shows that message, so no change is needed. Customers can still delete their own accounts.

## Navigation and Layout

1. No clear home button. The only way home is the "Bookstore" text in the nav bar, which doesn't look clickable. [ ]
2. No catalog button. Nothing in the nav bar links to `/search`. [ ]
3. The login and register pages have no nav bar, so there is no way back to the site except their links to each other. [ ]
4. The Landing tiles (Search Books, Shopping Cart, Order History, Profile) look like buttons but are not links. Admins see the Cart and Orders tiles too. [ ]
5. The Landing banner says "Sign in or create an account to start browsing", but browsing does not need an account. [ ]
6. The "Browse books" and "Continue shopping" links in `pages/Cart.jsx`, `pages/Checkout.jsx` and `pages/OrderHistory.jsx` go to `/` instead of the catalog. [ ]
7. `/login` and `/register` do not redirect a user who is already logged in. [ ]
8. In `pages/Profile.jsx`, the "Order history" link sits inside the danger section next to "Delete account". [ ]

## Auth and Role Loading

1. Cart button flash. In `components/UserButtons.jsx`, `isAdmin` starts as `false`, so the Cart link renders until `/users/me` responds, then disappears for admins. Every page renders its own `NavBar`, so this happens on every navigation, not only the first load. [ ]
2. `/users/me` is fetched separately by `UserButtons`, `AdminRoute`, `BookDetails`, `OrderHistory` and `Profile`, so it runs several times per page. Loading the user once into `AuthContext` would fix this and the flash. [ ]
3. The token is stored in `sessionStorage`, so closing the tab, or opening a link in a new tab, logs the user out. `localStorage` keeps it across tabs and restarts. [ ]

## Bugs in API Usage

1. Hardcoded categories in admin books. `pages/AdminBooks.jsx` lines 8-14 hardcode category IDs 1-5. The real IDs depend on the database, so creating a book, or changing its category, fails with `Invalid pk`. This is the same bug already fixed on the reports page. [ ]
2. Publisher orders ISBN filter is ignored. `pages/PublisherOrders.jsx` sends `isbn=`, but the backend filter is `book__isbn`. django-filter silently ignores unknown params, so the filter does nothing. [ ]
3. Publisher orders show no titles. The page reads `order.book.title`, but `book` is an ID. `BookOrderSerializer` has no title field, so the backend would need one, or the page must look it up. [ ]
4. Publisher orders are missing `received_date`. It is never displayed. [ ]
5. Publisher order dates get a made-up time. `formatDate` passes a plain date such as `2026-12-20` to `new Date()`, which treats it as UTC midnight, then `toLocaleString()` adds a time such as 02:00. [ ]
6. The "Replenishment orders for a book" report shows the list instead of the count. In `pages/AdminReports.jsx`, it renders the returned orders as a table. The report's answer is the `count` field of the response. [ ]
7. Reports show only one page. The "Replenishment orders for a book" and "Pending publisher orders" reports only show the first 20 results. [ ]
8. Search cards show category IDs. In `pages/SearchBooks.jsx`, the category badge shows `book.category`, which is an ID, so it reads "12" instead of "Science". [ ]
9. Search cards show blank authors. The author line uses `book.authors`, which is a list of IDs, and the line comes out empty. It should use `authors_detail`. [ ]
10. The book details category badge shows the ID. In `pages/BookDetails.jsx`, the top badge also shows `book.category` as an ID. [ ]
11. Book details names break past 20 items. The page maps publisher and category names from only the first page of `/publishers` and `/categories`, so it shows raw IDs once there are more than 20. [ ]
12. Dropdown options stop at 20. Every dropdown loads only the first page of its list: authors, publishers and categories in `SearchBooks`, `AdminBooks` and `AdminReports`. There are 19 authors in the sample data, so the 21st author added through Manage Contributors can never be picked on a book. [ ]
13. The admin book form is missing fields. `pages/AdminBooks.jsx` has no `restock_amount` and no `is_active`, so a removed (soft-deleted) book can't be restored from the UI. [ ]
14. "Edit book" doesn't run the search. The link from `BookDetails` passes `?isbn=`. `AdminBooks` fills the search box with it but doesn't run the search. [ ]
15. Profile passwords aren't trimmed. `pages/Register.jsx` and `pages/Login.jsx` trim passwords, but the password change in `pages/Profile.jsx` does not. A password set to `" abc12345"` through the profile can never be used to log in. [ ]
16. Register's password length rule doesn't match the backend. `Register` requires more than 8 characters, while Django's validator requires at least 8. An 8-character password the backend would accept is rejected. [ ]

## Search Page

1. The filters and the search box behave differently. Changing a dropdown searches immediately, but the text box needs Submit. [ ]
2. Filters and the page number are not kept in the URL, so "Back to search" from a book's page loses them. [ ]
3. The placeholder says "Search by title or ISBN", but search also matches author, category and publisher names. [ ]

## Dropdowns

1. None of the dropdowns are searchable. They are native `<select>` elements. [ ]
2. Picking several authors needs Ctrl+click on the multi-select, which is not obvious. [ ]
3. The backend already supports `?q=` on `/authors`, `/publishers` and `/categories`. A search-as-you-type combobox that calls those would fix searchability and the 20-item limit together. [ ]

Suggested package: `react-select` (https://react-select.com), installed with `npm install react-select` in `frontend/`.

- `Select`, the default export of `react-select`, is a searchable dropdown. It filters options already loaded in the browser as the user types.
- Passing `isMulti` makes it a multi-select. Selected authors show as removable tags, so there's no Ctrl+click.
- `AsyncSelect`, the default export of `react-select/async`, takes a `loadOptions(inputValue)` function. Pointing it at `/authors?q=<input>` (and the same for publishers and categories) means it only fetches matches, which also removes the 20-item limit.
- Options are objects such as `{ value: author.id, label: author.name }`, and `onChange` returns the selected object (or an array of them with `isMulti`). The book payload needs the IDs back out of them, e.g. `authors: selected.map((option) => option.value)`.

## Cart and Book Details

1. The cart "+" button is not capped at the book's stock, so the error only shows up at checkout. The cart item response doesn't include stock, so the backend would need to add it. [ ]
2. Cart item titles don't link to the book's page. [ ]
3. The Total and Check out bar shows even when the cart is empty. [ ]
4. "Add to cart" on the book details page always adds a quantity of 1. [ ]

## Admin Books Page

1. The results list does not update after a save or a remove, so it can show stale stock or a removed book. [ ]

## Code Consistency

1. `api.js` exports `API_ROOT`, but seven places hardcode `http://127.0.0.1:8000/api` instead: `Login`, `Register`, `Cart`, `Checkout`, `OrderHistory`, `Profile` and the logout call in `UserButtons`. [ ]
2. `Cart`, `Checkout`, `OrderHistory` and `Profile` each define their own `getErrorMessage` instead of importing the one in `api.js`. [ ]
3. `components/CartButton.jsx` is unused and has a TODO. [ ]
4. The `Error` page component shadows the built-in `Error` in files that import it, such as `AdminRoute.jsx`, `Profile.jsx` and `App.jsx`. Any of those files that later calls `new Error(...)` would break. [ ]

## Open Decisions

1. Role loading: move the user into `AuthContext`, and decide whether to switch to `localStorage` at the same time.
2. Searchable dropdowns: write a small combobox component, or add a library such as `react-select`.
3. Navigation: decide which links the nav bar shows for guests, customers and admins, and add it to the login and register pages.
