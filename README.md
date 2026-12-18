# Library System

## Tech Stack

| Layer    | Technology |
| -------- | ---------- |
| Database | MySQL      |
| Backend  | Django     |
| Frontend | React      |

## Database Tables

- `book`
- `category`
- `author`
- `book_author`
- `publisher`
- `user`
- `cart_item`
- `book_order`
- `user_order`
- `user_order_item`

## API

The Access column lists who can call each endpoint.

### Auth

| Method | Endpoint       | Access | Notes                                                                                      |
| ------ | -------------- | ------ | ------------------------------------------------------------------------------------------ |
| POST   | `/auth/login`  | public |                                                                                            |
| POST   | `/auth/logout` | user   | Empties the user's cart                                                                    |
| POST   | `/auth/signup` | public | Takes `username`, `password`, `first_name`, `last_name`, `email`, `phone_num`, `shipping_address` |

### Users

| Method | Endpoint             | Access         | Notes       |
| ------ | -------------------- | -------------- | ----------- |
| GET    | `/users?q=&page=`    | admin          |             |
| GET    | `/users/me`          | user           |             |
| GET    | `/users/{id}`        | admin, or self |             |
| PATCH  | `/users/{id}`        | admin, or self |             |
| DELETE | `/users/{id}`        | admin, or self | Soft delete |

### Books

| Method | Endpoint                                             | Access | Notes                                                    |
| ------ | ---------------------------------------------------- | ------ | -------------------------------------------------------- |
| GET    | `/books?q=&author=&category=&publisher=&page=`       | public | `q` matches ISBN or title; results include `stock`       |
| GET    | `/books/{isbn}`                                      | public | Includes `stock`                                         |
| POST   | `/books`                                             | admin  | Includes `stock` and `threshold`                         |
| PATCH  | `/books/{isbn}`                                      | admin  | Price, stock, threshold, etc.; stock cannot go negative  |
| DELETE | `/books/{isbn}`                                      | admin  | Soft delete                                              |

### Categories

| Method | Endpoint      | Access | Notes |
| ------ | ------------- | ------ | ----- |
| GET    | `/categories` | public |       |

### Publishers

| Method | Endpoint      | Access | Notes |
| ------ | ------------- | ------ | ----- |
| GET    | `/publishers` | public |       |
| POST   | `/publishers` | admin  |       |

### Authors

| Method | Endpoint   | Access | Notes |
| ------ | ---------- | ------ | ----- |
| GET    | `/authors` | public |       |
| POST   | `/authors` | admin  |       |

### Cart

| Method | Endpoint             | Access | Notes                                    |
| ------ | -------------------- | ------ | ---------------------------------------- |
| GET    | `/cart`              | user   | Items with individual and total prices   |
| POST   | `/cart/items`        | user   | Takes `isbn` and `quantity`              |
| PATCH  | `/cart/items/{isbn}` | user   | Changes the quantity                     |
| DELETE | `/cart/items/{isbn}` | user   |                                          |

### Book Orders

Replenishment orders from publishers. A database trigger creates one, with a fixed quantity, when a book's stock drops below its threshold.

| Method | Endpoint                           | Access | Notes                                                    |
| ------ | ---------------------------------- | ------ | -------------------------------------------------------- |
| GET    | `/book_orders?isbn=&status=&page=` | admin  | Newest first; `status` is `pending` or `confirmed`       |
| GET    | `/book_orders/{id}`                | admin  |                                                          |
| POST   | `/book_orders/{id}/confirm`        | admin  | Sets status to `confirmed`, which adds the quantity to stock |

### User Orders

| Method | Endpoint                               | Access          | Notes                                                                                                   |
| ------ | -------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------- |
| GET    | `/user_orders?user_id=&isbn=&page=`    | user            | Newest first; customers only see their own orders, `user_id` is admin only                             |
| GET    | `/user_orders/{id}`                    | admin, or owner | Order number, date, each book's ISBN, title, quantity and price, and the order total                   |
| POST   | `/user_orders`                         | user            | Takes a credit card number and expiry date, which are validated and not stored. Checks out the cart, empties it, and takes the books out of stock |

### Reports

| Method | Endpoint                            | Access | Notes                                                        |
| ------ | ----------------------------------- | ------ | ------------------------------------------------------------ |
| GET    | `/reports/sales?start=&end=`        | admin  | Total books sold and total price in the date range           |
| GET    | `/reports/top-customers`            | admin  | Top 5 customers by total purchase amount, last 3 months      |
| GET    | `/reports/top-books?category=`      | admin  | Top 3 books by copies sold in the category                   |
| GET    | `/reports/books/{isbn}/order-count` | admin  | Number of replenishment orders placed for the book           |

Pending publisher orders are listed with `GET /book_orders?status=pending`.
