// FILE: tests/chess-lab-shadow-collector.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const require = createRequire(import.meta.url);

const HERE = path.dirname(
    fileURLToPath(import.meta.url)
);

const MODULE_PATH = path.resolve(
    HERE,
    "../public/chess-lab/js/8zc-shadow-telemetry-collector.js"
);

const Collector = require(MODULE_PATH);

const FEN =
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const FIXED_TIME = "2026-12-14T12:00:00.000Z";
const OTHER_TIME = "2026-12-14T13:00:00.000Z";

const EXPECTED_POLICY = {
    shadowOnly: true,
    productionGoPassed: false,
    touchesRawCp: false,
    touchesDcc: false,
    touchesEndEval: false,
    touchesCurrent: false,
    touchesLc0: false
};

function fixture(overrides = {}) {
    return {
        gameId: "game-A",
        ply: 12,
        fen: FEN,
        outcomeWhite: 1,

        sfCandidates: [
            {
                move: "e2e4",
                cp: 25,
                mate: null,
                wdl: {
                    win: 410,
                    draw: 390,
                    loss: 200
                }
            },
            {
                move: "d2d4",
                cp: 20,
                mate: null,
                wdl: [390, 400, 210]
            }
        ],

        cdbCandidates: [
            {
                move: "e2e4",
                score: 28,
                winrate: 54.2
            }
        ],

        dccSensors: {
            dccVolPeak: 42,
            dccVolAvg: 12,
            dccFlips: 2,
            dccSpread: 9,
            dccVolatile: false,
            dccTunnel: true
        },

        source: "CDB",
        event: "Shadow empirical fixture",
        white: "White",
        black: "Black",

        ...overrides
    };
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
    if (
        value !== null &&
        typeof value === "object" &&
        !Object.isFrozen(value)
    ) {
        for (const key of Object.keys(value)) {
            deepFreeze(value[key]);
        }

        Object.freeze(value);
    }

    return value;
}

function referenceSha256(value) {
    return createHash("sha256")
        .update(value, "utf8")
        .digest("hex");
}

function referenceCanonicalJson(value) {
    if (
        value === null ||
        typeof value !== "object"
    ) {
        return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
        return "[" +
            value.map(referenceCanonicalJson).join(",") +
            "]";
    }

    return "{" +
        Object.keys(value)
            .sort()
            .map((key) =>
                JSON.stringify(key) +
                ":" +
                referenceCanonicalJson(value[key])
            )
            .join(",") +
        "}";
}

function assertShadow(result) {
    assert.equal(result.shadowOnly, true);
    assert.equal(result.productionGoPassed, false);
}

function assertRejected(result) {
    assert.equal(result.ok, false);
    assert.equal(typeof result.reason, "string");
    assert.ok(result.reason.length > 0);
}

function assertCounterInvariants(collector) {
    const summary = collector.summary();

    assert.equal(
        summary.withDccSensors +
            summary.withoutDccSensors,
        summary.totalPositions
    );

    assert.equal(
        summary.outcomes.whiteWin +
            summary.outcomes.draw +
            summary.outcomes.blackWin,
        summary.totalPositions
    );

    assert.ok(summary.totalGames >= 0);
    assert.ok(summary.totalPositions >= 0);
    assert.ok(summary.withDccSensors >= 0);
    assert.ok(summary.withoutDccSensors >= 0);

    assert.ok(summary.outcomes.whiteWin >= 0);
    assert.ok(summary.outcomes.draw >= 0);
    assert.ok(summary.outcomes.blackWin >= 0);

    assert.ok(
        summary.totalGames <= summary.totalPositions
    );

    assert.equal(
        summary.shadowPolicy.productionGoPassed,
        false
    );

    assert.equal(
        summary.shadowPolicy.shadowOnly,
        true
    );

    const dataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.equal(
        dataset.records.length,
        summary.totalPositions
    );

    assert.equal(
        dataset.gameIds.length,
        summary.totalGames
    );

    assert.equal(
        new Set(
            dataset.records.map(
                (record) =>
                    `${record.gameId}::${record.ply}`
            )
        ).size,
        summary.totalPositions
    );

    assert.deepEqual(
        [...new Set(
            dataset.records.map((record) => record.gameId)
        )].sort(),
        dataset.gameIds
    );

    assert.equal(
        dataset.records.filter(
            (record) => record.hasDccSensors
        ).length,
        summary.withDccSensors
    );

    assert.equal(
        dataset.records.filter(
            (record) => record.outcomeWhite === 1
        ).length,
        summary.outcomes.whiteWin
    );

    assert.equal(
        dataset.records.filter(
            (record) => record.outcomeWhite === 0.5
        ).length,
        summary.outcomes.draw
    );

    assert.equal(
        dataset.records.filter(
            (record) => record.outcomeWhite === 0
        ).length,
        summary.outcomes.blackWin
    );
}

// ---------------------------------------------------------------------
// 1. Public API and immutable shadow policy.
// ---------------------------------------------------------------------

test("01: VERSION, SCHEMA and frozen shadow policy", () => {
    assert.equal(
        Collector.VERSION,
        "1.0.0-collector-r6"
    );

    assert.equal(
        Collector.SCHEMA,
        "chessbest-shadow-empirical-dataset/1"
    );

    assert.deepEqual(
        Collector.SHADOW_POLICY,
        EXPECTED_POLICY
    );

    assert.equal(
        Object.isFrozen(Collector.SHADOW_POLICY),
        true
    );

    assert.equal(Object.isFrozen(Collector), true);

    assert.throws(() => {
        Collector.SHADOW_POLICY.productionGoPassed = true;
    }, TypeError);

    assert.throws(() => {
        Collector.SHADOW_POLICY.shadowOnly = false;
    }, TypeError);

    const instance = Collector.createCollector();

    assert.equal(Object.isFrozen(instance), true);

    for (const method of [
        "recordPosition",
        "recordBatch",
        "summary",
        "exportEmpiricalDataset",
        "exportJson",
        "clear"
    ]) {
        assert.equal(typeof instance[method], "function");
    }

    assert.equal(
        instance.summary().minPositionsForEmpiricalGo,
        2000
    );
});

// ---------------------------------------------------------------------
// 2-5. SHA-256 correctness and UTF-8 fallback.
// ---------------------------------------------------------------------

test("02: SHA-256 empty string known-answer vector", () => {
    assert.equal(
        Collector.sha256Hex(""),
        "e3b0c44298fc1c149afbf4c8996fb92427" +
        "ae41e4649b934ca495991b7852b855"
    );
});

test("03: SHA-256 abc known-answer vector", () => {
    assert.equal(
        Collector.sha256Hex("abc"),
        "ba7816bf8f01cfea414140de5dae2223" +
        "b00361a396177a9cb410ff61f20015ad"
    );
});

test("04: SHA-256 multi-block FIPS/NIST vectors", () => {
    const message =
        "abcdbcdecdefdefgefghfghighijhijk" +
        "ijkljklmklmnlmnomnopnopq";

    assert.equal(
        Collector.sha256Hex(message),
        "248d6a61d20638b8e5c026930c3e6039" +
        "a33ce45964ff2167f6ecedd419db06c1"
    );

    assert.equal(
        Collector.sha256Hex("a".repeat(1_000_000)),
        "cdc76e5c9914fb9281a1c7e284d73e67" +
        "f1809a48a497200e046d39ccc7112cd0"
    );
});

test("05: UTF-8 and SHA-256 padding boundaries", () => {
    const values = [
        "čšž",
        "ČŠŽ — Slovenščina",
        "♔♕♖♗♘♙",
        "😀",
        "a😀čšž",
        "\u0000",
        "\ud800",
        "\udc00",
        "\ud800A",
        "\ud83d\ude00",
        "x".repeat(55),
        "x".repeat(56),
        "x".repeat(57),
        "x".repeat(63),
        "x".repeat(64),
        "x".repeat(65),
        "x".repeat(119),
        "x".repeat(120),
        "x".repeat(127),
        "x".repeat(128),
        "x".repeat(129),
        "čšž".repeat(1000)
    ];

    for (const value of values) {
        assert.equal(
            Collector.sha256Hex(value),
            referenceSha256(value),
            `SHA-256 mismatch for length ${value.length}`
        );
    }

    assert.throws(
        () => Collector.sha256Hex(null),
        TypeError
    );

    assert.throws(
        () => Collector.sha256Hex(123),
        TypeError
    );
});

// ---------------------------------------------------------------------
// 6-10. Required field validation.
// ---------------------------------------------------------------------

test("06: invalid root records are rejected", () => {
    for (const input of [
        null,
        undefined,
        0,
        true,
        "record",
        [],
        new Date(),
        function () {}
    ]) {
        assertRejected(
            Collector.normalizeGameRecord(input)
        );
    }

    assertRejected(
        Collector.normalizeGameRecord(
            Object.create(fixture())
        )
    );
});

test("07: gameId validation and numeric canonicalization", () => {
    for (const gameId of [
        undefined,
        null,
        "",
        "   ",
        NaN,
        Infinity,
        -Infinity,
        1.5,
        true,
        {},
        []
    ]) {
        assertRejected(
            Collector.normalizeGameRecord(
                fixture({ gameId })
            )
        );
    }

    const trimmed = Collector.normalizeGameRecord(
        fixture({ gameId: "  game-001  " })
    );

    assert.equal(trimmed.ok, true);
    assert.equal(trimmed.record.gameId, "game-001");

    const numeric = Collector.normalizeGameRecord(
        fixture({ gameId: 42 })
    );

    assert.equal(numeric.ok, true);
    assert.equal(numeric.record.gameId, "42");

    const zero = Collector.normalizeGameRecord(
        fixture({ gameId: -0 })
    );

    assert.equal(zero.ok, true);
    assert.equal(zero.record.gameId, "0");

    const negative = Collector.normalizeGameRecord(
        fixture({ gameId: -42 })
    );

    assert.equal(negative.ok, true);
    assert.equal(negative.record.gameId, "-42");
});

test("08: ply must be a nonnegative finite integer", () => {
    for (const ply of [
        undefined,
        null,
        -1,
        -100,
        0.25,
        NaN,
        Infinity,
        -Infinity,
        "12",
        true
    ]) {
        assertRejected(
            Collector.normalizeGameRecord(
                fixture({ ply })
            )
        );
    }

    const zero = Collector.normalizeGameRecord(
        fixture({ ply: 0 })
    );

    assert.equal(zero.ok, true);
    assert.equal(zero.record.ply, 0);

    const negativeZero = Collector.normalizeGameRecord(
        fixture({ ply: -0 })
    );

    assert.equal(negativeZero.ok, true);
    assert.equal(
        Object.is(negativeZero.record.ply, -0),
        false
    );
});

test("09: structural FEN validation", () => {
    for (const fen of [
        undefined,
        null,
        "",
        "   ",
        "not-a-fen",
        "8/8/8/8/8/8/8/8 w",
        "8/8/8/8/8/8/8/8 w -",
        123,
        {}
    ]) {
        assertRejected(
            Collector.normalizeGameRecord(
                fixture({ fen })
            )
        );
    }

    const fourFields = FEN.split(" ")
        .slice(0, 4)
        .join(" ");

    const result = Collector.normalizeGameRecord(
        fixture({ fen: `  ${fourFields}  ` })
    );

    assert.equal(result.ok, true);
    assert.equal(result.record.fen, fourFields);

    const whitespace = Collector.normalizeGameRecord(
        fixture({
            fen: FEN.replaceAll(" ", "\t")
        })
    );

    assert.equal(whitespace.ok, true);
    assert.equal(whitespace.record.fen, FEN);
});

test("10: outcomeWhite accepts only numeric 0, 0.5 and 1", () => {
    for (const outcomeWhite of [
        undefined,
        null,
        -1,
        0.25,
        0.75,
        2,
        NaN,
        Infinity,
        "1",
        "0.5",
        "0",
        true,
        false
    ]) {
        assertRejected(
            Collector.normalizeGameRecord(
                fixture({ outcomeWhite })
            )
        );
    }

    for (const outcomeWhite of [0, 0.5, 1]) {
        const normalized = Collector.normalizeGameRecord(
            fixture({ outcomeWhite })
        );

        assert.equal(normalized.ok, true);

        assert.equal(
            normalized.record.outcomeWhite,
            outcomeWhite
        );
    }
});

// ---------------------------------------------------------------------
// 11-14. Accessor protection, detached data and DCC completeness.
// ---------------------------------------------------------------------

test("11: safeRead never invokes own or inherited getters", () => {
    let calls = 0;

    const inherited = {};

    Object.defineProperty(inherited, "hidden", {
        get() {
            calls += 1;
            throw new Error("Inherited getter executed");
        }
    });

    const input = Object.create(inherited);

    Object.defineProperty(input, "trap", {
        enumerable: true,
        get() {
            calls += 1;
            throw new Error("Own getter executed");
        }
    });

    input.normal = 42;

    assert.equal(
        Collector.safeRead(input, "normal"),
        42
    );

    assert.equal(
        Collector.safeRead(input, "trap"),
        undefined
    );

    assert.equal(
        Collector.safeRead(input, "hidden"),
        undefined
    );

    assert.equal(
        Collector.safeRead(input, "missing"),
        undefined
    );

    assert.equal(
        Collector.safeRead(null, "normal"),
        undefined
    );

    assert.equal(calls, 0);
});

test("12: malicious required and optional getters are rejected", () => {
    let calls = 0;

    for (const property of [
        "gameId",
        "ply",
        "fen",
        "outcomeWhite",
        "dccSensors",
        "sfCandidates",
        "cdbCandidates",
        "source",
        "event",
        "white",
        "black"
    ]) {
        const input = fixture();

        Object.defineProperty(input, property, {
            enumerable: true,
            configurable: true,
            get() {
                calls += 1;
                throw new Error("Getter executed");
            }
        });

        assertRejected(
            Collector.normalizeGameRecord(input)
        );
    }

    const nested = fixture();

    Object.defineProperty(
        nested.dccSensors,
        "dccVolPeak",
        {
            enumerable: true,
            get() {
                calls += 1;
                throw new Error("DCC getter executed");
            }
        }
    );

    assertRejected(
        Collector.normalizeGameRecord(nested)
    );

    const candidateTrap = fixture();

    Object.defineProperty(
        candidateTrap.sfCandidates[0],
        "cp",
        {
            enumerable: true,
            get() {
                calls += 1;
                throw new Error("CP getter executed");
            }
        }
    );

    assertRejected(
        Collector.normalizeGameRecord(candidateTrap)
    );

    assert.equal(calls, 0);
});

test("13: normalization preserves valid fields and detaches input", () => {
    const input = fixture();
    const before = clone(input);

    deepFreeze(input);

    const normalized =
        Collector.normalizeGameRecord(input);

    assert.equal(normalized.ok, true);
    assert.deepEqual(input, before);

    const record = normalized.record;

    assert.equal(record.hasDccSensors, true);
    assert.deepEqual(record.dccSensors, before.dccSensors);

    assert.deepEqual(
        record.sfCandidates,
        before.sfCandidates
    );

    assert.deepEqual(
        record.cdbCandidates,
        before.cdbCandidates
    );

    assert.equal(record.source, "CDB");
    assert.equal(record.white, "White");
    assert.equal(record.black, "Black");

    assert.notEqual(record, input);

    assert.notEqual(
        record.dccSensors,
        input.dccSensors
    );

    assert.notEqual(
        record.sfCandidates,
        input.sfCandidates
    );

    assert.notEqual(
        record.sfCandidates[0].wdl,
        input.sfCandidates[0].wdl
    );

    assert.notEqual(
        record.sfCandidates[1].wdl,
        input.sfCandidates[1].wdl
    );

    record.dccSensors.dccVolPeak = 999;
    record.sfCandidates[0].cp = -999;
    record.sfCandidates[0].wdl.win = 0;
    record.sfCandidates[1].wdl[0] = 0;
    record.cdbCandidates[0].score = -999;

    assert.deepEqual(input, before);
});

test("14: DCC completeness requires a recognized finite sensor", () => {
    const cases = [
        [null, false],
        [undefined, false],
        [{}, false],
        [[], false],
        ["sensors", false],
        [new Date(), false],
        [{ unrelated: 42 }, false],
        [{ dccVolPeak: NaN }, false],
        [{ dccVolPeak: Infinity }, false],
        [{ dccVolAvg: -Infinity }, false],
        [{ dccFlips: "0" }, false],
        [{ dccTunnel: null }, false],
        [{ dccTunnel: false }, true],
        [{ dccVolatile: false }, true],
        [{ dccVolPeak: 0 }, true],
        [{ dccVolAvg: -1 }, true],
        [{ dccFlips: 2 }, true],
        [{ dccSpread: 10 }, true],
        [{ stability: 0 }, true],
        [{ tunnel: false }, true],
        [{
            dccVolPeak: NaN,
            dccTunnel: false
        }, true]
    ];

    for (const [dccSensors, expected] of cases) {
        const normalized = Collector.normalizeGameRecord(
            fixture({ dccSensors })
        );

        assert.equal(normalized.ok, true);

        assert.equal(
            normalized.record.hasDccSensors,
            expected
        );
    }

    const nullPrototype = Object.create(null);
    nullPrototype.dccVolPeak = 0;

    const normalized = Collector.normalizeGameRecord(
        fixture({ dccSensors: nullPrototype })
    );

    assert.equal(normalized.ok, true);
    assert.equal(normalized.record.hasDccSensors, true);

    assert.deepEqual(
        normalized.record.dccSensors,
        { dccVolPeak: 0 }
    );
});

// ---------------------------------------------------------------------
// 15-17. Optional data sanitization and configuration.
// ---------------------------------------------------------------------

test("15: optional fields are sanitized without inventing evidence", () => {
    const normalized = Collector.normalizeGameRecord(
        fixture({
            source: "  CDB  ",
            event: "",
            white: 123,
            black: null,

            sfCandidates: [
                null,
                {},
                { move: "" },
                {
                    move: " e2e4 ",
                    cp: Infinity,
                    mate: null,
                    wdl: [400, 400, 200],
                    forbiddenExtra: true
                }
            ],

            cdbCandidates: [
                {
                    move: "d2d4",
                    score: NaN,
                    winrate: 51
                }
            ],

            dccSensors: {
                unrelated: 10,
                dccVolPeak: NaN,
                dccFlips: 0,
                dccTunnel: false
            }
        })
    );

    assert.equal(normalized.ok, true);

    const record = normalized.record;

    assert.equal(record.source, "CDB");
    assert.equal(record.event, null);
    assert.equal(record.white, null);
    assert.equal(record.black, null);

    assert.deepEqual(record.sfCandidates, [
        {
            move: "e2e4",
            mate: null,
            wdl: [400, 400, 200]
        }
    ]);

    assert.deepEqual(record.cdbCandidates, [
        {
            move: "d2d4",
            winrate: 51
        }
    ]);

    assert.deepEqual(record.dccSensors, {
        dccFlips: 0,
        dccTunnel: false
    });

    assert.equal(record.hasDccSensors, true);
});

test("16: cyclic nested evidence is rejected safely", () => {
    const wdl = {
        win: 400,
        draw: 400,
        loss: 200
    };

    wdl.self = wdl;

    const input = fixture({
        sfCandidates: [
            {
                move: "e2e4",
                cp: 20,
                wdl
            }
        ]
    });

    assertRejected(
        Collector.normalizeGameRecord(input)
    );
});

test("17: collector options require positive safe integers", () => {
    for (const field of [
        "maxGames",
        "maxPositions",
        "minPositionsForEmpiricalGo"
    ]) {
        for (const value of [
            0,
            -1,
            1.5,
            NaN,
            Infinity,
            "100",
            null,
            true,
            Number.MAX_SAFE_INTEGER + 1
        ]) {
            assert.throws(
                () => Collector.createCollector({
                    [field]: value
                }),
                RangeError
            );
        }
    }

    for (const options of [null, [], 42, "options"]) {
        assert.throws(
            () => Collector.createCollector(options),
            TypeError
        );
    }

    let getterCalls = 0;

    const options = {};

    Object.defineProperty(options, "maxPositions", {
        get() {
            getterCalls += 1;
            throw new Error("Options getter executed");
        }
    });

    assert.throws(
        () => Collector.createCollector(options),
        TypeError
    );

    assert.equal(getterCalls, 0);
});

// ---------------------------------------------------------------------
// 18-21. Deduplication, updates, counters and batch ingestion.
// ---------------------------------------------------------------------

test("18: canonical gameId and ply deduplicate cleanly", () => {
    const collector = Collector.createCollector();

    const added = collector.recordPosition(
        fixture({
            gameId: 42,
            ply: 7,
            outcomeWhite: 1
        })
    );

    assert.deepEqual(added, {
        ok: true,
        added: true,
        updated: false,
        key: "42::7"
    });

    const updated = collector.recordPosition(
        fixture({
            gameId: " 42 ",
            ply: 7,
            outcomeWhite: 0.5,
            dccSensors: null
        })
    );

    assert.deepEqual(updated, {
        ok: true,
        added: false,
        updated: true,
        key: "42::7"
    });

    const summary = collector.summary();

    assert.equal(summary.totalGames, 1);
    assert.equal(summary.totalPositions, 1);
    assert.equal(summary.withDccSensors, 0);
    assert.equal(summary.withoutDccSensors, 1);

    assert.deepEqual(summary.outcomes, {
        whiteWin: 0,
        draw: 1,
        blackWin: 0
    });

    assertCounterInvariants(collector);
});

test("19: invalid duplicate does not replace valid evidence", () => {
    const collector = Collector.createCollector();

    collector.recordPosition(fixture());

    const before = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    const receipt = collector.recordPosition(
        fixture({
            outcomeWhite: 2,
            dccSensors: null
        })
    );

    assert.equal(receipt.ok, false);
    assert.equal(receipt.added, false);
    assert.equal(receipt.updated, false);
    assert.equal(receipt.key, null);

    const after = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(after, before);
    assertCounterInvariants(collector);
});

test("20: batch ingestion and outcome histogram", () => {
    const collector = Collector.createCollector();

    const batch = [
        fixture({
            gameId: "A",
            ply: 1,
            outcomeWhite: 1
        }),

        fixture({
            gameId: "A",
            ply: 2,
            outcomeWhite: 1,
            dccSensors: null
        }),

        fixture({
            gameId: "B",
            ply: 1,
            outcomeWhite: 0.5
        }),

        fixture({
            gameId: "C",
            ply: 1,
            outcomeWhite: 0
        }),

        fixture({
            gameId: "A",
            ply: 1,
            outcomeWhite: 0.5
        }),

        fixture({
            gameId: "",
            ply: 1
        })
    ];

    deepFreeze(batch);

    const receipt = collector.recordBatch(batch);

    assert.equal(receipt.accepted, 5);
    assert.equal(receipt.rejected, 1);
    assert.equal(receipt.added, 4);
    assert.equal(receipt.updated, 1);

    assert.deepEqual(receipt.errors, [
        {
            index: 5,
            reason: "INVALID_GAME_ID"
        }
    ]);

    const summary = collector.summary();

    assert.equal(summary.totalGames, 3);
    assert.equal(summary.totalPositions, 4);
    assert.equal(summary.withDccSensors, 3);
    assert.equal(summary.withoutDccSensors, 1);

    assert.deepEqual(summary.outcomes, {
        whiteWin: 1,
        draw: 2,
        blackWin: 1
    });

    assertCounterInvariants(collector);
});

test("21: invalid, sparse and accessor-bearing batches fail safely", () => {
    const collector = Collector.createCollector();

    const invalid = collector.recordBatch(null);

    assert.deepEqual(invalid, {
        accepted: 0,
        rejected: 1,
        added: 0,
        updated: 0,
        errors: [
            {
                index: null,
                reason: "INVALID_BATCH"
            }
        ]
    });

    let getterCalls = 0;

    const inputs = new Array(4);

    inputs[0] = fixture({ ply: 1 });
    inputs[3] = fixture({ ply: 3 });

    Object.defineProperty(inputs, "2", {
        enumerable: true,
        get() {
            getterCalls += 1;
            throw new Error("Batch getter executed");
        }
    });

    const receipt = collector.recordBatch(inputs);

    assert.equal(receipt.accepted, 2);
    assert.equal(receipt.rejected, 2);
    assert.equal(receipt.added, 2);
    assert.equal(receipt.updated, 0);
    assert.equal(getterCalls, 0);

    assert.ok(
        receipt.errors.some(
            (error) =>
                error.index === 2 &&
                error.reason === "UNSAFE_BATCH_ENTRY"
        )
    );

    assert.ok(
        receipt.errors.some(
            (error) =>
                error.reason === "SPARSE_BATCH_ENTRIES" &&
                error.count === 1
        )
    );

    assertCounterInvariants(collector);
});

// ---------------------------------------------------------------------
// 22-25. Empirical readiness gates.
// ---------------------------------------------------------------------

test("22: readiness fails below minimum position count", () => {
    const collector = Collector.createCollector({
        minPositionsForEmpiricalGo: 3
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "B", ply: 1 })
    ]);

    const summary = collector.summary();

    assert.equal(summary.totalGames, 2);
    assert.equal(summary.totalPositions, 2);
    assert.equal(summary.withoutDccSensors, 0);
    assert.equal(summary.readyForEmpiricalGo, false);

    assertCounterInvariants(collector);
});

test("23: readiness fails when any position lacks DCC sensors", () => {
    const collector = Collector.createCollector({
        minPositionsForEmpiricalGo: 2
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),

        fixture({
            gameId: "B",
            ply: 1,
            dccSensors: null
        })
    ]);

    const summary = collector.summary();

    assert.equal(summary.totalGames, 2);
    assert.equal(summary.totalPositions, 2);
    assert.equal(summary.withoutDccSensors, 1);
    assert.equal(summary.readyForEmpiricalGo, false);

    assertCounterInvariants(collector);
});

test("24: readiness fails when only one game is represented", () => {
    const collector = Collector.createCollector({
        minPositionsForEmpiricalGo: 2
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "A", ply: 2 })
    ]);

    const summary = collector.summary();

    assert.equal(summary.totalGames, 1);
    assert.equal(summary.totalPositions, 2);
    assert.equal(summary.withoutDccSensors, 0);
    assert.equal(summary.readyForEmpiricalGo, false);

    assertCounterInvariants(collector);
});

test("25: readiness requires all three gates and never promotes production", () => {
    const collector = Collector.createCollector({
        minPositionsForEmpiricalGo: 3
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "A", ply: 2 }),

        fixture({
            gameId: "B",
            ply: 1,
            dccSensors: null
        })
    ]);

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        false
    );

    collector.recordPosition(
        fixture({
            gameId: "B",
            ply: 1,
            dccSensors: {
                dccTunnel: false
            }
        })
    );

    const ready = collector.summary();

    assert.equal(ready.totalPositions, 3);
    assert.equal(ready.totalGames, 2);
    assert.equal(ready.withoutDccSensors, 0);
    assert.equal(ready.readyForEmpiricalGo, true);

    assertShadow(ready.shadowPolicy);

    collector.recordPosition(
        fixture({
            gameId: "A",
            ply: 2,
            dccSensors: null
        })
    );

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        false
    );

    assertCounterInvariants(collector);
});

// ---------------------------------------------------------------------
// 26-30. Capacity enforcement and FIFO invariants.
// ---------------------------------------------------------------------

test("26: maxPositions evicts oldest positions and updates counters", () => {
    const collector = Collector.createCollector({
        maxGames: 10,
        maxPositions: 2
    });

    collector.recordBatch([
        fixture({
            gameId: "A",
            ply: 1,
            outcomeWhite: 1
        }),

        fixture({
            gameId: "B",
            ply: 1,
            outcomeWhite: 0.5,
            dccSensors: null
        }),

        fixture({
            gameId: "C",
            ply: 1,
            outcomeWhite: 0
        })
    ]);

    const dataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(dataset.gameIds, ["B", "C"]);

    assert.deepEqual(
        dataset.records.map((record) => record.gameId),
        ["B", "C"]
    );

    const summary = collector.summary();

    assert.equal(summary.totalGames, 2);
    assert.equal(summary.totalPositions, 2);
    assert.equal(summary.withDccSensors, 1);
    assert.equal(summary.withoutDccSensors, 1);

    assert.deepEqual(summary.outcomes, {
        whiteWin: 0,
        draw: 1,
        blackWin: 1
    });

    assertCounterInvariants(collector);
});

test("27: maxGames evicts every position belonging to the oldest game", () => {
    const collector = Collector.createCollector({
        maxGames: 2,
        maxPositions: 10
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "B", ply: 1 }),
        fixture({ gameId: "A", ply: 2 }),
        fixture({ gameId: "A", ply: 3 }),
        fixture({ gameId: "C", ply: 1 })
    ]);

    const dataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(dataset.gameIds, ["B", "C"]);
    assert.equal(dataset.records.length, 2);

    assert.ok(
        dataset.records.every(
            (record) => record.gameId !== "A"
        )
    );

    assert.equal(
        collector.summary().outcomes.whiteWin,
        2
    );

    assertCounterInvariants(collector);
});

test("28: updating existing records preserves FIFO age", () => {
    const collector = Collector.createCollector({
        maxPositions: 2,
        maxGames: 10
    });

    collector.recordPosition(
        fixture({ gameId: "A", ply: 1 })
    );

    collector.recordPosition(
        fixture({ gameId: "B", ply: 1 })
    );

    collector.recordPosition(
        fixture({
            gameId: "A",
            ply: 1,
            outcomeWhite: 0
        })
    );

    collector.recordPosition(
        fixture({
            gameId: "C",
            ply: 1,
            outcomeWhite: 0.5
        })
    );

    const dataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(dataset.gameIds, ["B", "C"]);

    assert.deepEqual(
        collector.summary().outcomes,
        {
            whiteWin: 1,
            draw: 1,
            blackWin: 0
        }
    );

    assertCounterInvariants(collector);
});

test("29: combined capacities and reinsertion after eviction", () => {
    const collector = Collector.createCollector({
        maxGames: 2,
        maxPositions: 3,
        minPositionsForEmpiricalGo: 3
    });

    const input = [
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "A", ply: 2 }),
        fixture({ gameId: "B", ply: 1 }),
        fixture({ gameId: "C", ply: 1 }),
        fixture({ gameId: "C", ply: 2 }),
        fixture({ gameId: "B", ply: 2 }),
        fixture({ gameId: "A", ply: 1 })
    ];

    let last;

    for (const record of input) {
        last = collector.recordPosition(record);

        assert.equal(last.ok, true);
        assert.ok(collector.summary().totalGames <= 2);
        assert.ok(collector.summary().totalPositions <= 3);

        assertCounterInvariants(collector);
    }

    assert.equal(last.added, true);
    assert.equal(last.updated, false);

    const dataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(dataset.gameIds, ["A", "C"]);

    assert.deepEqual(
        dataset.records.map(
            (record) => `${record.gameId}::${record.ply}`
        ),
        ["A::1", "C::1", "C::2"]
    );

    assertCounterInvariants(collector);
});

test("30: capacity eviction can revoke empirical readiness", () => {
    const collector = Collector.createCollector({
        maxPositions: 3,
        maxGames: 2,
        minPositionsForEmpiricalGo: 3
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "A", ply: 2 }),
        fixture({ gameId: "B", ply: 1 })
    ]);

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        true
    );

    collector.recordPosition(
        fixture({ gameId: "C", ply: 1 })
    );

    assert.equal(
        collector.summary().totalPositions,
        2
    );

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        false
    );

    assertCounterInvariants(collector);
});

// ---------------------------------------------------------------------
// 31-35. Detached exports, canonical ordering, integrity and clear.
// ---------------------------------------------------------------------

test("31: exports are detached snapshots with immutable shadow policy", () => {
    const collector = Collector.createCollector();
    const input = fixture();

    collector.recordPosition(input);

    const first = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.equal(first.schema, Collector.SCHEMA);
    assert.equal(first.version, Collector.VERSION);
    assert.equal(first.generatedAt, FIXED_TIME);

    assert.deepEqual(
        first.shadowPolicy,
        EXPECTED_POLICY
    );

    assertShadow(first.shadowPolicy);

    assert.equal(
        Object.isFrozen(first.shadowPolicy),
        true
    );

    input.sfCandidates[0].cp = 123456;
    input.dccSensors.dccVolPeak = 123456;

    first.records[0].sfCandidates[0].cp = -500;
    first.records[0].dccSensors.dccVolPeak = -500;
    first.records[0].sfCandidates[0].wdl.win = 0;

    first.records.push(fixture({ ply: 500 }));
    first.gameIds.push("injected-game");

    first.counts.totalPositions = 999;
    first.counts.outcomes.whiteWin = 999;

    const second = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.equal(second.records.length, 1);

    assert.equal(
        second.records[0].sfCandidates[0].cp,
        25
    );

    assert.equal(
        second.records[0].dccSensors.dccVolPeak,
        42
    );

    assert.equal(
        second.records[0].sfCandidates[0].wdl.win,
        410
    );

    assert.deepEqual(second.gameIds, ["game-A"]);

    assert.equal(second.counts.totalPositions, 1);
    assert.equal(second.counts.outcomes.whiteWin, 1);

    assertCounterInvariants(collector);
});

test("32: SHA-256 is independent of generatedAt and insertion order", () => {
    const collectorA = Collector.createCollector();
    const collectorB = Collector.createCollector();

    const rows = [
        fixture({ gameId: "Ž", ply: 3 }),
        fixture({ gameId: "B", ply: 10 }),
        fixture({ gameId: "B", ply: 2 }),
        fixture({ gameId: "A", ply: 1 })
    ];

    collectorA.recordBatch(rows);
    collectorB.recordBatch([...rows].reverse());

    const a = collectorA.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    const b = collectorB.exportEmpiricalDataset({
        generatedAt: OTHER_TIME
    });

    assert.notEqual(a.generatedAt, b.generatedAt);
    assert.deepEqual(a.records, b.records);
    assert.deepEqual(a.counts, b.counts);
    assert.deepEqual(a.gameIds, b.gameIds);

    assert.match(a.sha256, /^[0-9a-f]{64}$/);
    assert.equal(a.sha256, b.sha256);

    assert.deepEqual(
        a.records.map(
            (record) => `${record.gameId}::${record.ply}`
        ),
        ["A::1", "B::2", "B::10", "Ž::3"]
    );

    const expectedHash = referenceSha256(
        referenceCanonicalJson({
            records: a.records,
            counts: a.counts
        })
    );

    assert.equal(a.sha256, expectedHash);

    assertCounterInvariants(collectorA);
    assertCounterInvariants(collectorB);
});

test("33: SHA-256 changes when retained evidence changes", () => {
    const collector = Collector.createCollector();

    collector.recordPosition(fixture());

    const a = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    const changed = fixture();
    changed.sfCandidates[0].cp += 1;

    collector.recordPosition(changed);

    const b = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(a.counts, b.counts);
    assert.notEqual(a.sha256, b.sha256);

    collector.recordPosition(fixture());

    const restored = collector.exportEmpiricalDataset({
        generatedAt: OTHER_TIME
    });

    assert.equal(restored.sha256, a.sha256);
});

test("34: exportJson round-trip matches dataset export", () => {
    const collector = Collector.createCollector();

    collector.recordBatch([
        fixture({ gameId: "B", ply: 2 }),
        fixture({
            gameId: "A",
            ply: 1,
            outcomeWhite: 0.5
        })
    ]);

    const opts = {
        generatedAt: FIXED_TIME
    };

    const dataset = collector.exportEmpiricalDataset(opts);
    const json = collector.exportJson(opts);

    assert.equal(typeof json, "string");
    assert.deepEqual(JSON.parse(json), dataset);

    const automatic = collector.exportEmpiricalDataset();

    assert.equal(
        Number.isNaN(Date.parse(automatic.generatedAt)),
        false
    );

    assert.equal(automatic.sha256, dataset.sha256);

    assert.throws(
        () => collector.exportEmpiricalDataset({
            generatedAt: 123
        }),
        TypeError
    );

    assert.throws(
        () => collector.exportEmpiricalDataset({
            generatedAt: ""
        }),
        TypeError
    );

    let getterCalls = 0;

    const unsafeOptions = {};

    Object.defineProperty(unsafeOptions, "generatedAt", {
        get() {
            getterCalls += 1;
            throw new Error("Export getter executed");
        }
    });

    assert.throws(
        () => collector.exportJson(unsafeOptions),
        TypeError
    );

    assert.equal(getterCalls, 0);
});

test("35: clear resets records, games, counters and FIFO state", () => {
    const collector = Collector.createCollector({
        maxGames: 2,
        maxPositions: 3,
        minPositionsForEmpiricalGo: 2
    });

    const emptyBefore = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    collector.recordBatch([
        fixture({ gameId: "A", ply: 1 }),
        fixture({ gameId: "B", ply: 1 }),
        fixture({ gameId: "B", ply: 2 })
    ]);

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        true
    );

    collector.clear();
    collector.clear();

    assert.deepEqual(collector.summary(), {
        version: Collector.VERSION,
        shadowPolicy: EXPECTED_POLICY,
        totalGames: 0,
        totalPositions: 0,
        withDccSensors: 0,
        withoutDccSensors: 0,

        outcomes: {
            whiteWin: 0,
            draw: 0,
            blackWin: 0
        },

        readyForEmpiricalGo: false,
        minPositionsForEmpiricalGo: 2
    });

    const emptyAfter = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(emptyAfter, emptyBefore);

    const receipt = collector.recordPosition(
        fixture({ gameId: "A", ply: 1 })
    );

    assert.equal(receipt.added, true);
    assert.equal(receipt.updated, false);

    assertCounterInvariants(collector);
});

// ---------------------------------------------------------------------
// 36-43. Shadow pipeline isolation and fail-closed behaviour.
// ---------------------------------------------------------------------

test("36: pipeline rejects invalid records without invoking modules", () => {
    let calls = 0;

    const modules = {
        shadowArbitration: {
            observe() {
                calls += 1;
            }
        },

        calibration: {
            calibrate() {
                calls += 1;
            }
        },

        mentorFusion: {
            fuse() {
                calls += 1;
            }
        }
    };

    const result = Collector.runShadowPipeline(
        fixture({ outcomeWhite: 2 }),
        modules
    );

    assertRejected(result);
    assertShadow(result);
    assert.equal(calls, 0);
});

test("37: pipeline works with absent modules", () => {
    for (const modules of [undefined, null, {}]) {
        const result = Collector.runShadowPipeline(
            fixture(),
            modules
        );

        assert.deepEqual(result, {
            ok: true,
            shadowOnly: true,
            productionGoPassed: false,
            key: "game-A::12",
            hasDccSensors: true,
            arbitration: null,
            calibration: null,
            fusion: null,
            errors: []
        });
    }
});

test("38: pipeline invokes all mock modules in deterministic order", () => {
    const calls = [];

    const input = fixture();
    const before = clone(input);

    deepFreeze(input);

    const modules = {
        shadowArbitration: {
            observe(record) {
                calls.push("arbitration");

                assert.equal(record.gameId, "game-A");
                assert.equal(record.ply, 12);
                assert.equal(record.hasDccSensors, true);

                return {
                    selectedMove: record.sfCandidates[0].move,
                    shadowOnly: true,
                    productionGoPassed: false
                };
            }
        },

        calibration: {
            calibrate(record) {
                calls.push("calibration");

                assert.equal(record.outcomeWhite, 1);

                return {
                    win: 0.5,
                    draw: 0.3,
                    loss: 0.2
                };
            }
        },

        mentorFusion: {
            fuse(record) {
                calls.push("fusion");

                return {
                    narrative: `Evidence for ${record.gameId}`,
                    productionGoPassed: false
                };
            }
        }
    };

    const result = Collector.runShadowPipeline(
        input,
        modules
    );

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.deepEqual(calls, [
        "arbitration",
        "calibration",
        "fusion"
    ]);

    assert.deepEqual(result.arbitration, {
        selectedMove: "e2e4",
        shadowOnly: true,
        productionGoPassed: false
    });

    assert.deepEqual(result.calibration, {
        win: 0.5,
        draw: 0.3,
        loss: 0.2
    });

    assert.deepEqual(result.fusion, {
        narrative: "Evidence for game-A",
        productionGoPassed: false
    });

    assert.deepEqual(result.errors, []);
    assert.deepEqual(input, before);
});

test("39: each pipeline adapter receives an independent detached record", () => {
    const input = fixture();
    const before = clone(input);
    let returnedObject;

    const result = Collector.runShadowPipeline(input, {
        shadowArbitration: {
            observe(record) {
                record.gameId = "mutated";
                record.ply = 999;
                record.hasDccSensors = false;
                record.outcomeWhite = 0;

                record.sfCandidates[0].cp = -999;
                record.sfCandidates[0].wdl.win = 0;
                record.dccSensors.dccVolPeak = -999;

                returnedObject = {
                    selectedMove: "e2e4",
                    details: {
                        cp: record.sfCandidates[0].cp
                    }
                };

                return returnedObject;
            }
        },

        calibration: {
            calibrate(record) {
                assert.equal(record.gameId, before.gameId);
                assert.equal(record.ply, before.ply);
                assert.equal(record.outcomeWhite, 1);
                assert.equal(record.hasDccSensors, true);

                assert.equal(
                    record.sfCandidates[0].cp,
                    25
                );

                assert.equal(
                    record.sfCandidates[0].wdl.win,
                    410
                );

                assert.equal(
                    record.dccSensors.dccVolPeak,
                    42
                );

                record.cdbCandidates[0].score = -999;

                return { calibrated: true };
            }
        },

        mentorFusion: {
            fuse(record) {
                assert.equal(
                    record.cdbCandidates[0].score,
                    28
                );

                return { fused: true };
            }
        }
    });

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.equal(result.key, "game-A::12");
    assert.equal(result.hasDccSensors, true);

    assert.deepEqual(result.errors, []);
    assert.deepEqual(input, before);

    returnedObject.details.cp = 1000;

    assert.equal(
        result.arbitration.details.cp,
        -999
    );

    result.arbitration.details.cp = 42;

    assert.equal(
        returnedObject.details.cp,
        1000
    );
});

test("40: throwing modules fail independently without aborting pipeline", () => {
    const input = fixture();
    const before = clone(input);

    let exceptionGetterCalls = 0;

    const maliciousError = {};

    Object.defineProperty(maliciousError, "message", {
        get() {
            exceptionGetterCalls += 1;
            throw new Error("Exception getter executed");
        }
    });

    const result = Collector.runShadowPipeline(input, {
        shadowArbitration: {
            observe(record) {
                record.sfCandidates[0].cp = -999;
                throw maliciousError;
            }
        },

        calibration: {
            calibrate(record) {
                assert.equal(
                    record.sfCandidates[0].cp,
                    25
                );

                return { calibrated: true };
            }
        },

        mentorFusion: {
            fuse() {
                throw new Error("Expected test failure");
            }
        }
    });

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.equal(result.arbitration, null);

    assert.deepEqual(result.calibration, {
        calibrated: true
    });

    assert.equal(result.fusion, null);

    assert.deepEqual(result.errors, [
        {
            module: "shadowArbitration",
            method: "observe",
            reason: "SHADOW_MODULE_FAILED"
        },
        {
            module: "mentorFusion",
            method: "fuse",
            reason: "SHADOW_MODULE_FAILED"
        }
    ]);

    assert.equal(exceptionGetterCalls, 0);
    assert.deepEqual(input, before);
});

test("41: module, method and result getters never execute", () => {
    let getterCalls = 0;

    const modules = {};

    Object.defineProperty(modules, "shadowArbitration", {
        enumerable: true,
        get() {
            getterCalls += 1;
            throw new Error("Module getter executed");
        }
    });

    modules.calibration = {};

    Object.defineProperty(
        modules.calibration,
        "calibrate",
        {
            get() {
                getterCalls += 1;
                throw new Error("Method getter executed");
            }
        }
    );

    modules.mentorFusion = {
        fuse() {
            const output = {};

            Object.defineProperty(output, "narrative", {
                enumerable: true,
                get() {
                    getterCalls += 1;
                    throw new Error("Output getter executed");
                }
            });

            return output;
        }
    };

    const result = Collector.runShadowPipeline(
        fixture(),
        modules
    );

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.equal(result.arbitration, null);
    assert.equal(result.calibration, null);
    assert.equal(result.fusion, null);

    assert.equal(result.errors.length, 3);
    assert.equal(getterCalls, 0);
});

test("42: contradictory shadow-policy flags are rejected", () => {
    const result = Collector.runShadowPipeline(
        fixture(),
        {
            shadowArbitration: {
                observe() {
                    return {
                        selectedMove: "e2e4",
                        productionGoPassed: true
                    };
                }
            },

            calibration: {
                calibrate() {
                    return {
                        shadowOnly: false
                    };
                }
            },

            mentorFusion: {
                fuse() {
                    return {
                        nested: {
                            policy: {
                                touchesCurrent: true
                            }
                        }
                    };
                }
            }
        }
    );

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.equal(result.arbitration, null);
    assert.equal(result.calibration, null);
    assert.equal(result.fusion, null);

    assert.equal(result.errors.length, 3);

    for (const error of result.errors) {
        assert.equal(
            error.reason,
            "SHADOW_MODULE_FAILED"
        );
    }

    assert.deepEqual(
        Collector.SHADOW_POLICY,
        EXPECTED_POLICY
    );
});

test("43: asynchronous and unsupported module results fail closed", async () => {
    const result = Collector.runShadowPipeline(
        fixture(),
        {
            shadowArbitration: {
                async observe() {
                    return {
                        productionGoPassed: true
                    };
                }
            },

            calibration: {
                async calibrate() {
                    throw new Error("Async rejection");
                }
            },

            mentorFusion: {
                fuse() {
                    return new Date();
                }
            }
        }
    );

    assert.equal(result.ok, true);
    assertShadow(result);

    assert.equal(result.arbitration, null);
    assert.equal(result.calibration, null);
    assert.equal(result.fusion, null);

    assert.equal(result.errors.length, 3);

    for (const error of result.errors) {
        assert.equal(
            error.reason,
            "UNSUPPORTED_ADAPTER_RESULT"
        );
    }

    // Permit native Promise rejection handlers to complete.
    await Promise.resolve();
});

// ---------------------------------------------------------------------
// 44-46. Browser UMD, manual UTF-8 and cross-realm compatibility.
// ---------------------------------------------------------------------

test("44: browser UMD loads without require, module or TextEncoder", () => {
    const source = fs.readFileSync(
        MODULE_PATH,
        "utf8"
    );

    const sandbox = Object.create(null);

    vm.runInNewContext(source, sandbox, {
        filename: MODULE_PATH,
        timeout: 5000
    });

    assert.equal(sandbox.require, undefined);
    assert.equal(sandbox.module, undefined);
    assert.equal(sandbox.TextEncoder, undefined);

    const browserCollector =
        sandbox.ChessShadowTelemetryCollector;

    assert.ok(browserCollector);

    assert.equal(
        browserCollector.VERSION,
        Collector.VERSION
    );

    assert.equal(
        browserCollector.SCHEMA,
        Collector.SCHEMA
    );

    assert.deepEqual(
        clone(browserCollector.SHADOW_POLICY),
        EXPECTED_POLICY
    );

    assert.equal(
        Object.isFrozen(
            browserCollector.SHADOW_POLICY
        ),
        true
    );

    for (const value of [
        "",
        "abc",
        "čšž",
        "♔♕♖",
        "😀",
        "\ud800",
        "\udc00",
        "čšž😀".repeat(100)
    ]) {
        assert.equal(
            browserCollector.sha256Hex(value),
            referenceSha256(value)
        );
    }

    const collector = browserCollector.createCollector({
        minPositionsForEmpiricalGo: 2
    });

    collector.recordPosition(
        fixture({ gameId: "A", ply: 1 })
    );

    collector.recordPosition(
        fixture({ gameId: "B", ply: 1 })
    );

    assert.equal(
        collector.summary().readyForEmpiricalGo,
        true
    );

    const browserDataset = collector.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assertShadow(browserDataset.shadowPolicy);

    assert.equal(
        browserDataset.counts.totalPositions,
        2
    );

    const expected = referenceSha256(
        referenceCanonicalJson(
            clone({
                records: browserDataset.records,
                counts: browserDataset.counts
            })
        )
    );

    assert.equal(browserDataset.sha256, expected);
});

test("45: browser UMD has identical canonical hash to CommonJS", () => {
    const source = fs.readFileSync(
        MODULE_PATH,
        "utf8"
    );

    const sandbox = {};

    vm.runInNewContext(source, sandbox, {
        filename: MODULE_PATH,
        timeout: 5000
    });

    const browser =
        sandbox.ChessShadowTelemetryCollector;

    const a = Collector.createCollector();
    const b = browser.createCollector();

    const records = [
        fixture({
            gameId: "šah-Ž",
            ply: 10,
            outcomeWhite: 0.5
        }),

        fixture({
            gameId: "šah-Č",
            ply: 2
        }),

        fixture({
            gameId: "šah-Č",
            ply: 1,
            outcomeWhite: 0
        })
    ];

    a.recordBatch(records);
    b.recordBatch([...records].reverse());

    const nodeDataset = a.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    const browserDataset = b.exportEmpiricalDataset({
        generatedAt: FIXED_TIME
    });

    assert.deepEqual(
        clone(browserDataset),
        nodeDataset
    );
});

test("46: cross-realm and null-prototype records are accepted safely", () => {
    const input = vm.runInNewContext(`
        ({
            gameId: "cross-realm",
            ply: 0,
            fen: "8/8/8/8/8/8/8/8 w - -",
            outcomeWhite: 0.5,
            dccSensors: {
                dccTunnel: false
            },
            sfCandidates: [
                {
                    move: "e2e4",
                    cp: 0,
                    wdl: [300, 400, 300]
                }
            ]
        })
    `);

    const normalized =
        Collector.normalizeGameRecord(input);

    assert.equal(normalized.ok, true);
    assert.equal(normalized.record.hasDccSensors, true);

    assert.deepEqual(
        normalized.record.dccSensors,
        { dccTunnel: false }
    );

    const nullPrototypeRecord =
        Object.assign(Object.create(null), fixture());

    const nullPrototypeResult =
        Collector.normalizeGameRecord(nullPrototypeRecord);

    assert.equal(nullPrototypeResult.ok, true);
    assert.equal(
        nullPrototypeResult.record.hasDccSensors,
        true
    );
});

// ---------------------------------------------------------------------
// 47. Deterministic stress test against an independent FIFO oracle.
// ---------------------------------------------------------------------

test("47: deterministic stress test preserves capacity and counters", () => {
    const MAX_GAMES = 7;
    const MAX_POSITIONS = 31;

    const collector = Collector.createCollector({
        maxGames: MAX_GAMES,
        maxPositions: MAX_POSITIONS,
        minPositionsForEmpiricalGo: 10
    });

    /*
     * Independent reference implementation.
     * Uses arrays and explicit scans instead of the collector's
     * Map/Set membership structure.
     */
    let referenceRows = [];
    let referenceGameOrder = [];

    let randomState = 0x8dcce126;

    function nextRandom() {
        randomState ^= randomState << 13;
        randomState ^= randomState >>> 17;
        randomState ^= randomState << 5;

        return randomState >>> 0;
    }

    function oracleInsert(record) {
        const key = `${record.gameId}::${record.ply}`;

        const index = referenceRows.findIndex(
            (row) => row.key === key
        );

        if (index >= 0) {
            referenceRows[index] = {
                key,
                record
            };

            return;
        }

        if (!referenceGameOrder.includes(record.gameId)) {
            referenceGameOrder.push(record.gameId);
        }

        referenceRows.push({
            key,
            record
        });

        while (referenceGameOrder.length > MAX_GAMES) {
            const oldest = referenceGameOrder.shift();

            referenceRows = referenceRows.filter(
                (row) => row.record.gameId !== oldest
            );
        }

        while (referenceRows.length > MAX_POSITIONS) {
            const oldest = referenceRows.shift();

            if (
                !referenceRows.some(
                    (row) =>
                        row.record.gameId ===
                        oldest.record.gameId
                )
            ) {
                referenceGameOrder =
                    referenceGameOrder.filter(
                        (gameId) =>
                            gameId !== oldest.record.gameId
                    );
            }
        }
    }

    for (let i = 0; i < 1000; i += 1) {
        const gameId =
            `game-${nextRandom() % 12}`;

        const ply = nextRandom() % 23;

        const outcomeWhite =
            [0, 0.5, 1][nextRandom() % 3];

        const dccSensors =
            nextRandom() % 4 === 0
                ? null
                : {
                    dccVolPeak: nextRandom() % 100,
                    dccTunnel: nextRandom() % 2 === 0
                };

        const input = fixture({
            gameId,
            ply,
            outcomeWhite,
            dccSensors
        });

        const normalized =
            Collector.normalizeGameRecord(input);

        assert.equal(normalized.ok, true);

        const receipt =
            collector.recordPosition(input);

        assert.equal(receipt.ok, true);

        oracleInsert(normalized.record);

        const summary = collector.summary();

        assert.equal(
            summary.totalPositions,
            referenceRows.length
        );

        assert.equal(
            summary.totalGames,
            referenceGameOrder.length
        );

        assert.ok(
            summary.totalPositions <= MAX_POSITIONS
        );

        assert.ok(
            summary.totalGames <= MAX_GAMES
        );

        assert.equal(
            summary.withDccSensors,
            referenceRows.filter(
                (row) => row.record.hasDccSensors
            ).length
        );

        assert.equal(
            summary.withoutDccSensors,
            referenceRows.filter(
                (row) => !row.record.hasDccSensors
            ).length
        );

        assert.equal(
            summary.outcomes.whiteWin,
            referenceRows.filter(
                (row) => row.record.outcomeWhite === 1
            ).length
        );

        assert.equal(
            summary.outcomes.draw,
            referenceRows.filter(
                (row) => row.record.outcomeWhite === 0.5
            ).length
        );

        assert.equal(
            summary.outcomes.blackWin,
            referenceRows.filter(
                (row) => row.record.outcomeWhite === 0
            ).length
        );

        assert.equal(
            summary.readyForEmpiricalGo,
            referenceRows.length >= 10 &&
                referenceGameOrder.length >= 2 &&
                referenceRows.every(
                    (row) => row.record.hasDccSensors
                )
        );

        if (i % 25 === 0 || i === 999) {
            const actual =
                collector.exportEmpiricalDataset({
                    generatedAt: FIXED_TIME
                });

            const expected = referenceRows
                .map((row) => row.record)
                .sort((a, b) => {
                    if (a.gameId < b.gameId) {
                        return -1;
                    }

                    if (a.gameId > b.gameId) {
                        return 1;
                    }

                    return a.ply - b.ply;
                });

            assert.deepEqual(actual.records, expected);

            assert.equal(
                actual.sha256,
                referenceSha256(
                    referenceCanonicalJson({
                        records: actual.records,
                        counts: actual.counts
                    })
                )
            );

            assertCounterInvariants(collector);
        }
    }

    assertCounterInvariants(collector);
});

/*
 * ACCEPTANCE:
 *
 * node --test tests/chess-lab-shadow-collector.test.mjs
 *
 * Expected: 47 passing tests, zero failures.
 *
 * Tests are authored but not executed in this response.
 * A passing suite is a standalone implementation gate only.
 * It does not authorize production promotion, CURRENT changes,
 * Raw CP mutation, DCC mutation, EndEval changes or Lc0 activation.
 *
 * Permanent invariant:
 * shadowOnly === true
 * productionGoPassed === false
 */
