# Library System

## Tech Stack

| Layer    | Technology |
| -------- | ---------- |
| Database | MySQL      |
| Backend  | Django     |
| Frontend | React      |

## Running with Docker

Docker runs the whole app: MySQL, the Django backend and the React frontend. From the repository root:

```bash
docker compose up -d --build   # build the images and start everything
docker compose logs -f         # follow the logs (Ctrl+C stops following, not the app)
docker compose down            # stop everything (data is kept)
docker compose down -v         # stop everything and delete the database
```

| URL                            | What it is                        |
| ------------------------------ | --------------------------------- |
| http://localhost:5173          | The web app                       |
| http://127.0.0.1:8000/api/docs | Interactive API docs (Swagger UI) |
| http://127.0.0.1:8000/admin/   | Django admin                      |

- The backend waits for MySQL to be healthy, then runs the migrations, which also load the demo data described in [DEMO.md](DEMO.md).
- The `backend/` and `frontend/` folders are mounted into the containers, so code changes reload on their own.
- After changing `requirements.txt` or `package.json`, rebuild with `docker compose up -d --build --renew-anon-volumes`.
- On Windows or macOS, if the frontend doesn't reload when you save, set `WATCH_POLLING=true` in a `.env` file next to `docker-compose.yml`.
- Docker uses ports 3306, 8000 and 5173. Stop any local MySQL, `runserver` or `npm run dev` first.

To run the parts without Docker instead, see [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Database Tables

Django names tables `app_<model>`. `book_author` is the only one with a custom name. Every table has an auto-increment `id` primary key. Login tokens are stored in `authtoken_token`, which comes from DRF.

| Table               | Columns                                                                                                   | Notes |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ----- |
| `app_user`          | `username`, `password`, `email`, `first_name`, `last_name`, `phone`, `shipping_address`, `is_staff`, `is_active`, `date_joined`, `last_login` | Django's built-in user with extra columns. `username` and `email` are unique. `phone` and `shipping_address` are required for customers |
| `app_author`        | `name`                                                                                                    |       |
| `app_category`      | `name`                                                                                                    | `name` is unique |
| `app_publisher`     | `name`, `phone`, `shipping_address`                                                                       |       |
| `app_book`          | `isbn`, `title`, `publication_year`, `price`, `stock`, `restock_threshold`, `restock_amount`, `is_active`, `publisher_id`, `category_id` | `isbn` is unique. `restock_threshold` defaults to 5 and `restock_amount` to 20 |
| `book_author`       | `book_id`, `author_id`                                                                                    | Links books to authors; a book can have several. Each pair is unique |
| `app_cartitem`      | `user_id`, `book_id`, `quantity`                                                                          | One row per book in a cart. Each (user, book) pair is unique |
| `app_userorder`     | `user_id`, `order_date`                                                                                   | A checked-out cart. The total is calculated from its items |
| `app_userorderitem` | `order_id`, `book_id`, `quantity`, `unit_price`                                                           | `unit_price` is the book's price at checkout |
| `app_bookorder`     | `book_id`, `quantity`, `unit_price`, `order_date`, `received_date`, `status`                              | Restock order placed with a publisher. `received_date` is empty until the order is received. `status` is a generated column calculated by MySQL: `pending` while `received_date` is empty, `received` after |

### Constraints

| Table               | Constraint                       | Rule |
| ------------------- | -------------------------------- | ---- |
| `app_user`          | `customer_contact_required`      | `phone` and `shipping_address` are non-empty, unless `is_staff` |
| `app_user`          | `user_identification_required`   | `first_name`, `last_name` and `email` are non-empty |
| `app_book`          | `book_stock_non_negative`        | `stock >= 0` |
| `app_book`          | `book_restock_amount_positive`   | `restock_amount >= 1` |
| `book_author`       | `unique_book_author`             | (`book_id`, `author_id`) is unique |
| `app_cartitem`      | `unique_cart_line`               | (`user_id`, `book_id`) is unique |
| `app_cartitem`      | `cart_quantity_positive`         | `quantity >= 1` |
| `app_userorderitem` | `unique_user_order_line`         | (`order_id`, `book_id`) is unique |
| `app_userorderitem` | `user_order_quantity_positive`   | `quantity >= 1` |
| `app_bookorder`     | `order_quantity_gte_1`           | `quantity >= 1` |
| `app_bookorder`     | `order_unit_price_gte_0`         | `unit_price >= 0` |
| `app_bookorder`     | `book_order_received_after_ordered` | `received_date` is empty, or on or after `order_date` |

Foreign keys to books, publishers, categories, authors and users use `ON DELETE PROTECT`, so rows that orders or books still use can't be deleted. Cart items and `book_author` rows are deleted together with their book, and order items with their order. Users and books are soft-deleted: deleting them sets `is_active` to false.

### Triggers

`book_reorder_after_update` runs after each update on `app_book`. It inserts a `pending` row into `app_bookorder` when all of these are true:

- the book is active,
- its stock went from at or above `restock_threshold` to below it,
- it has no other `pending` order.

The order quantity is the book's `restock_amount`.

Negative stock is blocked by the `book_stock_non_negative` check constraint, not by a trigger. MySQL enforces check constraints from version 8.0.16.

## API

All paths are under `/api/`, with no trailing slash. The Access column lists who can call each endpoint:

- public: anyone, no token needed.
- user: any logged-in user.
- admin: users with `is_staff`.

List endpoints return 20 results per page; use `?page=` to get more pages, or `?page_size=` (up to 100) to change the page size. Endpoints marked "Searchable" take `?q=`. The search terms are separated by spaces, and each term must match at least one of the listed fields, ignoring case.

Endpoints marked "Filters" also take exact-match parameters, which can be combined with each other and with `?q=`. An invalid value gives 400.

### Auth

| Method | Endpoint       | Access | Notes |
| ------ | -------------- | ------ | ----- |
| POST   | `/auth/signup` | public | Takes `username`, `password`, `email`, `first_name`, `last_name`, `phone`, `shipping_address`. Returns a token and the user |
| POST   | `/auth/login`  | public | Takes `username` and `password`. Returns a token and the user |
| POST   | `/auth/logout` | user   | Empties the user's cart and deletes the token |

### Users

| Method | Endpoint      | Access         | Notes |
| ------ | ------------- | -------------- | ----- |
| GET    | `/users`      | admin          | Searchable by username, email, first and last name |
| GET    | `/users/me`   | user           | The logged-in user |
| GET    | `/users/{id}` | admin, or self |       |
| PATCH  | `/users/{id}` | admin, or self | Can change `password`, which is validated and hashed. `is_staff` and `is_active` are read-only |
| DELETE | `/users/{id}` | admin, or self | Soft delete |

### Books

| Method    | Endpoint      | Access | Notes |
| --------- | ------------- | ------ | ----- |
| GET       | `/books`      | public | Searchable by title, ISBN, author, category and publisher. Filters: `category`, `publisher` and `authors` (ids), and `is_active`. Results include `stock`. Only admins see deleted books |
| GET       | `/books/{id}` | public | Deleted books give 404, except for admins |
| POST      | `/books`      | admin  | `authors` is a list of author ids. `restock_threshold` and `restock_amount` are optional |
| PUT/PATCH | `/books/{id}` | admin  | Stock can't go below 0. Setting `is_active` back to true restores a deleted book |
| DELETE    | `/books/{id}` | admin  | Soft delete |

Book responses include `authors` (ids) and `authors_detail` (ids and names), plus `publisher_name` and `category_name` next to the `publisher` and `category` ids. `restock_threshold` and `restock_amount` are only included for admins.

### Authors

| Method    | Endpoint        | Access | Notes |
| --------- | --------------- | ------ | ----- |
| GET       | `/authors`      | public | Searchable by name |
| GET       | `/authors/{id}` | public |       |
| POST      | `/authors`      | admin  |       |
| PUT/PATCH | `/authors/{id}` | admin  |       |
| DELETE    | `/authors/{id}` | admin  | 409 if a book still uses it |

### Categories

The same endpoints and access as authors, under `/categories`.

### Publishers

The same endpoints and access as authors, under `/publishers`. GET returns different fields depending on who calls it:

- Admins get `id`, `name`, `phone` and `shipping_address`.
- Everyone else gets only `id` and `name`.

### Cart

| Method | Endpoint             | Access | Notes |
| ------ | -------------------- | ------ | ----- |
| GET    | `/cart`              | user   | Items with the book id, unit price, stock and line total, and the cart total |
| POST   | `/cart/items`        | user   | Takes `isbn` and `quantity`. Adding a book that's already in the cart increases its quantity. Deleted books are rejected |
| PATCH  | `/cart/items/{isbn}` | user   | Sets the quantity |
| DELETE | `/cart/items/{isbn}` | user   | Removes the book from the cart |

### User Orders

| Method | Endpoint            | Access          | Notes |
| ------ | ------------------- | --------------- | ----- |
| GET    | `/user_orders`      | user            | Newest first. Customers see their own orders, admins see all of them. Searchable by order id, username, and book ISBN and title. Filters: `user` (id), `start` and `end` (dates, `YYYY-MM-DD`, both inclusive) |
| GET    | `/user_orders/{id}` | admin, or owner | Order id, date and total, plus each book's ISBN, title, quantity, unit price and line total |
| POST   | `/user_orders`      | user            | Checkout. Takes `card_number` and `expiry` (`MM/YY`) |

Checkout:

- The card number must pass the Luhn check, and the card must not be expired. Card details are not stored.
- The order is placed only if every book in the cart is active and has enough stock. Otherwise the response is 400 with the ISBNs of the books that failed, and nothing changes.
- On success, the books are taken out of stock and the cart is emptied.

### Book Orders

Restock orders placed with publishers. Most are created by the `book_reorder_after_update` trigger; admins can also place them by hand.

| Method | Endpoint                    | Access | Notes |
| ------ | --------------------------- | ------ | ----- |
| GET    | `/book_orders`              | admin  | Newest first. Searchable by ISBN, title and order id. Filters: `status` (`pending` or `received`), `book__isbn`, `ordered_start` and `ordered_end`, `received_start` and `received_end` (dates, `YYYY-MM-DD`, both inclusive) |
| GET    | `/book_orders/{id}`         | admin  |       |
| POST   | `/book_orders`              | admin  | Takes `book` (id) and `quantity`. `unit_price` is copied from the book |
| PATCH  | `/book_orders/{id}`         | admin  | Pending orders only. Received orders give 400 |
| POST   | `/book_orders/{id}/receive` | admin  | Sets `received_date` to today, which makes the status `received`, and adds the quantity to the book's stock. 409 if already received |

### Reports

| Method | Endpoint                            | Access | Notes                                                        |
| ------ | ----------------------------------- | ------ | ------------------------------------------------------------ |
| GET    | `/reports/sales?start=&end=`        | admin  | `start` and `end` are required dates (`YYYY-MM-DD`, both inclusive). Returns `books_sold` and `total_price`, using each book's price at the time of sale |
| GET    | `/reports/top-customers`            | admin  | Top 5 customers by total spent over the last 90 days. Each has `id`, `username`, `first_name`, `last_name`, `order_count` and `total_spent` |
| GET    | `/reports/top-books?category=`      | admin  | `category` is a required category id. Top 3 books by copies sold in that category, all time, including deleted books. Each has `id`, `isbn`, `title` and `copies_sold` |

The number of times a book has been ordered from publishers is the `count` in `GET /book_orders?book__isbn=`.

Pending publisher orders are listed with `GET /book_orders?status=pending`.
