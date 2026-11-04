# WebStorm SQLite assistance

Date: 2026-10-11. IDE support only; no storage activation or qualification.

Production replay evidence remains file-based managed v2. The SQLite code in
[replay-store.js](../../tools/replay-store.js) is experimental fixture tooling;
do not initialize it, open trial databases, run migrations or execute qualification
merely to obtain editor completion. The [replay roadmap](replay-collection-roadmap-2026-10-10.md)
and paused workstreams are unchanged.

## Diagnosis

The reported file is `tools/replay-store.js`; the current `store_meta` identity
query is at line 199, not 135. Initial WebStorm inspection of 35 SQL-bearing
JavaScript files found 1,273 unresolved table/column/symbol diagnostics across
29 files. The configured `identifier.sqlite` JDBC source had no model of the
experimental replay tables. SQLite dialect selection alone cannot supply that
model. The project-wide SQLite dialect setting was unnecessarily broad.

Six SQL-bearing architecture/decision documents were also inspected. The SQL DDL
example in ADR 0006 needs a file-specific SQLite dialect after removing the global
default; it receives dialect assistance only, not a claim that its illustrative
schema is an actual database. No SQL-resolution diagnostics were reported in the
other five documents.

“No data sources are configured” was not reproduced in this session: an existing
JDBC source was already configured. It is an IDE configuration warning, not a SQL
execution error; an unrelated/empty data source does not resolve `store_meta`.
The existing JDBC source, its local settings and `identifier.sqlite` were not
changed or connected by this task.

No genuine runtime SQL defect was established, and no JavaScript or test source
was changed. In particular:

- `store_meta` and its columns exist in the authoritative core DDL. The additional
  `catalog_version` column exists only after the schema-2 extension.
- Queries with interpolated table/projection names can remain unresolved because
  the IDE cannot select the JavaScript-computed identifier. Do not fabricate tables
  or columns for interpolation placeholders.
- The restart fixtures `replay-review-m2f-restart.js` and
  `replay-score-review-m2g-restart.js`, line 10, compare SQL prefixes using
  `startsWith('UPDATE store_meta SET generation')`. Those incomplete strings are
  predicates, not statements sent to SQLite. Their SQL parser errors are injection
  false positives; do not modify the predicate to make it executable SQL.
- Core creation inserts five `store_meta` values before the conditional ALTER adds
  the sixth column. A final schema-2 IDE model cannot describe every intermediate
  schema-1 creation phase. Do not change this ordering or runtime insert for the IDE.

Other JavaScript/type, duplicate-code and SQL style warnings were left outside
scope. No SQL inspection was globally disabled and no blanket suppression added.

## Static models and authoritative definitions

| DDL source | Ordered inputs | Model |
| --- | --- | --- |
| Replay core schema 1 (DDL only) | [replay-core.sql](../ide/sqlite/replay-core.sql) | 13 tables, 17 explicit indexes |
| Replay catalog schema 2 (DDL only) | `replay-core.sql`, then [replay-catalog.sql](../ide/sqlite/replay-catalog.sql) | Core plus `catalog_version`, 28 additional tables, 23 additional indexes and 66 triggers |
| SQLite busy probe (DDL only) | [busy-probe.sql](../ide/sqlite/busy-probe.sql) | Independent diagnostic `probe(value INTEGER)` table; not replay storage |

None defines views. These are separate DDL data sources, not attached live databases.
Never add the whole repository, home directory or trial directory as a DDL source.

The application section of `replay-core.sql` copies the `SCHEMA` literal in
`tools/replay-store.js` exactly, apart from IDE-only header comments. Its separately
marked system-catalog section models SQLite's `sqlite_schema` and historical
`sqlite_master` alias with the same five columns. These are two IDE names for one
engine-provided catalog, **not two application tables or executable migration DDL**:
SQLite reserves these names. The column shape was corroborated without database
execution by the embedded `CREATE TABLE x(type text,name text,tbl_name text,rootpage
int,sql text)` declaration in the resident `/usr/bin/sqlite3` binary.

`replay-catalog.sql` contains the exact ALTER
from that file followed by the expanded `schema` and `guards` constants in
[replay-catalog.js](../../tools/replay-catalog.js). The pure `typed`, `event` and
`columnsWithValue` template helpers are expanded, including constraints and triggers;
application modules are not imported. The diagnostic definition comes from
[initialize() in the standalone probe](diagnostics/replay-storage-v3-sqlite-busy-probe.mjs).
These files are assistance snapshots, not migrations or new schema authorities.

Validation compared each application DDL section (excluding comments and the
explicit system-catalog model) with those authoritative definitions, expanding
only the pure catalog declarations in a
bounded JavaScript VM. All three matched exactly. No database, application store,
migration, storage test or qualification was executed. Recheck this equality when
an authoritative definition changes; do not hand-edit the support copy alone.

## Narrow local WebStorm configuration

Local `.idea/sqlDataSources.xml` defines only the three added DDL models, using
`file://$PROJECT_DIR$/...` paths and SQLite dialect; no JDBC URL or credentials are
needed for them. Local `.idea/sqldialects.xml` replaces the blanket PROJECT dialect
with explicit SQL-bearing file paths and the support SQL directory. The
ADR 0006 mapping supplies only the dialect for that document's DDL example. Its
`SqlResolveMappings` selects the catalog model for the 34 replay-related SQL-bearing
source/fixture files, the independent model for the diagnostic script, and the
corresponding model for each support SQL file. The core model remains available for
schema-1-specific inspection. Shared schema-1/2 code uses the schema-2 superset for
assistance; this does not assert that a schema-1 database contains catalog tables.

The existing `.idea/` ignore rule is unchanged. These settings are local/unstaged;
the support DDL and this document are portable. For another checkout, create the
three **DDL Data Source** entries in Database → New (not a SQLite JDBC connection),
add exactly the ordered files above and choose SQLite. In Settings → Languages &
Frameworks → SQL Dialects / SQL Resolution Scopes, map only SQL-bearing files to
the appropriate model. Do not change project-wide inspection severity or connect
to a production/trial database.

## Post-restart verification, 2026-10-11

The previous session verified only the core model (including removal of all eight
`store_meta` table errors); the catalog/probe models required the user's subsequent
manual restart. That reload gate is now satisfied. WebStorm reports all three
sources as read-only DDL sources with empty JDBC URLs. Its object descriptions
confirm five `store_meta` columns in core and the additional `catalog_version` in
catalog. The 38 file-specific resolution mappings and SQLite dialect mappings
remain unchanged; there is no PROJECT override.

Fresh resident source inventory under `tools/`, `tests/`, `src/` and the standalone
diagnostics directory identified the same 35 SQL-bearing JavaScript files.
WebStorm's file inspections, including weak warnings, were run for all 35, the
three support SQL files and six SQL-bearing architecture/decision documents:
**44 files, no inspection timeouts**, repeated after the scoped correction below.
These were editor inspections, not test or qualification executions.

The remaining configuration gap was the DDL model's incomplete representation
of SQLite's engine-provided catalog. It caused 13 table/column diagnostics in
`tests/fixtures/replay-review-m2f-helpers.js:11`,
`tests/unit/replay-catalog.test.js:19,219` and
`tests/unit/replay-store.test.js:62,746`. The marked static system-catalog model
in `replay-core.sql` cleared all 13 on reinspection without changing those queries.
The loaded core/catalog models now expose 15/43 IDE table names respectively
(13/41 application tables plus the two catalog names); the independent probe still
exposes only `probe`. All three support SQL files have zero reported IDE problems.

No unresolved static table, missing-data-source or missing-dialect diagnostic
remains in this inspected inventory. Static `store_meta`, `catalog_version`,
catalog-table and system-catalog column references resolve. This is **not** a claim
that all project inspections are warning-free. Remaining relevant findings are:

| File and lines | Findings | Classification / reason |
| --- | --- | --- |
| [replay-store.js](../../tools/replay-store.js), 289, 318, 331, 353, 821 | 9 unresolved-column weak warnings | Dynamic table/projection interpolation; the selected tables have the referenced columns, but the IDE does not evaluate the JavaScript selection. |
| [replay-catalog.js](../../tools/replay-catalog.js), 181, 225, 235, 315 | 6 unresolved-column weak warnings | Dynamic catalog table/key selection; `workflow`, `subject_id`, `current_revision` and `ordinal` exist on the corresponding tables. |
| [replay-store-retirement.js](../../tools/replay-store-retirement.js), 109 | 2 unresolved-column weak warnings | Dynamic selection among `maps`, `outputs` and `payloads`; all have `path`. |
| [replay-review-m2f-restart.js](../../tests/fixtures/replay-review-m2f-restart.js), 10; [replay-score-review-m2g-restart.js](../../tests/fixtures/replay-score-review-m2g-restart.js), 10 | 2 SQL parser errors | Intentional `startsWith` prefix strings, not executed statements. |
| `tools/replay-store.js`, 227 | `6 value(s) expected, got 5` | Phase-dependent false positive: five-value insertion precedes the line-228 schema-2 ALTER; the IDE sees the final six-column model. |

The remaining 20 UPDATE-without-WHERE advisories concern intentional fixture
updates/singleton metadata or the two prefix strings. One `1=1` advisory at
`tools/replay-store.js:710` concerns the query builder's default predicate. These
style advisories do not establish runtime SQL defects. Unrelated JavaScript/type
and Markdown-formatting inspections remain outside scope. No runtime SQL defect
was demonstrated; no suppression, runtime change or test run was needed.

Resolving dynamic identifiers or schema phases would require richer editor
analysis, not fabricated application columns or runtime changes merely for the
editor. Keep these documented findings visible. This verification does not
authorize storage qualification, replay development or database operations.

## Preservation and checks

The three application DDL sections match the expanded authoritative text exactly. Both local
configuration XML files parse; all 38 resolution mappings reference one of the
three DDL IDs. Paths use project-relative macros, and seven documentation links
and changed-file whitespace checks passed. No broad test suite was run.

A 137-file resident before/after hash comparison found no runtime, tool, test,
roadmap, Git ref/index, original data-source or inspection-profile changes.
In the original setup task, the intended existing-file change was `sqldialects.xml`; the IDE also updated its
own `workspace.xml` during inspection/settings interaction. That workspace state
was not manually edited or reverted. The new files are the three support DDL
files, this document and local `sqlDataSources.xml`. The prompt deletion and
both trial-root timestamps remain unchanged; no trial/evidence payload audit or
Git object read was performed. Original evidence/claims and historical
hydration/residency disclosures were left untouched. Changes remain unstaged.

The post-restart task changed only `docs/ide/sqlite/replay-core.sql` (the marked
system-catalog assistance section) and this document. No `.idea` setting or
workspace file was manually edited. Source/test files, other DDL copies, roadmap,
Git refs/index and existing data-source settings were checked against fresh
resident before-state hashes; no database was connected or initialized. No SQL
behavior changed, so focused runtime tests and broad suites were not run.
The 54-file before/after comparison found only those two intended changes,
including unchanged IDE workspace/configuration and Git index bytes. All 12 local
documentation links and changed-file whitespace checks passed. The prompt remains
absent, both trial-root timestamps are unchanged and the existing `identifier.sqlite`
remains the same zero-byte file. Evidence payloads and trial contents were not read.
