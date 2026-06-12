-- Training Hub - esquema base relacional
-- Compatible como referencia para PostgreSQL/MySQL/SQLite con ajustes menores de tipos.

CREATE TABLE roles (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL
);

CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id CHAR(36) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE courses (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(190) NOT NULL,
  slug VARCHAR(190) NOT NULL UNIQUE,
  description TEXT NULL,
  category VARCHAR(120) NULL,
  difficulty VARCHAR(40) NOT NULL DEFAULT 'intermediate',
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  instructor_id CHAR(36) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  enrollment_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (instructor_id) REFERENCES users(id)
);

CREATE TABLE course_tags (
  id CHAR(36) PRIMARY KEY,
  course_id CHAR(36) NOT NULL,
  tag VARCHAR(80) NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE course_modules (
  id CHAR(36) PRIMARY KEY,
  course_id CHAR(36) NOT NULL,
  title VARCHAR(190) NOT NULL,
  summary TEXT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE lessons (
  id CHAR(36) PRIMARY KEY,
  module_id CHAR(36) NOT NULL,
  title VARCHAR(190) NOT NULL,
  summary TEXT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (module_id) REFERENCES course_modules(id)
);

CREATE TABLE content_blocks (
  id CHAR(36) PRIMARY KEY,
  lesson_id CHAR(36) NOT NULL,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(190) NULL,
  body TEXT NULL,
  asset_url VARCHAR(500) NULL,
  metadata_json TEXT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id)
);

CREATE TABLE enrollments (
  id CHAR(36) PRIMARY KEY,
  course_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  enrolled_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  progress_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  UNIQUE (course_id, user_id),
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE progress_tracking (
  id CHAR(36) PRIMARY KEY,
  enrollment_id CHAR(36) NOT NULL,
  lesson_id CHAR(36) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'not_started',
  progress_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (enrollment_id) REFERENCES enrollments(id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id)
);

CREATE TABLE question_banks (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  category VARCHAR(120) NULL,
  topic VARCHAR(120) NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL
);

CREATE TABLE questions (
  id CHAR(36) PRIMARY KEY,
  bank_id CHAR(36) NOT NULL,
  type VARCHAR(50) NOT NULL,
  prompt TEXT NOT NULL,
  explanation TEXT NULL,
  difficulty VARCHAR(40) NOT NULL DEFAULT 'intermediate',
  weight DECIMAL(8,2) NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (bank_id) REFERENCES question_banks(id)
);

CREATE TABLE question_options (
  id CHAR(36) PRIMARY KEY,
  question_id CHAR(36) NOT NULL,
  label_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (question_id) REFERENCES questions(id)
);

CREATE TABLE assessments (
  id CHAR(36) PRIMARY KEY,
  course_id CHAR(36) NULL,
  lesson_id CHAR(36) NULL,
  title VARCHAR(190) NOT NULL,
  description TEXT NULL,
  time_limit_minutes INTEGER NOT NULL DEFAULT 30,
  attempts_limit INTEGER NOT NULL DEFAULT 1,
  passing_threshold DECIMAL(5,2) NOT NULL DEFAULT 70,
  shuffle_questions BOOLEAN NOT NULL DEFAULT 1,
  shuffle_answers BOOLEAN NOT NULL DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id)
);

CREATE TABLE assessment_questions (
  id CHAR(36) PRIMARY KEY,
  assessment_id CHAR(36) NOT NULL,
  question_id CHAR(36) NOT NULL,
  points DECIMAL(8,2) NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (assessment_id) REFERENCES assessments(id),
  FOREIGN KEY (question_id) REFERENCES questions(id)
);

CREATE TABLE assessment_attempts (
  id CHAR(36) PRIMARY KEY,
  assessment_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  started_at TIMESTAMP NOT NULL,
  submitted_at TIMESTAMP NULL,
  score DECIMAL(8,2) NULL,
  passed BOOLEAN NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'in_progress',
  FOREIGN KEY (assessment_id) REFERENCES assessments(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE assessment_answers (
  id CHAR(36) PRIMARY KEY,
  attempt_id CHAR(36) NOT NULL,
  question_id CHAR(36) NOT NULL,
  selected_option_id CHAR(36) NULL,
  response_text TEXT NULL,
  is_correct BOOLEAN NULL,
  points_awarded DECIMAL(8,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (attempt_id) REFERENCES assessment_attempts(id),
  FOREIGN KEY (question_id) REFERENCES questions(id),
  FOREIGN KEY (selected_option_id) REFERENCES question_options(id)
);

CREATE TABLE certificates (
  id CHAR(36) PRIMARY KEY,
  certificate_code VARCHAR(80) NOT NULL UNIQUE,
  course_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  assessment_attempt_id CHAR(36) NULL,
  issued_at TIMESTAMP NOT NULL,
  verification_url VARCHAR(500) NULL,
  pdf_url VARCHAR(500) NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assessment_attempt_id) REFERENCES assessment_attempts(id)
);

CREATE TABLE analytics_events (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NULL,
  course_id CHAR(36) NULL,
  lesson_id CHAR(36) NULL,
  event_type VARCHAR(80) NOT NULL,
  event_payload TEXT NULL,
  occurred_at TIMESTAMP NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id)
);
