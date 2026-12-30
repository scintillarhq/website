// Executed only during initialization or an explicitly requested offline upgrade.
export const salesSchema = `
CREATE TABLE customers (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT REFERENCES users, department TEXT,
 archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
 created INTEGER NOT NULL, expires INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 CHECK ((owner IS NULL)=(department IS NULL)));
CREATE TABLE contacts (
 id TEXT PRIMARY KEY, customer TEXT NOT NULL REFERENCES customers ON DELETE CASCADE,
 name TEXT NOT NULL, contact TEXT NOT NULL, source TEXT NOT NULL, basis TEXT NOT NULL,
 created INTEGER NOT NULL, expires INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 UNIQUE(customer,id));
CREATE TABLE links (
 ref TEXT PRIMARY KEY REFERENCES inquiries ON DELETE CASCADE,
 customer TEXT NOT NULL REFERENCES customers ON DELETE CASCADE, contact TEXT,
 FOREIGN KEY(customer,contact) REFERENCES contacts(customer,id) ON DELETE CASCADE);
ALTER TABLE inquiries ADD COLUMN department TEXT;
ALTER TABLE events ADD COLUMN department TEXT;
ALTER TABLE events ADD COLUMN previous_owner TEXT;
ALTER TABLE events ADD COLUMN previous_department TEXT;
CREATE INDEX sales_due ON inquiries(owner,department,status,due);
CREATE INDEX sales_department ON inquiries(department,created);
CREATE INDEX customer_team ON customers(department,owner,archived);
CREATE INDEX customer_links ON links(customer,ref);
INSERT INTO events(ref,actor,at,status,owner,due,previous_owner)
 SELECT ref,'migration',unixepoch()*1000,status,NULL,due,owner FROM inquiries WHERE owner IS NOT NULL;
UPDATE inquiries SET owner=NULL,version=version+1 WHERE owner IS NOT NULL;
DELETE FROM sessions;
CREATE TABLE recipients (
 principal TEXT PRIMARY KEY, encrypted TEXT NOT NULL, verified INTEGER, actor TEXT NOT NULL,
 updated INTEGER NOT NULL, expires INTEGER NOT NULL, version INTEGER NOT NULL);
CREATE TABLE alert_rules (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('new_inquiry','follow_up')),
 source TEXT NOT NULL, principal TEXT REFERENCES recipients ON DELETE CASCADE,
 enabled INTEGER NOT NULL, version INTEGER NOT NULL);
CREATE TABLE alert_policy (
 id INTEGER PRIMARY KEY CHECK(id=1), mode TEXT NOT NULL CHECK(mode IN ('off','simulate','live')),
 paused INTEGER NOT NULL, generation INTEGER NOT NULL);
INSERT INTO alert_policy VALUES(1,'off',1,1);
CREATE TABLE alerts (
 id TEXT PRIMARY KEY, ref TEXT NOT NULL REFERENCES inquiries ON DELETE CASCADE,
 kind TEXT NOT NULL, revision INTEGER NOT NULL, mode TEXT NOT NULL, generation INTEGER NOT NULL,
 principal TEXT, recipient_version INTEGER, rule_id TEXT, rule_version INTEGER, department TEXT,
 state TEXT NOT NULL, due INTEGER NOT NULL, expires INTEGER NOT NULL, next INTEGER NOT NULL,
 attempt INTEGER NOT NULL DEFAULT 0, attempt_id TEXT UNIQUE, lease INTEGER, reason TEXT NOT NULL DEFAULT '',
 UNIQUE(ref,kind,revision));
CREATE INDEX alerts_due ON alerts(state,next);
CREATE TABLE alert_attempts (
 id TEXT PRIMARY KEY, alert TEXT NOT NULL REFERENCES alerts ON DELETE CASCADE,
 principal TEXT NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL, provider TEXT NOT NULL);
CREATE INDEX alert_limits ON alert_attempts(at,principal);
`
