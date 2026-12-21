# Backend

Django REST API for the library system.

## Setup

Create and activate a virtual environment, then install the dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

`mysqlclient` needs the MySQL/MariaDB client libraries installed on the system (for example `mariadb-libs` on Arch, `libmysqlclient-dev` on Debian/Ubuntu).

## Database

The MySQL database runs in Docker, using `docker-compose.yml` in the repository root. Run these from the repository root:

```bash
docker compose up -d      # start MySQL in the background
docker compose ps         # wait until the status shows "healthy"
docker compose down       # stop it (data is kept)
docker compose down -v    # stop it and delete all data
```

It listens on `127.0.0.1:3306` with database `library`, user `root` and password `root`. To change these, set `DB_NAME`, `DB_PASSWORD` or `DB_PORT` in a `.env` file next to `docker-compose.yml`, and update `DATABASES` in `config/settings.py` to match.

To open a SQL shell:

```bash
mysql -h 127.0.0.1 -uroot -proot library
```

## Running

With the database running and the venv active, from `backend/`:

```bash
python manage.py migrate           # create or update the tables
python manage.py createsuperuser   # first time only: create an admin account
python manage.py runserver
```

The API is served at http://127.0.0.1:8000/api/ and the Django admin at http://127.0.0.1:8000/admin/.

Run `python manage.py migrate` again whenever you pull changes that include new migrations.

## Changing Models

After editing `app/models.py`:

```bash
python manage.py makemigrations   # generates a file in app/migrations/
python manage.py migrate          # applies it to the database
```

- Commit the generated migration files together with the model change.
- Never edit a migration that has already been pushed. Make a new one instead.
- Database triggers are added as raw SQL in migrations (`migrations.RunSQL`). Create an empty migration for them with `python manage.py makemigrations app --empty -n <name>`.
- To see the SQL a migration runs: `python manage.py sqlmigrate app <number>`.

## Calling the API

The endpoints are listed in the [main README](../README.md#api). Paths have no trailing slash, and all are under `/api/`.

Most endpoints require a token. Get one from `/api/auth/login` (or `/api/auth/signup`) and send it in the `Authorization` header with the prefix `Token`, not `Bearer`:

```bash
curl -X POST http://127.0.0.1:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "<username>", "password": "<password>"}'

curl http://127.0.0.1:8000/api/users/me -H "Authorization: Token <token>"
```

## Troubleshooting

- **The MySQL container will not start, or port 3306 is already in use:** a local MySQL or MariaDB server is running. Stop it (for example `sudo systemctl stop mariadb`).
- **`Can't connect to local server through socket`:** `HOST` in `DATABASES` must be `127.0.0.1`, not `localhost`. With `localhost` the client tries a Unix socket instead of the container's port.
- **`You do not have the SUPER privilege and binary logging is enabled` (error 1419) when creating triggers:** the container already sets `log-bin-trust-function-creators`. If you use your own MySQL server instead, run `SET GLOBAL log_bin_trust_function_creators = 1;` as root.
- **`DisallowedHost` when sending test requests from `python manage.py shell`:** send them with the host set to `localhost`, for example `APIClient(HTTP_HOST="localhost")` (`from rest_framework.test import APIClient`).

## Updating Dependencies

After installing a new package with the venv active, save the updated package list:

```bash
pip freeze > requirements.txt
```

Commit `requirements.txt`. Do not commit `.venv/`.
