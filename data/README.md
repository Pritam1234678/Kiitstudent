# Student data

Place the generated `students.json` file in this folder. The site loads it from `./data/students.json` at runtime. The expected format is an array of objects with exactly these fields:

```json
[
  { "name": "Student Name", "rollNumber": "2300000" }
]
```

The original generated dataset is not committed yet because it is a large generated data file. Once `students.json` is added here, the search page will work.