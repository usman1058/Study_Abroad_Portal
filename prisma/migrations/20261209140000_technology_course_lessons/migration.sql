BEGIN;

CREATE TEMP TABLE technology_course_blueprints (
  course_id text PRIMARY KEY, original_description_md5 text, first_class date,
  schedule text, introduction text, outcomes text, assessment text
) ON COMMIT DROP;

INSERT INTO technology_course_blueprints VALUES
('python-programming', '7362c483d48efe34a642af9c94d3d69f', DATE '2027-01-12',
 'Proposed workshop: Tuesdays, 6:00–7:30 PM Pakistan time. Complete one practice exercise between classes.',
 'Learn Python by building small utilities that solve real problems. You will start with a command-line calculator and finish with an expense report that reads and validates a CSV file.',
 '- Write Python 3 programs that use conditions, loops, lists, dictionaries, and functions.
- Read CSV and JSON records, handle invalid input, and write a report.
- Test normal and problematic inputs and explain how your program behaves.',
 'Submit an expense summarizer, sample input and output, and a README showing how to run it. Include tests for missing values, invalid amounts, and at least two categories.'),
('full-stack-development', '99ceb41c78a57b5d950a2d01018dd7a8', DATE '2027-01-14',
 'Proposed workshop: Thursdays, 6:00–7:30 PM Pakistan time. Each class ends with a project milestone.',
 'Build an accessible task tracker in stages. Begin with a responsive interface, then connect it to React, a Node.js API, and PostgreSQL. The final milestone is a working deployment using test data.',
 '- Build accessible, responsive forms and handle loading, empty, and error states.
- Design a Node.js API and use parameterized queries to store and retrieve data in PostgreSQL.
- Verify that authenticated users can access only their own tasks and test the main application flows.',
 'Submit a hosted or locally reproducible task tracker, a setup guide, and a short demo. Show task creation, validation errors, ownership checks with two test accounts, and recovery from a failed request.'),
('ai-fundamentals', 'f7fb8a1093faeefb5c70b295465af593', DATE '2027-01-16',
 'Proposed workshop: Saturdays, 6:00–7:30 PM Pakistan time. Each week includes a guided notebook or evaluation exercise.',
 'Learn to choose and evaluate AI methods through small exercises with public or synthetic data. You will compare baseline rules with a classifier and test how generative AI handles evidence and uncertainty.',
 '- Define a measurable AI task and select a baseline.
- Split and review data, report precision and recall, and investigate errors.
- Compare generative AI responses on a fixed evaluation set and identify where human review is needed.',
 'Submit a reproducible classification notebook and a short results brief. Include your data split, baseline, metrics, two failure cases, and a decision about when a human should review the output.');

CREATE TEMP TABLE technology_course_lessons (
  course_id text, week integer, title text, concept text, practice text, checkpoint text,
  PRIMARY KEY (course_id, week)
) ON COMMIT DROP;

INSERT INTO technology_course_lessons VALUES
('python-programming', 1, 'Setup, types, and arithmetic',
 'Run python --version, then create a file named budget.py and run it with python budget.py. input() returns text. Convert numeric input before arithmetic, and keep output labels readable with a formatted string.',
 'Read three expenses and a budget. Print the total and remaining balance to two decimal places. Use inputs 12.50, 20, and 7.50 with a budget of 50 and verify that the total is 40.00 and the balance is 10.00.',
 'Submit budget.py and a second example where expenses exceed the budget. Explain which variables are strings and which are numbers.'),
('python-programming', 2, 'Decisions and loops',
 'Use if/elif/else for mutually exclusive outcomes, a for loop over a known list, and a while loop for repeated input. Avoid infinite loops by making the exit condition explicit.',
 'Create a loop that reads expenses until the user types done. Skip blank entries. At the end, display whether total spending is below, equal to, or above the budget.',
 'Show a run with no expenses, a run exactly at budget, and a run above budget. Describe how the loop exits.'),
('python-programming', 3, 'Lists and dictionaries',
 'Represent one expense as a dictionary with category and amount keys. Store many expenses in a list. Use totals.get(category, 0) to initialize a running total for a previously unseen category.',
 'Group food 12.50, transport 5.00, and food 7.50 into category totals. Sort the report by descending total and use the category name as the tie-breaker.',
 'The expected report shows food 20.00 before transport 5.00. Add a third category with the same total and show your sort order.'),
('python-programming', 4, 'Functions and modules',
 'Prefer functions that accept inputs and return values. Keep user input and printing in main(), and guard it with if __name__ == "__main__" so tests can import your functions.',
 'Extract parse_amount, summarize_expenses, and format_report. Move report formatting to a second module. Add assertions or unittest cases for an empty list and repeated categories.',
 'Run your tests and show that importing the module does not open the command-line prompt.'),
('python-programming', 5, 'CSV, JSON, and validation',
 'Open files with UTF-8 and use csv.DictReader for header-based records. For money, use Decimal. Handle missing files, invalid decimals, and blank categories as separate cases.',
 'Read a CSV with date, category, amount columns. Keep valid rows and report invalid row numbers. Save category totals to JSON using formatted strings for Decimal values.',
 'Provide a sample CSV with one malformed amount and one blank category. Show valid totals and the two rejected row numbers.'),
('python-programming', 6, 'Expense report project',
 'Tie the import, summary, and export functions together with argparse. Keep the calculation independent of the command line so it can be tested and reused.',
 'Finish the expense summarizer with an input file, an optional output file, and a summary sorted by category total. Return a clear error for an invalid filename and preserve valid rows when some records are rejected.',
 'Deliver code, sample CSV, expected report, test results, and a README with one command to run the program.'),
('full-stack-development', 1, 'Accessible responsive HTML and CSS',
 'Use landmarks, labels, and native buttons. Build mobile-first layouts with Grid or Flexbox and keep focus indicators visible. Check the page at phone and desktop widths.',
 'Build a task list with a labeled title input, a submit button, and a status field. Add a simple responsive layout for the list and form.',
 'Navigate the page by keyboard. Show that the form label is readable and that the layout fits a 360px screen without horizontal scrolling.'),
('full-stack-development', 2, 'JavaScript and asynchronous requests',
 'Use submit events and FormData for input. Handle rejected fetch promises as well as non-2xx HTTP responses. Treat loading, empty, success, and failure as separate states.',
 'Load tasks from a local JSON fixture. Render an empty-state prompt when no tasks exist and add a retry button for a simulated request error.',
 'Demonstrate success, empty data, and an error in DevTools. Verify that the retry clears the error after recovery.'),
('full-stack-development', 3, 'React components and forms',
 'Split reusable UI into components. Keep ownership of shared state in the closest common parent. Use stable IDs for list keys and treat state arrays as immutable.',
 'Create TaskForm, TaskList, and TaskRow components. Implement adding and completing tasks, with a visible filter for all, open, and complete.',
 'Show that completing a task updates the displayed filter and that an empty title produces an inline validation message.'),
('full-stack-development', 4, 'Node.js API design',
 'Use predictable HTTP methods and status codes. Keep validation at the boundary and return structured errors that the client can display.',
 'Build GET /tasks, POST /tasks, and PATCH /tasks/:id. Validate required text and allowed statuses. Use a local in-memory store for this exercise.',
 'Record one successful creation, one validation failure, and one missing-ID response, including status codes and example JSON.'),
('full-stack-development', 5, 'PostgreSQL data modeling',
 'Start with users and tasks tables, primary keys, and a foreign key from each task to its owner. Parameterize the SQL values instead of concatenating input.',
 'Create the schema and seed a few tasks for two test users. Write a query that filters by owner and status, then connect it to the list endpoint.',
 'Demonstrate a task persists after the API restarts and that the owner filter returns only the matching test records.'),
('full-stack-development', 6, 'Connect the app to the API',
 'Use one small API client for request and error handling. Keep form data visible when saving fails. Reflect successful responses from the server in the list.',
 'Replace mock calls with API requests to list, create, and complete tasks. Add loading and retry states and disable repeated submission while the request is pending.',
 'Demonstrate that a task survives refresh and that a failed save is recoverable without retyping its title.'),
('full-stack-development', 7, 'Sessions and ownership checks',
 'Keep authorization on the server. Associate each session with a user and include the owner ID in every query that loads or updates a private task.',
 'Add sign-in using your framework’s session mechanism. Test that signed-out users cannot access tasks and that each of two test accounts sees only its own data.',
 'Submit integration tests for successful sign-in, own-task access, and denial when a second account opens an out-of-scope task.'),
('full-stack-development', 8, 'Deployment and handoff',
 'Run migrations and tests before deploying. Use environment variables for credentials, document setup, and check failure paths with a clean test database.',
 'Deploy the tracker with demo data or record a local reproducible run. Polish the responsive view and demonstrate the create, complete, and filter flows.',
 'Provide a setup README, deployment or recording link, a list of key tests, and a demo showing the login and recovery flows.'),
('ai-fundamentals', 1, 'Problem framing and baselines',
 'Describe the input, prediction, user, and consequence of an incorrect result before selecting a model. A simple rule or majority decision is useful as a baseline.',
 'Label 20 synthetic helpdesk messages as billing or general. Compare a majority-class prediction with a rule that checks for words such as invoice or refund.',
 'Write the task statement, pick a baseline, and explain two examples where the rule could fail.'),
('ai-fundamentals', 2, 'Data quality and evaluation splits',
 'A training split is used to fit an approach and a held-out split is used to evaluate it. Avoid putting duplicate examples in both sets and keep labels consistent.',
 'Use a notebook to load a small synthetic CSV. Check missing values, duplicates, and class counts. Make a fixed train/test split and record its seed.',
 'Summarize how many rows you removed or corrected, then show the class distribution of both splits.'),
('ai-fundamentals', 3, 'Train and evaluate a classifier',
 'Transform text into word counts and train a simple scikit-learn classifier. Precision answers how many predicted positives are correct. Recall answers how many actual positives are found.',
 'Fit a text classifier using the training split. On the held-out split, compare it with your baseline using a confusion matrix, precision, and recall.',
 'Record the metrics and inspect two errors. Describe whether false positives or false negatives are more costly for your chosen task.'),
('ai-fundamentals', 4, 'Prompting and evidence checks',
 'A fluent answer can contain unsupported claims. Give the model a bounded source, request citations to that source, and allow an explicit answer of insufficient evidence.',
 'Use a short synthetic FAQ and six test questions. Compare a simple prompt with a source-constrained prompt on the same questions. Include two questions the FAQ cannot answer.',
 'Score correctness and unsupported claims in a table. Show at least one case where the two prompts behave differently.'),
('ai-fundamentals', 5, 'Privacy, fairness, and human review',
 'Evaluate the effect of model errors on different groups and writing styles. Use synthetic examples and keep private customer information out of prompts and evaluation files.',
 'Create paired synthetic messages that differ only in wording style. Compare predictions and identify when a human should review uncertain or high-impact decisions.',
 'Write a short risk log that gives an example failure, its consequence, and a practical review or escalation rule.'),
('ai-fundamentals', 6, 'Classification capstone',
 'Document data provenance, the baseline, split strategy, metrics, and limitations. Explain what would change your decision to use the model in a real workflow.',
 'Finish a public or synthetic text-classification notebook. Reproduce the metrics from a clean run and prepare a one-page summary with examples and a human review step.',
 'Submit the notebook and results brief. Include the baseline, precision and recall, two failure cases, and a recommendation supported by the evaluation.');

WITH syllabus AS (
  SELECT course_id, string_agg(format('- Week %s: %s', week, title), E'\n' ORDER BY week) AS weekly_outline
  FROM technology_course_lessons GROUP BY course_id
)
UPDATE "ShortCourse" AS course
SET "description" = concat_ws(E'\n\n', blueprint.introduction, '## What you will learn' || E'\n' || blueprint.outcomes,
  '## Weekly curriculum' || E'\n' || syllabus.weekly_outline, '## Final project' || E'\n' || blueprint.assessment)
FROM technology_course_blueprints AS blueprint JOIN syllabus USING (course_id)
WHERE course."id" = blueprint.course_id AND md5(course."description") = blueprint.original_description_md5;

WITH unscheduled AS (
  SELECT blueprint.* FROM technology_course_blueprints AS blueprint
  JOIN "ShortCourse" AS course ON course."id" = blueprint.course_id
  WHERE course."status" = 'draft' AND cardinality(course."startDates") = 0
  AND NOT EXISTS (SELECT 1 FROM "ShortCourseSession" AS class WHERE class."shortCourseId" = course."id")
), scheduled AS (
  INSERT INTO "ShortCourseSession" ("id", "shortCourseId", "title", "startsAt", "endsAt", "timeZone")
  SELECT lesson.course_id || '-class-' || lesson.week, lesson.course_id, format('Week %s: %s', lesson.week, lesson.title),
    (blueprint.first_class + (lesson.week - 1) * 7 + TIME '18:00') AT TIME ZONE 'Asia/Karachi' AT TIME ZONE 'UTC',
    (blueprint.first_class + (lesson.week - 1) * 7 + TIME '19:30') AT TIME ZONE 'Asia/Karachi' AT TIME ZONE 'UTC',
    'Asia/Karachi'
  FROM technology_course_lessons AS lesson JOIN unscheduled AS blueprint USING (course_id)
  ON CONFLICT ("id") DO NOTHING RETURNING "shortCourseId", "startsAt"
), cohort AS (
  SELECT "shortCourseId", MIN("startsAt") AS first_class FROM scheduled GROUP BY "shortCourseId"
)
UPDATE "ShortCourse" AS course SET "startDates" = ARRAY[cohort.first_class],
  "classSchedule" = CASE WHEN course."classSchedule" IS NULL OR course."classSchedule" LIKE 'Proposed format:%Class dates will be announced.'
    THEN blueprint.schedule ELSE course."classSchedule" END
FROM cohort JOIN unscheduled AS blueprint ON blueprint.course_id = cohort."shortCourseId"
WHERE course."id" = cohort."shortCourseId";

WITH worksheets AS (
  SELECT lesson.*, course."title" AS course_title,
    lesson.course_id || '-worksheet-' || lesson.week AS file_id,
    convert_to(concat_ws(E'\n\n', course."title" || format(' | Week %s - %s', lesson.week, lesson.title),
      'LESSON NOTES' || E'\n' || lesson.concept,
      'GUIDED PRACTICE' || E'\n' || lesson.practice,
      'SUBMISSION CHECKLIST' || E'\n' || lesson.checkpoint) || E'\n', 'UTF8') AS content
  FROM technology_course_lessons AS lesson JOIN "ShortCourse" AS course ON course."id" = lesson.course_id
  WHERE NOT EXISTS (SELECT 1 FROM "ShortCourseMaterial" AS material WHERE material."id" = lesson.course_id || '-lesson-' || lesson.week)
), files AS (
  INSERT INTO "StoredFile" ("id", "key", "contentType", "size", "bytes")
  SELECT file_id, 'course-materials/curriculum/' || file_id, 'text/plain', octet_length(content), content FROM worksheets
  ON CONFLICT ("id") DO NOTHING RETURNING "id", "size"
)
INSERT INTO "ShortCourseMaterial" ("id", "shortCourseId", "title", "description", "topic", "fileName", "contentType", "fileSize", "objectRef", "published")
SELECT worksheet.course_id || '-lesson-' || worksheet.week, worksheet.course_id, worksheet.title || ' worksheet',
  worksheet.practice, format('Week %s', worksheet.week), worksheet.file_id || '.txt', 'text/plain', files."size", 'db:' || files."id", true
FROM worksheets AS worksheet JOIN files ON files."id" = worksheet.file_id
ON CONFLICT ("id") DO NOTHING;

COMMIT;
