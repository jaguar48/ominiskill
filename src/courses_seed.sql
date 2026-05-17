-- ============================================================
-- OmniSkill -- Seed Platform Courses
-- Run once: psql -d your_db_name -f courses.sql
-- ============================================================

DO $$
DECLARE
  speaking_id  TEXT := gen_random_uuid()::TEXT;
  listening_id TEXT := gen_random_uuid()::TEXT;
  reading_id   TEXT := gen_random_uuid()::TEXT;
  writing_id   TEXT := gen_random_uuid()::TEXT;
  grammar_id   TEXT := gen_random_uuid()::TEXT;
  ielts_id     TEXT := gen_random_uuid()::TEXT;

  sp_m1 TEXT := gen_random_uuid()::TEXT;
  sp_m2 TEXT := gen_random_uuid()::TEXT;
  sp_m3 TEXT := gen_random_uuid()::TEXT;

  li_m1 TEXT := gen_random_uuid()::TEXT;
  li_m2 TEXT := gen_random_uuid()::TEXT;
  li_m3 TEXT := gen_random_uuid()::TEXT;

  re_m1 TEXT := gen_random_uuid()::TEXT;
  re_m2 TEXT := gen_random_uuid()::TEXT;
  re_m3 TEXT := gen_random_uuid()::TEXT;

  wr_m1 TEXT := gen_random_uuid()::TEXT;
  wr_m2 TEXT := gen_random_uuid()::TEXT;
  wr_m3 TEXT := gen_random_uuid()::TEXT;

  gr_m1 TEXT := gen_random_uuid()::TEXT;
  gr_m2 TEXT := gen_random_uuid()::TEXT;
  gr_m3 TEXT := gen_random_uuid()::TEXT;

  ie_m1 TEXT := gen_random_uuid()::TEXT;
  ie_m2 TEXT := gen_random_uuid()::TEXT;
  ie_m3 TEXT := gen_random_uuid()::TEXT;
  ie_m4 TEXT := gen_random_uuid()::TEXT;

BEGIN

-- 1. SPEAKING
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (speaking_id, 'Govorenie - Speaking', 'Proiznoshenie, intonaciya, razgovornaya praktika', 'ENGLISH', 'ADULT', 'B2', 24, true, true, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (sp_m1, speaking_id, 'Unit 1: Pronunciation Basics',    1, NOW(), NOW()),
  (sp_m2, speaking_id, 'Unit 2: Fluency & Intonation',    2, NOW(), NOW()),
  (sp_m3, speaking_id, 'Unit 3: Conversational Practice', 3, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), sp_m1, 'Introduction to English Sounds', 'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m1, 'Vowels & Consonants',            'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m1, 'Stress & Rhythm',                'LIVE_LESSON', 3, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m1, 'Pronunciation Quiz',             'QUIZ',        4, 20, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m2, 'Speaking Naturally',             'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m2, 'Intonation Patterns',            'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m2, 'Speed & Clarity',                'LIVE_LESSON', 3, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m3, 'Everyday Conversations',         'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m3, 'Opinions & Discussions',         'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), sp_m3, 'Storytelling & Anecdotes',       'LIVE_LESSON', 3, 50, true, NOW(), NOW());

-- 2. LISTENING
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (listening_id, 'Audirovanie - Listening', 'Dialogi, novosti, filmy, podcasty', 'ENGLISH', 'ADULT', 'B1', 18, true, true, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (li_m1, listening_id, 'Unit 1: Everyday Dialogues', 1, NOW(), NOW()),
  (li_m2, listening_id, 'Unit 2: News & Podcasts',    2, NOW(), NOW()),
  (li_m3, listening_id, 'Unit 3: Films & TV Shows',   3, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), li_m1, 'Introduction to Listening', 'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m1, 'Listening Basics',          'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m1, 'Practice Exercise 1',       'EXERCISE',    3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), li_m1, 'Practice Exercise 2',       'EXERCISE',    4, 30, true, NOW(), NOW()),
  (gen_random_uuid(), li_m1, 'Mid-course Quiz',           'QUIZ',        5, 20, true, NOW(), NOW()),
  (gen_random_uuid(), li_m1, 'Advanced Topics',           'LIVE_LESSON', 6, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m2, 'News English',              'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m2, 'Podcast Comprehension',     'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m2, 'Accents & Dialects',        'LIVE_LESSON', 3, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m3, 'Film English',              'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m3, 'Slang & Informal Speech',   'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), li_m3, 'Final Listening Test',      'QUIZ',        3, 30, true, NOW(), NOW());

-- 3. READING
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (reading_id, 'Chtenie - Reading', 'Teksty, skorochtenie, slovarny zapas', 'ENGLISH', 'ADULT', 'B2', 32, true, false, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (re_m1, reading_id, 'Unit 1: Reading Strategies',  1, NOW(), NOW()),
  (re_m2, reading_id, 'Unit 2: Vocabulary Building', 2, NOW(), NOW()),
  (re_m3, reading_id, 'Unit 3: Speed Reading',       3, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), re_m1, 'Skimming & Scanning',        'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), re_m1, 'Inference & Context Clues',  'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), re_m1, 'Reading Comprehension Test', 'QUIZ',        3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), re_m2, 'Academic Vocabulary',        'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), re_m2, 'Collocations & Phrases',     'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), re_m2, 'Vocabulary in Context',      'EXERCISE',    3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), re_m3, 'Speed Reading Techniques',   'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), re_m3, 'Timed Reading Practice',     'EXERCISE',    2, 30, true, NOW(), NOW());

-- 4. WRITING
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (writing_id, 'Pismo - Writing', 'Esse, delovye pisma, akademichesky stil', 'ENGLISH', 'ADULT', 'B1', 16, true, false, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (wr_m1, writing_id, 'Unit 1: Email & Formal Writing', 1, NOW(), NOW()),
  (wr_m2, writing_id, 'Unit 2: Essay Writing',          2, NOW(), NOW()),
  (wr_m3, writing_id, 'Unit 3: Academic Style',         3, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), wr_m1, 'Formal Email Structure',   'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m1, 'Business Letter Writing',  'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m1, 'Email Writing Practice',   'EXERCISE',    3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m2, 'Essay Structure',          'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m2, 'Arguments & Evidence',     'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m2, 'Essay Draft Review',       'EXERCISE',    3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m3, 'Academic Register',        'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), wr_m3, 'Citation & Referencing',   'LIVE_LESSON', 2, 50, true, NOW(), NOW());

-- 5. GRAMMAR
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (grammar_id, 'Grammatika - Grammar', 'Vremena, struktury, slozhnye konstrukcii', 'ENGLISH', 'ADULT', 'B2', 40, true, false, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (gr_m1, grammar_id, 'Unit 1: Tenses & Aspect',    1, NOW(), NOW()),
  (gr_m2, grammar_id, 'Unit 2: Complex Structures', 2, NOW(), NOW()),
  (gr_m3, grammar_id, 'Unit 3: Advanced Grammar',   3, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), gr_m1, 'Present & Past Tenses',    'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m1, 'Future Forms',             'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m1, 'Perfect Tenses',           'LIVE_LESSON', 3, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m1, 'Tenses Quiz',              'QUIZ',        4, 20, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m2, 'Conditionals',             'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m2, 'Passive Voice',            'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m2, 'Reported Speech',          'LIVE_LESSON', 3, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m3, 'Subjunctive Mood',         'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m3, 'Inversion & Emphasis',     'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), gr_m3, 'Advanced Grammar Test',    'QUIZ',        3, 30, true, NOW(), NOW());

-- 6. IELTS PREP
INSERT INTO courses (id, title, description, category, "ageGroup", level, "durationHours", "isPublished", "isFeatured", "createdAt", "updatedAt")
VALUES (ielts_id, 'IELTS Preparation', 'Polnaya podgotovka k ekzamenu Band 7+', 'IELTS_PREP', 'ADULT', 'Advanced', 52, true, true, NOW(), NOW());

INSERT INTO course_modules (id, "courseId", title, position, "createdAt", "updatedAt") VALUES
  (ie_m1, ielts_id, 'Unit 1: IELTS Listening', 1, NOW(), NOW()),
  (ie_m2, ielts_id, 'Unit 2: IELTS Reading',   2, NOW(), NOW()),
  (ie_m3, ielts_id, 'Unit 3: IELTS Writing',   3, NOW(), NOW()),
  (ie_m4, ielts_id, 'Unit 4: IELTS Speaking',  4, NOW(), NOW());

INSERT INTO course_contents (id, "moduleId", title, type, position, "durationMin", "isPublished", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), ie_m1, 'IELTS Listening Overview',  'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m1, 'Section 1 & 2 Practice',    'EXERCISE',    2, 30, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m1, 'Section 3 & 4 Practice',    'EXERCISE',    3, 30, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m1, 'Listening Mock Test',        'QUIZ',        4, 40, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m2, 'IELTS Reading Strategies',  'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m2, 'True/False/Not Given',       'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m2, 'Reading Mock Test',          'QUIZ',        3, 60, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m3, 'Task 1: Graphs & Charts',   'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m3, 'Task 2: Essay Writing',     'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m3, 'Writing Practice',          'EXERCISE',    3, 60, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m4, 'IELTS Speaking Parts 1-3', 'LIVE_LESSON', 1, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m4, 'Fluency & Coherence',       'LIVE_LESSON', 2, 50, true, NOW(), NOW()),
  (gen_random_uuid(), ie_m4, 'Speaking Mock Test',        'LIVE_LESSON', 3, 50, true, NOW(), NOW());

END $$;