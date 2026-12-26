# Demo Data

`python manage.py migrate` loads the demo data through three migrations:

- `0009_seed_categories` adds the five book categories.
- `0010_sample_data` adds the first set of accounts, books and orders described below.
- `0011_more_sample_data` adds more of each, so lists span several pages and the reports have a full year of sales.

Customer order dates are calculated from the day the migration runs, so the reports always have recent data. To start over with fresh data, delete the database with `docker compose down -v`, start it again, and run `python manage.py migrate`.

## Accounts

### Admins

| Username  | Password     | Email                 |
| --------- | ------------ | --------------------- |
| `admin`   | `admin12345` | `admin@example.com`   |
| `manager` | `admin12345` | `manager@example.com` |

Both admins can also log in to the Django admin at `/admin/`.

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
| `ahmed`   | Ahmed Fouad    | `ahmed@example.com`   | `01100000001` | 3 Gleem St, Alexandria     |
| `fatma`   | Fatma Zaki     | `fatma@example.com`   | `01100000002` | 14 Mohandessin St, Giza    |
| `mahmoud` | Mahmoud Saleh  | `mahmoud@example.com` | `01100000003` | 7 Saad Zaghloul St, Tanta  |
| `rana`    | Rana Helmy     | `rana@example.com`    | `01100000004` | 22 Roushdy St, Alexandria  |
| `tarek`   | Tarek Eid      | `tarek@example.com`   | `01100000005` | 40 Makram Ebeid St, Cairo  |
| `dina`    | Dina Hamdy     | `dina@example.com`    | `01100000006` | 11 Canal St, Ismailia      |
| `sherif`  | Sherif Lotfy   | `sherif@example.com`  | `01100000007` | 5 Gomhoreya St, Port Said  |
| `yasmin`  | Yasmin Gamal   | `yasmin@example.com`  | `01100000008` | 18 Zamalek St, Cairo       |
| `amr`     | Amr Shawky     | `amr@example.com`     | `01100000009` | 30 Smouha St, Alexandria   |
| `heba`    | Heba Mansour   | `heba@example.com`    | `01100000010` | 9 Station St, Zagazig      |
| `mostafa` | Mostafa Ragab  | `mostafa@example.com` | `01100000011` | 26 Temple St, Luxor        |
| `reem`    | Reem Ashraf    | `reem@example.com`    | `01100000012` | 4 Nile Corniche, Aswan     |

The first eight customers have 3 to 7 past orders each, spread over the last 180 days. The other twelve have 4 to 10 each, spread over the last year. `ahmed` and `rana` also have 6 to 9 extra orders in the last 90 days, so they top the customer report. These customers have items in their cart:

- `omar`: 1 copy of Cosmos and 2 of The Silk Roads.
- `salma`: 1 copy of Sapiens.
- `ahmed`: 1 copy of Homo Deus and 2 of The Power of Geography.
- `dina`: 1 copy of Mere Christianity.
- `amr`: 3 copies of The Elegant Universe (only 2 in stock) and 1 of A Brief History of Time.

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
| `9780000000017` | Pale Blue Dot | Science | 17.00 | 22 | 5 | 20 | Second Carl Sagan book |
| `9780000000018` | The Blind Watchmaker | Science | 15.50 | 19 | 5 | 20 | Second Richard Dawkins book |
| `9780000000019` | The Universe in a Nutshell | Science | 23.00 | 14 | 5 | 15 | Second Stephen Hawking book |
| `9780000000020` | The Gene: An Intimate History | Science | 21.99 | 27 | 5 | 20 |  |
| `9780000000021` | The Elegant Universe | Science | 18.50 | 2 | 5 | 20 | Below its threshold, with a pending restock order |
| `9780000000022` | Surely You're Joking, Mr. Feynman! | Science | 14.99 | 33 | 5 | 20 | Two authors, one shared with The Feynman Lectures |
| `9780000000023` | The Shock of the New | Art | 24.00 | 11 | 4 | 15 |  |
| `9780000000024` | Interaction of Color | Art | 35.00 | 8 | 3 | 10 |  |
| `9780000000025` | Steal Like an Artist | Art | 12.99 | 45 | 10 | 30 |  |
| `9780000000026` | Art and Visual Perception | Art | 31.50 | 10 | 4 | 15 |  |
| `9780000000027` | The Power of Art | Art | 27.00 | 13 | 5 | 20 |  |
| `9780000000028` | The Case for God | Religion | 18.00 | 17 | 5 | 20 | Second Karen Armstrong book |
| `9780000000029` | Mere Christianity | Religion | 13.99 | 24 | 5 | 20 |  |
| `9780000000030` | The Varieties of Religious Experience | Religion | 16.00 | 9 | 3 | 10 |  |
| `9780000000031` | Zealot | Religion | 19.50 | 15 | 5 | 20 |  |
| `9780000000032` | The Power of Myth | Religion | 17.50 | 3 | 5 | 20 | Two authors. Below its threshold, with a pending restock order |
| `9780000000033` | Homo Deus | History | 25.99 | 38 | 10 | 30 | Second Yuval Noah Harari book |
| `9780000000034` | Collapse | History | 22.00 | 18 | 5 | 20 | Second Jared Diamond book |
| `9780000000035` | The New Silk Roads | History | 16.99 | 21 | 5 | 20 | Second Peter Frankopan book |
| `9780000000036` | The Guns of August | History | 18.99 | 12 | 5 | 20 |  |
| `9780000000037` | Team of Rivals | History | 29.99 | 7 | 5 | 15 |  |
| `9780000000038` | The Rise and Fall of the Third Reich | History | 34.00 | 5 | 3 | 10 | Deleted, so only admins can see it |
| `9780000000039` | The Power of Geography | Geography | 19.99 | 26 | 5 | 20 | Second Tim Marshall book |
| `9780000000040` | Atlas of Remote Islands | Geography | 24.50 | 10 | 4 | 15 |  |
| `9780000000041` | On Looking | Geography | 15.00 | 14 | 5 | 20 |  |
| `9780000000042` | The Geography of Bliss | Geography | 16.50 | 20 | 5 | 20 |  |
| `9780000000043` | Why Geography Matters | Geography | 28.00 | 6 | 5 | 15 |  |

There are ten publishers: Penguin Books, Random House, Oxford University Press, HarperCollins, W. W. Norton, Basic Books, Thames & Hudson, Yale University Press, Scribner and Vintage Books.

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
| Pale Blue Dot | 20 | received | 120 days ago | 114 days ago |
| The Gene: An Intimate History | 20 | received | 95 days ago | 88 days ago |
| Steal Like an Artist | 30 | received | 80 days ago | 76 days ago |
| Homo Deus | 30 | received | 70 days ago | 61 days ago |
| Homo Deus | 30 | received | 20 days ago | 15 days ago |
| Mere Christianity | 20 | received | 45 days ago | 40 days ago |
| The Power of Geography | 20 | received | 35 days ago | 29 days ago |
| Team of Rivals | 15 | received | 12 days ago | 6 days ago |
| The Elegant Universe | 20 | pending | 3 days ago |  |
| The Power of Myth | 20 | pending | 1 day ago |  |

## Things to Try

- Trigger: log in as a customer and check out 2 copies of The Feynman Lectures on Physics. Stock goes from 6 to 4, below the threshold of 5, and the database trigger creates a pending restock order for 10 copies. As the admin, `GET /book_orders?status=pending` lists it.
- Confirming an order: as the admin, `POST /book_orders/{id}/receive` on the pending Ways of Seeing order. Its stock goes from 3 to 28, and the order's status changes to `received`.
- Stock check: put more copies of SPQR in the cart than are in stock (4). Checkout is rejected and nothing changes. `amr`'s cart already has this problem with The Elegant Universe, before their first logout.
- Pagination: there are 42 books for customers and 43 for admins, so `/books` has three pages at the default page size of 20.
- Soft delete: Maps: Their Untold Stories appears for the admin but not for customers, and it still counts in the reports.
- Reports: `/reports/sales`, `/reports/top-customers` and `/reports/top-books` all return results. Every category has books with sales.
