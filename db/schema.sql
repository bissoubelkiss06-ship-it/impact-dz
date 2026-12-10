-- يُنفَّذ عند كل تشغيل: كل أمر هنا آمن للتكرار
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL CHECK (email = lower(email)) UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','super_admin','editor','wilaya_coordinator','blood_coordinator')),
  managed_wilaya SMALLINT CHECK (managed_wilaya BETWEEN 1 AND 69),
  email_verified_at TIMESTAMPTZ,
  phone TEXT, age SMALLINT CHECK (age BETWEEN 13 AND 100),
  wilaya SMALLINT CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, district TEXT,
  occupation TEXT,
  privacy_consent_at TIMESTAMPTZ NOT NULL, privacy_version TEXT NOT NULL,
  alerts_consent_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR PRIMARY KEY, sess JSON NOT NULL, expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expire_idx ON session (expire);
CREATE TABLE IF NOT EXISTS email_codes (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify','reset')),
  code_hash TEXT NOT NULL, salt TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0,
  sends SMALLINT NOT NULL DEFAULT 1,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, purpose)
);
CREATE TABLE IF NOT EXISTS user_skills (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
  name TEXT NOT NULL, UNIQUE (user_id, name)
);
CREATE TABLE IF NOT EXISTS member_cards (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
  member_no TEXT NOT NULL UNIQUE,
  verify_token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(), revoked_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_card ON member_cards (user_id) WHERE status = 'active';

-- slides, opportunities, news, works, campaigns, content, events, courses
CREATE TABLE IF NOT EXISTS slides (
  id SERIAL PRIMARY KEY, title_ar TEXT NOT NULL, title_en TEXT,
  slogan_ar TEXT, slogan_en TEXT, image_url TEXT, badge_ar TEXT, badge_en TEXT,
  position INT NOT NULL DEFAULT 0, published BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS daily_opportunities (
  id SERIAL PRIMARY KEY, title_ar TEXT NOT NULL, title_en TEXT,
  summary_ar TEXT, summary_en TEXT, category TEXT, place TEXT,
  starts_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ NOT NULL CHECK (ends_at >= starts_at),
  button_ar TEXT, button_en TEXT, button_url TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE, is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('news','work','campaign','education','job','entrepreneurship','youth_maker','guidance')),
  title_ar TEXT NOT NULL, title_en TEXT, summary_ar TEXT, summary_en TEXT,
  body_ar TEXT, body_en TEXT, image_url TEXT, badge TEXT, link_url TEXT,
  wilaya SMALLINT CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, event_date DATE,
  photo_consent BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT FALSE, is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_by INT REFERENCES users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_list_idx ON posts (kind, published, created_at DESC);
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('course','exhibition','forum','event')),
  title_ar TEXT NOT NULL, title_en TEXT, description_ar TEXT, description_en TEXT, image_url TEXT,
  starts_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ,
  wilaya SMALLINT CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, place TEXT,
  mode TEXT NOT NULL DEFAULT 'onsite' CHECK (mode IN ('onsite','online','hybrid')),
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  registration_open BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT FALSE, is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registrations (
  id SERIAL PRIMARY KEY,
  event_id INT NOT NULL REFERENCES events ON DELETE CASCADE,
  user_id INT REFERENCES users ON DELETE SET NULL,
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, district TEXT,
  age SMALLINT, occupation TEXT, skills TEXT,
  privacy_consent_at TIMESTAMPTZ NOT NULL, alerts_consent BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, email)
);
CREATE TABLE IF NOT EXISTS certificates (
  id SERIAL PRIMARY KEY,
  registration_id INT UNIQUE REFERENCES registrations ON DELETE SET NULL,
  user_id INT REFERENCES users ON DELETE CASCADE,
  holder_name TEXT NOT NULL, course_title TEXT NOT NULL,
  serial TEXT NOT NULL UNIQUE, verify_token TEXT NOT NULL UNIQUE,
  issued_by INT REFERENCES users ON DELETE SET NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(), revoked_at TIMESTAMPTZ
);

-- تنبيهات الاستجابة
CREATE TABLE IF NOT EXISTS alerts (
  id SERIAL PRIMARY KEY,
  event_id INT NOT NULL REFERENCES events ON DELETE RESTRICT,
  title TEXT NOT NULL, message TEXT NOT NULL,
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, district TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sending','done')),
  created_by INT REFERENCES users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), confirmed_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS alert_recipients (
  id SERIAL PRIMARY KEY,
  alert_id INT NOT NULL REFERENCES alerts ON DELETE RESTRICT,
  email TEXT NOT NULL, full_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed')),
  error TEXT, sent_at TIMESTAMPTZ,
  UNIQUE (alert_id, email)
);
CREATE TABLE IF NOT EXISTS mail_usage (
  day DATE PRIMARY KEY, sent INT NOT NULL DEFAULT 0
);

-- الطلبات العامة
CREATE TABLE IF NOT EXISTS aid_requests (
  id SERIAL PRIMARY KEY,
  source TEXT NOT NULL CHECK (source IN ('sos','solidarity')),
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69), commune TEXT, district TEXT,
  help_type TEXT NOT NULL, details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','done','rejected')),
  privacy_consent_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS consultations (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69),
  subject TEXT NOT NULL, question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','answered','closed')),
  reply TEXT, replied_at TIMESTAMPTZ, replied_by INT REFERENCES users ON DELETE SET NULL,
  privacy_consent_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','closed')),
  privacy_consent_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- الدم: لا يُعرض للعامة
CREATE TABLE IF NOT EXISTS blood_donors (
  user_id INT PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  blood_type TEXT NOT NULL CHECK (blood_type IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69),
  last_donation DATE,
  visible_to_coordinators BOOLEAN NOT NULL DEFAULT FALSE,
  consent_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS blood_requests (
  id SERIAL PRIMARY KEY,
  blood_type TEXT NOT NULL CHECK (blood_type IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  wilaya SMALLINT NOT NULL CHECK (wilaya BETWEEN 1 AND 69),
  hospital TEXT NOT NULL, note TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by INT REFERENCES users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- المكتبة
CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, description TEXT,
  cover_url TEXT, pdf_url TEXT,
  allow_download BOOLEAN NOT NULL DEFAULT FALSE, lendable BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT FALSE, is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  book_id INT NOT NULL REFERENCES books ON DELETE RESTRICT,
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
  wilaya SMALLINT CHECK (wilaya BETWEEN 1 AND 69),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','lent','returned','rejected')),
  lent_at DATE, due_at DATE, returned_at DATE,
  privacy_consent_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS library_requests (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('card','visit')),
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
  photo_url TEXT, photo_publish_consent BOOLEAN NOT NULL DEFAULT FALSE,
  visit_purpose TEXT, visit_date DATE,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','approved','done','rejected')),
  privacy_consent_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings ( key TEXT PRIMARY KEY, value TEXT NOT NULL );
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor_id INT REFERENCES users ON DELETE SET NULL,
  action TEXT NOT NULL, entity TEXT NOT NULL, entity_id TEXT, details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
