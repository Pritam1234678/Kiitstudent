# Student Finder

A lightweight, responsive student lookup site built with plain HTML, CSS and JavaScript.

## Features
- Search by student name or roll number
- Instant client-side filtering
- Responsive layout
- JSON data file with only `name` and `rollNumber`
- No server, database, login, or build step required

## Run locally
Open `index.html` using a static file server:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Data
The complete student dataset belongs at `data/students.json` and is generated from the four Welcome Ceremony spreadsheets (Day 1–Day 4). Exact duplicate name/roll pairs are deduplicated; conflicting name/roll pairs are retained rather than guessed.
