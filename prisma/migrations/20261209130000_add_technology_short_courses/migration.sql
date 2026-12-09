-- Provision editable course drafts on deployment without overwriting existing courses.
INSERT INTO "ShortCourse" (
  "id", "title", "provider", "category", "duration", "startDates", "fee",
  "deliveryMode", "classSchedule", "prerequisites", "description", "status", "paymentType"
)
SELECT
  course.id, course.title, 'CheckMyUni', 'PROFESSIONAL'::"ShortCourseCategory",
  course.duration, ARRAY[]::timestamp(3)[], 0, 'online', course.schedule,
  course.prerequisites, course.description, 'draft', 'FREE'
FROM (VALUES
  (
    'python-programming',
    'Python Programming',
    '6 weeks',
    'Proposed format: one live online workshop and one coding exercise each week. Class dates will be announced.',
    'Basic computer literacy and access to a computer that can run Python 3. No programming experience required.',
    $python$Learn to write, test, and debug Python programs that automate everyday work. This beginner course uses short exercises and a final command-line project.

Week 1 — Set up Python and work with variables, strings, and numbers.
Week 2 — Make decisions and repeat tasks with conditions and loops.
Week 3 — Use lists and dictionaries to organize and transform data.
Week 4 — Turn repeated code into functions and reusable modules.
Week 5 — Read CSV and JSON, handle errors, and test edge cases.
Week 6 — Build an expense summarizer that validates CSV input, groups transactions, and exports a report.

By the end, you can break a problem into functions, process a real file, and explain how you tested the result.$python$
  ),
  (
    'full-stack-development',
    'Full Stack Development',
    '8 weeks',
    'Proposed format: one live online workshop and one project milestone each week. Class dates will be announced.',
    'Comfort with files, a text editor, and a browser. Familiarity with basic JavaScript helps.',
    $fullstack$Build and deploy a web application from its interface to its database. The course uses HTML, CSS, JavaScript, React, Node.js, and PostgreSQL to build one project in stages.

Week 1 — Build an accessible, responsive page with semantic HTML and CSS.
Week 2 — Use JavaScript events, asynchronous requests, and developer tools.
Week 3 — Build React components, forms, and state-driven views.
Week 4 — Define and test an API in Node.js with input validation and error responses.
Week 5 — Model relational data in PostgreSQL and write parameterized queries.
Week 6 — Connect the client to the API and cover loading, empty, and error states.
Week 7 — Add session-based sign-in, role checks, and integration tests.
Week 8 — Deploy a project tracker with persistent tasks, a documented setup, and a short demo.

By the end, you can explain how data travels from a form to the database and diagnose failures at each layer.$fullstack$
  ),
  (
    'ai-fundamentals',
    'AI Fundamentals',
    '6 weeks',
    'Proposed format: one live online workshop and one guided notebook each week. Class dates will be announced.',
    'Basic Python and spreadsheet familiarity. Python Programming is a suggested starting point for new coders.',
    $ai$Learn how to frame an AI problem, prepare examples, compare models, and communicate where the results can be trusted. Exercises use public or synthetic datasets.

Week 1 — Distinguish rules, machine learning, and generative AI. Define a task and a baseline.
Week 2 — Explore data quality, labels, and train/test splits in a Python notebook.
Week 3 — Train a baseline classifier and interpret precision, recall, and common errors.
Week 4 — Compare generative AI prompts with a consistent evaluation set and document unsupported claims.
Week 5 — Check privacy, bias, and failure cases before recommending an AI workflow.
Week 6 — Present a small text-classification project with evaluation results, limitations, and a human review step.

By the end, you can choose an appropriate approach, evaluate it with evidence, and explain its limitations.$ai$
  )
) AS course(id, title, duration, schedule, prerequisites, description)
WHERE NOT EXISTS (
  SELECT 1 FROM "ShortCourse" existing WHERE lower(trim(existing."title")) = lower(course.title)
)
ON CONFLICT ("id") DO NOTHING;
