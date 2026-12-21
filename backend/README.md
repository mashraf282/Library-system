# Backend

Django REST API for the library system.

## Setup

Create and activate a virtual environment, then install the dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Updating Dependencies

After installing a new package with the venv active, save the updated package list:

```bash
pip freeze > requirements.txt
```

Commit `requirements.txt`. Do not commit `.venv/`.
