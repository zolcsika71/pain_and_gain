import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {measureRoots, referencedTemporaryRoots} from '../tools/storage-inventory.js';

test('inventory counts allocated blocks once and does not follow symlinks or read evidence', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-inventory-test-'));
    t.after(() => fs.rmSync(root, {recursive: true, force: true}));
    const evidence = path.join(root, 'evidence');
    fs.mkdirSync(evidence);
    const file = path.join(evidence, 'protected');
    fs.writeFileSync(file, Buffer.alloc(8192, 42));
    fs.chmodSync(file, 0); // lstat accounting must not require readable content.
    fs.linkSync(file, path.join(evidence, 'alias'));
    fs.symlinkSync(evidence, path.join(root, 'linked'));
    const a = measureRoots([{root: evidence, category: 'evidence'}, {root: file, category: 'duplicate'},
        {root: path.join(root, 'linked'), category: 'link'}]);
    assert.equal(a.totals.evidence.allocatedBytes, (fs.lstatSync(evidence).blocks + fs.lstatSync(file).blocks) * 512);
    assert.equal(a.totals.evidence.entries, 2);
    assert.equal(a.totals.duplicate.allocatedBytes, 0);
    assert.equal(a.totals.link.entries, 1);
    assert.deepEqual(a.symlinksNotFollowed, [path.join(root, 'linked')]);
    assert.deepEqual(a.errors, []);
});

test('missing inventory paths are explicit errors, never silently reported as empty', () => {
    const root = path.join(os.tmpdir(), `storage-inventory-missing-${process.pid}`);
    assert.equal(fs.existsSync(root), false);
    assert.deepEqual(measureRoots([{root, category: 'missing'}]).errors, [{path: root, code: 'ENOENT'}]);
});

test('receipt discovery admits only project temporary names in explicit parents', () => {
    const parent = '/private/var/folders/aa/bb/T';
    const text = ['/tmp/pain-gain-m2h-gate-Ab1234/log.json', '/private/tmp/pain-gain-m2h-gate-Ab1234',
        '/var/folders/aa/bb/T/pain-gain-store-v3-fixture-Ab1234', '/tmp/unrelated',
        '/tmp/pain-gain-m2h-diagnostic-', '/Users/example/replay_logs',
        '/private/var/folders/other/user/T/pain-gain-foreign'].join('\n');
    assert.deepEqual(referencedTemporaryRoots(text, ['/private/tmp', parent]),
        ['/private/tmp/pain-gain-m2h-gate-Ab1234', `${parent}/pain-gain-store-v3-fixture-Ab1234`]);
});

test('destructive and arbitrary-path CLI options reject before inventory', () => {
    for (const arg of ['--apply', '--delete', '--root=/']) {
        const result = spawnSync(process.execPath, ['tools/storage-inventory.js', arg], {encoding: 'utf8'});
        assert.notEqual(result.status, 0);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, /no deletion options/);
    }
});

// Frozen expected cases from accepted coding-pilot-20261021-3dd8e272.s01.
// Keep this table in the root-level test file, outside inventory reference scans.
const temporaryRootBoundaryCases = [
    {
        "name": "tmp alias root",
        "text": "/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "compatibility"
    },
    {
        "name": "private tmp descendant",
        "text": "/private/tmp/pain-gain-alpha/log.json",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "compatibility"
    },
    {
        "name": "var alias",
        "text": "/var/folders/aa/bb/T/historical-index-beta",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/var/folders/aa/bb/T/historical-index-beta"
        ],
        "category": "compatibility"
    },
    {
        "name": "private var alias",
        "text": "/private/var/folders/aa/bb/T/scout-hold-cache-gamma",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/var/folders/aa/bb/T/scout-hold-cache-gamma"
        ],
        "category": "compatibility"
    },
    {
        "name": "deduplicate aliases and deterministic sort",
        "text": "/tmp/pain-gain-z /private/tmp/pain-gain-z /tmp/pain-gain-a",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-a",
            "/private/tmp/pain-gain-z"
        ],
        "category": "compatibility"
    },
    {
        "name": "unrelated name",
        "text": "/tmp/unrelated",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "compatibility"
    },
    {
        "name": "incomplete suffix",
        "text": "/tmp/pain-gain-incomplete-",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "compatibility"
    },
    {
        "name": "foreign parent",
        "text": "/var/folders/other/user/T/pain-gain-foreign",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "compatibility"
    },
    {
        "name": "empty input",
        "text": "",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "compatibility"
    },
    {
        "name": "valid left boundary space",
        "text": " /tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary newline",
        "text": "\n/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary tab",
        "text": "\t/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary double quote",
        "text": "\"/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary single quote",
        "text": "'/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary backtick",
        "text": "`/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary paren",
        "text": "(/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary bracket",
        "text": "[/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary brace",
        "text": "{/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary angle",
        "text": "</tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "valid left boundary equals",
        "text": "=/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "positive-boundary"
    },
    {
        "name": "reject nested tmp",
        "text": "/opt/archive/tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject nested private tmp",
        "text": "/opt/archive/private/tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject nested var",
        "text": "/else/var/folders/aa/bb/T/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject nested private var",
        "text": "/else/private/var/folders/aa/bb/T/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject URL",
        "text": "https://example.invalid/tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject file URL",
        "text": "file:///tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject relative prefix",
        "text": "../tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject word prefix",
        "text": "x/tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject double slash",
        "text": "//tmp/pain-gain-false",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "regression"
    },
    {
        "name": "reject nested var then retain distinct valid tmp",
        "text": "/else/var/folders/aa/bb/T/pain-gain-false /tmp/pain-gain-real",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-real"
        ],
        "category": "regression"
    }
];

for (const row of temporaryRootBoundaryCases) {
    test(`temporary-root boundary: ${row.name}`, () => {
        const parents = [...row.parents];
        const first = referencedTemporaryRoots(row.text, parents);
        assert.deepEqual(first, row.expected);
        assert.deepEqual(parents, row.parents);
        assert.deepEqual(referencedTemporaryRoots(row.text, parents), first);
        assert.deepEqual(parents, row.parents);
    });
}

// Frozen right-boundary cases from accepted coding-pilot-20261021-e12213c1.s01.
// Root-level placement keeps synthetic references outside inventory scans.
const temporaryRootRightBoundaryCases = [
    {
        "name": "right boundary end",
        "text": "/tmp/pain-gain-alpha",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary descendant",
        "text": "/tmp/pain-gain-alpha/child.json",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary space",
        "text": "/tmp/pain-gain-alpha ",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary tab",
        "text": "/tmp/pain-gain-alpha\t",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary newline",
        "text": "/tmp/pain-gain-alpha\n",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary nonbreaking space",
        "text": "/tmp/pain-gain-alpha ",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary single quote",
        "text": "/tmp/pain-gain-alpha'",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary double quote",
        "text": "/tmp/pain-gain-alpha\"",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary backtick",
        "text": "/tmp/pain-gain-alpha`",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary closing paren",
        "text": "/tmp/pain-gain-alpha)",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary closing bracket",
        "text": "/tmp/pain-gain-alpha]",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary closing brace",
        "text": "/tmp/pain-gain-alpha}",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary opening angle",
        "text": "/tmp/pain-gain-alpha<",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary closing angle",
        "text": "/tmp/pain-gain-alpha>",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary comma",
        "text": "/tmp/pain-gain-alpha,",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "right boundary semicolon",
        "text": "/tmp/pain-gain-alpha;",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [
            "/private/tmp/pain-gain-alpha"
        ],
        "category": "right-positive"
    },
    {
        "name": "reject partial root before plus",
        "text": "/tmp/pain-gain-alpha+copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before at",
        "text": "/tmp/pain-gain-alpha@copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before percent",
        "text": "/tmp/pain-gain-alpha%20copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before hash",
        "text": "/tmp/pain-gain-alpha#copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before query",
        "text": "/tmp/pain-gain-alpha?copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before colon",
        "text": "/tmp/pain-gain-alpha:copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before backslash",
        "text": "/tmp/pain-gain-alpha\\copy",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before accented letter",
        "text": "/tmp/pain-gain-alphaé",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before CJK",
        "text": "/tmp/pain-gain-alpha中",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    },
    {
        "name": "reject partial root before emoji",
        "text": "/tmp/pain-gain-alpha🙂",
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "expected": [],
        "category": "right-regression"
    }
];

for (const row of temporaryRootRightBoundaryCases) {
    test(`temporary-root right boundary: ${row.name}`, () => {
        const parents = [...row.parents];
        const first = referencedTemporaryRoots(row.text, parents);
        assert.deepEqual(first, row.expected);
        assert.deepEqual(parents, row.parents);
        assert.deepEqual(referencedTemporaryRoots(row.text, parents), first);
        assert.deepEqual(parents, row.parents);
    });
}

// Frozen matrix and mixed-reference cases from accepted coding-pilot-20261021-e44c8ac3.s01.
// Keep inline in this root-level file, outside inventory reference scans.
const boundaryInteractionFixture = {
    "matrix": {
        "parents": [
            "/private/tmp",
            "/private/var/folders/aa/bb/T"
        ],
        "aliases": [
            {
                "raw": "/tmp",
                "canonical": "/private/tmp"
            },
            {
                "raw": "/private/tmp",
                "canonical": "/private/tmp"
            },
            {
                "raw": "/var/folders/aa/bb/T",
                "canonical": "/private/var/folders/aa/bb/T"
            },
            {
                "raw": "/private/var/folders/aa/bb/T",
                "canonical": "/private/var/folders/aa/bb/T"
            }
        ],
        "prefixes": [
            "pain-gain-",
            "scout-hold-cache-",
            "historical-index-"
        ],
        "suffix": "alpha_1.2-x",
        "validLeft": [
            "",
            " ",
            "\n",
            "\t",
            "\u00a0",
            "'",
            "\"",
            "`",
            "(",
            "[",
            "{",
            "<",
            ">",
            "="
        ],
        "validRight": [
            "",
            "/child.json",
            " ",
            "\t",
            "\n",
            "\u00a0",
            "'",
            "\"",
            "`",
            ")",
            "]",
            "}",
            "<",
            ">",
            ",",
            ";"
        ],
        "invalidLeft": [
            "x",
            "/",
            "../",
            "file://",
            "https://example.invalid",
            "\u00e9",
            "\ud83d\ude42",
            ")",
            "]",
            "}",
            ",",
            ";"
        ],
        "invalidRight": [
            "+copy",
            "@copy",
            "%20copy",
            "#copy",
            "?copy",
            ":copy",
            "\\copy",
            "\u00e9",
            "\u4e2d",
            "\ud83d\ude42"
        ]
    },
    "mixedCases": [
        {
            "name": "aliases deduplicate and sort",
            "text": "/tmp/pain-gain-z /private/tmp/pain-gain-z /tmp/pain-gain-a",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/pain-gain-a",
                "/private/tmp/pain-gain-z"
            ]
        },
        {
            "name": "rejected left then valid",
            "text": "x/tmp/pain-gain-bad /tmp/scout-hold-cache-ok",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/scout-hold-cache-ok"
            ]
        },
        {
            "name": "rejected right then valid",
            "text": "/tmp/pain-gain-bad+copy /var/folders/aa/bb/T/historical-index-ok",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/var/folders/aa/bb/T/historical-index-ok"
            ]
        },
        {
            "name": "bad duplicate occurrence cannot hide valid",
            "text": "/tmp/pain-gain-a+copy /private/tmp/pain-gain-a",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/pain-gain-a"
            ]
        },
        {
            "name": "comma is right delimiter only",
            "text": "/tmp/pain-gain-a,/tmp/pain-gain-b",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/pain-gain-a"
            ]
        },
        {
            "name": "semicolon is right delimiter only",
            "text": "/tmp/pain-gain-a;/tmp/pain-gain-b",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/pain-gain-a"
            ]
        },
        {
            "name": "whitespace and quoted aliases",
            "text": "\u00a0\"/tmp/scout-hold-cache-z\"\n\t`/private/var/folders/aa/bb/T/pain-gain-a`",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/scout-hold-cache-z",
                "/private/var/folders/aa/bb/T/pain-gain-a"
            ]
        },
        {
            "name": "foreign parent and valid alias",
            "text": "/var/folders/cc/dd/T/pain-gain-bad /var/folders/aa/bb/T/pain-gain-ok",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/var/folders/aa/bb/T/pain-gain-ok"
            ]
        },
        {
            "name": "empty allowlist",
            "text": "/tmp/pain-gain-a /var/folders/aa/bb/T/pain-gain-b",
            "parents": [],
            "expected": []
        },
        {
            "name": "one allowed parent only",
            "text": "/tmp/pain-gain-a /var/folders/aa/bb/T/pain-gain-b",
            "parents": [
                "/private/tmp"
            ],
            "expected": [
                "/private/tmp/pain-gain-a"
            ]
        },
        {
            "name": "incomplete and complete names",
            "text": "/tmp/pain-gain-incomplete- /tmp/historical-index-alpha_1.2-x",
            "parents": [
                "/private/tmp",
                "/private/var/folders/aa/bb/T"
            ],
            "expected": [
                "/private/tmp/historical-index-alpha_1.2-x"
            ]
        },
        {
            "name": "duplicate parents preserved",
            "text": "/tmp/pain-gain-a /private/tmp/pain-gain-a /tmp/historical-index-z",
            "parents": [
                "/private/tmp",
                "/private/tmp"
            ],
            "expected": [
                "/private/tmp/historical-index-z",
                "/private/tmp/pain-gain-a"
            ]
        }
    ]
};

test('matrix: valid-pairs', () => {
    for (const alias of boundaryInteractionFixture.matrix.aliases)
        for (const prefix of boundaryInteractionFixture.matrix.prefixes)
            for (const left of boundaryInteractionFixture.matrix.validLeft)
                for (const right of boundaryInteractionFixture.matrix.validRight) {
                    const text = `${left}${alias.raw}/${prefix}${boundaryInteractionFixture.matrix.suffix}${right}`;
                    const expected = [`${alias.canonical}/${prefix}${boundaryInteractionFixture.matrix.suffix}`];
                    const parents = [...boundaryInteractionFixture.matrix.parents];
                    const first = referencedTemporaryRoots(text, parents);
                    assert.deepEqual(first, expected);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                    assert.deepEqual(referencedTemporaryRoots(text, parents), first);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                }
});

test('matrix: invalid-left', () => {
    for (const alias of boundaryInteractionFixture.matrix.aliases)
        for (const prefix of boundaryInteractionFixture.matrix.prefixes)
            for (const left of boundaryInteractionFixture.matrix.invalidLeft)
                for (const right of boundaryInteractionFixture.matrix.validRight) {
                    const text = `${left}${alias.raw}/${prefix}${boundaryInteractionFixture.matrix.suffix}${right}`;
                    const expected = [];
                    const parents = [...boundaryInteractionFixture.matrix.parents];
                    const first = referencedTemporaryRoots(text, parents);
                    assert.deepEqual(first, expected);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                    assert.deepEqual(referencedTemporaryRoots(text, parents), first);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                }
});

test('matrix: invalid-right', () => {
    for (const alias of boundaryInteractionFixture.matrix.aliases)
        for (const prefix of boundaryInteractionFixture.matrix.prefixes)
            for (const left of boundaryInteractionFixture.matrix.validLeft)
                for (const right of boundaryInteractionFixture.matrix.invalidRight) {
                    const text = `${left}${alias.raw}/${prefix}${boundaryInteractionFixture.matrix.suffix}${right}`;
                    const expected = [];
                    const parents = [...boundaryInteractionFixture.matrix.parents];
                    const first = referencedTemporaryRoots(text, parents);
                    assert.deepEqual(first, expected);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                    assert.deepEqual(referencedTemporaryRoots(text, parents), first);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                }
});

test('matrix: invalid-both', () => {
    for (const alias of boundaryInteractionFixture.matrix.aliases)
        for (const prefix of boundaryInteractionFixture.matrix.prefixes)
            for (const left of boundaryInteractionFixture.matrix.invalidLeft)
                for (const right of boundaryInteractionFixture.matrix.invalidRight) {
                    const text = `${left}${alias.raw}/${prefix}${boundaryInteractionFixture.matrix.suffix}${right}`;
                    const expected = [];
                    const parents = [...boundaryInteractionFixture.matrix.parents];
                    const first = referencedTemporaryRoots(text, parents);
                    assert.deepEqual(first, expected);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                    assert.deepEqual(referencedTemporaryRoots(text, parents), first);
                    assert.deepEqual(parents, boundaryInteractionFixture.matrix.parents);
                }
});

for (const row of boundaryInteractionFixture.mixedCases) {
    test(`mixed: ${row.name}`, () => {
        const parents = [...row.parents];
        const first = referencedTemporaryRoots(row.text, parents);
        assert.deepEqual(first, row.expected);
        assert.deepEqual(parents, row.parents);
        assert.deepEqual(referencedTemporaryRoots(row.text, parents), first);
        assert.deepEqual(parents, row.parents);
    });
}
