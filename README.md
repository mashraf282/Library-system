# Library System

## Tech Stack

| Layer    | Technology |
| -------- | ---------- |
| Database | MySQL      |
| Backend  | Django     |
| Frontend | React      |

## Database Tables

- `book`
- `categories`
- `user`
- `book_order`
- `user_order`

## API

The Access column lists who can call each endpoint.

### Auth

| Method | Endpoint       | Access | Notes |
| ------ | -------------- | ------ | ----- |
| POST   | `/auth/login`  | public |       |
| POST   | `/auth/logout` | user   |       |
| POST   | `/auth/signup` | public |       |

### Users

| Method | Endpoint                         | Access         | Notes       |
| ------ | -------------------------------- | -------------- | ----------- |
| GET    | `/users?q=&page=&search=`        | admin          |             |
| GET    | `/users/me`                      | user           |             |
| GET    | `/users/{id}`                    | admin, or self |             |
| PATCH  | `/users/{id}`                    | admin, or self |             |
| DELETE | `/users/{id}`                    | admin, or self | Soft delete |

### Books

| Method | Endpoint                                   | Access | Notes                  |
| ------ | ------------------------------------------ | ------ | ---------------------- |
| GET    | `/books?q=&author=&category=&page=&search=` | public |                        |
| GET    | `/books/{id}`                              | public |                        |
| POST   | `/books`                                   | admin  |                        |
| PATCH  | `/books/{id}`                              | admin  | Price, stock, etc.     |
| DELETE | `/books/{id}`                              | admin  | Soft delete            |

### Categories

| Method | Endpoint      | Access | Notes |
| ------ | ------------- | ------ | ----- |
| GET    | `/categories` | public |       |

### Book Orders

| Method | Endpoint                               | Access | Notes                                                  |
| ------ | -------------------------------------- | ------ | ------------------------------------------------------ |
| GET    | `/book_orders?book_id=&status=&page=`  | admin  | Newest first                                           |
| GET    | `/book_orders/{id}`                    | admin  |                                                        |
| POST   | `/book_orders`                         | admin  |                                                        |
| PATCH  | `/book_orders/{id}`                    | admin  | Setting status to `received` adds the quantity to stock |

### User Orders

| Method | Endpoint                                        | Access            | Notes                                                              |
| ------ | ----------------------------------------------- | ----------------- | ------------------------------------------------------------------ |
| GET    | `/user_orders?user_id=&book_id=&status=&page=`  | user              | Newest first                                                       |
| GET    | `/user_orders/{id}`                             | admin, or owner   |                                                                    |
| POST   | `/user_orders`                                  | user              | Checks out the cart, empties it, and takes the books out of stock |
| PATCH  | `/user_orders/{id}`                             | admin, or owner   |                                                                    |

### Stats

| Method | Endpoint                                  | Access | Notes |
| ------ | ----------------------------------------- | ------ | ----- |
| GET    | `/stats/books/{id}`                       | admin  |       |
| GET    | `/stats/top-books?category=&period=&limit=` | admin  |       |
| GET    | `/stats/top-users?period=&limit=`         | admin  |       |
