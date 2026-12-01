CREATE TABLE students (
  id integer PRIMARY KEY,
  name text NOT NULL,
  internal_marks integer NOT NULL,
  external_marks integer NOT NULL,
  total_marks integer NOT NULL
);

INSERT INTO students (id, name, internal_marks, external_marks, total_marks) VALUES
  (1, 'Rahul', 91, 94, 95),
  (2, 'Priya', 96, 88, 92),
  (3, 'Amit', 82, 96, 89),
  (4, 'Neha', 88, 85, 86),
  (5, 'Karan', 74, 91, 83),
  (6, 'Sara', 79, 76, 78);
