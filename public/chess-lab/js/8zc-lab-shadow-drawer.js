// FILE: public/chess-lab/js/8zc-lab-shadow-drawer.js
(function (root, factory) {
    "use strict";

    const api = factory(root);

    if (typeof module === "object" && module && module.exports) {
        module.exports = api;
    } else {
        root.ChessLabShadowDrawer = api;
        api.autoInit();
    }
})(
    typeof globalThis !== "undefined" ? globalThis : this,
    function (defaultRoot) {
        "use strict";

        const VERSION = "1.0.0-drawer-r6";

        const SHADOW_POLICY = Object.freeze({
            shadowOnly: true,
            productionGoPassed: false,
            rawCpUntouched: true,
            dccUntouched: true,
            endEvalUntouched: true,
            activeBaseline: "C0",
            verdict: "STOP_SHADOW_ONLY"
        });

        const WCC2026_BASELINE = Object.freeze({
            activeBaseline: "C0",
            holdoutC0Brier: 0.079043,
            logoC0Brier: 0.058034,
            status: "STOP_SHADOW_ONLY",
            productionGoPassed: false
        });

        const MODULE_NAMES = Object.freeze({
            arb: "ChessArbitration",
            shadow: "ChessShadowArbitration",
            mentor: "ChessEvidenceMentor",
            bridge: "ChessMentorArbitrationBridge",
            calib: "ChessCdbWdlCalibration",
            emp: "ChessEmpiricalArena",
            gate: "ChessRegressionGate"
        });

        const HOST_ID = "labShadowTelemetryHost";
        const DRAWER_ID = "labShadowTelemetryDrawer";
        const STYLE_ID = "labShadowDrawerStyle";

        // Only nodes created by this module are modified or removed.
        const mountedDocuments = new WeakMap();
        const pendingDocuments = new WeakSet();

        const PROTECTED_IDS = new Set([
            "board",
            "board-container",
            "positionEval",
            "positionEvalLabel",
            "analysisSource",
            "rawCp",
            "dcc",
            "dccSensors",
            "endEval",
            HOST_ID,
            DRAWER_ID,
            STYLE_ID
        ]);

        const CSS = `
#labShadowTelemetryHost {
    box-sizing: border-box;
    display: block;
    margin-block: 0.65rem;
    min-width: 0;
    max-width: 100%;
    color: inherit;
    font: inherit;
}
#labShadowTelemetryHost #labShadowTelemetryDrawer {
    box-sizing: border-box;
    border: 1px solid currentColor;
    border-radius: 0.5rem;
    padding: 0.65rem;
    overflow-wrap: anywhere;
}
#labShadowTelemetryHost .lab-shadow-summary {
    cursor: pointer;
    font-weight: 600;
    line-height: 1.5;
}
#labShadowTelemetryHost .lab-shadow-content {
    display: grid;
    gap: 0.65rem;
    margin-top: 0.75rem;
    font-size: 0.85rem;
    line-height: 1.5;
}
#labShadowTelemetryHost .lab-shadow-warning {
    border: 1px solid #b7791f;
    border-radius: 0.35rem;
    padding: 0.5rem;
    background: rgba(183, 121, 31, 0.09);
}
#labShadowTelemetryHost .lab-shadow-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
}
#labShadowTelemetryHost .lab-shadow-badge {
    box-sizing: border-box;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
    border: 1px solid currentColor;
    border-radius: 0.35rem;
    padding: 0.2rem 0.4rem;
    font-size: 0.75rem;
}
#labShadowTelemetryHost .lab-shadow-badge-loaded {
    background: rgba(30, 130, 76, 0.10);
}
#labShadowTelemetryHost .lab-shadow-badge-missing {
    opacity: 0.7;
}
#labShadowTelemetryHost .lab-shadow-section {
    box-sizing: border-box;
    border: 1px solid rgba(128, 128, 128, 0.4);
    border-radius: 0.35rem;
    padding: 0.5rem;
    min-width: 0;
}
#labShadowTelemetryHost .lab-shadow-heading {
    display: block;
    font-weight: 600;
    margin-bottom: 0.35rem;
}
#labShadowTelemetryHost .lab-shadow-data {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0.25rem 0.5rem;
    margin: 0;
}
#labShadowTelemetryHost .lab-shadow-data dt,
#labShadowTelemetryHost .lab-shadow-data dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
}
#labShadowTelemetryHost .lab-shadow-data dt {
    opacity: 0.8;
}
#labShadowTelemetryHost .lab-shadow-data dd {
    font-variant-numeric: tabular-nums;
}
#labShadowTelemetryHost .lab-shadow-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}
#labShadowTelemetryHost .lab-shadow-actions button {
    appearance: none;
    box-sizing: border-box;
    border: 1px solid currentColor;
    border-radius: 0.35rem;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    padding: 0.4rem 0.65rem;
}
#labShadowTelemetryHost .lab-shadow-actions button:focus-visible,
#labShadowTelemetryHost .lab-shadow-summary:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
}
#labShadowTelemetryHost .lab-shadow-status {
    min-height: 1.2em;
    font-size: 0.75rem;
}
#labShadowTelemetryHost .lab-shadow-timestamp {
    font-size: 0.72rem;
    opacity: 0.8;
}
`;

        function isObjectLike(value) {
            return value !== null &&
                (
                    typeof value === "object" ||
                    typeof value === "function"
                );
        }

        function safeRead(object, key) {
            try {
                return object == null ? undefined : object[key];
            } catch {
                return undefined;
            }
        }

        function resolveEnvironment(options) {
            const root = options.root === undefined
                ? defaultRoot
                : options.root;

            const document = options.document === undefined
                ? safeRead(root, "document")
                : options.document;

            return { root, document };
        }

        function getById(document, id) {
            try {
                if (
                    !document ||
                    typeof document.getElementById !== "function"
                ) {
                    return null;
                }

                return document.getElementById(id) || null;
            } catch {
                return null;
            }
        }

        function stringOrNull(value) {
            return typeof value === "string" ? value : null;
        }

        function readElementText(element) {
            return stringOrNull(
                safeRead(element, "textContent")
            );
        }

        function readAnalysisSource(element) {
            if (!element) {
                return null;
            }

            const value = safeRead(element, "value");

            return typeof value === "string"
                ? value
                : readElementText(element);
        }

        function isCurrentEnvironment(root, document) {
            const locations = [
                safeRead(root, "location"),
                safeRead(document, "location")
            ];

            return locations.some(function (location) {
                const hostname = safeRead(location, "hostname");

                return typeof hostname === "string" &&
                    /(^|\.)chessbest\.org\.?$/i.test(hostname);
            });
        }

        function isProtectedContainer(container) {
            const visited = new Set();
            let node = container;

            while (node) {
                if (visited.has(node)) {
                    return true;
                }

                visited.add(node);

                if (PROTECTED_IDS.has(safeRead(node, "id"))) {
                    return true;
                }

                node = safeRead(node, "parentNode");
            }

            return false;
        }

        function getTimestampIso(root) {
            // An injected root.Date.now() permits deterministic tests.
            // Production uses the actual wall-clock collection time.
            try {
                const clock = safeRead(root, "Date");

                const milliseconds =
                    clock && typeof clock.now === "function"
                        ? clock.now()
                        : Date.now();

                if (
                    typeof milliseconds === "number" &&
                    Number.isFinite(milliseconds)
                ) {
                    return new Date(milliseconds).toISOString();
                }
            } catch {
                // Invalid injected clock: fall back to the native clock.
            }

            return new Date().toISOString();
        }

        /*
         * Detach reports from their source objects without invoking
         * report getters, setters, toJSON(), or application methods.
         *
         * Ordinary JSON data is preserved.
         * Unsupported values, accessors and circular edges become null.
         * BigInt becomes a decimal string.
         * Non-finite numbers become null.
         *
         * Imported reports are observational evidence only. They never
         * determine the effective productionGoPassed or shadow verdict.
         */
        function cloneJsonSafe(value, ancestors = new WeakSet()) {
            if (value === null) {
                return null;
            }

            switch (typeof value) {
                case "string":
                case "boolean":
                    return value;

                case "number":
                    return Number.isFinite(value) ? value : null;

                case "bigint":
                    return value.toString(10);

                case "undefined":
                case "symbol":
                case "function":
                    return null;

                default:
                    break;
            }

            if (ancestors.has(value)) {
                return null;
            }

            ancestors.add(value);

            try {
                if (Array.isArray(value)) {
                    const lengthDescriptor =
                        Object.getOwnPropertyDescriptor(value, "length");

                    const length = lengthDescriptor
                        ? lengthDescriptor.value
                        : 0;

                    const result = [];

                    for (let i = 0; i < length; i += 1) {
                        const descriptor =
                            Object.getOwnPropertyDescriptor(
                                value,
                                String(i)
                            );

                        result.push(
                            descriptor &&
                            Object.hasOwn(descriptor, "value")
                                ? cloneJsonSafe(
                                    descriptor.value,
                                    ancestors
                                )
                                : null
                        );
                    }

                    return Object.freeze(result);
                }

                if (Object.getPrototypeOf(value) === Date.prototype) {
                    const milliseconds =
                        Date.prototype.getTime.call(value);

                    return Number.isFinite(milliseconds)
                        ? new Date(milliseconds).toISOString()
                        : null;
                }

                const result = {};

                for (const key of Object.keys(value)) {
                    const descriptor =
                        Object.getOwnPropertyDescriptor(value, key);

                    const clonedValue =
                        descriptor &&
                        Object.hasOwn(descriptor, "value")
                            ? cloneJsonSafe(
                                descriptor.value,
                                ancestors
                            )
                            : null;

                    // Avoid __proto__ assignment and prototype pollution.
                    Object.defineProperty(result, key, {
                        value: clonedValue,
                        enumerable: true,
                        writable: false,
                        configurable: false
                    });
                }

                return Object.freeze(result);
            } catch {
                return null;
            } finally {
                ancestors.delete(value);
            }
        }

        function inspectModule(root, name) {
            const module = safeRead(root, name);
            const loaded = isObjectLike(module);

            return Object.freeze({
                loaded,
                version: loaded
                    ? stringOrNull(safeRead(module, "VERSION"))
                    : null
            });
        }

        function collectShadowTelemetrySnapshot(options = {}) {
            options = options || {};

            const { root, document } = resolveEnvironment(options);
            const modules = {};

            for (const [key, name] of Object.entries(MODULE_NAMES)) {
                modules[key] = inspectModule(root, name);
            }

            const board = getById(document, "board");
            const controls = getById(document, "controls");
            const positionEvalLabel =
                getById(document, "positionEvalLabel");

            const analysisSource =
                getById(document, "analysisSource");

            const domContext = Object.freeze({
                boardPresent: Boolean(board),
                controlsPresent: Boolean(controls),
                positionEvalLabel: readElementText(positionEvalLabel),
                analysisSource: readAnalysisSource(analysisSource)
            });

            return Object.freeze({
                version: VERSION,
                timestampIso: getTimestampIso(root),
                shadowPolicy: SHADOW_POLICY,
                modules: Object.freeze(modules),
                domContext,
                wcc2026Baseline: WCC2026_BASELINE,
                empiricalReport: cloneJsonSafe(
                    options.empiricalReport || null
                ),
                gateReport: cloneJsonSafe(
                    options.gateReport || null
                )
            });
        }

        function escapeHtml(value) {
            let text;

            try {
                text = value == null ? "" : String(value);
            } catch {
                text = "";
            }

            return text.replace(/[&<>"']/g, function (character) {
                switch (character) {
                    case "&":
                        return "&amp;";
                    case "<":
                        return "&lt;";
                    case ">":
                        return "&gt;";
                    case '"':
                        return "&quot;";
                    case "'":
                        return "&#39;";
                    default:
                        return character;
                }
            });
        }

        function displayValue(value) {
            return escapeHtml(value == null ? "—" : value);
        }

        function renderDataRow(label, value) {
            return (
                "<dt>" + escapeHtml(label) + "</dt>" +
                "<dd>" + displayValue(value) + "</dd>"
            );
        }

        function renderModuleBadges(snapshot) {
            const modules = safeRead(snapshot, "modules");

            return Object.entries(MODULE_NAMES)
                .map(function ([key, name]) {
                    const item = safeRead(modules, key);

                    const loaded =
                        safeRead(item, "loaded") === true;

                    const version = stringOrNull(
                        safeRead(item, "version")
                    );

                    const stateClass = loaded
                        ? "lab-shadow-badge-loaded"
                        : "lab-shadow-badge-missing";

                    const label = loaded ? "LOADED" : "MISSING";

                    return (
                        '<span class="lab-shadow-badge ' +
                        stateClass +
                        '" data-module="' +
                        escapeHtml(key) +
                        '" title="' +
                        escapeHtml(name) +
                        '">' +
                        "<strong>" +
                        escapeHtml(name) +
                        "</strong> " +
                        escapeHtml(label) +
                        (
                            version !== null
                                ? " " + escapeHtml(version)
                                : ""
                        ) +
                        "</span>"
                    );
                })
                .join("");
        }

        function renderDrawerHtml(snapshot) {
            const data = snapshot || {};
            const context = safeRead(data, "domContext") || {};

            // Never render a caller-supplied policy as authoritative.
            const policy = SHADOW_POLICY;
            const baseline = WCC2026_BASELINE;

            const empiricalAvailable =
                safeRead(data, "empiricalReport") != null;

            const gateAvailable =
                safeRead(data, "gateReport") != null;

            return `
<details id="${DRAWER_ID}">
    <summary class="lab-shadow-summary">
        LAB Shadow Telemetry &amp; Calibration — C0
    </summary>
    <div class="lab-shadow-content">
        <div class="lab-shadow-warning">
            <strong>SHADOW ONLY · READ-ONLY</strong>
            <div>shadowOnly: ${escapeHtml(policy.shadowOnly)}</div>
            <div>productionGoPassed: ${escapeHtml(policy.productionGoPassed)}</div>
            <div>Verdict: ${escapeHtml(policy.verdict)}</div>
            <div>Raw CP / DCC / EndEval untouched.</div>
            <div>No engine activation, recalibration or production promotion.</div>
        </div>

        <section class="lab-shadow-section">
            <strong class="lab-shadow-heading">R6 modules</strong>
            <div class="lab-shadow-badges">
                ${renderModuleBadges(data)}
            </div>
            <div>Loaded = API present, not validated or approved.</div>
        </section>

        <section class="lab-shadow-section">
            <strong class="lab-shadow-heading">
                WCC 2026 — fixed reference baseline
            </strong>
            <dl class="lab-shadow-data">
                ${renderDataRow("Active baseline", baseline.activeBaseline)}
                ${renderDataRow("Holdout C0 Brier", baseline.holdoutC0Brier.toFixed(6))}
                ${renderDataRow("LOGO C0 Brier", baseline.logoC0Brier.toFixed(6))}
                ${renderDataRow("Status", baseline.status)}
                ${renderDataRow("Production GO", baseline.productionGoPassed)}
            </dl>
        </section>

        <section class="lab-shadow-section">
            <strong class="lab-shadow-heading">Observed DOM context</strong>
            <dl class="lab-shadow-data">
                ${renderDataRow("Board present", safeRead(context, "boardPresent") === true)}
                ${renderDataRow("Controls present", safeRead(context, "controlsPresent") === true)}
                ${renderDataRow("Position eval", safeRead(context, "positionEvalLabel"))}
                ${renderDataRow("Analysis source", safeRead(context, "analysisSource"))}
            </dl>
        </section>

        <section class="lab-shadow-section">
            <strong class="lab-shadow-heading">Imported shadow reports</strong>
            <dl class="lab-shadow-data">
                ${renderDataRow("Empirical arena", empiricalAvailable ? "AVAILABLE" : "NOT PROVIDED")}
                ${renderDataRow("Regression gate", gateAvailable ? "AVAILABLE" : "NOT PROVIDED")}
            </dl>
            <div>Imported reports are evidence, not activation authority.</div>
            <div>Copy JSON includes the detached report data.</div>
        </section>

        <div class="lab-shadow-timestamp">
            Version: ${displayValue(safeRead(data, "version"))}
            · Snapshot: ${displayValue(safeRead(data, "timestampIso"))}
        </div>

        <div class="lab-shadow-actions">
            <button type="button" data-action="refresh">Refresh</button>
            <button type="button" data-action="copy-json">Copy JSON</button>
        </div>

        <div class="lab-shadow-status"
             data-role="drawer-status"
             role="status"
             aria-live="polite"></div>
    </div>
</details>`.trim();
        }

        function queryWithin(element, selector) {
            try {
                return element &&
                    typeof element.querySelector === "function"
                    ? element.querySelector(selector)
                    : null;
            } catch {
                return null;
            }
        }

        function removeOwnedNode(node) {
            if (!node) {
                return;
            }

            try {
                if (
                    node.parentNode &&
                    typeof node.parentNode.removeChild === "function"
                ) {
                    node.parentNode.removeChild(node);
                } else if (typeof node.remove === "function") {
                    node.remove();
                }
            } catch {
                // A node may already have been detached externally.
            }
        }

        function setDrawerStatus(state, message) {
            if (!state.active) {
                return;
            }

            const status = queryWithin(
                state.host,
                '[data-role="drawer-status"]'
            );

            if (status) {
                status.textContent = message;
            }
        }

        function refreshState(state) {
            if (!state.active) {
                return null;
            }

            const previousDrawer = queryWithin(
                state.host,
                "#" + DRAWER_ID
            );

            const wasOpen = Boolean(
                previousDrawer &&
                previousDrawer.open === true
            );

            const nextSnapshot =
                collectShadowTelemetrySnapshot({
                    root: state.root,
                    document: state.document,
                    empiricalReport: state.empiricalReport,
                    gateReport: state.gateReport
                });

            // Only our dedicated host is rewritten.
            state.host.innerHTML = renderDrawerHtml(nextSnapshot);

            state.drawer = queryWithin(
                state.host,
                "#" + DRAWER_ID
            );

            if (state.drawer) {
                state.drawer.open = wasOpen;
            }

            state.snapshot = nextSnapshot;

            return state.snapshot;
        }

        async function copySnapshot(state) {
            if (!state.active || !state.snapshot) {
                return false;
            }

            const navigator = safeRead(state.root, "navigator");
            const clipboard = safeRead(navigator, "clipboard");
            const writeText = safeRead(clipboard, "writeText");

            if (typeof writeText !== "function") {
                setDrawerStatus(state, "Clipboard unavailable.");
                return false;
            }

            try {
                const json = JSON.stringify(
                    state.snapshot,
                    null,
                    2
                );

                // Invoked only by an explicit drawer-button click.
                // No clipboard fallback modifies the application DOM.
                await writeText.call(clipboard, json);

                setDrawerStatus(state, "Shadow JSON copied.");

                return true;
            } catch {
                setDrawerStatus(state, "Could not copy shadow JSON.");

                return false;
            }
        }

        function findActionTarget(target, host) {
            let node = target;

            while (node && node !== host) {
                if (typeof node.getAttribute === "function") {
                    const action = node.getAttribute("data-action");

                    if (
                        action === "refresh" ||
                        action === "copy-json"
                    ) {
                        return { node, action };
                    }
                }

                node = safeRead(node, "parentNode");
            }

            return null;
        }

        function handleClick(state, event) {
            if (!state.active || !event) {
                return;
            }

            const target = findActionTarget(
                event.target,
                state.host
            );

            if (!target) {
                return;
            }

            if (typeof event.preventDefault === "function") {
                event.preventDefault();
            }

            if (typeof event.stopPropagation === "function") {
                event.stopPropagation();
            }

            if (target.action === "refresh") {
                refreshState(state);
                setDrawerStatus(state, "Shadow snapshot refreshed.");

                // Refresh replaces our markup. Restore keyboard focus
                // only when the replacement button supports focus().
                const replacement = queryWithin(
                    state.host,
                    '[data-action="refresh"]'
                );

                if (
                    replacement &&
                    typeof replacement.focus === "function"
                ) {
                    try {
                        replacement.focus({ preventScroll: true });
                    } catch {
                        // Focus is optional; never affect the chess UI.
                    }
                }

                return;
            }

            if (target.action === "copy-json") {
                void copySnapshot(state);
            }
        }

        function unmountState(state) {
            if (!state.active) {
                return false;
            }

            state.active = false;

            if (
                state.host &&
                typeof state.host.removeEventListener === "function"
            ) {
                state.host.removeEventListener(
                    "click",
                    state.clickHandler
                );
            }

            removeOwnedNode(state.host);
            removeOwnedNode(state.style);

            if (
                mountedDocuments.get(state.document) === state
            ) {
                mountedDocuments.delete(state.document);
            }

            state.drawer = null;

            return true;
        }

        function createController(state) {
            return Object.freeze({
                mounted: true,

                get host() {
                    return state.host;
                },

                get drawer() {
                    return state.drawer;
                },

                refresh() {
                    return refreshState(state);
                },

                getSnapshot() {
                    return state.snapshot;
                },

                unmount() {
                    return unmountState(state);
                }
            });
        }

        function mount(options = {}) {
            options = options || {};

            const { root, document } = resolveEnvironment(options);

            if (!isObjectLike(document)) {
                return {
                    mounted: false,
                    reason: "no-document"
                };
            }

            if (isCurrentEnvironment(root, document)) {
                return {
                    mounted: false,
                    reason: "current-protected"
                };
            }

            if (typeof document.createElement !== "function") {
                return {
                    mounted: false,
                    reason: "unsupported-document"
                };
            }

            const container = options.container === undefined
                ? (
                    getById(document, "controls") ||
                    safeRead(document, "body")
                )
                : options.container;

            if (
                !container ||
                typeof container.appendChild !== "function"
            ) {
                return {
                    mounted: false,
                    reason: "no-container"
                };
            }

            if (isProtectedContainer(container)) {
                return {
                    mounted: false,
                    reason: "protected-container"
                };
            }

            const ownerDocument = safeRead(container, "ownerDocument");

            if (ownerDocument && ownerDocument !== document) {
                return {
                    mounted: false,
                    reason: "foreign-container"
                };
            }

            const existing = mountedDocuments.get(document);

            if (existing && existing.active) {
                if (
                    getById(document, HOST_ID) === existing.host &&
                    getById(document, STYLE_ID) === existing.style
                ) {
                    existing.root = root;

                    // Omitted reports survive remount. Explicit null
                    // clears a report. The host is not relocated.
                    if (Object.hasOwn(options, "empiricalReport")) {
                        existing.empiricalReport =
                            options.empiricalReport;
                    }

                    if (Object.hasOwn(options, "gateReport")) {
                        existing.gateReport = options.gateReport;
                    }

                    refreshState(existing);

                    return existing.controller;
                }

                // Recover from externally detached owned nodes only.
                unmountState(existing);
            }

            // Do not appropriate or overwrite foreign elements that
            // happen to use reserved drawer IDs.
            if (
                getById(document, HOST_ID) ||
                getById(document, DRAWER_ID) ||
                getById(document, STYLE_ID)
            ) {
                return {
                    mounted: false,
                    reason: "drawer-id-conflict"
                };
            }

            const styleParent =
                safeRead(document, "head") ||
                safeRead(document, "body") ||
                container;

            if (
                !styleParent ||
                typeof styleParent.appendChild !== "function" ||
                isProtectedContainer(styleParent)
            ) {
                return {
                    mounted: false,
                    reason: "no-style-container"
                };
            }

            const state = {
                root,
                document,
                host: null,
                drawer: null,
                style: null,
                snapshot: null,
                empiricalReport: options.empiricalReport || null,
                gateReport: options.gateReport || null,
                clickHandler: null,
                controller: null,
                active: true
            };

            try {
                const style = document.createElement("style");
                state.style = style;

                style.id = STYLE_ID;
                style.textContent = CSS;

                const host = document.createElement("div");
                state.host = host;

                host.id = HOST_ID;

                if (typeof host.setAttribute === "function") {
                    host.setAttribute("data-shadow-only", "true");
                    host.setAttribute(
                        "data-production-go-passed",
                        "false"
                    );
                }

                state.clickHandler = function (event) {
                    handleClick(state, event);
                };

                host.addEventListener(
                    "click",
                    state.clickHandler
                );

                refreshState(state);

                if (!state.drawer) {
                    throw new Error("drawer-render-failed");
                }

                styleParent.appendChild(style);
                container.appendChild(host);

                state.controller = createController(state);

                mountedDocuments.set(document, state);

                return state.controller;
            } catch {
                unmountState(state);

                return {
                    mounted: false,
                    reason: "mount-failed"
                };
            }
        }

        function autoInit(options = {}) {
            options = options || {};

            const { root, document } = resolveEnvironment(options);

            if (!isObjectLike(document)) {
                return {
                    mounted: false,
                    reason: "no-document"
                };
            }

            if (isCurrentEnvironment(root, document)) {
                return {
                    mounted: false,
                    reason: "current-protected"
                };
            }

            const autoContainer =
                options.container || safeRead(document, "body") || undefined;

            if (safeRead(document, "readyState") !== "loading") {
                return mount({ root, document, container: autoContainer });
            }

            if (pendingDocuments.has(document)) {
                return {
                    mounted: false,
                    reason: "waiting-dom"
                };
            }

            if (typeof document.addEventListener !== "function") {
                return {
                    mounted: false,
                    reason: "unsupported-document"
                };
            }

            const onReady = function () {
                if (!pendingDocuments.has(document)) {
                    return;
                }

                pendingDocuments.delete(document);

                if (
                    typeof document.removeEventListener === "function"
                ) {
                    document.removeEventListener(
                        "DOMContentLoaded",
                        onReady
                    );
                }

                mount({ root, document, container: autoContainer });
            };

            try {
                pendingDocuments.add(document);

                document.addEventListener(
                    "DOMContentLoaded",
                    onReady,
                    { once: true }
                );

                return {
                    mounted: false,
                    reason: "waiting-dom"
                };
            } catch {
                pendingDocuments.delete(document);

                return {
                    mounted: false,
                    reason: "auto-init-failed"
                };
            }
        }

        return Object.freeze({
            VERSION,
            SHADOW_POLICY,
            collectShadowTelemetrySnapshot,
            renderDrawerHtml,
            mount,
            autoInit
        });
    }
);
