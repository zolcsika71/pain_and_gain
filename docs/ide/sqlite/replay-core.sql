-- IDE SUPPORT ONLY: experimental schema 1; not a production database or migration.
-- Application section: exact SCHEMA from tools/replay-store.js. No views are defined.
CREATE TABLE store_meta (store_id TEXT PRIMARY KEY, schema_version INTEGER NOT NULL, payload_version INTEGER NOT NULL, generation INTEGER NOT NULL CHECK(generation>=0), receipt TEXT CHECK(length(CAST(receipt AS BLOB))<=65536)) STRICT;
CREATE TABLE collections (key TEXT PRIMARY KEY, present INTEGER NOT NULL CHECK(present IN (0,1)), ordinal INTEGER NOT NULL CHECK(ordinal>=0)) STRICT;
CREATE TABLE maps (key TEXT PRIMARY KEY, path TEXT UNIQUE, hash TEXT, status TEXT, ordinal INTEGER NOT NULL CHECK(ordinal>=0)) STRICT;
CREATE INDEX map_status ON maps(status);
CREATE TABLE replays (key TEXT PRIMARY KEY, map_id TEXT REFERENCES maps(key), build_id TEXT, status TEXT, ordinal INTEGER NOT NULL CHECK(ordinal>=0)) STRICT;
CREATE INDEX replay_map ON replays(map_id); CREATE INDEX replay_status ON replays(status);
CREATE TABLE records (collection TEXT NOT NULL CHECK(collection IN ('log','score')), replay_id TEXT NOT NULL, fingerprint TEXT NOT NULL, key TEXT NOT NULL UNIQUE, map_id TEXT REFERENCES maps(key), build_id TEXT, status TEXT NOT NULL,
 output_path TEXT, output_hash TEXT, ordinal INTEGER NOT NULL CHECK(ordinal>=0),
 association_id TEXT GENERATED ALWAYS AS (CASE WHEN collection='score' AND map_id IS NULL AND build_id IS NULL THEN NULL ELSE replay_id END) VIRTUAL REFERENCES replays(key),
 PRIMARY KEY(collection,replay_id,fingerprint), CHECK((collection='log' AND status IN ('pending','claim','done','waiting')) OR (collection='score' AND status IN ('pending','claim','done','retiring')))) STRICT;
CREATE INDEX record_page ON records(collection,ordinal,key); CREATE INDEX record_replay ON records(collection,replay_id,ordinal,key); CREATE INDEX record_status ON records(collection,status,ordinal,key);
CREATE INDEX record_map ON records(map_id); CREATE INDEX record_build ON records(build_id); CREATE INDEX record_output_hash ON records(output_hash);
CREATE TABLE reviews (collection TEXT NOT NULL, replay_id TEXT NOT NULL, fingerprint TEXT NOT NULL, task TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal>=0), value TEXT CHECK(length(CAST(value AS BLOB))<=65536), owner_key TEXT NOT NULL UNIQUE, PRIMARY KEY(collection,replay_id,fingerprint,task), FOREIGN KEY(collection,replay_id,fingerprint) REFERENCES records ON DELETE CASCADE) STRICT;
CREATE INDEX review_page ON reviews(collection,replay_id,fingerprint,ordinal,task);
CREATE TABLE retired (collection TEXT NOT NULL CHECK(collection IN ('log','score')), replay_id TEXT NOT NULL, fingerprint TEXT NOT NULL, key TEXT NOT NULL UNIQUE, ordinal INTEGER NOT NULL CHECK(ordinal>=0), PRIMARY KEY(collection,replay_id,fingerprint)) STRICT;
CREATE TABLE payloads (owner_kind TEXT NOT NULL, owner_key TEXT NOT NULL, pointer TEXT NOT NULL, parent TEXT, role TEXT NOT NULL CHECK(role IN ('diagnostics','summaries','extensions')), path TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>=0), items INTEGER CHECK(items>=0), state TEXT NOT NULL CHECK(state IN ('pending','ready')), ordinal INTEGER NOT NULL CHECK(ordinal>=0), encoding TEXT NOT NULL CHECK((role='diagnostics' AND encoding='jsonl-v1') OR (role!='diagnostics' AND encoding='json-v1')), PRIMARY KEY(owner_kind,owner_key,pointer), FOREIGN KEY(owner_kind,owner_key,parent) REFERENCES payloads(owner_kind,owner_key,pointer)) STRICT;
CREATE INDEX payload_parent ON payloads(owner_kind,owner_key,parent,ordinal,pointer);
CREATE INDEX payload_role ON payloads(owner_kind,owner_key,parent,role,ordinal,pointer);
CREATE TABLE properties (owner_kind TEXT NOT NULL, owner_key TEXT NOT NULL, pointer TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal>=0), value TEXT CHECK(length(CAST(value AS BLOB))<=65536), payload_pointer TEXT, PRIMARY KEY(owner_kind,owner_key,pointer), CHECK((value IS NULL)!=(payload_pointer IS NULL)), FOREIGN KEY(owner_kind,owner_key,payload_pointer) REFERENCES payloads(owner_kind,owner_key,pointer)) STRICT;
CREATE INDEX property_page ON properties(owner_kind,owner_key,ordinal,pointer);
CREATE TABLE outputs (path TEXT PRIMARY KEY, collection TEXT NOT NULL, replay_id TEXT NOT NULL, fingerprint TEXT NOT NULL, hash TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>=0), state TEXT NOT NULL CHECK(state IN ('pending','ready')), UNIQUE(collection,replay_id,fingerprint), FOREIGN KEY(collection,replay_id,fingerprint) REFERENCES records ON DELETE CASCADE) STRICT;
CREATE INDEX output_hash ON outputs(hash);
CREATE TABLE operations (id TEXT PRIMARY KEY, collection TEXT NOT NULL, replay_id TEXT NOT NULL, fingerprint TEXT NOT NULL, phase TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal>=0), FOREIGN KEY(collection,replay_id,fingerprint) REFERENCES records ON DELETE CASCADE) STRICT;
CREATE INDEX operation_page ON operations(ordinal,id); CREATE INDEX operation_record ON operations(collection,replay_id,fingerprint,phase);
CREATE TABLE operation_files (operation_id TEXT NOT NULL REFERENCES operations ON DELETE CASCADE, ordinal INTEGER NOT NULL CHECK(ordinal>=0), path TEXT NOT NULL, hash TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>=0), state TEXT NOT NULL, original_present INTEGER NOT NULL CHECK(original_present IN (0,1)), PRIMARY KEY(operation_id,ordinal), UNIQUE(operation_id,path)) STRICT;
CREATE INDEX operation_file_path ON operation_files(path);
CREATE TABLE migration_progress (source_hash TEXT PRIMARY KEY, ordinal INTEGER NOT NULL CHECK(ordinal>=0), receipt TEXT CHECK(length(CAST(receipt AS BLOB))<=65536)) STRICT;

-- Optional map-repair-v1 capability: exact MAP_REPAIR_SCHEMA from
-- tools/replay-store-map-repair.js. Created only in new schema-1 synthetic stores;
-- absent in old stores, rehearsal stores and catalog schema 2. No auto migration.
CREATE TABLE map_repairs (
 map_id TEXT PRIMARY KEY REFERENCES maps(key), path TEXT NOT NULL UNIQUE,
 old_hash TEXT NOT NULL, new_hash TEXT NOT NULL, old_bytes INTEGER NOT NULL CHECK(old_bytes>=0), new_bytes INTEGER NOT NULL CHECK(new_bytes>=0),
 old_path TEXT NOT NULL UNIQUE, new_path TEXT NOT NULL UNIQUE,
 old_dev TEXT NOT NULL, old_ino TEXT NOT NULL, map_ordinal TEXT NOT NULL, properties_hash TEXT NOT NULL,
 phase TEXT NOT NULL CHECK(phase IN ('reserved','published','verified'))
) STRICT;

-- BEGIN IDE-ONLY SQLITE SYSTEM CATALOG MODEL
-- SQLite supplies this catalog itself; sqlite_master is its historical alias.
-- These declarations expose the same five columns under both names to the IDE.
-- They do NOT represent two application tables and MUST NOT be executed:
-- sqlite_* names are reserved. No application schema authority is changed.
-- Column shape corroborated by the resident /usr/bin/sqlite3 embedded declaration:
-- CREATE TABLE x(type text,name text,tbl_name text,rootpage int,sql text)
CREATE TABLE sqlite_schema (type TEXT, name TEXT, tbl_name TEXT, rootpage INT, sql TEXT);
CREATE TABLE sqlite_master (type TEXT, name TEXT, tbl_name TEXT, rootpage INT, sql TEXT);
