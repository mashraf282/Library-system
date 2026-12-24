# Demo Data

`python manage.py migrate` loads the demo data through two migrations:

- `0009_seed_categories` adds the five book categories.
- `0010_sample_data` adds the accounts, books and orders described below.

Customer order dates are calculated from the day the migration runs, so the reports always have recent data. To start over with fresh data, delete the database with `docker compose down -v`, start it again, and run `python manage.py migrate`.

## Accounts

### Admin

| Username | Password     | Email               |
| -------- | ------------ | ------------------- |
| `admin`  | `admin12345` | `admin@example.com` |

The admin can also log in to the Django admin at `/admin/`.

### Customers

Every customer's password is `password123`.

| Username  | Name           | Email                 | Phone         | Shipping address           |
| --------- | -------------- | --------------------- | ------------- | -------------------------- |
| `omar`    | Omar Hassan    | `omar@example.com`    | `01011111111` | 12 Fouad St, Alexandria    |
| `mona`    | Mona Adel      | `mona@example.com`    | `01022222222` | 5 Tahrir Sq, Cairo         |
| `youssef` | Youssef Kamal  | `youssef@example.com` | `01033333333` | 33 Corniche Rd, Alexandria |
| `salma`   | Salma Fathy    | `salma@example.com`   | `01044444444` | 8 Nile St, Giza            |
| `karim`   | Karim Nabil    | `karim@example.com`   | `01055555555` | 21 Port Said St, Alexandria |
| `laila`   | Laila Samir    | `laila@example.com`   | `01066666666` | 47 Abbas St, Mansoura      |
| `hady`    | Hady Mostafa   | `hady@example.com`    | `01077777777` | 9 University Rd, Assiut    |
| `nour`    | Nour Ibrahim   | `nour@example.com`    | `01088888888` | 16 Sea St, Hurghada        |

Every customer has 3 to 7 past orders, spread over the last 180 days. Two customers have items in their cart:

- `omar`: 1 copy of Cosmos and 2 of The Silk Roads.
- `salma`: 1 copy of Sapiens.

Logging out empties the cart, so these items are gone after the first logout.

## Test Cards

Checkout accepts any card number that passes the Luhn check, with an expiry date (`MM/YY`) that hasn't passed yet. Card details are not stored.

| Card number        | Expiry  | Result                     |
| ------------------ | ------- | -------------------------- |
| `4242424242424242` | `12/30` | Accepted                   |
| `5555555555554444` | `12/30` | Accepted                   |
| `378282246310005`  | `12/30` | Accepted                   |
| `4242424242424241` | `12/30` | Rejected: invalid number   |
| `4242424242424242` | `01/20` | Rejected: expired          |

## Books

| ISBN            | Title                           | Category  | Price | Stock | Threshold | Restock amount | Notes |
| --------------- | ------------------------------- | --------- | ----- | ----- | --------- | -------------- | ----- |
| `9780000000001` | A Brief History of Time         | Science   | 18.99 | 40    | 5         | 20             |       |
| `9780000000002` | Cosmos                          | Science   | 16.50 | 25    | 5         | 20             |       |
| `9780000000003` | The Selfish Gene                | Science   | 14.00 | 30    | 5         | 20             |       |
| `9780000000004` | The Feynman Lectures on Physics | Science   | 55.00 | 6     | 5         | 10             | Three authors. Stock is 1 above the threshold, for the trigger demo below |
| `9780000000005` | The Story of Art                | Art       | 39.95 | 15    | 4         | 15             |       |
| `9780000000006` | Ways of Seeing                  | Art       | 11.99 | 3     | 5         | 25             | Below its threshold, with a pending restock order |
| `9780000000007` | Art: A Visual History           | Art       | 29.00 | 20    | 5         | 20             |       |
| `9780000000008` | The World's Religions           | Religion  | 17.99 | 18    | 5         | 20             |       |
| `9780000000009` | A History of God                | Religion  | 19.00 | 12    | 5         | 20             |       |
| `9780000000010` | Sapiens                         | History   | 24.99 | 50    | 10        | 30             |       |
| `9780000000011` | Guns, Germs, and Steel          | History   | 21.00 | 22    | 5         | 20             |       |
| `9780000000012` | SPQR                            | History   | 20.00 | 4     | 5         | 20             | Below its threshold, with a pending restock order |
| `9780000000013` | The Silk Roads                  | History   | 22.50 | 16    | 5         | 20             |       |
| `9780000000014` | Prisoners of Geography          | Geography | 15.99 | 28    | 5         | 20             |       |
| `9780000000015` | The Revenge of Geography        | Geography | 18.00 | 9     | 5         | 20             |       |
| `9780000000016` | Maps: Their Untold Stories      | Geography | 26.00 | 0     | 3         | 10             | Two authors. Deleted, so only admins can see it |

There are six publishers: Penguin Books, Random House, Oxford University Press, HarperCollins, W. W. Norton and Basic Books.

## Restock Orders

Dates are counted back from the day the migration runs.

| Book                    | Quantity | Status   | Ordered     | Received    |
| ----------------------- | -------- | -------- | ----------- | ----------- |
| A Brief History of Time | 20       | received | 60 days ago | 55 days ago |
| Sapiens                 | 30       | received | 50 days ago | 42 days ago |
| The Story of Art        | 15       | received | 40 days ago | 30 days ago |
| Prisoners of Geography  | 20       | received | 25 days ago | 18 days ago |
| Ways of Seeing          | 25       | pending  | 4 days ago  |             |
| SPQR                    | 20       | pending  | 2 days ago  |             |

## Things to Try

- Trigger: log in as a customer and check out 2 copies of The Feynman Lectures on Physics. Stock goes from 6 to 4, below the threshold of 5, and the database trigger creates a pending restock order for 10 copies. As the admin, `GET /book_orders?status=pending` lists it.
- Confirming an order: as the admin, `POST /book_orders/{id}/receive` on the pending Ways of Seeing order. Its stock goes from 3 to 28, and the order's status changes to `received`.
- Stock check: put more copies of SPQR in the cart than are in stock (4). Checkout is rejected and nothing changes.
- Soft delete: Maps: Their Untold Stories appears for the admin but not for customers, and it still counts in the reports.
- Reports: `/reports/sales`, `/reports/top-customers` and `/reports/top-books` all return results. Every category has books with sales.
