# Student Finder

A lightweight, responsive student lookup site built with plain HTML, CSS and JavaScript.

## Features
- Search by student name or roll number
- Instant client-side filtering
- Responsive layout
- JSON data file with only `name` and `rollNumber`
- No server, database, login, or build step required

## Run locally
Open `index.html` in a browser. For best results, serve this folder with any static file server because the app fetches `data/students.json`.

Example:
```bash
python -m http.server 8000
```
Then visit http://localhost:8000.

## Deploy
Import this repository into Vercel as a static site. No build command is required; the output directory is `.`.

## Data source
The JSON was extracted from the four supplied Welcome Ceremony spreadsheets (Day 1–Day 4). Exact duplicate name/roll pairs were deduplicated. Where one roll number appeared with different names, both pairs were retained rather than guessing which one is correct.

Records: 9286
Conflicting roll numbers retained as separate entries: 4
