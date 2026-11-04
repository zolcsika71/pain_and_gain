-- IDE SUPPORT ONLY: independent diagnostic database, not replay storage.
-- From docs/architecture/diagnostics/replay-storage-v3-sqlite-busy-probe.mjs: initialize().
CREATE TABLE probe(value INTEGER) STRICT;
