// FILE: public/chess-lab/js/8zc-shadow-telemetry-collector.js
(function (root, factory) {
    "use strict";

    if (typeof module === "object" && module && module.exports) {
        module.exports = factory();
    } else {
        root.ChessShadowTelemetryCollector = factory();
    }
})(
    typeof globalThis !== "undefined" ? globalThis :
        typeof self !== "undefined" ? self : this,
    function () {
        "use strict";

        const VERSION = "1.0.0-collector-r6";
        const SCHEMA = "chessbest-shadow-empirical-dataset/1";

        const SHADOW_POLICY = Object.freeze({
            shadowOnly: true,
            productionGoPassed: false,
            touchesRawCp: false,
            touchesDcc: false,
            touchesEndEval: false,
            touchesCurrent: false,
            touchesLc0: false
        });

        /*
         * R6 SHADOW CONTRACT
         *
         * - No DOM, network, storage, engine or board access.
         * - No mutation of supplied records or candidate arrays.
         * - No production activation or automatic promotion.
         * - Readiness describes dataset completeness, not calibration quality.
         * - Outcomes count positions, not distinct games.
         * - Capacity eviction uses first-insertion order (FIFO).
         * - Updating an existing position does not refresh its FIFO age.
         * - Exports are sorted by gameId and ply.
         * - SHA-256 covers canonical JSON of { records, counts }.
         * - Optional pipeline adapters must be synchronous and shadow-only.
         *
         * Accessor properties are never invoked. JavaScript cannot guarantee
         * side-effect isolation from arbitrary Proxy traps or callback code
         * running in the same execution realm.
         *
         * Standalone implementation; repository integration, live behaviour
         * and execution of the accompanying tests remain unverified.
         */

        const DEFAULT_MAX_GAMES = 500;
        const DEFAULT_MAX_POSITIONS = 10000;
        const DEFAULT_MIN_POSITIONS = 2000;
        const MAX_CLONE_DEPTH = 64;

        const HAS_OWN = Object.prototype.hasOwnProperty;

        const SHA256_K = Object.freeze([
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
            0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
            0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
            0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
            0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
            0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
            0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
            0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
            0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ]);

        const DCC_SENSOR_FIELDS = Object.freeze([
            "dccVolPeak",
            "dccVolAvg",
            "dccFlips",
            "dccSpread",
            "dccVolatile",
            "dccTunnel",
            "dccStability",
            "dccVolatility",
            "dccComplexity",
            "dccRecovery",
            "dccFloor",
            "stability",
            "volatility",
            "complexity",
            "tunnel",
            "recovery",
            "floor"
        ]);

        const METADATA_FIELDS = Object.freeze([
            "source",
            "event",
            "white",
            "black"
        ]);

        const SF_FIELDS = Object.freeze([
            "cp",
            "mate",
            "wdl"
        ]);

        const CDB_FIELDS = Object.freeze([
            "score",
            "winrate"
        ]);

        function isObjectLike(value) {
            return value !== null &&
                (typeof value === "object" ||
                    typeof value === "function");
        }

        function safeRead(obj, key) {
            if (!isObjectLike(obj)) {
                return undefined;
            }

            try {
                const descriptor =
                    Object.getOwnPropertyDescriptor(obj, key);

                if (
                    descriptor &&
                    HAS_OWN.call(descriptor, "value")
                ) {
                    return descriptor.value;
                }
            } catch (_) {
                return undefined;
            }

            return undefined;
        }

        /*
         * Strict variant used at the ingestion boundary.
         * Missing properties are allowed; accessor properties are rejected.
         */
        function readOwnData(obj, key) {
            if (!isObjectLike(obj)) {
                return undefined;
            }

            const descriptor =
                Object.getOwnPropertyDescriptor(obj, key);

            if (!descriptor) {
                return undefined;
            }

            if (!HAS_OWN.call(descriptor, "value")) {
                throw new TypeError("ACCESSOR_PROPERTY");
            }

            return descriptor.value;
        }

        function isPlainObject(value) {
            if (
                value === null ||
                typeof value !== "object"
            ) {
                return false;
            }

            try {
                const prototype = Object.getPrototypeOf(value);

                if (prototype === null ||
                    prototype === Object.prototype) {
                    return true;
                }

                /*
                 * Also accepts ordinary objects from another realm,
                 * including iframe and node:vm objects.
                 */
                if (Object.getPrototypeOf(prototype) !== null) {
                    return false;
                }

                const constructor = safeRead(
                    prototype,
                    "constructor"
                );

                return typeof constructor === "function" &&
                    Function.prototype.toString.call(constructor) ===
                    Function.prototype.toString.call(Object);
            } catch (_) {
                return false;
            }
        }

        function finiteNumber(value) {
            return typeof value === "number" &&
                Number.isFinite(value);
        }

        function finiteInteger(value) {
            return finiteNumber(value) &&
                Number.isInteger(value);
        }

        function normalizeNumber(value) {
            return Object.is(value, -0) ? 0 : value;
        }

        function compareStrings(a, b) {
            return a < b ? -1 : a > b ? 1 : 0;
        }

        function defineData(target, key, value) {
            Object.defineProperty(target, key, {
                value,
                enumerable: true,
                writable: true,
                configurable: true
            });
        }

        function utf8Encode(input) {
            if (typeof input !== "string") {
                throw new TypeError("SHA256_INPUT_MUST_BE_STRING");
            }

            if (typeof TextEncoder === "function") {
                return new TextEncoder().encode(input);
            }

            /*
             * WHATWG-compatible UTF-8 fallback.
             * Unpaired UTF-16 surrogates become U+FFFD.
             */
            const bytes = new Uint8Array(input.length * 3);
            let offset = 0;

            for (let i = 0; i < input.length; i += 1) {
                let cp = input.charCodeAt(i);

                if (cp >= 0xd800 && cp <= 0xdbff) {
                    const low = i + 1 < input.length
                        ? input.charCodeAt(i + 1)
                        : -1;

                    if (low >= 0xdc00 && low <= 0xdfff) {
                        cp = 0x10000 +
                            ((cp - 0xd800) << 10) +
                            (low - 0xdc00);

                        i += 1;
                    } else {
                        cp = 0xfffd;
                    }
                } else if (cp >= 0xdc00 && cp <= 0xdfff) {
                    cp = 0xfffd;
                }

                if (cp <= 0x7f) {
                    bytes[offset++] = cp;
                } else if (cp <= 0x7ff) {
                    bytes[offset++] = 0xc0 | (cp >>> 6);
                    bytes[offset++] = 0x80 | (cp & 0x3f);
                } else if (cp <= 0xffff) {
                    bytes[offset++] = 0xe0 | (cp >>> 12);
                    bytes[offset++] = 0x80 | ((cp >>> 6) & 0x3f);
                    bytes[offset++] = 0x80 | (cp & 0x3f);
                } else {
                    bytes[offset++] = 0xf0 | (cp >>> 18);
                    bytes[offset++] = 0x80 | ((cp >>> 12) & 0x3f);
                    bytes[offset++] = 0x80 | ((cp >>> 6) & 0x3f);
                    bytes[offset++] = 0x80 | (cp & 0x3f);
                }
            }

            return bytes.subarray(0, offset);
        }

        function rotr(value, count) {
            return (value >>> count) |
                (value << (32 - count));
        }

        /*
         * Synchronous SHA-256, FIPS 180-4.
         * All compression arithmetic is modulo 2^32.
         */
        function sha256Hex(input) {
            const bytes = utf8Encode(input);
            const byteLength = bytes.length;

            const paddedLength =
                Math.ceil((byteLength + 9) / 64) * 64;

            const message = new Uint8Array(paddedLength);
            message.set(bytes);
            message[byteLength] = 0x80;

            const view = new DataView(message.buffer);

            const bitLengthHigh =
                Math.floor(byteLength / 0x20000000) >>> 0;

            const bitLengthLow =
                (byteLength * 8) >>> 0;

            view.setUint32(
                paddedLength - 8,
                bitLengthHigh,
                false
            );

            view.setUint32(
                paddedLength - 4,
                bitLengthLow,
                false
            );

            let h0 = 0x6a09e667;
            let h1 = 0xbb67ae85;
            let h2 = 0x3c6ef372;
            let h3 = 0xa54ff53a;
            let h4 = 0x510e527f;
            let h5 = 0x9b05688c;
            let h6 = 0x1f83d9ab;
            let h7 = 0x5be0cd19;

            const w = new Uint32Array(64);

            for (
                let offset = 0;
                offset < paddedLength;
                offset += 64
            ) {
                for (let t = 0; t < 16; t += 1) {
                    w[t] = view.getUint32(
                        offset + t * 4,
                        false
                    );
                }

                for (let t = 16; t < 64; t += 1) {
                    const x = w[t - 15];
                    const y = w[t - 2];

                    const s0 =
                        rotr(x, 7) ^
                        rotr(x, 18) ^
                        (x >>> 3);

                    const s1 =
                        rotr(y, 17) ^
                        rotr(y, 19) ^
                        (y >>> 10);

                    w[t] = (
                        w[t - 16] +
                        s0 +
                        w[t - 7] +
                        s1
                    ) >>> 0;
                }

                let a = h0;
                let b = h1;
                let c = h2;
                let d = h3;
                let e = h4;
                let f = h5;
                let g = h6;
                let h = h7;

                for (let t = 0; t < 64; t += 1) {
                    const S1 =
                        rotr(e, 6) ^
                        rotr(e, 11) ^
                        rotr(e, 25);

                    const ch = (e & f) ^ (~e & g);

                    const temp1 = (
                        h +
                        S1 +
                        ch +
                        SHA256_K[t] +
                        w[t]
                    ) >>> 0;

                    const S0 =
                        rotr(a, 2) ^
                        rotr(a, 13) ^
                        rotr(a, 22);

                    const maj =
                        (a & b) ^
                        (a & c) ^
                        (b & c);

                    const temp2 = (S0 + maj) >>> 0;

                    h = g;
                    g = f;
                    f = e;
                    e = (d + temp1) >>> 0;
                    d = c;
                    c = b;
                    b = a;
                    a = (temp1 + temp2) >>> 0;
                }

                h0 = (h0 + a) >>> 0;
                h1 = (h1 + b) >>> 0;
                h2 = (h2 + c) >>> 0;
                h3 = (h3 + d) >>> 0;
                h4 = (h4 + e) >>> 0;
                h5 = (h5 + f) >>> 0;
                h6 = (h6 + g) >>> 0;
                h7 = (h7 + h) >>> 0;
            }

            return [
                h0, h1, h2, h3,
                h4, h5, h6, h7
            ].map(function (word) {
                return word.toString(16).padStart(8, "0");
            }).join("");
        }

        function arrayLength(value) {
            const length = readOwnData(value, "length");

            if (
                !Number.isSafeInteger(length) ||
                length < 0 ||
                length > 0xffffffff
            ) {
                throw new TypeError("INVALID_ARRAY_LENGTH");
            }

            return length;
        }

        function ownArrayIndices(value) {
            const length = arrayLength(value);

            return Object.getOwnPropertyNames(value)
                .filter(function (key) {
                    if (!/^(0|[1-9][0-9]*)$/.test(key)) {
                        return false;
                    }

                    const index = Number(key);

                    return Number.isSafeInteger(index) &&
                        index >= 0 &&
                        index < length;
                })
                .map(Number)
                .sort(function (a, b) {
                    return a - b;
                });
        }

        /*
         * Clone JSON-compatible data without invoking getters,
         * custom serialization methods or object constructors.
         */
        function cloneData(value, ancestors, depth) {
            if (depth > MAX_CLONE_DEPTH) {
                throw new TypeError("DATA_DEPTH_EXCEEDED");
            }

            if (
                value === null ||
                typeof value === "string" ||
                typeof value === "boolean"
            ) {
                return value;
            }

            if (typeof value === "number") {
                if (!Number.isFinite(value)) {
                    throw new TypeError("NON_FINITE_DATA");
                }

                return normalizeNumber(value);
            }

            if (!isObjectLike(value)) {
                throw new TypeError("NON_JSON_DATA");
            }

            if (ancestors.has(value)) {
                throw new TypeError("CYCLIC_DATA");
            }

            const isArray = Array.isArray(value);

            if (!isArray && !isPlainObject(value)) {
                throw new TypeError("NON_PLAIN_DATA");
            }

            ancestors.add(value);

            try {
                if (isArray) {
                    const length = arrayLength(value);
                    const indices = ownArrayIndices(value);

                    /*
                     * Sparse arrays are rejected rather than expanded
                     * into potentially enormous allocations.
                     */
                    if (indices.length !== length) {
                        throw new TypeError("SPARSE_DATA_ARRAY");
                    }

                    const result = [];

                    for (const index of indices) {
                        const item = readOwnData(
                            value,
                            String(index)
                        );

                        result.push(
                            item === undefined
                                ? null
                                : cloneData(
                                    item,
                                    ancestors,
                                    depth + 1
                                )
                        );
                    }

                    return result;
                }

                const result = {};

                const keys = Object.keys(value)
                    .sort(compareStrings);

                for (const key of keys) {
                    const item = readOwnData(value, key);

                    if (item === undefined) {
                        continue;
                    }

                    defineData(
                        result,
                        key,
                        cloneData(
                            item,
                            ancestors,
                            depth + 1
                        )
                    );
                }

                return result;
            } finally {
                ancestors.delete(value);
            }
        }

        function detachedClone(value) {
            return cloneData(value, new Set(), 0);
        }

        /*
         * Canonical JSON:
         * - object keys sorted by UTF-16 code-unit order;
         * - array order preserved;
         * - standard JSON escaping and number representation;
         * - no locale-dependent sorting;
         * - no toJSON invocation.
         */
        function canonicalJson(value) {
            if (value === null) {
                return "null";
            }

            if (
                typeof value === "string" ||
                typeof value === "boolean" ||
                finiteNumber(value)
            ) {
                return JSON.stringify(value);
            }

            if (Array.isArray(value)) {
                return "[" +
                    value.map(canonicalJson).join(",") +
                    "]";
            }

            if (!isPlainObject(value)) {
                throw new TypeError("NON_CANONICAL_DATA");
            }

            const keys = Object.keys(value)
                .sort(compareStrings);

            return "{" + keys.map(function (key) {
                return JSON.stringify(key) +
                    ":" +
                    canonicalJson(readOwnData(value, key));
            }).join(",") + "}";
        }

        function normalizeGameId(value) {
            if (typeof value === "string") {
                const normalized = value.trim();

                return normalized.length > 0
                    ? normalized
                    : null;
            }

            if (finiteInteger(value)) {
                return String(normalizeNumber(value));
            }

            return null;
        }

        function normalizeFen(value) {
            if (typeof value !== "string") {
                return null;
            }

            const fields = value.trim().split(/\s+/);

            /*
             * Structural FEN validation, not chess legality validation.
             * The four-field minimum is intentional.
             * No board is reconstructed or altered.
             */
            if (
                fields.length < 4 ||
                fields.some(function (field) {
                    return field.length === 0;
                })
            ) {
                return null;
            }

            return fields.join(" ");
        }

        function normalizeWdl(value) {
            if (value === null || finiteNumber(value)) {
                return value === null
                    ? null
                    : normalizeNumber(value);
            }

            if (
                Array.isArray(value) ||
                isPlainObject(value)
            ) {
                return detachedClone(value);
            }

            return undefined;
        }

        function normalizeCandidates(value, fields) {
            if (!Array.isArray(value)) {
                return [];
            }

            const result = [];

            for (const index of ownArrayIndices(value)) {
                const input = readOwnData(
                    value,
                    String(index)
                );

                if (!isPlainObject(input)) {
                    continue;
                }

                const move = readOwnData(input, "move");

                if (
                    typeof move !== "string" ||
                    move.trim().length === 0
                ) {
                    continue;
                }

                const candidate = {
                    move: move.trim()
                };

                for (const field of fields) {
                    const raw = readOwnData(input, field);

                    if (raw === undefined) {
                        continue;
                    }

                    if (field === "wdl") {
                        const wdl = normalizeWdl(raw);

                        if (wdl !== undefined) {
                            candidate.wdl = wdl;
                        }

                        continue;
                    }

                    if (raw === null) {
                        candidate[field] = null;
                    } else if (finiteNumber(raw)) {
                        candidate[field] = normalizeNumber(raw);
                    }
                }

                result.push(candidate);
            }

            return result;
        }

        function normalizeDccSensors(value) {
            if (!isPlainObject(value)) {
                return null;
            }

            const result = {};

            /*
             * An explicit sensor allowlist prevents unrelated numeric
             * metadata from incorrectly satisfying empirical readiness.
             */
            for (const field of DCC_SENSOR_FIELDS) {
                const raw = readOwnData(value, field);

                if (finiteNumber(raw)) {
                    result[field] = normalizeNumber(raw);
                } else if (typeof raw === "boolean") {
                    result[field] = raw;
                }
            }

            return result;
        }

        function normalizeGameRecord(input) {
            try {
                if (!isPlainObject(input)) {
                    return {
                        ok: false,
                        reason: "INVALID_RECORD"
                    };
                }

                const gameId = normalizeGameId(
                    readOwnData(input, "gameId")
                );

                if (gameId === null) {
                    return {
                        ok: false,
                        reason: "INVALID_GAME_ID"
                    };
                }

                const rawPly = readOwnData(input, "ply");

                if (
                    !finiteInteger(rawPly) ||
                    rawPly < 0
                ) {
                    return {
                        ok: false,
                        reason: "INVALID_PLY"
                    };
                }

                const ply = normalizeNumber(rawPly);

                const fen = normalizeFen(
                    readOwnData(input, "fen")
                );

                if (fen === null) {
                    return {
                        ok: false,
                        reason: "INVALID_FEN"
                    };
                }

                const rawOutcome =
                    readOwnData(input, "outcomeWhite");

                if (
                    typeof rawOutcome !== "number" ||
                    (
                        rawOutcome !== 0 &&
                        rawOutcome !== 0.5 &&
                        rawOutcome !== 1
                    )
                ) {
                    return {
                        ok: false,
                        reason: "INVALID_OUTCOME_WHITE"
                    };
                }

                const dccSensors = normalizeDccSensors(
                    readOwnData(input, "dccSensors")
                );

                const hasDccSensors =
                    dccSensors !== null &&
                    Object.keys(dccSensors).length > 0;

                const record = {
                    gameId,
                    ply,
                    fen,
                    outcomeWhite: normalizeNumber(rawOutcome),

                    sfCandidates: normalizeCandidates(
                        readOwnData(input, "sfCandidates"),
                        SF_FIELDS
                    ),

                    cdbCandidates: normalizeCandidates(
                        readOwnData(input, "cdbCandidates"),
                        CDB_FIELDS
                    ),

                    dccSensors,
                    hasDccSensors
                };

                for (const field of METADATA_FIELDS) {
                    const value = readOwnData(input, field);

                    record[field] =
                        typeof value === "string" &&
                        value.trim().length > 0
                            ? value.trim()
                            : null;
                }

                return {
                    ok: true,
                    record
                };
            } catch (_) {
                return {
                    ok: false,
                    reason: "UNSAFE_OR_MALFORMED_RECORD"
                };
            }
        }

        function recordKey(record) {
            return record.gameId + "::" + String(record.ply);
        }

        function positiveIntegerOption(options, key, fallback) {
            const value = readOwnData(options, key);

            if (value === undefined) {
                return fallback;
            }

            if (
                !Number.isSafeInteger(value) ||
                value <= 0
            ) {
                throw new RangeError(
                    key + " must be a positive safe integer"
                );
            }

            return value;
        }

        function createCollector(options) {
            if (options === undefined) {
                options = {};
            }

            if (!isPlainObject(options)) {
                throw new TypeError("INVALID_COLLECTOR_OPTIONS");
            }

            const maxGames = positiveIntegerOption(
                options,
                "maxGames",
                DEFAULT_MAX_GAMES
            );

            const maxPositions = positiveIntegerOption(
                options,
                "maxPositions",
                DEFAULT_MAX_POSITIONS
            );

            const minPositionsForEmpiricalGo =
                positiveIntegerOption(
                    options,
                    "minPositionsForEmpiricalGo",
                    DEFAULT_MIN_POSITIONS
                );

            /*
             * Map iteration order implements deterministic FIFO.
             * Game membership permits O(k) removal of a complete game.
             */
            const positions = new Map();
            const games = new Map();

            let withDccSensors = 0;
            let withoutDccSensors = 0;

            const outcomes = {
                whiteWin: 0,
                draw: 0,
                blackWin: 0
            };

            function adjustCounters(record, delta) {
                if (record.hasDccSensors) {
                    withDccSensors += delta;
                } else {
                    withoutDccSensors += delta;
                }

                if (record.outcomeWhite === 1) {
                    outcomes.whiteWin += delta;
                } else if (record.outcomeWhite === 0.5) {
                    outcomes.draw += delta;
                } else {
                    outcomes.blackWin += delta;
                }
            }

            function removePosition(key) {
                const record = positions.get(key);

                if (record === undefined) {
                    return false;
                }

                positions.delete(key);
                adjustCounters(record, -1);

                const gameKeys = games.get(record.gameId);

                if (gameKeys !== undefined) {
                    gameKeys.delete(key);

                    if (gameKeys.size === 0) {
                        games.delete(record.gameId);
                    }
                }

                return true;
            }

            function removeGame(gameId) {
                const gameKeys = games.get(gameId);

                if (gameKeys === undefined) {
                    return;
                }

                /*
                 * Deleting the currently iterated Set member does not
                 * invalidate the remaining Set iteration.
                 */
                for (const key of gameKeys) {
                    removePosition(key);
                }

                games.delete(gameId);
            }

            function enforceCapacity() {
                /*
                 * Game capacity is enforced before position capacity.
                 * This avoids removing unrelated positions when the
                 * oldest complete game is sufficient to satisfy limits.
                 */
                while (games.size > maxGames) {
                    const oldestGameId =
                        games.keys().next().value;

                    removeGame(oldestGameId);
                }

                while (positions.size > maxPositions) {
                    const oldestPositionKey =
                        positions.keys().next().value;

                    removePosition(oldestPositionKey);
                }
            }

            function recordPosition(input) {
                const normalized = normalizeGameRecord(input);

                if (!normalized.ok) {
                    return {
                        ok: false,
                        added: false,
                        updated: false,
                        key: null,
                        reason: normalized.reason
                    };
                }

                const record = normalized.record;
                const key = recordKey(record);
                const existing = positions.get(key);

                if (existing !== undefined) {
                    /*
                     * Map.set on an existing key preserves insertion order.
                     * Invalid updates never reach this branch.
                     */
                    adjustCounters(existing, -1);
                    positions.set(key, record);
                    adjustCounters(record, 1);

                    return {
                        ok: true,
                        added: false,
                        updated: true,
                        key
                    };
                }

                let gameKeys = games.get(record.gameId);

                if (gameKeys === undefined) {
                    gameKeys = new Set();
                    games.set(record.gameId, gameKeys);
                }

                gameKeys.add(key);
                positions.set(key, record);
                adjustCounters(record, 1);

                enforceCapacity();

                return {
                    ok: true,
                    added: true,
                    updated: false,
                    key
                };
            }

            function recordBatch(inputs) {
                const result = {
                    accepted: 0,
                    rejected: 0,
                    added: 0,
                    updated: 0,
                    errors: []
                };

                let length;

                try {
                    if (!Array.isArray(inputs)) {
                        throw new TypeError("INVALID_BATCH");
                    }

                    length = arrayLength(inputs);
                } catch (_) {
                    result.rejected = 1;

                    result.errors.push({
                        index: null,
                        reason: "INVALID_BATCH"
                    });

                    return result;
                }

                /*
                 * Process only own array slots, without invoking
                 * iterators, getters or inherited numeric properties.
                 */
                let indices;

                try {
                    indices = ownArrayIndices(inputs);
                } catch (_) {
                    result.rejected = 1;

                    result.errors.push({
                        index: null,
                        reason: "UNSAFE_BATCH"
                    });

                    return result;
                }

                for (const index of indices) {
                    let receipt;

                    try {
                        receipt = recordPosition(
                            readOwnData(inputs, String(index))
                        );
                    } catch (_) {
                        receipt = {
                            ok: false,
                            reason: "UNSAFE_BATCH_ENTRY"
                        };
                    }

                    if (receipt.ok) {
                        result.accepted += 1;

                        if (receipt.added) {
                            result.added += 1;
                        }

                        if (receipt.updated) {
                            result.updated += 1;
                        }
                    } else {
                        result.rejected += 1;

                        result.errors.push({
                            index,
                            reason: receipt.reason
                        });
                    }
                }

                const missingSlots = length - indices.length;

                if (missingSlots > 0) {
                    result.rejected += missingSlots;

                    result.errors.push({
                        index: null,
                        reason: "SPARSE_BATCH_ENTRIES",
                        count: missingSlots
                    });
                }

                return result;
            }

            function countsSnapshot() {
                return {
                    totalGames: games.size,
                    totalPositions: positions.size,
                    withDccSensors,
                    withoutDccSensors,
                    outcomes: {
                        whiteWin: outcomes.whiteWin,
                        draw: outcomes.draw,
                        blackWin: outcomes.blackWin
                    }
                };
            }

            function summary() {
                const counts = countsSnapshot();

                return {
                    version: VERSION,
                    shadowPolicy: SHADOW_POLICY,
                    totalGames: counts.totalGames,
                    totalPositions: counts.totalPositions,
                    withDccSensors: counts.withDccSensors,
                    withoutDccSensors: counts.withoutDccSensors,
                    outcomes: counts.outcomes,

                    readyForEmpiricalGo:
                        counts.totalPositions >=
                            minPositionsForEmpiricalGo &&
                        counts.withoutDccSensors === 0 &&
                        counts.totalGames >= 2,

                    minPositionsForEmpiricalGo
                };
            }

            function exportEmpiricalDataset(opts) {
                if (opts === undefined) {
                    opts = {};
                }

                if (!isPlainObject(opts)) {
                    throw new TypeError("INVALID_EXPORT_OPTIONS");
                }

                const suppliedGeneratedAt =
                    readOwnData(opts, "generatedAt");

                let generatedAt;

                if (suppliedGeneratedAt === undefined) {
                    generatedAt = new Date().toISOString();
                } else {
                    if (
                        typeof suppliedGeneratedAt !== "string" ||
                        suppliedGeneratedAt.trim().length === 0
                    ) {
                        throw new TypeError("INVALID_GENERATED_AT");
                    }

                    generatedAt = suppliedGeneratedAt;
                }

                const records = Array.from(
                    positions.values(),
                    detachedClone
                );

                records.sort(function (a, b) {
                    const gameComparison = compareStrings(
                        a.gameId,
                        b.gameId
                    );

                    if (gameComparison !== 0) {
                        return gameComparison;
                    }

                    return a.ply < b.ply
                        ? -1
                        : a.ply > b.ply
                            ? 1
                            : 0;
                });

                const gameIds = Array.from(games.keys())
                    .sort(compareStrings);

                const counts = countsSnapshot();

                const hashInput = canonicalJson({
                    records,
                    counts
                });

                return {
                    schema: SCHEMA,
                    version: VERSION,
                    shadowPolicy: SHADOW_POLICY,
                    generatedAt,
                    counts,
                    gameIds,
                    records,
                    sha256: sha256Hex(hashInput)
                };
            }

            function exportJson(opts) {
                return JSON.stringify(
                    exportEmpiricalDataset(opts)
                );
            }

            function clear() {
                positions.clear();
                games.clear();

                withDccSensors = 0;
                withoutDccSensors = 0;

                outcomes.whiteWin = 0;
                outcomes.draw = 0;
                outcomes.blackWin = 0;
            }

            return Object.freeze({
                recordPosition,
                recordBatch,
                summary,
                exportEmpiricalDataset,
                exportJson,
                clear
            });
        }

        /*
         * Reject contradictory shadow-policy flags anywhere in a
         * detached adapter result. A module cannot promote the collector.
         */
        function assertShadowResult(value) {
            if (
                value === null ||
                typeof value !== "object"
            ) {
                return;
            }

            if (Array.isArray(value)) {
                for (const item of value) {
                    assertShadowResult(item);
                }

                return;
            }

            for (const key of Object.keys(value)) {
                const item = readOwnData(value, key);

                if (
                    HAS_OWN.call(SHADOW_POLICY, key) &&
                    item !== SHADOW_POLICY[key]
                ) {
                    throw new TypeError(
                        "SHADOW_POLICY_VIOLATION"
                    );
                }

                assertShadowResult(item);
            }
        }

        function invokeShadowModule(
            modules,
            moduleName,
            methodName,
            record,
            errors
        ) {
            try {
                const adapter = readOwnData(
                    modules,
                    moduleName
                );

                if (
                    adapter === undefined ||
                    adapter === null
                ) {
                    return null;
                }

                const method = readOwnData(
                    adapter,
                    methodName
                );

                if (typeof method !== "function") {
                    errors.push({
                        module: moduleName,
                        method: methodName,
                        reason: "METHOD_UNAVAILABLE"
                    });

                    return null;
                }

                /*
                 * Every adapter receives a fresh detached record.
                 * Mutating one adapter's argument cannot affect another
                 * adapter, the normalized record or the caller's input.
                 */
                const adapterInput = detachedClone(record);

                const output = Reflect.apply(
                    method,
                    adapter,
                    [adapterInput]
                );

                if (
                    output === undefined ||
                    output === null
                ) {
                    return null;
                }

                /*
                 * This API is intentionally synchronous.
                 * Native rejected promises are observed to avoid an
                 * unhandled rejection, but their results are discarded.
                 */
                if (
                    isObjectLike(output) &&
                    !Array.isArray(output) &&
                    !isPlainObject(output)
                ) {
                    try {
                        Promise.prototype.then.call(
                            output,
                            function () {},
                            function () {}
                        );
                    } catch (_) {
                        // Not a compatible native Promise.
                    }

                    errors.push({
                        module: moduleName,
                        method: methodName,
                        reason: "UNSUPPORTED_ADAPTER_RESULT"
                    });

                    return null;
                }

                const detachedOutput = detachedClone(output);

                assertShadowResult(detachedOutput);

                return detachedOutput;
            } catch (_) {
                /*
                 * Do not read exception.message or exception.stack:
                 * thrown objects may contain malicious accessor fields.
                 */
                errors.push({
                    module: moduleName,
                    method: methodName,
                    reason: "SHADOW_MODULE_FAILED"
                });

                return null;
            }
        }

        function runShadowPipeline(recordInput, modules) {
            const normalized = normalizeGameRecord(recordInput);

            if (!normalized.ok) {
                return {
                    ok: false,
                    shadowOnly: true,
                    productionGoPassed: false,
                    reason: normalized.reason
                };
            }

            const record = normalized.record;
            const key = recordKey(record);
            const hasDccSensors = record.hasDccSensors;
            const errors = [];

            if (modules === undefined || modules === null) {
                modules = {};
            }

            const arbitration = invokeShadowModule(
                modules,
                "shadowArbitration",
                "observe",
                record,
                errors
            );

            const calibration = invokeShadowModule(
                modules,
                "calibration",
                "calibrate",
                record,
                errors
            );

            const fusion = invokeShadowModule(
                modules,
                "mentorFusion",
                "fuse",
                record,
                errors
            );

            return {
                ok: true,
                shadowOnly: true,
                productionGoPassed: false,
                key,
                hasDccSensors,
                arbitration,
                calibration,
                fusion,
                errors
            };
        }

        return Object.freeze({
            VERSION,
            SCHEMA,
            SHADOW_POLICY,
            sha256Hex,
            safeRead,
            normalizeGameRecord,
            createCollector,
            runShadowPipeline
        });
    }
);
