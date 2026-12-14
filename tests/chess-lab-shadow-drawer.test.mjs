// FILE: tests/chess-lab-shadow-drawer.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const ChessLabShadowDrawer = require(
    "../public/chess-lab/js/8zc-lab-shadow-drawer.js"
);

/*
 * R6 K7 verification scope:
 * - LAB DOM selectors checked against GitHub main:
 *   public/chess-lab/index.html
 *   blob bce6369ecb25de2e1372842a82e1a25c6fd62a4b.
 * - No repository writes, deployment or CURRENT changes performed.
 * - Live browser and mirror verification not performed.
 * - This test suite has not been executed in the authoring session.
 * - The mock DOM models only the browser operations used by this module.
 *
 * Run:
 * node --test tests/chess-lab-shadow-drawer.test.mjs
 */

const HOST_ID = "labShadowTelemetryHost";
const DRAWER_ID = "labShadowTelemetryDrawer";
const STYLE_ID = "labShadowDrawerStyle";

const FIXED_TIMESTAMP = "2026-12-14T12:44:00.000Z";
const FIXED_TIME_MS = Date.parse(FIXED_TIMESTAMP);

const EXPECTED_MODULES = Object.freeze({
    arb: "ChessArbitration",
    shadow: "ChessShadowArbitration",
    mentor: "ChessEvidenceMentor",
    bridge: "ChessMentorArbitrationBridge",
    calib: "ChessCdbWdlCalibration",
    emp: "ChessEmpiricalArena",
    gate: "ChessRegressionGate"
});

const EXPECTED_VERSIONS = Object.freeze({
    arb: "1.0.0-p2-r6",
    shadow: "1.0.0-shadow-r6",
    mentor: "1.0.0-mentor-test",
    bridge: "1.0.0-bridge-r6",
    calib: "1.0.0-calib-r6",
    emp: "1.0.0-empirical-r6",
    gate: "1.0.0-gate-r6"
});

const EXPECTED_POLICY = Object.freeze({
    shadowOnly: true,
    productionGoPassed: false,
    rawCpUntouched: true,
    dccUntouched: true,
    endEvalUntouched: true,
    activeBaseline: "C0",
    verdict: "STOP_SHADOW_ONLY"
});

const EXPECTED_BASELINE = Object.freeze({
    activeBaseline: "C0",
    holdoutC0Brier: 0.079043,
    logoC0Brier: 0.058034,
    status: "STOP_SHADOW_ONLY",
    productionGoPassed: false
});

class MockEvent {
    constructor(type, options = {}) {
        this.type = type;
        this.target = options.target || null;
        this.currentTarget = null;
        this.bubbles = options.bubbles !== false;
        this.defaultPrevented = false;
        this.propagationStopped = false;
    }

    preventDefault() {
        this.defaultPrevented = true;
    }

    stopPropagation() {
        this.propagationStopped = true;
    }
}

class MockEventTarget {
    constructor() {
        this.listeners = new Map();
    }

    addEventListener(type, handler, options = {}) {
        if (!this.listeners.has(type)) {
            this.listeners.set(type, new Map());
        }

        const handlers = this.listeners.get(type);

        if (!handlers.has(handler)) {
            handlers.set(handler, {
                once: Boolean(options && options.once)
            });
        }
    }

    removeEventListener(type, handler) {
        const handlers = this.listeners.get(type);

        if (handlers) {
            handlers.delete(handler);

            if (handlers.size === 0) {
                this.listeners.delete(type);
            }
        }
    }

    listenerCount(type) {
        return this.listeners.get(type)?.size || 0;
    }

    dispatchEvent(event) {
        if (!event.target) {
            event.target = this;
        }

        event.currentTarget = this;

        const handlers = this.listeners.get(event.type);

        if (handlers) {
            for (const [handler, options] of [...handlers]) {
                if (!handlers.has(handler)) {
                    continue;
                }

                if (options.once) {
                    this.removeEventListener(
                        event.type,
                        handler
                    );
                }

                handler.call(this, event);
            }
        }

        if (
            event.bubbles &&
            !event.propagationStopped &&
            this.parentNode &&
            typeof this.parentNode.dispatchEvent === "function"
        ) {
            this.parentNode.dispatchEvent(event);
        }

        return !event.defaultPrevented;
    }
}

class MockElement extends MockEventTarget {
    constructor(tagName, ownerDocument) {
        super();

        this.tagName = String(tagName).toUpperCase();
        this.ownerDocument = ownerDocument;
        this.parentNode = null;
        this.children = [];
        this.attributes = new Map();

        this.id = "";
        this.textContent = "";
        this.value = "";
        this.open = false;

        this.focusCount = 0;
        this._innerHTML = "";
    }

    appendChild(child) {
        if (!(child instanceof MockElement)) {
            throw new TypeError("Expected MockElement");
        }

        for (
            let ancestor = this;
            ancestor;
            ancestor = ancestor.parentNode
        ) {
            if (ancestor === child) {
                throw new Error("HierarchyRequestError");
            }
        }

        if (child.parentNode) {
            child.parentNode.removeChild(child);
        }

        this.children.push(child);
        child.parentNode = this;

        return child;
    }

    removeChild(child) {
        const index = this.children.indexOf(child);

        if (index < 0) {
            throw new Error("NotFoundError");
        }

        this.children.splice(index, 1);
        child.parentNode = null;

        return child;
    }

    remove() {
        if (this.parentNode) {
            this.parentNode.removeChild(this);
        }
    }

    setAttribute(name, value) {
        const key = String(name);
        const text = String(value);

        this.attributes.set(key, text);

        if (key === "id") {
            this.id = text;
        }

        if (key === "open") {
            this.open = true;
        }
    }

    getAttribute(name) {
        const key = String(name);

        if (key === "id") {
            return this.id || null;
        }

        if (key === "open") {
            return this.open ? "" : null;
        }

        return this.attributes.has(key)
            ? this.attributes.get(key)
            : null;
    }

    hasAttribute(name) {
        return this.getAttribute(name) !== null;
    }

    removeAttribute(name) {
        const key = String(name);

        this.attributes.delete(key);

        if (key === "id") {
            this.id = "";
        }

        if (key === "open") {
            this.open = false;
        }
    }

    focus() {
        this.focusCount += 1;
    }

    click() {
        const event = new MockEvent("click", {
            target: this
        });

        this.dispatchEvent(event);

        return event;
    }

    matches(selector) {
        if (selector.startsWith("#")) {
            return this.id === selector.slice(1);
        }

        const attributeMatch = /^\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/
            .exec(selector);

        if (attributeMatch) {
            return this.getAttribute(attributeMatch[1]) ===
                attributeMatch[2];
        }

        return this.tagName === selector.toUpperCase();
    }

    querySelector(selector) {
        for (const child of this.children) {
            if (child.matches(selector)) {
                return child;
            }

            const nested = child.querySelector(selector);

            if (nested) {
                return nested;
            }
        }

        return null;
    }

    querySelectorAll(selector) {
        const result = [];

        for (const child of this.children) {
            if (child.matches(selector)) {
                result.push(child);
            }

            result.push(
                ...child.querySelectorAll(selector)
            );
        }

        return result;
    }

    get innerHTML() {
        return this._innerHTML;
    }

    set innerHTML(value) {
        this._innerHTML = String(value);

        for (const child of this.children) {
            child.parentNode = null;
        }

        this.children = [];

        /*
         * Deliberately minimal parser.
         *
         * Only the details element, summary, action buttons and status
         * element generated by renderDrawerHtml() are modeled.
         *
         * Escaping is independently tested against the actual HTML
         * string rather than trusting this limited parser.
         */

        const detailsMatch =
            /<details\b([^>]*)>/i.exec(this._innerHTML);

        if (!detailsMatch) {
            return;
        }

        const details = this.ownerDocument.createElement(
            "details"
        );

        const detailsAttributes = detailsMatch[1];

        const idMatch =
            /\bid="([^"]+)"/i.exec(detailsAttributes);

        if (idMatch) {
            details.id = idMatch[1];
        }

        details.open =
            /(?:^|\s)open(?:\s|=|$)/i.test(detailsAttributes);

        this.appendChild(details);

        if (/<summary\b/i.test(this._innerHTML)) {
            details.appendChild(
                this.ownerDocument.createElement("summary")
            );
        }

        const buttonPattern =
            /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;

        for (const match of this._innerHTML.matchAll(buttonPattern)) {
            const button = this.ownerDocument.createElement(
                "button"
            );

            const actionMatch =
                /\bdata-action="([^"]+)"/i.exec(match[1]);

            const typeMatch =
                /\btype="([^"]+)"/i.exec(match[1]);

            if (actionMatch) {
                button.setAttribute(
                    "data-action",
                    actionMatch[1]
                );
            }

            if (typeMatch) {
                button.setAttribute("type", typeMatch[1]);
            }

            button.textContent = match[2];

            details.appendChild(button);
        }

        if (
            /\bdata-role="drawer-status"/i.test(
                this._innerHTML
            )
        ) {
            const status = this.ownerDocument.createElement(
                "div"
            );

            status.setAttribute(
                "data-role",
                "drawer-status"
            );

            status.setAttribute("role", "status");
            status.setAttribute("aria-live", "polite");

            details.appendChild(status);
        }
    }
}

class MockDocument extends MockEventTarget {
    constructor(readyState = "complete") {
        super();

        this.readyState = readyState;
        this.location = {
            hostname: "mdlxdcc.org",
            pathname: "/chess-lab/"
        };

        this.documentElement = new MockElement(
            "html",
            this
        );

        this.head = new MockElement("head", this);
        this.body = new MockElement("body", this);

        this.documentElement.appendChild(this.head);
        this.documentElement.appendChild(this.body);

        this.documentElement.parentNode = this;
    }

    createElement(tagName) {
        return new MockElement(tagName, this);
    }

    getElementById(id) {
        if (this.documentElement.id === id) {
            return this.documentElement;
        }

        return this.documentElement.querySelector("#" + id);
    }

    querySelectorAll(selector) {
        return this.documentElement.querySelectorAll(
            selector
        );
    }

    completeLoading() {
        this.readyState = "interactive";

        this.dispatchEvent(
            new MockEvent("DOMContentLoaded", {
                target: this,
                bubbles: false
            })
        );
    }
}

function appendElement(
    document,
    parent,
    tagName,
    id,
    textContent = ""
) {
    const element = document.createElement(tagName);

    element.id = id;
    element.textContent = textContent;

    parent.appendChild(element);

    return element;
}

function createFixedRoot(document) {
    const clock = {
        now: FIXED_TIME_MS
    };

    const root = {
        Date: {
            now() {
                return clock.now;
            }
        },
        location: {
            hostname: "mdlxdcc.org",
            pathname: "/chess-lab/"
        }
    };

    if (document !== undefined) {
        root.document = document;
    }

    return { root, clock };
}

function createFullFixture(options = {}) {
    const document = new MockDocument(
        options.readyState || "complete"
    );

    const { root, clock } = createFixedRoot(document);

    for (const [key, name] of Object.entries(EXPECTED_MODULES)) {
        root[name] = Object.freeze({
            VERSION: EXPECTED_VERSIONS[key]
        });
    }

    const boardContainer = appendElement(
        document,
        document.body,
        "section",
        "board-container"
    );

    const board = appendElement(
        document,
        boardContainer,
        "div",
        "board"
    );

    const positionEval = appendElement(
        document,
        boardContainer,
        "div",
        "positionEval"
    );

    const positionEvalLabel = appendElement(
        document,
        positionEval,
        "span",
        "positionEvalLabel",
        "+0.42"
    );

    const controls = appendElement(
        document,
        document.body,
        "section",
        "controls"
    );

    const analysisSource = appendElement(
        document,
        controls,
        "select",
        "analysisSource"
    );

    analysisSource.value = "cdb";

    const rawCp = appendElement(
        document,
        controls,
        "span",
        "rawCp",
        "42"
    );

    const dcc = appendElement(
        document,
        controls,
        "span",
        "dcc",
        "0.8125"
    );

    const endEval = appendElement(
        document,
        controls,
        "span",
        "endEval",
        "+0.37"
    );

    root.rawCp = 42;

    root.dccSensors = Object.freeze({
        stability: 0.8125,
        volatility: 14,
        complexity: 0.625,
        tunnel: false,
        recovery: 0.75,
        floor: 12
    });

    root.endEval = 37;
    root.analysisSource = "cdb";

    root.chessBoardState = Object.freeze({
        fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        ply: 0
    });

    return {
        root,
        clock,
        document,
        boardContainer,
        board,
        positionEval,
        positionEvalLabel,
        controls,
        analysisSource,
        rawCp,
        dcc,
        endEval
    };
}

function assertShadowInvariant(snapshot) {
    assert.deepEqual(
        snapshot.shadowPolicy,
        EXPECTED_POLICY
    );

    assert.deepEqual(
        snapshot.wcc2026Baseline,
        EXPECTED_BASELINE
    );

    assert.equal(
        snapshot.shadowPolicy.productionGoPassed,
        false
    );

    assert.equal(
        snapshot.shadowPolicy.shadowOnly,
        true
    );

    assert.equal(
        snapshot.shadowPolicy.verdict,
        "STOP_SHADOW_ONLY"
    );

    assert.equal(
        snapshot.wcc2026Baseline.productionGoPassed,
        false
    );
}

// TEST 01 — Version and immutable shadow policy.

test("01 VERSION and SHADOW_POLICY are immutable shadow-only invariants", () => {
    assert.equal(
        ChessLabShadowDrawer.VERSION,
        "1.0.0-drawer-r6"
    );

    assert.deepEqual(
        ChessLabShadowDrawer.SHADOW_POLICY,
        EXPECTED_POLICY
    );

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.productionGoPassed,
        false
    );

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.shadowOnly,
        true
    );

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.rawCpUntouched,
        true
    );

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.dccUntouched,
        true
    );

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.endEvalUntouched,
        true
    );

    assert.ok(
        Object.isFrozen(
            ChessLabShadowDrawer.SHADOW_POLICY
        )
    );

    assert.ok(
        Object.isFrozen(ChessLabShadowDrawer)
    );

    assert.throws(() => {
        ChessLabShadowDrawer.SHADOW_POLICY.productionGoPassed =
            true;
    }, TypeError);

    assert.equal(
        ChessLabShadowDrawer.SHADOW_POLICY.productionGoPassed,
        false
    );
});

// TEST 02 — Missing modules and missing document.

test("02 snapshot tolerates absent DOM and all seven absent modules", () => {
    const { root } = createFixedRoot();

    const snapshot =
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot({
            root,
            document: null
        });

    assert.equal(
        snapshot.version,
        "1.0.0-drawer-r6"
    );

    assert.equal(
        snapshot.timestampIso,
        FIXED_TIMESTAMP
    );

    assert.deepEqual(
        Object.keys(snapshot.modules),
        ["arb", "shadow", "mentor", "bridge", "calib", "emp", "gate"]
    );

    for (const module of Object.values(snapshot.modules)) {
        assert.deepEqual(module, {
            loaded: false,
            version: null
        });
    }

    assert.deepEqual(snapshot.domContext, {
        boardPresent: false,
        controlsPresent: false,
        positionEvalLabel: null,
        analysisSource: null
    });

    assert.equal(snapshot.empiricalReport, null);
    assert.equal(snapshot.gateReport, null);

    assertShadowInvariant(snapshot);

    assert.deepEqual(
        JSON.parse(JSON.stringify(snapshot)),
        snapshot
    );
});

// TEST 03 — Complete root, actual LAB IDs and deterministic snapshot.

test("03 full mock root reports seven modules and read-only LAB DOM context", () => {
    const { root, document } = createFullFixture();

    const empiricalReport = {
        holdout: {
            C0: {
                brier: 0.079043
            }
        },
        logo: {
            C0: {
                brier: 0.058034
            }
        }
    };

    const gateReport = {
        verdict: "STOP",
        productionGoPassed: false
    };

    const options = {
        root,
        document,
        empiricalReport,
        gateReport
    };

    const snapshot =
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot(
            options
        );

    for (const key of Object.keys(EXPECTED_MODULES)) {
        assert.deepEqual(snapshot.modules[key], {
            loaded: true,
            version: EXPECTED_VERSIONS[key]
        });
    }

    assert.deepEqual(snapshot.domContext, {
        boardPresent: true,
        controlsPresent: true,
        positionEvalLabel: "+0.42",
        analysisSource: "cdb"
    });

    assert.deepEqual(
        snapshot.empiricalReport,
        empiricalReport
    );

    assert.deepEqual(
        snapshot.gateReport,
        gateReport
    );

    assert.notStrictEqual(
        snapshot.empiricalReport,
        empiricalReport
    );

    assert.notStrictEqual(
        snapshot.gateReport,
        gateReport
    );

    assertShadowInvariant(snapshot);

    assert.deepEqual(
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot(
            options
        ),
        snapshot
    );

    assert.equal(
        JSON.stringify(
            ChessLabShadowDrawer.collectShadowTelemetrySnapshot(
                options
            )
        ),
        JSON.stringify(snapshot)
    );
});

// TEST 04 — Malformed globals and failing accessors.

test("04 incomplete or throwing module globals cannot break telemetry", () => {
    const { root } = createFixedRoot();

    Object.defineProperty(root, "ChessArbitration", {
        get() {
            throw new Error("Unavailable module");
        }
    });

    root.ChessShadowArbitration = {};

    root.ChessEvidenceMentor = {
        VERSION: 123
    };

    root.ChessMentorArbitrationBridge = function () {};

    root.ChessCdbWdlCalibration = null;

    root.ChessEmpiricalArena = {
        get VERSION() {
            throw new Error("Unavailable version");
        }
    };

    root.ChessRegressionGate = false;

    const snapshot =
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot({
            root
        });

    assert.deepEqual(snapshot.modules, {
        arb: {
            loaded: false,
            version: null
        },
        shadow: {
            loaded: true,
            version: null
        },
        mentor: {
            loaded: true,
            version: null
        },
        bridge: {
            loaded: true,
            version: null
        },
        calib: {
            loaded: false,
            version: null
        },
        emp: {
            loaded: true,
            version: null
        },
        gate: {
            loaded: false,
            version: null
        }
    });

    assertShadowInvariant(snapshot);
});

// TEST 05 — JSON-safe detached reports and untrusted GO claims.

test("05 report snapshots are detached, JSON-safe and cannot grant production GO", () => {
    const { root } = createFixedRoot();

    let getterCalls = 0;
    let toJsonCalls = 0;

    const empiricalReport = {
        nested: {
            score: 0.125
        },
        nonFinite: Infinity,
        notANumber: NaN,
        count: 12345678901234567890n,
        missing: undefined,
        list: [1, undefined, 3],
        date: new Date(FIXED_TIMESTAMP),
        get unsafeGetter() {
            getterCalls += 1;
            return "must-not-run";
        },
        toJSON() {
            toJsonCalls += 1;
            return "must-not-run";
        }
    };

    empiricalReport.circular = empiricalReport;

    Object.defineProperty(empiricalReport, "__proto__", {
        value: {
            polluted: true
        },
        enumerable: true
    });

    const gateReport = {
        verdict: "GO",
        productionGoPassed: true
    };

    const snapshot =
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot({
            root,
            empiricalReport,
            gateReport
        });

    assert.equal(getterCalls, 0);
    assert.equal(toJsonCalls, 0);

    assert.equal(
        snapshot.empiricalReport.nested.score,
        0.125
    );

    assert.equal(snapshot.empiricalReport.circular, null);
    assert.equal(snapshot.empiricalReport.nonFinite, null);
    assert.equal(snapshot.empiricalReport.notANumber, null);
    assert.equal(snapshot.empiricalReport.unsafeGetter, null);
    assert.equal(snapshot.empiricalReport.toJSON, null);

    assert.equal(
        snapshot.empiricalReport.count,
        "12345678901234567890"
    );

    assert.equal(
        snapshot.empiricalReport.date,
        FIXED_TIMESTAMP
    );

    assert.deepEqual(
        snapshot.empiricalReport.list,
        [1, null, 3]
    );

    assert.equal(
        Object.getPrototypeOf(snapshot.empiricalReport),
        Object.prototype
    );

    assert.equal(
        Object.prototype.polluted,
        undefined
    );

    assert.equal(
        snapshot.empiricalReport.__proto__.polluted,
        true
    );

    empiricalReport.nested.score = 0.99;

    assert.equal(
        snapshot.empiricalReport.nested.score,
        0.125
    );

    assert.ok(Object.isFrozen(snapshot));
    assert.ok(Object.isFrozen(snapshot.empiricalReport));
    assert.ok(Object.isFrozen(snapshot.empiricalReport.nested));

    assert.doesNotThrow(() => JSON.stringify(snapshot));

    assert.equal(getterCalls, 0);
    assert.equal(toJsonCalls, 0);

    // Preserve the imported evidence without treating it as authority.
    assert.deepEqual(snapshot.gateReport, gateReport);

    assertShadowInvariant(snapshot);

    const html = ChessLabShadowDrawer.renderDrawerHtml(snapshot);

    assert.ok(
        html.includes("productionGoPassed: false")
    );

    assert.ok(
        html.includes("Verdict: STOP_SHADOW_ONLY")
    );

    assert.ok(
        !html.includes("productionGoPassed: true")
    );

    assert.ok(
        !html.includes("Verdict: GO")
    );
});

// TEST 06 — HTML escaping, XSS and fixed policy rendering.

test("06 renderDrawerHtml escapes HTML, quotes, apostrophes and ampersands", () => {
    const payload = `<img src=x onerror="alert(1)">&'`;

    const escaped =
        "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;&#39;";

    const { root, document, positionEvalLabel, analysisSource } =
        createFullFixture();

    root.ChessArbitration = {
        VERSION: payload
    };

    positionEvalLabel.textContent = payload;
    analysisSource.value = payload;

    const snapshot =
        ChessLabShadowDrawer.collectShadowTelemetrySnapshot({
            root,
            document
        });

    const forgedSnapshot = {
        ...snapshot,
        version: payload,
        timestampIso: payload,
        shadowPolicy: {
            shadowOnly: false,
            productionGoPassed: true,
            verdict: "GO"
        }
    };

    const html =
        ChessLabShadowDrawer.renderDrawerHtml(forgedSnapshot);

    assert.ok(html.includes(escaped));

    assert.equal(
        html.split(escaped).length - 1,
        5
    );

    assert.ok(!html.includes(payload));
    assert.ok(!/<img\b/i.test(html));
    assert.ok(!/<script\b/i.test(html));
    assert.ok(!/onerror="/i.test(html));

    assert.ok(
        html.startsWith(
            '<details id="labShadowTelemetryDrawer">'
        )
    );

    assert.ok(
        !/<details\b[^>]*\sopen(?:\s|=|>)/i.test(html)
    );

    assert.equal(
        (html.match(/\bdata-module="/g) || []).length,
        7
    );

    assert.ok(html.includes("shadowOnly: true"));
    assert.ok(html.includes("productionGoPassed: false"));
    assert.ok(html.includes("STOP_SHADOW_ONLY"));
    assert.ok(html.includes("0.079043"));
    assert.ok(html.includes("0.058034"));

    assert.ok(
        html.includes('type="button" data-action="refresh"')
    );

    assert.ok(
        html.includes('type="button" data-action="copy-json"')
    );
});

// TEST 07 — Mount defaults, closed drawer and scoped CSS.

test("07 mount creates exactly one closed drawer and one scoped style", () => {
    const { root, document, controls } = createFullFixture();

    const result = ChessLabShadowDrawer.mount({
        root,
        document
    });

    assert.equal(result.mounted, true);

    assert.strictEqual(
        result.host,
        document.getElementById(HOST_ID)
    );

    assert.strictEqual(
        result.drawer,
        document.getElementById(DRAWER_ID)
    );

    assert.strictEqual(
        result.host.parentNode,
        controls
    );

    assert.equal(result.drawer.tagName, "DETAILS");
    assert.equal(result.drawer.open, false);

    assert.ok(
        !result.drawer.hasAttribute("open")
    );

    assert.equal(
        result.host.getAttribute("data-shadow-only"),
        "true"
    );

    assert.equal(
        result.host.getAttribute("data-production-go-passed"),
        "false"
    );

    assert.equal(
        document.querySelectorAll("#" + HOST_ID).length,
        1
    );

    assert.equal(
        document.querySelectorAll("#" + DRAWER_ID).length,
        1
    );

    assert.equal(
        document.querySelectorAll("#" + STYLE_ID).length,
        1
    );

    const style = document.getElementById(STYLE_ID);

    assert.strictEqual(style.parentNode, document.head);

    assert.ok(
        style.textContent.includes("#labShadowTelemetryHost")
    );

    const selectorLines = style.textContent
        .split("\n")
        .map(line => line.trim())
        .filter(line => {
            return line.endsWith("{") || line.endsWith(",");
        });

    assert.ok(selectorLines.length > 0);

    assert.ok(
        selectorLines.every(line =>
            line.startsWith("#labShadowTelemetryHost")
        )
    );

    assertShadowInvariant(result.getSnapshot());
});

// TEST 08 — Idempotent remount and report replacement.

test("08 remount reuses host, style and listener without duplicating DOM", () => {
    const { root, document } = createFullFixture();

    const first = ChessLabShadowDrawer.mount({
        root,
        document,
        empiricalReport: {
            sequence: 1
        },
        gateReport: {
            verdict: "STOP"
        }
    });

    const firstHost = first.host;
    const firstStyle = document.getElementById(STYLE_ID);

    first.drawer.open = true;

    const second = ChessLabShadowDrawer.mount({
        root,
        document,
        empiricalReport: {
            sequence: 2
        }
    });

    assert.strictEqual(first, second);

    assert.strictEqual(second.host, firstHost);

    assert.strictEqual(
        document.getElementById(STYLE_ID),
        firstStyle
    );

    assert.equal(second.drawer.open, true);

    assert.equal(
        second.getSnapshot().empiricalReport.sequence,
        2
    );

    assert.deepEqual(
        second.getSnapshot().gateReport,
        { verdict: "STOP" }
    );

    assert.equal(
        firstHost.listenerCount("click"),
        1
    );

    assert.equal(
        document.querySelectorAll("#" + HOST_ID).length,
        1
    );

    assert.equal(
        document.querySelectorAll("#" + DRAWER_ID).length,
        1
    );

    assert.equal(
        document.querySelectorAll("#" + STYLE_ID).length,
        1
    );

    const third = ChessLabShadowDrawer.mount({
        root,
        document,
        gateReport: null
    });

    assert.strictEqual(third, first);
    assert.equal(third.getSnapshot().gateReport, null);
    assert.equal(third.drawer.open, true);

    assertShadowInvariant(third.getSnapshot());
});

// TEST 09 — Refresh updates observations and preserves both states.

test("09 refresh preserves open and closed states while updating telemetry", () => {
    const {
        root,
        clock,
        document,
        positionEvalLabel,
        analysisSource
    } = createFullFixture();

    const report = {
        sequence: 1
    };

    const mounted = ChessLabShadowDrawer.mount({
        root,
        document,
        empiricalReport: report
    });

    const initialSnapshot = mounted.getSnapshot();
    const initialDrawer = mounted.drawer;

    assert.equal(initialDrawer.open, false);

    mounted.drawer.open = true;

    // External application changes are simulated independently.
    positionEvalLabel.textContent = "-0.81";
    analysisSource.value = "sf-full";

    root.ChessArbitration = {
        VERSION: "2.0.0-test"
    };

    clock.now += 1000;
    report.sequence = 2;

    const refreshed = mounted.refresh();

    assert.strictEqual(
        refreshed,
        mounted.getSnapshot()
    );

    assert.notStrictEqual(refreshed, initialSnapshot);
    assert.notStrictEqual(mounted.drawer, initialDrawer);

    assert.equal(mounted.drawer.open, true);

    assert.equal(
        refreshed.timestampIso,
        "2026-12-14T12:44:01.000Z"
    );

    assert.equal(
        refreshed.domContext.positionEvalLabel,
        "-0.81"
    );

    assert.equal(
        refreshed.domContext.analysisSource,
        "sf-full"
    );

    assert.equal(
        refreshed.modules.arb.version,
        "2.0.0-test"
    );

    assert.equal(
        refreshed.empiricalReport.sequence,
        2
    );

    assert.equal(
        initialSnapshot.empiricalReport.sequence,
        1
    );

    assert.equal(
        initialSnapshot.domContext.positionEvalLabel,
        "+0.42"
    );

    mounted.drawer.open = false;

    clock.now += 1000;

    const refreshedAgain = mounted.refresh();

    assert.equal(mounted.drawer.open, false);

    assert.equal(
        refreshedAgain.timestampIso,
        "2026-12-14T12:44:02.000Z"
    );

    assertShadowInvariant(refreshedAgain);
});

// TEST 10 — Unmount ownership and safe remount.

test("10 unmount removes only owned nodes and is safely repeatable", () => {
    const {
        root,
        document,
        controls,
        analysisSource
    } = createFullFixture();

    const foreignStyle = appendElement(
        document,
        document.head,
        "style",
        "existingApplicationStyle",
        "#board { display: block; }"
    );

    const foreignChild = appendElement(
        document,
        controls,
        "div",
        "existingApplicationControl",
        "Preserve me"
    );

    const first = ChessLabShadowDrawer.mount({
        root,
        document
    });

    const originalHost = first.host;

    assert.equal(first.unmount(), true);
    assert.equal(first.unmount(), false);

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );

    assert.equal(
        document.getElementById(DRAWER_ID),
        null
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );

    assert.equal(
        originalHost.listenerCount("click"),
        0
    );

    assert.equal(first.refresh(), null);
    assert.equal(first.drawer, null);

    assert.strictEqual(
        document.getElementById("existingApplicationStyle"),
        foreignStyle
    );

    assert.strictEqual(
        document.getElementById("existingApplicationControl"),
        foreignChild
    );

    assert.strictEqual(
        document.getElementById("analysisSource"),
        analysisSource
    );

    assert.equal(analysisSource.value, "cdb");

    const second = ChessLabShadowDrawer.mount({
        root,
        document
    });

    assert.equal(second.mounted, true);
    assert.equal(second.drawer.open, false);

    assert.notStrictEqual(second.host, originalHost);

    // A stale controller cannot remove the replacement mount.
    assert.equal(first.unmount(), false);

    assert.strictEqual(
        document.getElementById(HOST_ID),
        second.host
    );

    assert.equal(second.unmount(), true);
});

// TEST 11 — Strict non-interference with frozen application state.

test("11 Raw CP, DCC, EndEval, board and analysisSource remain untouched", () => {
    const {
        root,
        document,
        board,
        boardContainer,
        positionEval,
        positionEvalLabel,
        controls,
        analysisSource,
        rawCp,
        dcc,
        endEval
    } = createFullFixture();

    const protectedElements = [
        board,
        boardContainer,
        positionEval,
        positionEvalLabel,
        analysisSource,
        rawCp,
        dcc,
        endEval
    ];

    const beforeDom = protectedElements.map(element => ({
        id: element.id,
        textContent: element.textContent,
        value: element.value,
        open: element.open,
        innerHTML: element.innerHTML,
        parentNode: element.parentNode,
        children: [...element.children],
        attributes: [...element.attributes.entries()]
    }));

    const beforeRoot = {
        rawCp: root.rawCp,
        dccSensors: root.dccSensors,
        endEval: root.endEval,
        analysisSource: root.analysisSource,
        chessBoardState: root.chessBoardState
    };

    const rootKeysBefore = Object.keys(root);

    const existingControls = [...controls.children];

    // Detect accidental application method calls.
    let applicationCalls = 0;

    const originalArbitration = root.ChessArbitration;

    root.ChessArbitration = Object.freeze({
        VERSION: originalArbitration.VERSION,
        arbitrate() {
            applicationCalls += 1;
            throw new Error("Application invocation forbidden");
        }
    });

    root.ChessShadowArbitration = Object.freeze({
        VERSION: EXPECTED_VERSIONS.shadow,
        observePosition() {
            applicationCalls += 1;
            throw new Error("Observation invocation forbidden");
        }
    });

    root.ChessCdbWdlCalibration = Object.freeze({
        VERSION: EXPECTED_VERSIONS.calib,
        fit() {
            applicationCalls += 1;
            throw new Error("Calibration invocation forbidden");
        }
    });

    Object.freeze(root);

    for (const element of protectedElements) {
        Object.freeze(element.children);
        Object.freeze(element);
    }

    const mounted = ChessLabShadowDrawer.mount({
        root,
        document
    });

    assert.equal(mounted.mounted, true);

    mounted.drawer.open = true;

    assert.doesNotThrow(() => mounted.refresh());

    assert.doesNotThrow(() => {
        ChessLabShadowDrawer.mount({
            root,
            document
        });
    });

    assertShadowInvariant(mounted.getSnapshot());

    assert.equal(mounted.unmount(), true);

    const afterDom = protectedElements.map(element => ({
        id: element.id,
        textContent: element.textContent,
        value: element.value,
        open: element.open,
        innerHTML: element.innerHTML,
        parentNode: element.parentNode,
        children: [...element.children],
        attributes: [...element.attributes.entries()]
    }));

    const afterRoot = {
        rawCp: root.rawCp,
        dccSensors: root.dccSensors,
        endEval: root.endEval,
        analysisSource: root.analysisSource,
        chessBoardState: root.chessBoardState
    };

    assert.deepEqual(afterDom, beforeDom);
    assert.deepEqual(afterRoot, beforeRoot);

    assert.deepEqual(
        Object.keys(root),
        rootKeysBefore
    );

    assert.deepEqual(
        controls.children,
        existingControls
    );

    assert.strictEqual(
        afterRoot.dccSensors,
        beforeRoot.dccSensors
    );

    assert.strictEqual(
        afterRoot.chessBoardState,
        beforeRoot.chessBoardState
    );

    assert.equal(applicationCalls, 0);

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );
});

// TEST 12 — Refresh button, event containment and keyboard focus.

test("12 refresh button updates only the drawer and contains its click event", () => {
    const {
        root,
        clock,
        document,
        controls,
        positionEvalLabel
    } = createFullFixture();

    let parentClicks = 0;

    controls.addEventListener("click", () => {
        parentClicks += 1;
    });

    const mounted = ChessLabShadowDrawer.mount({
        root,
        document
    });

    mounted.drawer.open = true;

    const oldButton = mounted.host.querySelector(
        '[data-action="refresh"]'
    );

    assert.ok(oldButton);

    assert.equal(
        oldButton.getAttribute("type"),
        "button"
    );

    positionEvalLabel.textContent = "+1.23";
    clock.now += 5000;

    const event = oldButton.click();

    assert.equal(event.defaultPrevented, true);
    assert.equal(event.propagationStopped, true);
    assert.equal(parentClicks, 0);

    assert.equal(
        mounted.getSnapshot().domContext.positionEvalLabel,
        "+1.23"
    );

    assert.equal(
        mounted.getSnapshot().timestampIso,
        "2026-12-14T12:44:05.000Z"
    );

    assert.equal(mounted.drawer.open, true);

    const newButton = mounted.host.querySelector(
        '[data-action="refresh"]'
    );

    assert.notStrictEqual(newButton, oldButton);
    assert.equal(newButton.focusCount, 1);

    const status = mounted.host.querySelector(
        '[data-role="drawer-status"]'
    );

    assert.equal(
        status.textContent,
        "Shadow snapshot refreshed."
    );

    // Ordinary summary clicks are not intercepted by the drawer.
    const summary = mounted.drawer.querySelector("summary");
    const summaryEvent = summary.click();

    assert.equal(summaryEvent.defaultPrevented, false);
    assert.equal(summaryEvent.propagationStopped, false);
    assert.equal(parentClicks, 1);

    assertShadowInvariant(mounted.getSnapshot());
});

// TEST 13 — Explicit copy action exports the current snapshot.

test("13 Copy JSON writes exact snapshot only after explicit button click", async () => {
    const { root, document } = createFullFixture();

    const clipboardWrites = [];

    const clipboard = {
        async writeText(text) {
            assert.strictEqual(this, clipboard);

            clipboardWrites.push(text);
        }
    };

    root.navigator = {
        clipboard
    };

    const mounted = ChessLabShadowDrawer.mount({
        root,
        document,
        empiricalReport: {
            holdoutC0Brier: 0.079043
        },
        gateReport: {
            verdict: "STOP_SHADOW_ONLY"
        }
    });

    assert.equal(clipboardWrites.length, 0);

    mounted.refresh();

    assert.equal(clipboardWrites.length, 0);

    const copyButton = mounted.host.querySelector(
        '[data-action="copy-json"]'
    );

    assert.ok(copyButton);

    assert.equal(
        copyButton.getAttribute("type"),
        "button"
    );

    const event = copyButton.click();

    assert.equal(event.defaultPrevented, true);
    assert.equal(event.propagationStopped, true);

    await Promise.resolve();

    assert.equal(clipboardWrites.length, 1);

    assert.equal(
        clipboardWrites[0],
        JSON.stringify(mounted.getSnapshot(), null, 2)
    );

    const copiedSnapshot = JSON.parse(
        clipboardWrites[0]
    );

    assert.deepEqual(
        copiedSnapshot,
        mounted.getSnapshot()
    );

    assertShadowInvariant(copiedSnapshot);

    const status = mounted.host.querySelector(
        '[data-role="drawer-status"]'
    );

    assert.equal(
        status.textContent,
        "Shadow JSON copied."
    );
});

// TEST 14 — Clipboard unavailable and rejected writes.

test("14 clipboard failure is contained and never mutates application DOM", async () => {
    const {
        root,
        document,
        analysisSource,
        controls
    } = createFullFixture();

    const mounted = ChessLabShadowDrawer.mount({
        root,
        document
    });

    const childCount = controls.children.length;

    const copyButton = mounted.host.querySelector(
        '[data-action="copy-json"]'
    );

    copyButton.click();

    await Promise.resolve();

    const status = mounted.host.querySelector(
        '[data-role="drawer-status"]'
    );

    assert.equal(
        status.textContent,
        "Clipboard unavailable."
    );

    let attempts = 0;

    root.navigator = {
        clipboard: {
            async writeText() {
                attempts += 1;
                throw new Error("Clipboard permission denied");
            }
        }
    };

    copyButton.click();

    await Promise.resolve();

    assert.equal(attempts, 1);

    assert.equal(
        status.textContent,
        "Could not copy shadow JSON."
    );

    assert.equal(
        controls.children.length,
        childCount
    );

    assert.equal(analysisSource.value, "cdb");
    assert.equal(root.rawCp, 42);
    assert.equal(root.endEval, 37);

    assertShadowInvariant(mounted.getSnapshot());
});

// TEST 15 — Missing environment, protected CURRENT and reserved IDs.

test("15 mount fails safely for missing, foreign, protected or conflicting targets", () => {
    const { root: nodeRoot } = createFixedRoot();

    assert.deepEqual(
        ChessLabShadowDrawer.mount({
            root: nodeRoot,
            document: null
        }),
        {
            mounted: false,
            reason: "no-document"
        }
    );

    const emptyDocument = new MockDocument();

    emptyDocument.body = null;

    assert.deepEqual(
        ChessLabShadowDrawer.mount({
            root: nodeRoot,
            document: emptyDocument
        }),
        {
            mounted: false,
            reason: "no-container"
        }
    );

    const fallbackDocument = new MockDocument();

    const fallback = ChessLabShadowDrawer.mount({
        root: nodeRoot,
        document: fallbackDocument
    });

    assert.equal(fallback.mounted, true);

    assert.strictEqual(
        fallback.host.parentNode,
        fallbackDocument.body
    );

    fallback.unmount();

    const {
        root,
        document,
        board,
        positionEvalLabel,
        analysisSource
    } = createFullFixture();

    for (const protectedContainer of [
        board,
        positionEvalLabel,
        analysisSource
    ]) {
        assert.deepEqual(
            ChessLabShadowDrawer.mount({
                root,
                document,
                container: protectedContainer
            }),
            {
                mounted: false,
                reason: "protected-container"
            }
        );
    }

    const foreignDocument = new MockDocument();

    assert.deepEqual(
        ChessLabShadowDrawer.mount({
            root,
            document,
            container: foreignDocument.body
        }),
        {
            mounted: false,
            reason: "foreign-container"
        }
    );

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );

    root.location.hostname = "chessbest.org";

    assert.deepEqual(
        ChessLabShadowDrawer.mount({
            root,
            document
        }),
        {
            mounted: false,
            reason: "current-protected"
        }
    );

    assert.deepEqual(
        ChessLabShadowDrawer.autoInit({
            root,
            document
        }),
        {
            mounted: false,
            reason: "current-protected"
        }
    );

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );

    root.location.hostname = "mdlxdcc.org";
    document.location.hostname = "www.chessbest.org";

    assert.equal(
        ChessLabShadowDrawer.mount({
            root,
            document
        }).reason,
        "current-protected"
    );

    document.location.hostname = "mdlxdcc.org";

    const foreignHost = appendElement(
        document,
        document.body,
        "div",
        HOST_ID,
        "Foreign content must survive"
    );

    assert.deepEqual(
        ChessLabShadowDrawer.mount({
            root,
            document
        }),
        {
            mounted: false,
            reason: "drawer-id-conflict"
        }
    );

    assert.strictEqual(
        document.getElementById(HOST_ID),
        foreignHost
    );

    assert.equal(
        foreignHost.textContent,
        "Foreign content must survive"
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );

    foreignHost.remove();

    const foreignStyle = appendElement(
        document,
        document.head,
        "style",
        STYLE_ID,
        "#board { display: block; }"
    );

    assert.equal(
        ChessLabShadowDrawer.mount({
            root,
            document
        }).reason,
        "drawer-id-conflict"
    );

    assert.strictEqual(
        document.getElementById(STYLE_ID),
        foreignStyle
    );

    assert.equal(
        foreignStyle.textContent,
        "#board { display: block; }"
    );
});

// TEST 16 — Node no-op, immediate initialization and DOM ready deduplication.

test("16 autoInit is safe in Node and mounts once after DOMContentLoaded", () => {
    const { root: nodeRoot } = createFixedRoot();

    assert.deepEqual(
        ChessLabShadowDrawer.autoInit({
            root: nodeRoot
        }),
        {
            mounted: false,
            reason: "no-document"
        }
    );

    const readyFixture = createFullFixture({
        readyState: "complete"
    });

    const immediate = ChessLabShadowDrawer.autoInit({
        root: readyFixture.root,
        document: readyFixture.document
    });

    assert.equal(immediate.mounted, true);
    assert.equal(immediate.drawer.open, false);

    assert.equal(
        readyFixture.document.listenerCount(
            "DOMContentLoaded"
        ),
        0
    );

    assertShadowInvariant(immediate.getSnapshot());

    immediate.unmount();

    const { root, document } = createFullFixture({
        readyState: "loading"
    });

    const first = ChessLabShadowDrawer.autoInit({
        root,
        document
    });

    const second = ChessLabShadowDrawer.autoInit({
        root,
        document
    });

    assert.deepEqual(first, {
        mounted: false,
        reason: "waiting-dom"
    });

    assert.deepEqual(second, first);

    assert.equal(
        document.listenerCount("DOMContentLoaded"),
        1
    );

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );

    document.completeLoading();

    assert.equal(
        document.listenerCount("DOMContentLoaded"),
        0
    );

    const host = document.getElementById(HOST_ID);

    assert.ok(host);

    assert.ok(
        document.getElementById(STYLE_ID)
    );

    assert.equal(
        document.getElementById(DRAWER_ID).open,
        false
    );

    document.completeLoading();

    assert.strictEqual(
        document.getElementById(HOST_ID),
        host
    );

    assert.equal(
        document.querySelectorAll("#" + HOST_ID).length,
        1
    );

    assert.equal(
        document.querySelectorAll("#" + STYLE_ID).length,
        1
    );

    assert.equal(
        host.listenerCount("click"),
        1
    );

    const finalController = ChessLabShadowDrawer.autoInit({
        root,
        document
    });

    assert.equal(finalController.mounted, true);

    assert.strictEqual(finalController.host, host);

    assertShadowInvariant(
        finalController.getSnapshot()
    );

    assert.equal(finalController.unmount(), true);

    assert.equal(
        document.getElementById(HOST_ID),
        null
    );

    assert.equal(
        document.getElementById(STYLE_ID),
        null
    );
});
