| # | Tab / View | Type | Role | Key Scope | Dev |
|---|---|---|---|---|---|
| 1 | Index | Page | Public | Entry point redirecting to Log in | Ashraf |
| 2 | Log in | Page | Public | Auth for registered users; routes Admins vs. Customers | Ashraf |
| 3 | Sign up | Page | Public | Registration with all 7 required fields (username, password, first/last name, email, phone, shipping address) | Ashraf |
| 4 | Main UI (App Shell) | Layout / Page | Both | Post-login landing view + shared navbar (search bar, cart icon, role links, and Logout that deletes all items in the user's DB cart) | Ashraf |
| 5 | Access Denied (403) / Error Alerts | Page / Component | Both | Blocks Customers from Admin URLs; displays DB trigger/validation errors | Ashraf |
| 6 | Edit profile | Page | Both | Update personal info and password | Ashraf |
| 7 | Search books | Page | Both | Search by ISBN, title, category, author, or publisher; show availability | Tahhan |
| 8 | Book Details | Modal / Page | Both | All book fields + stock count; Add to Cart (Customer) or Edit (Admin) | Tahhan |
| 9 | Shopping cart | Pop-out / Drawer | Customer | View items, individual & total prices, add/remove items (optional qty edit) | Ashraf |
| 10 | Check out | Page | Customer | Credit card number & expiry validation; deducts purchased quantities from stock | Ashraf |
| 11 | Order Confirmation / Receipt | Modal / State | Customer | Post-checkout confirmation showing generated order ID and cleared-cart feedback | Ashraf |
| 12 | Order history | Page | Customer | List of past orders (order no, date, total price) | Ashraf |
| 13 | Order Details | Modal / Expandable Row | Customer | Per-order breakdown (ISBN, book title, quantity, price) inside Order history | Ashraf |
| 14 | Add/Modify books | Page | Admin | Add book (fixed 5 categories + threshold + integrity validation); search-then-update existing books & stock (non-negative BEFORE UPDATE trigger) | Tahhan |
| 15 | Manage Publishers & Authors | Tab / Inline Modal | Admin | Add/select publishers (name, address, phone) and assign 1+ authors to a book | Tahhan |
| 16 | Order books | Page | Admin | View/place constant-quantity replenishment orders tied to the AFTER UPDATE trigger when stock drops below threshold | Tahhan |
| 17 | Confirm order | Page | Admin | Mark pending publisher orders as Confirmed, auto-adding ordered quantity to stock | Tahhan |
| 18 | Reports | Page (5 views) | Admin | (a) Total sales in date range, (b) Top 5 customers (last 3 months), (c) Top 3 selling books in a category, (d) Times a specific book was ordered, (e) Pending publisher orders | Tahhan |