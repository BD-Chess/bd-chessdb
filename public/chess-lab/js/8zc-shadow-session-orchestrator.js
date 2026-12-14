// FILE: public/chess-lab/js/8zc-shadow-session-orchestrator.js
(function (root, factory) {
  "use strict";

  const api = factory(root);

  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  } else {
    root.ChessShadowSessionOrchestrator = api;
  }
})(
  typeof globalThis !== "undefined"
    ? globalThis
    : typeof self !== "undefined"
      ? self
      : this,
  function (root) {
    "use strict";

    const VERSION = "1.0.0-orchestrator-r6";
    const SCHEMA = "chessbest-shadow-session-orchestrator/1";

    const SHADOW_POLICY = Object.freeze({
      shadowOnly: true,
      productionGoPassed: false,
      rawCpMutated: false,
      dccMutated: false,
      endEvalMutated: false,
      currentChannelMutated: false,
      lc0Held: true
    });

    const DEFAULT_MIN_POSITIONS = 2000;
    const DEFAULT_MIN_GAMES = 2;
    const DEFAULT_MAX_POSITIONS = 10000;
    const DEFAULT_MAX_GAMES = 500;
    const DEFAULT_EVAL_INTERVAL = 25;

    const INSUFFICIENT = "INSUFFICIENT_EMPIRICAL_EVIDENCE";

    const hasOwn = (object, key) =>
      Object.prototype.hasOwnProperty.call(object, key);

    function safeRead(target, key) {
      if (
        target === null ||
        (typeof target !== "object" && typeof target !== "function")
      ) {
        return undefined;
      }

      let current = target;
      let depth = 0;

      while (current !== null) {
        let descriptor;

        try {
          descriptor = Object.getOwnPropertyDescriptor(current, key);
        } catch (_) {
          throw new TypeError("UNSAFE_PROPERTY_DESCRIPTOR");
        }

        if (descriptor) {
          if (!hasOwn(descriptor, "value")) {
            throw new TypeError("ACCESSOR_PROPERTY_REJECTED");
          }

          return descriptor.value;
        }

        try {
          current = Object.getPrototypeOf(current);
        } catch (_) {
          throw new TypeError("UNSAFE_PROTOTYPE_CHAIN");
        }

        if (++depth > 256) {
          throw new TypeError("PROTOTYPE_CHAIN_LIMIT");
        }
      }

      return undefined;
    }

    function hasProperty(target, key) {
      if (
        target === null ||
        (typeof target !== "object" && typeof target !== "function")
      ) {
        return false;
      }

      let current = target;
      let depth = 0;

      while (current !== null) {
        let descriptor;

        try {
          descriptor = Object.getOwnPropertyDescriptor(current, key);
        } catch (_) {
          throw new TypeError("UNSAFE_PROPERTY_DESCRIPTOR");
        }

        if (descriptor) return true;

        try {
          current = Object.getPrototypeOf(current);
        } catch (_) {
          throw new TypeError("UNSAFE_PROTOTYPE_CHAIN");
        }

        if (++depth > 256) {
          throw new TypeError("PROTOTYPE_CHAIN_LIMIT");
        }
      }

      return false;
    }

    function assertNoOwnAccessors(value) {
      if (
        value === null ||
        (typeof value !== "object" && typeof value !== "function")
      ) {
        return;
      }

      let keys;

      try {
        keys = Reflect.ownKeys(value);
      } catch (_) {
        throw new TypeError("UNSAFE_OBJECT_KEYS");
      }

      for (const key of keys) {
        let descriptor;

        try {
          descriptor = Object.getOwnPropertyDescriptor(value, key);
        } catch (_) {
          throw new TypeError("UNSAFE_PROPERTY_DESCRIPTOR");
        }

        if (descriptor && !hasOwn(descriptor, "value")) {
          throw new TypeError("ACCESSOR_PROPERTY_REJECTED");
        }
      }
    }

    function cloneData(value, active) {
      if (value === null) return null;

      const type = typeof value;

      if (type === "string" || type === "boolean") return value;

      if (type === "number") {
        if (!Number.isFinite(value)) {
          throw new TypeError("NON_FINITE_NUMBER");
        }
        return value;
      }

      if (type !== "object") {
        throw new TypeError("NON_JSON_DATA");
      }

      active = active || new WeakSet();

      if (active.has(value)) {
        throw new TypeError("CYCLIC_DATA_REJECTED");
      }

      active.add(value);

      try {
        let array;

        try {
          array = Array.isArray(value);
        } catch (_) {
          throw new TypeError("UNSAFE_ARRAY_CHECK");
        }

        if (array) {
          const lengthDescriptor =
            Object.getOwnPropertyDescriptor(value, "length");

          if (
            !lengthDescriptor ||
            !hasOwn(lengthDescriptor, "value") ||
            !Number.isSafeInteger(lengthDescriptor.value) ||
            lengthDescriptor.value < 0
          ) {
            throw new TypeError("INVALID_ARRAY_LENGTH");
          }

          const length = lengthDescriptor.value;

          if (length > 1000000) {
            throw new TypeError("ARRAY_CAPACITY_EXCEEDED");
          }

          const keys = Reflect.ownKeys(value);

          for (const key of keys) {
            if (typeof key !== "string") {
              throw new TypeError("SYMBOL_PROPERTY_REJECTED");
            }

            const descriptor =
              Object.getOwnPropertyDescriptor(value, key);

            if (descriptor && !hasOwn(descriptor, "value")) {
              throw new TypeError("ACCESSOR_PROPERTY_REJECTED");
            }

            if (key !== "length") {
              const index = Number(key);

              if (
                !Number.isSafeInteger(index) ||
                index < 0 ||
                String(index) !== key ||
                index >= length
              ) {
                throw new TypeError("ARRAY_EXTRA_PROPERTY_REJECTED");
              }
            }
          }

          const result = new Array(length);

          for (let i = 0; i < length; i++) {
            const descriptor =
              Object.getOwnPropertyDescriptor(value, String(i));

            if (!descriptor) {
              throw new TypeError("SPARSE_ARRAY_REJECTED");
            }

            if (!hasOwn(descriptor, "value")) {
              throw new TypeError("ACCESSOR_PROPERTY_REJECTED");
            }

            result[i] =
              descriptor.value === undefined
                ? null
                : cloneData(descriptor.value, active);
          }

          return result;
        }

        const keys = Reflect.ownKeys(value);
        const result = {};

        for (const key of keys) {
          if (typeof key !== "string") {
            throw new TypeError("SYMBOL_PROPERTY_REJECTED");
          }

          const descriptor =
            Object.getOwnPropertyDescriptor(value, key);

          if (!descriptor) continue;

          if (!hasOwn(descriptor, "value")) {
            throw new TypeError("ACCESSOR_PROPERTY_REJECTED");
          }

          if (!descriptor.enumerable) continue;
          if (descriptor.value === undefined) continue;

          Object.defineProperty(result, key, {
            value: cloneData(descriptor.value, active),
            enumerable: true,
            configurable: true,
            writable: true
          });
        }

        return result;
      } finally {
        active.delete(value);
      }
    }

    function deepFreeze(value, visited) {
      if (
        value === null ||
        typeof value !== "object"
      ) {
        return value;
      }

      visited = visited || new WeakSet();

      if (visited.has(value)) return value;
      visited.add(value);

      for (const key of Reflect.ownKeys(value)) {
        const descriptor =
          Object.getOwnPropertyDescriptor(value, key);

        if (
          descriptor &&
          hasOwn(descriptor, "value") &&
          descriptor.value &&
          typeof descriptor.value === "object"
        ) {
          deepFreeze(descriptor.value, visited);
        }
      }

      return Object.freeze(value);
    }

    function utf8Bytes(input) {
      const bytes = [];

      for (let i = 0; i < input.length; i++) {
        let code = input.charCodeAt(i);

        if (code >= 0xd800 && code <= 0xdbff) {
          if (i + 1 < input.length) {
            const next = input.charCodeAt(i + 1);

            if (next >= 0xdc00 && next <= 0xdfff) {
              code =
                0x10000 +
                ((code - 0xd800) << 10) +
                (next - 0xdc00);
              i++;
            } else {
              code = 0xfffd;
            }
          } else {
            code = 0xfffd;
          }
        } else if (code >= 0xdc00 && code <= 0xdfff) {
          code = 0xfffd;
        }

        if (code <= 0x7f) {
          bytes.push(code);
        } else if (code <= 0x7ff) {
          bytes.push(
            0xc0 | (code >>> 6),
            0x80 | (code & 0x3f)
          );
        } else if (code <= 0xffff) {
          bytes.push(
            0xe0 | (code >>> 12),
            0x80 | ((code >>> 6) & 0x3f),
            0x80 | (code & 0x3f)
          );
        } else {
          bytes.push(
            0xf0 | (code >>> 18),
            0x80 | ((code >>> 12) & 0x3f),
            0x80 | ((code >>> 6) & 0x3f),
            0x80 | (code & 0x3f)
          );
        }
      }

      return bytes;
    }

    const SHA256_K = [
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
    ];

    function rotr(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }

    function sha256Hex(input) {
      if (typeof input !== "string") {
        throw new TypeError("SHA256_INPUT_MUST_BE_STRING");
      }

      const bytes = utf8Bytes(input);
      const bitLength = bytes.length * 8;

      const paddedLength =
        Math.ceil((bytes.length + 9) / 64) * 64;

      const data = new Array(paddedLength).fill(0);

      for (let i = 0; i < bytes.length; i++) {
        data[i] = bytes[i];
      }

      data[bytes.length] = 0x80;

      const high = Math.floor(bitLength / 0x100000000);
      const low = bitLength >>> 0;

      const end = paddedLength - 8;

      data[end] = high >>> 24;
      data[end + 1] = high >>> 16;
      data[end + 2] = high >>> 8;
      data[end + 3] = high;

      data[end + 4] = low >>> 24;
      data[end + 5] = low >>> 16;
      data[end + 6] = low >>> 8;
      data[end + 7] = low;

      let h0 = 0x6a09e667;
      let h1 = 0xbb67ae85;
      let h2 = 0x3c6ef372;
      let h3 = 0xa54ff53a;
      let h4 = 0x510e527f;
      let h5 = 0x9b05688c;
      let h6 = 0x1f83d9ab;
      let h7 = 0x5be0cd19;

      const w = new Array(64);

      for (let offset = 0; offset < paddedLength; offset += 64) {
        for (let i = 0; i < 16; i++) {
          const p = offset + i * 4;

          w[i] = (
            (data[p] << 24) |
            (data[p + 1] << 16) |
            (data[p + 2] << 8) |
            data[p + 3]
          ) >>> 0;
        }

        for (let i = 16; i < 64; i++) {
          const x = w[i - 15];
          const y = w[i - 2];

          const s0 =
            rotr(x, 7) ^
            rotr(x, 18) ^
            (x >>> 3);

          const s1 =
            rotr(y, 17) ^
            rotr(y, 19) ^
            (y >>> 10);

          w[i] = (
            w[i - 16] +
            s0 +
            w[i - 7] +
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

        for (let i = 0; i < 64; i++) {
          const S1 =
            rotr(e, 6) ^
            rotr(e, 11) ^
            rotr(e, 25);

          const ch = (e & f) ^ (~e & g);

          const temp1 = (
            h +
            S1 +
            ch +
            SHA256_K[i] +
            w[i]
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
        h0, h1, h2, h3, h4, h5, h6, h7
      ].map(value => value.toString(16).padStart(8, "0")).join("");
    }

    function canonicalize(value) {
      if (value === null) return "null";

      if (typeof value === "string") {
        return JSON.stringify(value);
      }

      if (typeof value === "boolean") {
        return value ? "true" : "false";
      }

      if (typeof value === "number") {
        if (!Number.isFinite(value)) {
          throw new TypeError("NON_FINITE_CANONICAL_NUMBER");
        }

        return JSON.stringify(value);
      }

      if (Array.isArray(value)) {
        return "[" + value.map(canonicalize).join(",") + "]";
      }

      if (typeof value === "object") {
        const keys = Object.keys(value).sort();

        return "{" + keys.map(key =>
          JSON.stringify(key) + ":" + canonicalize(value[key])
        ).join(",") + "}";
      }

      throw new TypeError("NON_CANONICAL_VALUE");
    }

    function canonicalStringify(value) {
      return canonicalize(cloneData(value));
    }

    function hashObject(value) {
      return sha256Hex(canonicalStringify(value));
    }

    function safeError(error) {
      if (typeof error === "string") return error;

      try {
        const message = safeRead(error, "message");
        if (typeof message === "string") return message;
      } catch (_) {
        return "MODULE_ERROR";
      }

      return "MODULE_ERROR";
    }

    function hasCallable(target, names) {
      for (const name of names) {
        const candidate = safeRead(target, name);

        if (typeof candidate === "function") {
          return { name, fn: candidate };
        }
      }

      return null;
    }

    function validateModule(moduleObject, methodNames) {
      if (moduleObject === null || moduleObject === undefined) {
        return null;
      }

      if (
        typeof moduleObject !== "object" &&
        typeof moduleObject !== "function"
      ) {
        throw new TypeError("INVALID_INJECTED_MODULE");
      }

      assertNoOwnAccessors(moduleObject);

      for (const name of methodNames) {
        safeRead(moduleObject, name);
      }

      return moduleObject;
    }

    function validatePolicyOverrides(options) {
      if (
        options === null ||
        options === undefined
      ) {
        return;
      }

      if (
        typeof options !== "object" ||
        Array.isArray(options)
      ) {
        throw new TypeError("INVALID_SHADOW_OPTIONS");
      }

      assertNoOwnAccessors(options);

      if (
        hasProperty(options, "productionGoPassed") &&
        safeRead(options, "productionGoPassed") !== false
      ) {
        throw new TypeError("PRODUCTION_GO_OVERRIDE_REJECTED");
      }

      if (
        hasProperty(options, "shadowOnly") &&
        safeRead(options, "shadowOnly") !== true
      ) {
        throw new TypeError("SHADOW_ONLY_OVERRIDE_REJECTED");
      }

      if (hasProperty(options, "shadowPolicy")) {
        const policy = safeRead(options, "shadowPolicy");

        if (
          policy === null ||
          typeof policy !== "object" ||
          Array.isArray(policy)
        ) {
          throw new TypeError("INVALID_SHADOW_POLICY");
        }

        assertNoOwnAccessors(policy);

        if (
          hasProperty(policy, "productionGoPassed") &&
          safeRead(policy, "productionGoPassed") !== false
        ) {
          throw new TypeError("PRODUCTION_GO_OVERRIDE_REJECTED");
        }

        if (
          hasProperty(policy, "shadowOnly") &&
          safeRead(policy, "shadowOnly") !== true
        ) {
          throw new TypeError("SHADOW_ONLY_OVERRIDE_REJECTED");
        }
      }
    }

    function getOption(options, key, fallback) {
      if (!hasProperty(options, key)) return fallback;

      const value = safeRead(options, key);
      return value === undefined ? fallback : value;
    }

    function normalizeInteger(value, name, minimum) {
      if (
        !Number.isSafeInteger(value) ||
        value < minimum
      ) {
        throw new TypeError("INVALID_" + name.toUpperCase());
      }

      return value;
    }

    function countSensorLeaves(value, visited) {
      if (value === null || value === undefined) return 0;

      if (typeof value !== "object") {
        return 1;
      }

      visited = visited || new WeakSet();

      if (visited.has(value)) return 0;
      visited.add(value);

      let count = 0;

      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== "string") continue;

        const descriptor =
          Object.getOwnPropertyDescriptor(value, key);

        if (
          descriptor &&
          hasOwn(descriptor, "value")
        ) {
          count += countSensorLeaves(descriptor.value, visited);
        }
      }

      visited.delete(value);
      return count;
    }

    function enforceShadowPolicy(value, visited) {
      if (value === null || typeof value !== "object") {
        return value;
      }

      visited = visited || new WeakSet();

      if (visited.has(value)) return value;
      visited.add(value);

      for (const key of Object.keys(value)) {
        if (key === "productionGoPassed") {
          value[key] = false;
        } else if (key === "shadowOnly") {
          value[key] = true;
        } else {
          enforceShadowPolicy(value[key], visited);
        }
      }

      return value;
    }

    function createSession(options) {
      if (options === undefined) options = {};

      if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options)
      ) {
        throw new TypeError("INVALID_SESSION_OPTIONS");
      }

      assertNoOwnAccessors(options);
      validatePolicyOverrides(options);

      const maxPositions = normalizeInteger(
        getOption(options, "maxPositions", DEFAULT_MAX_POSITIONS),
        "maxPositions",
        1
      );

      const maxGames = normalizeInteger(
        getOption(options, "maxGames", DEFAULT_MAX_GAMES),
        "maxGames",
        1
      );

      const minPositions = normalizeInteger(
        getOption(options, "minPositions", DEFAULT_MIN_POSITIONS),
        "minPositions",
        1
      );

      const minGames = normalizeInteger(
        getOption(options, "minGames", DEFAULT_MIN_GAMES),
        "minGames",
        1
      );

      const evalInterval = normalizeInteger(
        getOption(options, "evalInterval", DEFAULT_EVAL_INTERVAL),
        "evalInterval",
        1
      );

      const autoEvaluate = getOption(options, "autoEvaluate", true);

      if (typeof autoEvaluate !== "boolean") {
        throw new TypeError("INVALID_AUTO_EVALUATE");
      }

      const seed = getOption(options, "seed", 0);

      if (
        typeof seed !== "string" &&
        !(typeof seed === "number" && Number.isFinite(seed))
      ) {
        throw new TypeError("INVALID_SEED");
      }

      function resolveModule(optionName, globalName) {
        if (hasProperty(options, optionName)) {
          return safeRead(options, optionName) || null;
        }

        if (!globalName) return null;

        return safeRead(root, globalName) || null;
      }

      const collectorModule = validateModule(
        resolveModule(
          "collectorModule",
          "ChessShadowTelemetryCollector"
        ),
        ["createCollector"]
      );

      const evaluatorModule = validateModule(
        resolveModule(
          "evaluatorModule",
          "ChessShadowCalibrationEvaluator"
        ),
        ["evaluateHoldoutAndLogo"]
      );

      const fusionModule = validateModule(
        resolveModule(
          "fusionModule",
          "ChessMentorCalibrationFusion"
        ),
        ["fuse", "fuseEvaluation", "evaluate", "run", "combine"]
      );

      const gateModule = validateModule(
        resolveModule(
          "gateModule",
          "ChessRegressionGate"
        ),
        ["evaluate", "run", "check", "assess", "evaluateGate"]
      );

      const drawerModule = validateModule(
        resolveModule("drawerModule", null),
        ["render", "draw", "update", "show"]
      );

      const moduleHealth = {
        collector: {
          available: !!collectorModule,
          healthy: true,
          invoked: false,
          mode: collectorModule ? "initializing" : "builtin",
          error: null
        },
        evaluator: {
          available: !!evaluatorModule,
          healthy: true,
          invoked: false,
          mode: evaluatorModule ? "external" : "builtin-fallback",
          error: null
        },
        fusion: {
          available: !!fusionModule,
          healthy: true,
          invoked: false,
          mode: fusionModule ? "optional" : "absent",
          error: null
        },
        gate: {
          available: !!gateModule,
          healthy: true,
          invoked: false,
          mode: gateModule ? "optional" : "absent",
          error: null
        },
        drawer: {
          available: !!drawerModule,
          healthy: true,
          invoked: false,
          mode: drawerModule ? "read-only-available" : "absent",
          error: null
        }
      };

      let entries = [];
      let keys = new Set();
      let gameCounts = new Map();
      let gameOrder = [];

      let softCount = 0;
      let exactCount = 0;
      let noDccSensors = 0;
      let dccSensorPositions = 0;
      let dccSensorCount = 0;

      let acceptedCountSinceLastEval = 0;
      let evaluationCount = 0;
      let latestEvaluation = null;

      let externalCollector = null;
      let externalAddMethod = null;
      let externalExportMethod = null;
      let externalHealthy = false;

      const collectorCreateMethod = collectorModule
        ? hasCallable(collectorModule, ["createCollector"])
        : null;

      const evaluatorMethod = evaluatorModule
        ? hasCallable(evaluatorModule, ["evaluateHoldoutAndLogo"])
        : null;

      const fusionMethodNames = [
        "fuse",
        "fuseEvaluation",
        "evaluate",
        "run",
        "combine"
      ];

      const gateMethodNames = [
        "evaluate",
        "run",
        "check",
        "assess",
        "evaluateGate"
      ];

      function collectorConfiguration() {
        return {
          maxPositions,
          maxGames,
          minPositions,
          minGames,
          evalInterval,
          seed,
          shadowOnly: true,
          productionGoPassed: false,
          shadowPolicy: cloneData(SHADOW_POLICY)
        };
      }

      function instantiateExternalCollector() {
        if (!collectorCreateMethod) {
          moduleHealth.collector.mode = "builtin";
          return null;
        }

        moduleHealth.collector.invoked = true;

        try {
          const instance = collectorCreateMethod.fn.call(
            collectorModule,
            collectorConfiguration()
          );

          if (
            instance === null ||
            (typeof instance !== "object" &&
              typeof instance !== "function")
          ) {
            throw new TypeError("INVALID_COLLECTOR_INSTANCE");
          }

          assertNoOwnAccessors(instance);

          const addMethod = hasCallable(instance, [
            "addPosition",
            "observePosition",
            "collectPosition",
            "ingest",
            "collect",
            "add",
            "push"
          ]);

          const exportMethod = hasCallable(instance, [
            "exportDataset"
          ]);

          if (!addMethod) {
            moduleHealth.collector.healthy = false;
            moduleHealth.collector.error =
              "NO_SUPPORTED_ADD_METHOD";
            moduleHealth.collector.mode = "builtin-fallback";
            return null;
          }

          externalCollector = instance;
          externalAddMethod = addMethod;
          externalExportMethod = exportMethod;
          externalHealthy = true;

          moduleHealth.collector.healthy = true;
          moduleHealth.collector.mode = "external";
          moduleHealth.collector.error = null;

          return instance;
        } catch (error) {
          moduleHealth.collector.healthy = false;
          moduleHealth.collector.error = safeError(error);
          moduleHealth.collector.mode = "builtin-fallback";

          externalCollector = null;
          externalAddMethod = null;
          externalExportMethod = null;
          externalHealthy = false;

          return null;
        }
      }

      if (collectorModule && collectorCreateMethod) {
        instantiateExternalCollector();
      } else {
        moduleHealth.collector.mode = "builtin";
      }

      function removeEntry(entry) {
        keys.delete(entry.key);

        const previous = gameCounts.get(entry.gameId) || 0;

        if (previous <= 1) {
          gameCounts.delete(entry.gameId);

          const index = gameOrder.indexOf(entry.gameId);

          if (index >= 0) gameOrder.splice(index, 1);
        } else {
          gameCounts.set(entry.gameId, previous - 1);
        }

        if (entry.soft) softCount--;
        else exactCount--;

        if (entry.sensorCount > 0) {
          dccSensorPositions--;
          dccSensorCount -= entry.sensorCount;
        } else {
          noDccSensors--;
        }
      }

      function removeOldestGame() {
        const oldestGame = gameOrder.shift();

        if (oldestGame === undefined) return;

        const retained = [];

        for (const entry of entries) {
          if (entry.gameId === oldestGame) {
            keys.delete(entry.key);

            if (entry.soft) softCount--;
            else exactCount--;

            if (entry.sensorCount > 0) {
              dccSensorPositions--;
              dccSensorCount -= entry.sensorCount;
            } else {
              noDccSensors--;
            }
          } else {
            retained.push(entry);
          }
        }

        entries = retained;
        gameCounts.delete(oldestGame);
      }

      function storeRecord(record, gameId, ply, exact, sensorCount) {
        const key = gameId + "::" + String(ply);

        if (keys.has(key)) return false;

        if (
          !gameCounts.has(gameId) &&
          gameCounts.size >= maxGames
        ) {
          removeOldestGame();
        }

        const entry = {
          record,
          key,
          gameId,
          ply,
          soft: !exact,
          sensorCount
        };

        entries.push(entry);
        keys.add(key);

        gameCounts.set(
          gameId,
          (gameCounts.get(gameId) || 0) + 1
        );

        if (!gameCounts.has(gameId)) {
          gameOrder.push(gameId);
        }

        // New games are appended after any capacity eviction.
        if (
          gameOrder.length === 0 ||
          gameOrder[gameOrder.length - 1] !== gameId
        ) {
          if (gameOrder.indexOf(gameId) < 0) {
            gameOrder.push(gameId);
          }
        }

        if (exact) exactCount++;
        else softCount++;

        if (sensorCount > 0) {
          dccSensorPositions++;
          dccSensorCount += sensorCount;
        } else {
          noDccSensors++;
        }

        while (entries.length > maxPositions) {
          const oldest = entries.shift();
          removeEntry(oldest);
        }

        return true;
      }

      function collectorStats() {
        return {
          totalPositions: entries.length,
          softCount,
          exactCount,
          gameCount: gameCounts.size,
          noDccSensors,
          dccSensorPositions,
          dccSensorCount,
          maxPositions,
          maxGames,
          evaluationCount,
          seed
        };
      }

      function builtinDataset() {
        const records = entries.map(entry =>
          cloneData(entry.record)
        );

        return {
          schema: "chessbest-shadow-empirical-dataset/1",
          records,
          positions: records.map(record => cloneData(record)),
          stats: collectorStats(),
          shadowPolicy: cloneData(SHADOW_POLICY),
          shadowOnly: true,
          productionGoPassed: false
        };
      }

      function getDataset() {
        if (externalCollector && externalHealthy) {
          try {
            if (externalExportMethod) {
              const exported = externalExportMethod.fn.call(
                externalCollector
              );

              if (
                exported &&
                typeof safeRead(exported, "then") === "function"
              ) {
                throw new TypeError("ASYNC_COLLECTOR_UNSUPPORTED");
              }

              if (
                exported &&
                typeof exported === "object"
              ) {
                const detached = cloneData(exported);

                enforceShadowPolicy(detached);

                if (
                  detached &&
                  !Array.isArray(detached)
                ) {
                  detached.shadowOnly = true;
                  detached.productionGoPassed = false;

                  if (!detached.shadowPolicy) {
                    detached.shadowPolicy = cloneData(SHADOW_POLICY);
                  }

                  return detached;
                }
              }
            } else {
              let externalRecords = safeRead(
                externalCollector,
                "records"
              );

              if (externalRecords === undefined) {
                externalRecords = safeRead(
                  externalCollector,
                  "positions"
                );
              }

              if (Array.isArray(externalRecords)) {
                const records = cloneData(externalRecords);

                return {
                  schema: "chessbest-shadow-empirical-dataset/1",
                  records,
                  positions: cloneData(records),
                  stats: collectorStats(),
                  shadowPolicy: cloneData(SHADOW_POLICY),
                  shadowOnly: true,
                  productionGoPassed: false
                };
              }
            }
          } catch (error) {
            externalHealthy = false;
            moduleHealth.collector.healthy = false;
            moduleHealth.collector.error = safeError(error);
            moduleHealth.collector.mode = "builtin-fallback";
          }
        }

        return builtinDataset();
      }

      function calculateReadiness() {
        const positionProgress = Math.min(
          1,
          softCount / minPositions
        );

        const gameProgress = Math.min(
          1,
          gameCounts.size / minGames
        );

        const progressPct =
          Math.round(
            Math.min(positionProgress, gameProgress) * 10000
          ) / 100;

        return {
          softCount,
          minPositions,
          gameCount: gameCounts.size,
          minGames,
          noDccSensors,
          empiricalReady:
            softCount >= minPositions &&
            gameCounts.size >= minGames,
          progressPct
        };
      }

      function readSummaryValue(object, key) {
        try {
          return safeRead(object, key);
        } catch (_) {
          return undefined;
        }
      }

      function invokeOptionalModule(
        moduleObject,
        health,
        methodNames,
        evaluation,
        dataset,
        outputKey
      ) {
        if (!moduleObject) return;

        try {
          const method = hasCallable(moduleObject, methodNames);

          if (!method) {
            health.mode = "available-no-compatible-method";
            return;
          }

          health.invoked = true;

          const result = method.fn.call(
            moduleObject,
            cloneData(evaluation),
            cloneData(dataset)
          );

          if (
            result &&
            typeof safeRead(result, "then") === "function"
          ) {
            throw new TypeError("ASYNC_OPTIONAL_MODULE_UNSUPPORTED");
          }

          if (result !== undefined && result !== null) {
            evaluation[outputKey] = cloneData(result);
          }

          health.healthy = true;
          health.error = null;
        } catch (error) {
          health.healthy = false;
          health.error = safeError(error);
          health.mode = "isolated-failure";
        }
      }

      function evaluateNow(evalOptions) {
        if (evalOptions === undefined) evalOptions = {};

        validatePolicyOverrides(evalOptions);

        const safeEvalOptions = cloneData(evalOptions);

        safeEvalOptions.shadowOnly = true;
        safeEvalOptions.productionGoPassed = false;
        safeEvalOptions.shadowPolicy = cloneData(SHADOW_POLICY);

        const readiness = calculateReadiness();
        const dataset = getDataset();

        let evaluation = null;

        if (evaluatorMethod) {
          moduleHealth.evaluator.invoked = true;

          try {
            const rawResult = evaluatorMethod.fn.call(
              evaluatorModule,
              cloneData(dataset),
              cloneData(safeEvalOptions)
            );

            if (
              rawResult &&
              typeof safeRead(rawResult, "then") === "function"
            ) {
              throw new TypeError("ASYNC_EVALUATOR_UNSUPPORTED");
            }

            if (
              rawResult !== null &&
              typeof rawResult === "object" &&
              !Array.isArray(rawResult)
            ) {
              evaluation = cloneData(rawResult);
            } else if (rawResult !== undefined) {
              evaluation = {
                result: cloneData(rawResult)
              };
            }

            moduleHealth.evaluator.healthy = true;
            moduleHealth.evaluator.error = null;
          } catch (error) {
            moduleHealth.evaluator.healthy = false;
            moduleHealth.evaluator.error = safeError(error);
            evaluation = null;
          }
        }

        if (!evaluation) {
          evaluation = {
            schema: SCHEMA,
            version: VERSION,
            verdict: readiness.empiricalReady
              ? "SHADOW_EVALUATION_ONLY"
              : INSUFFICIENT,
            empiricalReady: readiness.empiricalReady,
            softCount,
            gameCount: gameCounts.size,
            noDccSensors,
            fallback: true
          };
        }

        const summary = readSummaryValue(evaluation, "summary");

        let verdict =
          readSummaryValue(evaluation, "verdict");

        if (
          typeof verdict !== "string" &&
          summary &&
          typeof summary === "object"
        ) {
          verdict = readSummaryValue(summary, "verdict");
        }

        if (!readiness.empiricalReady) {
          verdict = INSUFFICIENT;
        } else if (typeof verdict !== "string" || !verdict) {
          verdict = "SHADOW_EVALUATION_ONLY";
        }

        evaluation.schema = SCHEMA;
        evaluation.version = VERSION;
        evaluation.verdict = verdict;
        evaluation.empiricalReady = readiness.empiricalReady;
        evaluation.readiness = cloneData(readiness);
        evaluation.softCount = softCount;
        evaluation.gameCount = gameCounts.size;
        evaluation.noDccSensors = noDccSensors;
        evaluation.datasetSha256 = hashObject(dataset);

        invokeOptionalModule(
          fusionModule,
          moduleHealth.fusion,
          fusionMethodNames,
          evaluation,
          dataset,
          "fusion"
        );

        invokeOptionalModule(
          gateModule,
          moduleHealth.gate,
          gateMethodNames,
          evaluation,
          dataset,
          "gate"
        );

        enforceShadowPolicy(evaluation);

        evaluation.productionGoPassed = false;
        evaluation.shadowOnly = true;
        evaluation.shadowPolicy = cloneData(SHADOW_POLICY);

        evaluationCount++;
        acceptedCountSinceLastEval = 0;

        latestEvaluation = deepFreeze(evaluation);

        return latestEvaluation;
      }

      function observePosition(record) {
        try {
          if (
            record === null ||
            typeof record !== "object" ||
            Array.isArray(record)
          ) {
            return positionResult(false, "INVALID_RECORD");
          }

          const detached = cloneData(record);

          let rawGameId = safeRead(record, "gameId");

          if (rawGameId === undefined) {
            rawGameId = safeRead(record, "game_id");
          }

          if (rawGameId === undefined) {
            rawGameId = safeRead(record, "gameNumber");
          }

          if (
            typeof rawGameId !== "string" &&
            typeof rawGameId !== "number"
          ) {
            return positionResult(false, "INVALID_GAME_ID");
          }

          if (
            typeof rawGameId === "number" &&
            !Number.isFinite(rawGameId)
          ) {
            return positionResult(false, "INVALID_GAME_ID");
          }

          const gameId = String(rawGameId).trim();

          if (!gameId) {
            return positionResult(false, "INVALID_GAME_ID");
          }

          const rawPly = safeRead(record, "ply");

          if (
            !Number.isSafeInteger(rawPly) ||
            rawPly < 0
          ) {
            return positionResult(false, "INVALID_PLY");
          }

          const cp = safeRead(record, "cp");
          const isExact = safeRead(record, "isExact");
          const mate = safeRead(record, "mate");
          const tb = safeRead(record, "tb");

          const exact =
            (typeof cp === "number" &&
              Number.isFinite(cp) &&
              Math.abs(cp) >= 10000) ||
            isExact === true ||
            (
              mate !== undefined &&
              mate !== null &&
              mate !== false &&
              mate !== ""
            ) ||
            (
              tb !== undefined &&
              tb !== null &&
              tb !== false &&
              tb !== ""
            );

          if (detached.gameId !== gameId) {
            Object.defineProperty(detached, "gameId", {
              value: gameId,
              enumerable: true,
              configurable: true,
              writable: true
            });
          }

          if (detached.ply !== rawPly) {
            Object.defineProperty(detached, "ply", {
              value: rawPly,
              enumerable: true,
              configurable: true,
              writable: true
            });
          }

          let dcc = safeRead(record, "dcc");

          if (dcc === undefined) {
            dcc = safeRead(record, "dccSensors");
          }

          if (dcc === undefined) {
            dcc = safeRead(record, "sensors");
          }

          if (
            dcc !== undefined &&
            detached.dcc === undefined
          ) {
            Object.defineProperty(detached, "dcc", {
              value: cloneData(dcc),
              enumerable: true,
              configurable: true,
              writable: true
            });
          }

          const sensorSource =
            detached.dcc !== undefined
              ? detached.dcc
              : dcc;

          const sensorCount = countSensorLeaves(sensorSource);

          const accepted = storeRecord(
            detached,
            gameId,
            rawPly,
            exact,
            sensorCount
          );

          if (!accepted) {
            return positionResult(
              false,
              "DUPLICATE_GAME_PLY"
            );
          }

          if (externalCollector && externalHealthy) {
            try {
              const externalRecord = cloneData(detached);

              const result = externalAddMethod.fn.call(
                externalCollector,
                externalRecord
              );

              if (
                result === false ||
                (
                  result &&
                  typeof result === "object" &&
                  safeRead(result, "accepted") === false
                )
              ) {
                throw new Error("EXTERNAL_COLLECTOR_REJECTED");
              }
            } catch (error) {
              externalHealthy = false;
              moduleHealth.collector.healthy = false;
              moduleHealth.collector.error = safeError(error);
              moduleHealth.collector.mode = "builtin-fallback";
            }
          }

          acceptedCountSinceLastEval++;

          return positionResult(true, null);
        } catch (error) {
          const message = safeError(error);

          return positionResult(
            false,
            message.indexOf("ACCESSOR") >= 0
              ? "ACCESSOR_REJECTED"
              : "INVALID_RECORD"
          );
        }
      }

      function positionResult(accepted, reason) {
        return deepFreeze({
          accepted,
          reason,
          softCount,
          gameCount: gameCounts.size,
          noDccSensors
        });
      }

      function observeBatch(records) {
        let isArray = false;

        try {
          isArray = Array.isArray(records);
        } catch (_) {
          throw new TypeError("INVALID_BATCH_ARRAY");
        }

        if (!isArray) {
          throw new TypeError("BATCH_MUST_BE_ARRAY");
        }

        const length = safeRead(records, "length");

        if (
          !Number.isSafeInteger(length) ||
          length < 0
        ) {
          throw new TypeError("INVALID_BATCH_LENGTH");
        }

        let accepted = 0;
        let rejected = 0;

        for (let i = 0; i < length; i++) {
          let descriptor;

          try {
            descriptor = Object.getOwnPropertyDescriptor(
              records,
              String(i)
            );
          } catch (_) {
            rejected++;
            continue;
          }

          if (!descriptor) {
            rejected++;
            continue;
          }

          if (!hasOwn(descriptor, "value")) {
            rejected++;
            continue;
          }

          const result = observePosition(descriptor.value);

          if (result.accepted) accepted++;
          else rejected++;
        }

        let evaluated = false;

        if (
          autoEvaluate &&
          acceptedCountSinceLastEval >= evalInterval
        ) {
          evaluateNow();
          evaluated = true;
        }

        return deepFreeze({
          total: length,
          accepted,
          rejected,
          evaluated,
          snapshot: latestEvaluation
        });
      }

      function latestEvaluationSummary() {
        if (!latestEvaluation) return null;

        const summary =
          readSummaryValue(latestEvaluation, "summary");

        let bestCandidateId =
          readSummaryValue(latestEvaluation, "bestCandidateId");

        let reportSha256 =
          readSummaryValue(latestEvaluation, "reportSha256");

        if (
          summary &&
          typeof summary === "object"
        ) {
          if (bestCandidateId === undefined) {
            bestCandidateId =
              readSummaryValue(summary, "bestCandidateId");
          }

          if (reportSha256 === undefined) {
            reportSha256 =
              readSummaryValue(summary, "reportSha256");
          }
        }

        return {
          verdict:
            readSummaryValue(latestEvaluation, "verdict") ||
            "SHADOW_EVALUATION_ONLY",
          empiricalReady: calculateReadiness().empiricalReady,
          bestCandidateId:
            bestCandidateId === undefined
              ? null
              : bestCandidateId,
          reportSha256:
            reportSha256 === undefined
              ? null
              : reportSha256,
          productionGoPassed: false
        };
      }

      function getStatusSnapshot() {
        const body = {
          schema: SCHEMA,
          version: VERSION,
          shadowPolicy: cloneData(SHADOW_POLICY),
          readiness: calculateReadiness(),
          collectorStats: collectorStats(),
          latestEvaluationSummary: latestEvaluationSummary(),
          moduleHealth: cloneData(moduleHealth)
        };

        body.snapshotSha256 = hashObject(body);

        return deepFreeze(body);
      }

      function exportBundle() {
        const body = {
          schema: SCHEMA,
          version: VERSION,
          shadowPolicy: cloneData(SHADOW_POLICY),
          dataset: getDataset(),
          evaluation: latestEvaluation
            ? cloneData(latestEvaluation)
            : null,
          statusSnapshot: cloneData(getStatusSnapshot())
        };

        body.bundleSha256 = hashObject(body);

        return deepFreeze(body);
      }

      function resetExternalCollector() {
        if (!externalCollector) return;

        try {
          const resetMethod = hasCallable(
            externalCollector,
            ["reset", "clear"]
          );

          if (resetMethod) {
            resetMethod.fn.call(externalCollector);
            externalHealthy = true;
            moduleHealth.collector.healthy = true;
            moduleHealth.collector.error = null;
            moduleHealth.collector.mode = "external";
            return;
          }

          if (collectorCreateMethod) {
            instantiateExternalCollector();
          } else {
            externalHealthy = false;
          }
        } catch (error) {
          externalHealthy = false;
          moduleHealth.collector.healthy = false;
          moduleHealth.collector.error = safeError(error);
          moduleHealth.collector.mode = "builtin-fallback";
        }
      }

      function reset() {
        entries = [];
        keys = new Set();
        gameCounts = new Map();
        gameOrder = [];

        softCount = 0;
        exactCount = 0;
        noDccSensors = 0;
        dccSensorPositions = 0;
        dccSensorCount = 0;

        acceptedCountSinceLastEval = 0;
        evaluationCount = 0;
        latestEvaluation = null;

        resetExternalCollector();

        return getStatusSnapshot();
      }

      return Object.freeze({
        version: VERSION,
        schema: SCHEMA,
        shadowPolicy: SHADOW_POLICY,

        observePosition,
        observeBatch,
        evaluateNow,
        getStatusSnapshot,
        exportBundle,
        reset
      });
    }

    return Object.freeze({
      VERSION,
      SCHEMA,
      SHADOW_POLICY,

      DEFAULT_MIN_POSITIONS,
      DEFAULT_MIN_GAMES,
      DEFAULT_MAX_POSITIONS,
      DEFAULT_MAX_GAMES,
      DEFAULT_EVAL_INTERVAL,

      safeRead,
      cloneData,
      canonicalStringify,
      sha256Hex,

      createSession
    });
  }
);
