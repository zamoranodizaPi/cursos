-- Training Hub initial relational schema draft.
-- SQL dialect: portable baseline, intended to be adapted to PostgreSQL/MySQL/SQLite.

CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE user_roles (
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE courses (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    category TEXT,
    difficulty TEXT,
    duration_minutes INTEGER NOT NULL DEFAULT 0,
    instructor_id TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE course_modules (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE lessons (
    id TEXT PRIMARY KEY,
    module_id TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT,
    estimated_minutes INTEGER NOT NULL DEFAULT 0,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE content_blocks (
    id TEXT PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT,
    body TEXT,
    asset_url TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE enrollments (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    enrolled_at TEXT NOT NULL,
    completed_at TEXT
);

CREATE TABLE progress_tracking (
    id TEXT PRIMARY KEY,
    enrollment_id TEXT NOT NULL,
    lesson_id TEXT,
    content_block_id TEXT,
    progress_percent REAL NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    last_accessed_at TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE question_banks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT,
    topic TEXT,
    description TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE questions (
    id TEXT PRIMARY KEY,
    bank_id TEXT NOT NULL,
    type TEXT NOT NULL,
    prompt TEXT NOT NULL,
    difficulty TEXT,
    cognitive_level TEXT,
    tags_json TEXT NOT NULL DEFAULT '[]',
    version_number INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE question_options (
    id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL,
    option_text TEXT NOT NULL,
    is_correct INTEGER NOT NULL DEFAULT 0,
    feedback TEXT,
    order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE assessments (
    id TEXT PRIMARY KEY,
    course_id TEXT,
    title TEXT NOT NULL,
    time_limit_seconds INTEGER,
    attempts_limit INTEGER NOT NULL DEFAULT 1,
    passing_score REAL NOT NULL DEFAULT 70,
    shuffle_questions INTEGER NOT NULL DEFAULT 1,
    shuffle_options INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE assessment_questions (
    assessment_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    weight REAL NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (assessment_id, question_id)
);

CREATE TABLE assessment_attempts (
    id TEXT PRIMARY KEY,
    assessment_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    started_at TEXT NOT NULL,
    submitted_at TEXT,
    score REAL,
    status TEXT NOT NULL DEFAULT 'in_progress',
    snapshot_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE assessment_answers (
    id TEXT PRIMARY KEY,
    attempt_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer_json TEXT NOT NULL DEFAULT '{}',
    is_correct INTEGER,
    points_awarded REAL,
    answered_at TEXT
);

CREATE TABLE certificates (
    id TEXT PRIMARY KEY,
    certificate_code TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    course_id TEXT NOT NULL,
    assessment_attempt_id TEXT,
    issued_at TEXT NOT NULL,
    verification_url TEXT,
    pdf_url TEXT
);

