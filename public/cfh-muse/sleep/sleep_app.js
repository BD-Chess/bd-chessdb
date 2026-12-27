/* CFH-Muse Sleep · Minimalist True-Black OLED Overnight Recorder for Muse S Athena
 * 100% Clean-Room OpenMuse BLE protocol (p21 default ~8-10h, p1035, p1041, NO L1).
 * 0 Hz graphics, 0 DSP, 0 external CDNs, binary chunked IndexedDB WAL (<15 MB RAM over 10h).
 */
(function () {
  'use strict';

  const MUSE_SERVICE_SHORT = 0xfe8d;
  const MUSE_SERVICE_FULL  = '0000fe8d-0000-1000-8000-00805f9b34fb';
  const CONTROL_UUID       = '273e0001-4c4d-454d-96be-f03bac821358';
  const DATA1_UUID         = '273e0013-4c4d-454d-96be-f03bac821358';
  const DATA2_UUID         = '273e0014-4c4d-454d-96be-f03bac821358';

  const CHAR_MAP = [CONTROL_UUID, DATA1_UUID, DATA2_UUID];
  const DB_NAME = 'cfh_muse_sleep_v1';
  const DB_VER  = 1;

  const FLUSH_INTERVAL_MS = 20000;
  const FLUSH_MAX_PACKETS = 1024;
  const KEEPALIVE_INTERVAL_MS = 30000;
  const WATCHDOG_SILENCE_MS = 20000;
  const AUTO_BLACKOUT_MS = 15000;
  const PIXEL_SHIFTS = [[0, 0], [3, 2], [-3, 2], [0, -2]];

  const $ = (id) => document.getElementById(id);

const state = {
    db: null,
    recording: false,
    oledMode: false,
    userStopped: false,
    demoMode: false,
    device: null,
    server: null,
    ctrlChar: null,
    preset: 'p21',
    basePreset: 'p21',
    autoTarget: '',
    autoN1: true,
    autoHourly: true,
    postureProfile: 'auto',
    dspTimer: null,
    dsp: null,
    posture: 'UNKNOWN',
    contactState: ['ok', 'ok', 'ok', 'ok'],
    rejectFlags: 0,
    remStreakSec: 0,
    batGuardLocked: false,
    autoFaultLocked: false,
    lastSwitchDownMs: 0,
    sessionId: null,
    startMs: 0,
    lastPktMs: 0,
    activeStreamMs: 0,
    reconnecting: false,
    packets: 0,
    lostSeq8: 0,
    lostPkt16: 0,
    clockWraps: 0,
    reconnects: 0,
    chunksWritten: 0,
    rawBytesWritten: 0,
    lastBatPct: null,
    batCurve: [],
    lastBatCurveMs: 0,
    markers: [],
    lastSeqByChar: [null, null, null],
    lastPkt16ByChar: [null, null, null],
    lastTickU32: null,
    ctrlBuf: '',
    pendingPkts: [],
    pendingBytes: 0,
    flushing: false,
    lastFlushMs: 0,
    flushTimer: null,
    uiTimer: null,
    oledTimer: null,
    autoBlackoutTimer: null,
    keepAliveTimer: null,
    watchdogTimer: null,
    pixelShiftIdx: 0,
    reconnectTimer: null,
    reconnectAttempt: 0,
    wakeWanted: false,
    wakeMode: 'off',
    wakeLock: null,
    wakeVideo: null,
    wakeVideoTimer: null,
    silentAudio: null,
    contactOk: [null, null, null, null],
    lastContactEvalMs: 0,
    holdTimer: null,
    holdTickTimer: null,
    holdActive: false
  };

  const DSP_MIRROR_KEYS = [
    'posture',
    'contactState',
    'rejectFlags',
    'remStreakSec',
    'batGuardLocked',
    'autoFaultLocked',
    'lastSwitchDownMs'
  ];

  function bindDspMirrors() {
    if (!state.dsp) return;
    for (const k of DSP_MIRROR_KEYS) {
      Object.defineProperty(state, k, {
        enumerable: true,
        configurable: true,
        get() {
          return state.dsp ? state.dsp.getState()[k] : undefined;
        },
        set(v) {
          if (state.dsp) state.dsp.getState()[k] = v;
        }
      });
    }
  }

  function syncDspState() {
    if (!state.dsp) return;
    const ds = state.dsp.getState();
    if (!ds) return;
    if (ds.eegReady && Array.isArray(ds.contactState)) {
      for (let i = 0; i < 4; i++) {
        const cs = ds.contactState[i];
        state.contactOk[i] = cs === 'ok' ? true : (cs === 'bad' ? false : null);
      }
    }
  }

  // -------------------------------------------------------------------------
  // IndexedDB Binary Chunked WAL (Zero-OOM overnight storage)
  // -------------------------------------------------------------------------
  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('sessions')) {
          db.createObjectStore('sessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('chunks')) {
          const st = db.createObjectStore('chunks', { keyPath: ['sessionId', 'chunkIdx'] });
          st.createIndex('bySession', 'sessionId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
    });
  }

  function idbPut(storeName, value) {
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write error'));
    });
  }

  function idbGetAllSessions() {
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction('sessions', 'readonly');
      const req = tx.objectStore('sessions').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGetSession(id) {
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction('sessions', 'readonly');
      const req = tx.objectStore('sessions').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGetChunks(sessionId) {
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction('chunks', 'readonly');
      const idx = tx.objectStore('chunks').index('bySession');
      const req = idx.getAll(IDBKeyRange.only(sessionId));
      req.onsuccess = () => {
        const list = req.result || [];
        list.sort((a, b) => a.chunkIdx - b.chunkIdx);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function idbDeleteSession(sessionId) {
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction(['sessions', 'chunks'], 'readwrite');
      tx.objectStore('sessions').delete(sessionId);
      const idx = tx.objectStore('chunks').index('bySession');
      const curReq = idx.openKeyCursor(IDBKeyRange.only(sessionId));
      curReq.onsuccess = () => {
        const cur = curReq.result;
        if (cur) {
          tx.objectStore('chunks').delete(cur.primaryKey);
          cur.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

function buildSessionMeta(status) {
    return {
      id: state.sessionId,
      preset: state.preset,
      basePreset: state.basePreset || state.preset || 'p21',
      demo: state.demoMode,
      startIso: new Date(state.startMs).toISOString(),
      endIso: status === 'SEALED' ? new Date().toISOString() : null,
      updatedIso: new Date().toISOString(),
      status: status || (state.recording ? 'RECORDING' : 'SEALED'),
      packets: state.packets,
      lostSeq8: state.lostSeq8,
      lostPkt16: state.lostPkt16,
      clockWraps: state.clockWraps,
      reconnects: state.reconnects,
      chunksCount: state.chunksWritten,
      rawBytes: state.rawBytesWritten,
      lastBatPct: state.lastBatPct,
      batCurve: state.batCurve.slice(-600),
      markers: state.markers.slice()
    };
  }

  async function flushPendingToIdb(finalSeal) {
    if (!state.db || !state.sessionId) return;
    if (state.flushing) {
      if (finalSeal) {
        await sleepMs(120);
        return flushPendingToIdb(true);
      }
      return;
    }
    state.flushing = true;
    try {
      const batch = state.pendingPkts;
      const totalBytes = state.pendingBytes;
      state.pendingPkts = [];
      state.pendingBytes = 0;

      if (batch.length > 0) {
        const buf = new ArrayBuffer(totalBytes);
        const dv = new DataView(buf);
        const u8 = new Uint8Array(buf);
        let off = 0;
        for (let i = 0; i < batch.length; i++) {
          const p = batch[i];
          dv.setFloat64(off, p.ts, true);
          u8[off + 8] = p.ch;
          u8[off + 9] = 0;
          dv.setUint16(off + 10, p.data.length, true);
          u8.set(p.data, off + 12);
          off += 12 + p.data.length;
        }
        state.chunksWritten += 1;
        state.rawBytesWritten += buf.byteLength;
        await idbPut('chunks', {
          sessionId: state.sessionId,
          chunkIdx: state.chunksWritten,
          tsIso: new Date().toISOString(),
          packetCount: batch.length,
          bytes: buf
        });
        state.lastFlushMs = Date.now();
      }
      await idbPut('sessions', buildSessionMeta(finalSeal ? 'SEALED' : 'RECORDING'));
    } catch (err) {
      logStatus('Opozorilo WAL zapisa: ' + (err && err.message ? err.message : err));
    } finally {
      state.flushing = false;
    }
  }

  // -------------------------------------------------------------------------
  // Triple Anti-Sleep Shield (ported from /8zTSP/app.js + iOS gesture-sync):
  // 1) Screen Wake Lock API + visibilitychange re-acquire
  // 2) 16x16 canvas.captureStream(1) -> hidden muted playsinline <video>
  // 3) Silent PCM WAV <audio loop> backup
  // IMPORTANT: primeKeepAwakeSync() MUST run synchronously inside a user tap!
  // -------------------------------------------------------------------------
  function stopWakeVideoFallback() {
    if (state.wakeVideoTimer) { clearInterval(state.wakeVideoTimer); state.wakeVideoTimer = null; }
    if (state.wakeVideo) {
      try {
        state.wakeVideo.pause();
        if (state.wakeVideo.srcObject && state.wakeVideo.srcObject.getTracks) {
          state.wakeVideo.srcObject.getTracks().forEach((t) => t.stop());
        }
        state.wakeVideo.srcObject = null;
        state.wakeVideo.remove();
      } catch (_) {}
      state.wakeVideo = null;
    }
  }

  function startWakeVideoFallback() {
    if (!state.wakeWanted || state.wakeVideo) return Boolean(state.wakeVideo);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function') return false;
      let tick = 0;
      const paint = () => {
        ctx.fillStyle = (tick++ & 1) ? '#010101' : '#000000';
        ctx.fillRect(0, 0, 16, 16);
      };
      paint();
      const stream = canvas.captureStream(1);
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.loop = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0.01;pointer-events:none;bottom:0;right:0;z-index:-1';
      v.srcObject = stream;
      document.body.appendChild(v);
      state.wakeVideo = v;
      state.wakeVideoTimer = setInterval(paint, 4000);
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => { stopWakeVideoFallback(); });
      }
      if (state.wakeMode !== 'screen') {
        state.wakeMode = 'video-8zTSP';
        updateWakeLabel('video-8zTSP');
      }
      return true;
    } catch (_) {
      stopWakeVideoFallback();
      return false;
    }
  }

  function primeKeepAwakeSync() {
    state.wakeWanted = true;
    // Start BOTH canvas-video (8zTSP) and silent-audio synchronously within the tap gesture!
    const vidOk = startWakeVideoFallback();
    startSilentAudioLoop();
    if (!vidOk && state.wakeMode === 'off') {
      state.wakeMode = 'audio';
      updateWakeLabel('audio');
    }
    acquireScreenWakeLock();
  }

  async function acquireScreenWakeLock() {
    if (!state.wakeWanted) return;
    if (state.wakeLock && !state.wakeLock.released) {
      state.wakeMode = 'screen';
      updateWakeLabel('screen+vid');
      return;
    }
    if ('wakeLock' in navigator && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
      try {
        const s = await navigator.wakeLock.request('screen');
        if (!state.wakeWanted) { s.release().catch(() => {}); return; }
        state.wakeLock = s;
        state.wakeMode = 'screen';
        updateWakeLabel(state.wakeVideo ? 'screen+vid' : 'screen');
        s.addEventListener('release', () => {
          if (state.wakeLock === s) state.wakeLock = null;
          if (state.wakeWanted && state.recording && document.visibilityState === 'visible') {
            acquireScreenWakeLock();
          } else if (state.wakeWanted && state.wakeVideo) {
            updateWakeLabel('video-8zTSP');
          }
        });
        return;
      } catch (_) {}
    }
    if (state.wakeWanted && !state.wakeVideo) {
      const ok = startWakeVideoFallback();
      updateWakeLabel(ok ? 'video-8zTSP' : (state.silentAudio ? 'audio' : 'Ročni'));
    }
  }

  function releaseKeepAwake() {
    state.wakeWanted = false;
    const s = state.wakeLock;
    state.wakeLock = null;
    if (s) s.release().catch(() => {});
    stopWakeVideoFallback();
    if (state.silentAudio) {
      try { state.silentAudio.pause(); } catch (_) {}
      state.silentAudio = null;
    }
    state.wakeMode = 'off';
    updateWakeLabel('—');
  }

  function startSilentAudioLoop() {
    if (state.silentAudio) return;
    try {
      // 1-second 8kHz 8-bit PCM silent WAV (0 dB silence, zero external files)
      const numSamples = 8000;
      const buf = new ArrayBuffer(44 + numSamples);
      const dv = new DataView(buf);
      const writeStr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
      writeStr(0, 'RIFF');
      dv.setUint32(4, 36 + numSamples, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      dv.setUint32(16, 16, true);
      dv.setUint16(20, 1, true);
      dv.setUint16(22, 1, true);
      dv.setUint32(24, 8000, true);
      dv.setUint32(28, 8000, true);
      dv.setUint16(32, 1, true);
      dv.setUint16(34, 8, true);
      writeStr(36, 'data');
      dv.setUint32(40, numSamples, true);
      new Uint8Array(buf, 44).fill(128); // 8-bit unsigned PCM silence = 0x80
      const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0.001;
      audio.setAttribute('playsinline', '');
      audio.play().catch(() => {});
      state.silentAudio = audio;
    } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // Muse S Athena BLE Protocol (OpenMuse Clean-Room, p21 default, NO L1)
  // -------------------------------------------------------------------------
  function frameCmd(cmd) {
    const p = cmd + '\n';
    const u = new Uint8Array(p.length + 1);
    u[0] = p.length;
    for (let i = 0; i < p.length; i++) u[i + 1] = p.charCodeAt(i);
    return u;
  }

  async function writeCmdSafe(ctrl, cmd) {
    const payload = frameCmd(cmd);
    if (typeof ctrl.writeValueWithoutResponse === 'function') {
      try {
        await ctrl.writeValueWithoutResponse(payload);
        return;
      } catch (_) {}
    }
    await ctrl.writeValue(payload);
  }

  async function runAthenaHandshake(ctrl, preset) {
    const seq = [
      ['v6', 160],
      ['s', 160],
      ['h', 160],
      [preset, 160],
      ['s', 160],
      ['dc001', 60],
      ['dc001', 90],
      ['s', 80]
    ];
    for (let i = 0; i < seq.length; i++) {
      await writeCmdSafe(ctrl, seq[i][0]);
      await sleepMs(seq[i][1]);
    }
  }

  async function connectAndStart(acceptAll) {
    if (!navigator.bluetooth) {
      logStatus('Web Bluetooth ni na voljo v tem brskalniku. Na iPhonu odpri to stran v brezplačni aplikaciji Bluefy (Web BLE Browser) iz App Store.');
      return;
    }
    const preset = $('presetSelect').value || 'p21';
    state.preset = preset;
    state.demoMode = false;
    state.userStopped = false;

    // Prime 8zTSP video+WakeLock+audio synchronously inside user tap BEFORE any await!
    primeKeepAwakeSync();

    setHeaderBadge('ISKANJE BLE…', 'warn');
    logStatus('Iščem Muse S Athena (' + preset + ', brez L1)…');

    let step = 'requestDevice';
    try {
      const opts = acceptAll
        ? { acceptAllDevices: true, optionalServices: [MUSE_SERVICE_FULL] }
        : {
            filters: [{ services: [MUSE_SERVICE_FULL] }, { namePrefix: 'Muse' }],
            optionalServices: [MUSE_SERVICE_FULL]
          };
      const dev = await navigator.bluetooth.requestDevice(opts);
      state.device = dev;
      dev.addEventListener('gattserverdisconnected', onDisconnected);

      initNewSession(preset, false);
      step = 'keepAwake';
      await acquireScreenWakeLock();
      step = 'attachGatt';
      await attachGattAndStream(dev, (s) => { step = s; });
    } catch (err) {
      releaseKeepAwake();
      setHeaderBadge('PREKLICANO', 'bad');
      const msg = err && err.message ? err.message : String(err);
      logStatus('Povezava ni uspela [' + step + ']: ' + msg + (msg === '2' ? ' (zapri uradni Muse app ali poskusi Vse BLE naprave spodaj)' : ''), true);
      const adv = $('advDrawer');
      if (adv) adv.open = true;
    }
  }

  async function attachGattAndStream(dev, onStep) {
    const mark = (s) => { if (onStep) onStep(s); };
    setHeaderBadge('POVEZOVANJE…', 'warn');
    mark('gatt.connect');
    const server = await dev.gatt.connect();
    state.server = server;
    await sleepMs(350);

    mark('getPrimaryService');
    let svc = null;
    try {
      svc = await server.getPrimaryService(MUSE_SERVICE_FULL);
    } catch (_) {
      await sleepMs(250);
      svc = await server.getPrimaryService(MUSE_SERVICE_SHORT);
    }
    await sleepMs(300);

    mark('ctrl.getCharacteristic');
    const ctrl = await svc.getCharacteristic(CONTROL_UUID);
    state.ctrlChar = ctrl;
    await sleepMs(200);
    mark('ctrl.startNotifications');
    await ctrl.startNotifications();
    ctrl.addEventListener('characteristicvaluechanged', (ev) => {
      const u8 = new Uint8Array(ev.target.value.buffer, ev.target.value.byteOffset, ev.target.value.byteLength);
      onControlPacket(u8);
    });
    await sleepMs(250);

    for (const [uuid, chIdx] of [[DATA1_UUID, 1], [DATA2_UUID, 2]]) {
      try {
        mark('data' + chIdx + '.getCharacteristic');
        const ch = await svc.getCharacteristic(uuid);
        await sleepMs(200);
        mark('data' + chIdx + '.startNotifications');
        await ch.startNotifications();
        ch.addEventListener('characteristicvaluechanged', (ev) => {
          const dv = ev.target.value;
          const copy = new Uint8Array(dv.byteLength);
          copy.set(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength));
          onDataPacket(chIdx, copy);
        });
        await sleepMs(200);
      } catch (_) {}
    }

    setHeaderBadge('HANDSHAKE…', 'warn');
    mark('handshake');
    await runAthenaHandshake(ctrl, state.preset);

    state.recording = true;
    state.reconnecting = false;
    state.reconnectAttempt = 0;
    state.lastPktMs = Date.now();
    setHeaderBadge('SNEMAM · ' + state.preset.toUpperCase(), 'ok');
    logStatus('Povezano z ' + (dev.name || 'Muse') + ' (' + state.preset + '). Preveri 4 zelene pikice, nato tapni 🌙 Spanje (črn cel zaslon).');
    toggleRecordingButtons(true);
    startTimers();
  }

  function onDisconnected() {
    if (state.userStopped || !state.recording || state.reconnecting) return;
    state.reconnecting = true;
    state.reconnects += 1;
    recordMarker('RECONNECT_DROP', 'BLE prekinitev #' + state.reconnects);
    setHeaderBadge('PONOVNA POVEZAVA…', 'warn');
    scheduleReconnect();
  }

  function triggerWatchdogReconnect() {
    if (state.userStopped || !state.recording || state.demoMode || state.reconnecting) return;
    state.reconnecting = true;
    state.reconnects += 1;
    recordMarker('WATCHDOG_SILENCE', 'Tišina >20s, obnavljam BLE #' + state.reconnects);
    setHeaderBadge('BLE TIŠINA -> OBNOVA…', 'warn');
    try {
      if (state.device && state.device.gatt && state.device.gatt.connected) {
        state.device.gatt.disconnect();
      }
    } catch (_) {}
    scheduleReconnect();
  }

  function scheduleReconnect() {
    if (state.userStopped || !state.device) return;
    state.reconnectAttempt += 1;
    const waitMs = Math.min(12000, state.reconnectAttempt * 2000);
    if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
    state.reconnectTimer = setTimeout(async () => {
      if (state.userStopped || !state.device) return;
      try {
        await attachGattAndStream(state.device);
        recordMarker('RECONNECT_OK', 'BLE obnovljen #' + state.reconnects);
      } catch (_) {
        scheduleReconnect();
      }
    }, waitMs);
  }

  function onControlPacket(u8) {
    try {
      const txt = new TextDecoder().decode(u8);
      state.ctrlBuf += txt;
      const m = state.ctrlBuf.match(/"bp"\s*:\s*([0-9.]+)/g);
      if (m && m.length) {
        const last = m[m.length - 1].match(/([0-9.]+)/);
        if (last) {
          const pct = Math.max(0, Math.min(100, parseFloat(last[1])));
          updateBattery(pct);
          state.ctrlBuf = '';
        }
      }
      if (state.ctrlBuf.length > 2048) state.ctrlBuf = state.ctrlBuf.slice(-512);
    } catch (_) {}
  }

  function onDataPacket(chIdx, u8) {
    if (!state.recording) return;
    const now = Date.now();
    if (state.lastPktMs > 0) {
      const dt = now - state.lastPktMs;
      if (dt > 0 && dt < 5000) state.activeStreamMs += dt;
    }
    state.lastPktMs = now;
    state.packets += 1;

    // 16-bit pkt_index (bytes[1:3] LE mod 65536) + 8-bit sub-packet seq + 32-bit tick wrap
    if (u8.length >= 3) {
      const p16 = u8[1] | (u8[2] << 8);
      const prev16 = state.lastPkt16ByChar[chIdx];
      if (prev16 !== null) {
        const d16 = (p16 - prev16) & 0xFFFF;
        if (d16 > 1 && d16 <= 256) state.lostPkt16 += (d16 - 1);
      }
      state.lastPkt16ByChar[chIdx] = p16;
    }

    if (u8.length >= 14) {
      walkAthenaSubpackets(chIdx, u8, now);
    }

    state.pendingPkts.push({ ts: now, ch: chIdx, data: u8 });
    state.pendingBytes += 12 + u8.length;

    if (state.pendingPkts.length >= FLUSH_MAX_PACKETS) {
      flushPendingToIdb(false);
    }
  }

function walkAthenaSubpackets(chIdx, b, now) {
    let off = 0;
    while (off + 14 <= b.length) {
      const plen = b[off];
      if (plen < 14 || off + plen > b.length) break;

      const seq = b[off + 1];
      const prev = state.lastSeqByChar[chIdx];
      if (prev !== null) {
        const d = (seq - prev) & 0xFF;
        if (d > 1 && d <= 64) state.lostSeq8 += (d - 1);
      }
      state.lastSeqByChar[chIdx] = seq;

      const tick = (b[off + 2] | (b[off + 3] << 8) | (b[off + 4] << 16) | (b[off + 5] << 24)) >>> 0;
      if (state.lastTickU32 !== null && state.lastTickU32 > 0xF0000000 && tick < 0x10000000) {
        state.clockWraps += 1;
      }
      state.lastTickU32 = tick;

      const pid = b[off + 9];
      const pStart = off + 14;
      const pEnd = off + plen;
      off += plen;

      // Battery subpacket (0x88 / 0x98)
      if ((pid === 0x88 && pEnd - pStart >= 16) || (pid === 0x98 && pEnd - pStart >= 20)) {
        const raw = Math.min(25600, b[pStart] | (b[pStart + 1] << 8));
        updateBattery(raw / 256.0);
        continue;
      }

      // Feed primary EEG / IMU subpackets into CFH_DSP_V2
      if (state.dsp) {
        if (pid === 0x11 && pEnd - pStart >= 28) state.dsp.ingestEeg4(b, pStart);
        else if (pid === 0x12 && pEnd - pStart >= 28) state.dsp.ingestEeg8(b, pStart);
        else if (pid === 0x47 && pEnd - pStart >= 36) state.dsp.ingestAccGyro(b, pStart);
      }

      // Ultra-lightweight O(1) contact sanity check every 5 s (fallback pre-DSP)
      if ((pid === 0x11 || pid === 0x12) && (now - state.lastContactEvalMs) >= 5000 && pEnd - pStart >= 28) {
        state.lastContactEvalMs = now;
        evalQuickContact(b, pStart);
      }

      const firstLen = subpacketLen(pid);
      if (!firstLen || pStart + firstLen > pEnd) continue;
      let s = pStart + firstLen;
      while (s + 5 <= pEnd) {
        const stag = b[s];
        const sOff = s + 5;
        const rem = pEnd - sOff;
        if ((stag === 0x88 && rem >= 16) || (stag === 0x98 && rem >= 20)) {
          const raw = Math.min(25600, b[sOff] | (b[sOff + 1] << 8));
          updateBattery(raw / 256.0);
          break;
        }
        const sdl = subpacketLen(stag);
        if (!sdl || sOff + sdl > pEnd) break;
        if (state.dsp) {
          if (stag === 0x11) state.dsp.ingestEeg4(b, sOff);
          else if (stag === 0x12) state.dsp.ingestEeg8(b, sOff);
          else if (stag === 0x47) state.dsp.ingestAccGyro(b, sOff);
        }
        s = sOff + sdl;
      }
    }
  }

  function subpacketLen(tag) {
    if (tag === 0x11 || tag === 0x12) return 28;
    if (tag === 0x34) return 30;
    if (tag === 0x35 || tag === 0x36) return 40;
    if (tag === 0x47) return 36;
    if (tag === 0x53) return 24;
    return 0;
  }

  // Unpack first 4 samples x 4 channels of 14-bit EEG to check non-railed contact
  function evalQuickContact(b, pStart) {
    // 4 samples * 4 ch = 16 * 14 bits = 224 bits = 28 bytes (LSB-first packed)
    const vals = [[], [], [], []];
    let bitPos = 0;
    for (let smp = 0; smp < 4; smp++) {
      for (let ch = 0; ch < 4; ch++) {
        let v = 0;
        for (let k = 0; k < 14; k++) {
          const byteIdx = pStart + ((bitPos + k) >> 3);
          const bitInByte = (bitPos + k) & 7;
          if ((b[byteIdx] >> bitInByte) & 1) v |= (1 << k);
        }
        bitPos += 14;
        vals[ch].push(v);
      }
    }
    for (let ch = 0; ch < 4; ch++) {
      const arr = vals[ch];
      const mn = Math.min(arr[0], arr[1], arr[2], arr[3]);
      const mx = Math.max(arr[0], arr[1], arr[2], arr[3]);
      const railed = (mn <= 8 || mx >= 16375);
      const flat = (mx - mn === 0);
      state.contactOk[ch] = (!railed && !flat);
    }
  }

  function updateBattery(pct) {
    state.lastBatPct = pct;
    const now = Date.now();
    if (now - state.lastBatCurveMs >= 60000 || state.batCurve.length === 0) {
      state.lastBatCurveMs = now;
      state.batCurve.push({ ts: new Date(now).toISOString(), pct: Math.round(pct * 10) / 10 });
    }
  }

  // -------------------------------------------------------------------------
  // Session Lifecycle, Markers, OLED True-Black Lock & Demo Selftest
  // -------------------------------------------------------------------------
function initNewSession(preset, isDemo) {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const base = preset || 'p21';
    state.sessionId = (isDemo ? 'demo_' : 'sleep_') + stamp + '_' + base;
    state.basePreset = base;
    state.preset = base;
    state.demoMode = Boolean(isDemo);
    state.startMs = Date.now();
    state.lastPktMs = Date.now();
    state.activeStreamMs = 0;
    state.reconnecting = false;
    state.packets = 0;
    state.lostSeq8 = 0;
    state.lostPkt16 = 0;
    state.clockWraps = 0;
    state.reconnects = 0;
    state.chunksWritten = 0;
    state.rawBytesWritten = 0;
    state.lastBatPct = null;
    state.batCurve = [];
    state.lastBatCurveMs = 0;
    state.markers = [];
    state.lastSeqByChar = [null, null, null];
    state.lastPkt16ByChar = [null, null, null];
    state.lastTickU32 = null;
    state.pendingPkts = [];
    state.pendingBytes = 0;
    state.lastFlushMs = Date.now();
    state.contactOk = [null, null, null, null];
    state.lastContactEvalMs = 0;
    if (state.dsp) {
      state.dsp.reset(
        state.basePreset,
        {
          autoTarget: state.autoTarget,
          autoN1: state.autoN1,
          autoHourly: state.autoHourly
        },
        state.postureProfile
      );
      syncDspState();
    }
    recordMarker('B0_PRE', 'Normalno');
  }

  function recordMarker(code, label) {
    if (!state.sessionId) return;
    const m = { ts: new Date().toISOString(), code, label: label || code };
    state.markers.push(m);
    if (state.oledMode) {
      const ack = $('oledAck');
      if (ack) {
        ack.textContent = `Zapisana oznaka [${code}] · ${m.ts.slice(11, 19)}`;
        setTimeout(() => { if ($('oledAck')) $('oledAck').textContent = ''; }, 3000);
      }
    }
  }

  function startTimers() {
    stopTimers();
    if (state.dspTimer) {
      clearInterval(state.dspTimer);
      state.dspTimer = null;
    }

    state.flushTimer = setInterval(() => {
      if (state.recording) flushPendingToIdb(false);
    }, FLUSH_INTERVAL_MS);

    state.dspTimer = setInterval(() => {
      if (!state.recording || !state.dsp) return;
      const nowMs = Date.now();
      state.dsp.runDspEpoch1Hz(nowMs);
      state.dsp.evaluateDynamicPreset(nowMs);
      syncDspState();
    }, 1000);

    state.uiTimer = setInterval(() => {
      if (!state.recording || state.oledMode) return;
      renderSetupTelemetry();
    }, 1000);

    // Muse S Athena periodic keep-alive ("s" status/battery query every 30s, like desktop ble_transport.py)
    if (!state.demoMode) {
      state.keepAliveTimer = setInterval(() => {
        if (!state.recording || state.reconnecting || !state.ctrlChar) return;
        if (state.device && state.device.gatt && state.device.gatt.connected) {
          writeCmdSafe(state.ctrlChar, 's').catch(() => {});
        }
      }, KEEPALIVE_INTERVAL_MS);

      // Silent BLE drop watchdog: if >20s with 0 packets, force clean reconnect even if Bluefy missed disconnect event
      state.watchdogTimer = setInterval(() => {
        if (!state.recording || state.reconnecting || state.demoMode) return;
        const silenceMs = Date.now() - (state.lastPktMs || state.startMs);
        if (silenceMs >= WATCHDOG_SILENCE_MS) {
          triggerWatchdogReconnect();
        }
      }, 5000);
    }
  }

  function stopTimers() {
    if (state.flushTimer) { clearInterval(state.flushTimer); state.flushTimer = null; }
    if (state.uiTimer) { clearInterval(state.uiTimer); state.uiTimer = null; }
    if (state.oledTimer) { clearTimeout(state.oledTimer); state.oledTimer = null; }
    if (state.autoBlackoutTimer) { clearTimeout(state.autoBlackoutTimer); state.autoBlackoutTimer = null; }
    if (state.keepAliveTimer) { clearInterval(state.keepAliveTimer); state.keepAliveTimer = null; }
    if (state.watchdogTimer) { clearInterval(state.watchdogTimer); state.watchdogTimer = null; }
    if (state.reconnectTimer) { clearTimeout(state.reconnectTimer); state.reconnectTimer = null; }
  }

  function tryEnterFullscreen() {
    try {
      const el = document.documentElement;
      const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (fn) {
        const res = fn.call(el);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}
  }

  function tryExitFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const fn = document.exitFullscreen || document.webkitExitFullscreen;
        if (fn) {
          const res = fn.call(document);
          if (res && typeof res.catch === 'function') res.catch(() => {});
        }
      }
    } catch (_) {}
  }

  function setNightChrome(isNight) {
    document.documentElement.classList.toggle('night-active', isNight);
    document.body.classList.toggle('night-active', isNight);
    const meta = $('metaThemeColor');
    if (meta) meta.setAttribute('content', isNight ? '#000000' : '#0b1120');
  }

  function clearAutoBlackout() {
    if (state.autoBlackoutTimer) {
      clearTimeout(state.autoBlackoutTimer);
      state.autoBlackoutTimer = null;
    }
  }

  function scheduleAutoBlackout() {
    clearAutoBlackout();
    if (!state.oledMode) return;
    state.autoBlackoutTimer = setTimeout(() => {
      if (!state.oledMode || state.holdActive) return;
      const ov = $('oledOverlay');
      if (ov) ov.classList.add('blackout');
    }, AUTO_BLACKOUT_MS);
  }

function enterOledNightMode(markSleep) {
    // 1-tap sleep: automatically stamp [S] SPANJE and inform DSP engine
    if (markSleep && state.recording) {
      recordMarker('S', 'SPANJE');
      if (state.dsp) {
        state.dsp.onSleepMarked(Date.now());
        syncDspState();
      }
      logStatus('Oznaka [S] SPANJE zapisana · popolnoma črn nočni zaslon aktiven.');
    }
    // Re-prime 8zTSP wake video & fullscreen synchronously on tap!
    if (state.recording) primeKeepAwakeSync();
    tryEnterFullscreen();
    setNightChrome(true);
    state.oledMode = true;
    clearAutoBlackout();
    $('setupView').classList.add('hidden');
    const ov = $('oledOverlay');
    ov.classList.remove('hidden');
    // Start 100% pure pitch-black (zero red text); tap anywhere reveals HUD, tap empty or 15s hides again
    ov.classList.add('blackout');
    const stopBtn = $('oledHoldStop');
    if (stopBtn) stopBtn.classList.toggle('hidden', !state.recording);
    const mRow = $('oledMarkers');
    if (mRow) mRow.classList.toggle('hidden', !state.recording);
    renderOledStatus(false);

    if (state.oledTimer) { clearTimeout(state.oledTimer); state.oledTimer = null; }
    if (!state.recording) return;

    // 0 Hz animation! Refresh minimal red status only once every 15 seconds, shift 3px every 60s
    let tickCount = 0;
    const nextTick = () => {
      if (!state.recording || !state.oledMode) return;
      state.oledTimer = setTimeout(() => {
        tickCount += 1;
        renderOledStatus((tickCount % 4) === 0);
        nextTick();
      }, 15000);
    };
    nextTick();
  }

  function exitOledToMenu() {
    state.oledMode = false;
    clearAutoBlackout();
    if (state.oledTimer) { clearTimeout(state.oledTimer); state.oledTimer = null; }
    tryExitFullscreen();
    setNightChrome(false);
    $('oledOverlay').classList.add('hidden');
    $('setupView').classList.remove('hidden');
    renderSetupTelemetry();
  }

  function renderOledStatus(doShift) {
    const liveBar = $('oledLiveBar');
    if (liveBar && state.dsp) {
      liveBar.textContent = state.dsp.formatLiveBar();
    }
    if (!state.recording) {
      $('oledRec').textContent = '🌙 NOČNO SNEMANJE · PRIPRAVLJEN';
      $('oledSub').textContent = 'Snemanje še ne teče — tapni spodaj za vrnitev v Dark mode.';
      return;
    }
    const mins = Math.floor((Date.now() - state.startMs) / 60000);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    const tokMins = Math.floor(state.activeStreamMs / 60000);
    const thh = String(Math.floor(tokMins / 60)).padStart(2, '0');
    const tmm = String(tokMins % 60).padStart(2, '0');
    const silenceSec = Math.max(0, Math.floor((Date.now() - (state.lastPktMs || state.startMs)) / 1000));
    const bleSilent = !state.demoMode && silenceSec >= 15;
    $('oledRec').textContent = bleSilent
      ? `⚠ BLE TIŠINA (${silenceSec}s) · ${hh}:${mm}`
      : `● REC · ${hh}:${mm} (tok ${thh}:${tmm})`;
    const batTxt = state.lastBatPct !== null ? `${state.lastBatPct.toFixed(0)} %` : '—';
    const lossTxt = state.lostSeq8 > 0 ? ` · izg:${state.lostSeq8}` : '';
    const wakeTxt = state.wakeVideo ? (state.wakeLock ? 'scr+vid' : 'vid-8zTSP') : state.wakeMode;
    $('oledSub').textContent = `${state.preset} · Trak: ${batTxt} · Paketi: ${state.packets.toLocaleString('sl-SI')}${lossTxt}\nWAL: ${state.chunksWritten} bl. (${formatBytes(state.rawBytesWritten)}) · Wake: ${wakeTxt} · Rec: ${state.reconnects}`;

    const ds = state.dsp ? state.dsp.getState() : null;
    const ids = ['odTP9', 'odAF7', 'odAF8', 'odTP10'];
    for (let i = 0; i < 4; i++) {
      const el = $(ids[i]);
      if (!el) continue;
      if (ds && ds.eegReady && Array.isArray(ds.contactState)) {
        const cs = ds.contactState[i];
        el.className = 'od' + (cs === 'ok' ? ' ok' : cs === 'pillow' ? ' pillow' : cs === 'bad' ? ' bad' : '');
      } else {
        el.className = 'od' + (state.contactOk[i] === true ? ' ok' : state.contactOk[i] === false ? ' bad' : '');
      }
    }

    if (doShift) {
      state.pixelShiftIdx = (state.pixelShiftIdx + 1) % PIXEL_SHIFTS.length;
      const sh = PIXEL_SHIFTS[state.pixelShiftIdx];
      $('oledBox').style.transform = `translate(${sh[0]}px, ${sh[1]}px)`;
    }
  }

  async function stopAndSealRecording() {
    state.userStopped = true;
    state.recording = false;
    state.oledMode = false;
    stopTimers();
    if (state.dspTimer) {
      clearInterval(state.dspTimer);
      state.dspTimer = null;
    }
    if (state.watchdogTimer) {
      clearTimeout(state.watchdogTimer);
      state.watchdogTimer = null;
    }
    if (state.dsp) {
      const snap = Object.assign({}, state.dsp.getState());
      state.dsp.reset(
        state.basePreset || state.preset || 'p21',
        {
          autoTarget: state.autoTarget,
          autoN1: state.autoN1,
          autoHourly: state.autoHourly
        },
        state.postureProfile || 'auto'
      );
      Object.assign(state.dsp.getState(), snap);
      syncDspState();
    }

    tryExitFullscreen();
    setNightChrome(false);
    $('oledOverlay').classList.add('hidden');
    $('setupView').classList.remove('hidden');

    if (state.ctrlChar && state.device && state.device.gatt && state.device.gatt.connected) {
      try { await writeCmdSafe(state.ctrlChar, 'h'); } catch (_) {}
    }
    if (state.device && state.device.gatt && state.device.gatt.connected) {
      try { state.device.gatt.disconnect(); } catch (_) {}
    }
    state.device = null;
    state.server = null;
    state.ctrlChar = null;

    releaseKeepAwake();
    await flushPendingToIdb(true);

    setHeaderBadge('ZAPEČATENO', 'ok');
    toggleRecordingButtons(false);
    renderSetupTelemetry();
    logStatus(`Snemanje zapečateno (${state.sessionId}): ${state.packets} paketov v ${state.chunksWritten} blokih (${formatBytes(state.rawBytesWritten)}). Pripravljeno za izvoz spodaj.`);
    await refreshSessionsList();
  }

  // 5-second dry selftest (synthesizes real-framed p21 EEG4 0x11 + 0x88 battery packets)
  async function runDemoSelftest() {
    if (state.recording) return;
    initNewSession('p21', true);
    state.recording = true;
    toggleRecordingButtons(true);
    setHeaderBadge('SUHI TEST (5 s)…', 'warn');
    logStatus('Zaganjam 5-sekundni suhi WAL test (p21 EEG4 0x11 + 0x88 baterija)…');
    startTimers();

    let seq1 = 0;
    let seq2 = 0;
    let tick = 100000;
    const makePkt = (isBat) => {
      const payloadLen = isBat ? 16 : 28;
      const u = new Uint8Array(14 + payloadLen);
      const s = isBat ? seq2 : seq1;
      u[0] = u.length;
      u[1] = s & 0xFF;
      const dv = new DataView(u.buffer);
      dv.setUint32(2, tick >>> 0, true);
      u[9] = isBat ? 0x88 : 0x11;
      if (isBat) {
        const rawSoc = Math.round(98.5 * 256);
        u[14] = rawSoc & 0xFF;
        u[15] = (rawSoc >> 8) & 0xFF;
        seq2 = (seq2 + 1) & 0xFF;
      } else {
        for (let i = 14; i < u.length; i++) u[i] = (0x55 + ((s + i * 7) & 0x3F)) & 0xFF;
        seq1 = (seq1 + 1) & 0xFF;
      }
      tick += 4000;
      return u;
    };

    const tEnd = Date.now() + 5000;
    let step = 0;
    while (Date.now() < tEnd && state.recording) {
      onDataPacket(1, makePkt(false));
      if (step % 15 === 0) onDataPacket(2, makePkt(true));
      step += 1;
      await sleepMs(40);
    }
    if (state.recording) {
      await stopAndSealRecording();
    }
  }

  // -------------------------------------------------------------------------
  // Export OpenMuse .TXT + Manifest .JSON (Streaming Blob + iOS Share Sheet)
  // -------------------------------------------------------------------------
  const HEX_LUT = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
  function bytesToHex(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += HEX_LUT[u8[i]];
    return s;
  }

async function buildSessionTxtBlob(sessionId) {
    const meta = await idbGetSession(sessionId);
    const chunks = await idbGetChunks(sessionId);
    const parts = [];
    parts.push(`#CFH_SLEEP_PWA_V2\tsession=${sessionId}\tpreset=${meta ? meta.preset : 'p21'}\tbase_preset=${meta ? (meta.basePreset || meta.preset || 'p21') : 'p21'}\tdemo=${meta && meta.demo ? 1 : 0}\tstart=${meta ? meta.startIso : ''}\n`);
    if (meta && Array.isArray(meta.markers)) {
      for (const m of meta.markers) {
        parts.push(`#MARKER ${m.ts} ${m.code}${m.label ? ' ' + m.label : ''}\n`);
      }
    }
    for (let c = 0; c < chunks.length; c++) {
      const buf = chunks[c].bytes;
      const dv = new DataView(buf);
      const u8 = new Uint8Array(buf);
      let off = 0;
      const lines = [];
      while (off + 12 <= buf.byteLength) {
        const tsMs = dv.getFloat64(off, true);
        const chIdx = u8[off + 8];
        const plen = dv.getUint16(off + 10, true);
        if (off + 12 + plen > buf.byteLength) break;
        const slice = u8.subarray(off + 12, off + 12 + plen);
        const uuid = CHAR_MAP[chIdx] || DATA1_UUID;
        lines.push(`${new Date(tsMs).toISOString()}\t${uuid}\t${bytesToHex(slice)}`);
        off += 12 + plen;
      }
      if (lines.length) parts.push(lines.join('\n') + '\n');
    }
    return {
      filename: `cfh_muse_${sessionId}.txt`,
      blob: new Blob(parts, { type: 'text/plain;charset=utf-8' }),
      meta
    };
  }

  async function exportSessionTxt(sessionId, preferShare) {
    logStatus('Pripravljam OpenMuse .TXT za ' + sessionId + '…');
    try {
      const { filename, blob } = await buildSessionTxtBlob(sessionId);
      if (preferShare && navigator.share && navigator.canShare) {
        const file = new File([blob], filename, { type: 'text/plain' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          logStatus('Deljeno prek iOS Share Sheet: ' + filename + ' (' + formatBytes(blob.size) + ').');
          return;
        }
      }
      triggerDownload(filename, blob);
      logStatus('Izvoženo: ' + filename + ' (' + formatBytes(blob.size) + ').');
    } catch (err) {
      logStatus('Izvoz preklican ali napaka: ' + (err && err.message ? err.message : err));
    }
  }

  async function exportSessionManifest(sessionId) {
    const meta = await idbGetSession(sessionId);
    if (!meta) return;
    const chunks = await idbGetChunks(sessionId);
    const out = Object.assign({}, meta, {
      chunkCheck: chunks.map((c) => ({ idx: c.chunkIdx, ts: c.tsIso, pkts: c.packetCount, bytes: c.bytes.byteLength }))
    });
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    triggerDownload(`cfh_muse_${sessionId}_manifest.json`, blob);
    logStatus('Izvožen manifest za ' + sessionId + '.');
  }

  function triggerDownload(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  }

  // -------------------------------------------------------------------------
  // UI Rendering
  // -------------------------------------------------------------------------
function renderSetupTelemetry() {
    const sec = state.startMs ? Math.max(0, Math.floor((Date.now() - state.startMs) / 1000)) : 0;
    const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    $('stDur').textContent = `${hh}:${mm}:${ss}`;
    $('stBat').textContent = state.lastBatPct !== null ? `${state.lastBatPct.toFixed(1)} %` : '—';
    $('stPkts').textContent = `${state.packets.toLocaleString('sl-SI')} / ${state.lostSeq8}`;
    $('stWal').textContent = `${state.chunksWritten} bl. (${formatBytes(state.rawBytesWritten)})`;

    const lsb = $('liveStateBar');
    if (lsb && state.dsp) lsb.textContent = state.dsp.formatLiveBar();
    const dlog = $('dspLog');
    if (dlog && state.dsp) dlog.textContent = state.dsp.formatDspDiag();

    const ds = state.dsp ? state.dsp.getState() : null;
    const ids = ['dTP9', 'dAF7', 'dAF8', 'dTP10'];
    for (let i = 0; i < 4; i++) {
      const el = $(ids[i]);
      if (!el) continue;
      if (ds && ds.eegReady && Array.isArray(ds.contactState)) {
        const cs = ds.contactState[i];
        el.className = 'dot' + (cs === 'ok' ? ' ok' : cs === 'pillow' ? ' pillow' : cs === 'bad' ? ' bad' : '');
      } else {
        el.className = 'dot' + (state.contactOk[i] === true ? ' ok' : state.contactOk[i] === false ? ' bad' : '');
      }
    }
  }

  function toggleRecordingButtons(active) {
    const conn = $('btnConnect');
    if (conn) {
      conn.disabled = active;
      conn.classList.toggle('hidden', active);
    }
    const lp = $('livePanel');
    if (lp) lp.classList.toggle('hidden', !active);
    const ca = $('btnConnectAll');
    if (ca) ca.disabled = active;
    const dt = $('btnDemoTest');
    if (dt) dt.disabled = active;
    const ps = $('presetSelect');
    if (ps) ps.disabled = active;
    const ap = $('autoProfileSelect');
    if (ap) ap.disabled = active;
    const tsBtn = $('btnTestSwitch');
    if (tsBtn) tsBtn.disabled = !(active && !state.demoMode);
  }

  function setHeaderBadge(text, cls) {
    const b = $('hdrState');
    if (!b) return;
    b.textContent = text;
    b.className = 'badge' + (cls ? ' ' + cls : '');
  }
  function updateWakeLabel(txt) {
    const el = $('stWake');
    if (el) el.textContent = 'WakeLock: ' + txt;
  }

  function logStatus(msg, isErr) {
    const el = $('statusLog');
    if (el) el.textContent = `[${new Date().toTimeString().slice(0, 8)}] ${msg}`;
    const qm = $('quickMsg');
    if (qm) {
      qm.textContent = msg;
      qm.classList.toggle('err', Boolean(isErr));
    }
  }

  async function refreshSessionsList() {
    const box = $('sessionsList');
    if (!state.db) { box.textContent = 'IndexedDB ni na voljo.'; return; }
    const list = await idbGetAllSessions();
    list.sort((a, b) => (b.startIso || '').localeCompare(a.startIso || ''));
    if (!list.length) {
      box.textContent = 'Na telefonu še ni shranjenih nočnih sej.';
      return;
    }
    box.innerHTML = '';
    for (const s of list) {
      const div = document.createElement('div');
      div.className = 'sess-item';
      const batEnd = s.lastBatPct !== null && s.lastBatPct !== undefined ? `${Number(s.lastBatPct).toFixed(0)} %` : '—';
      div.innerHTML = `
        <div class="sess-head">
          <span>${escapeHtml(s.id)}</span>
          <span class="badge ${s.status === 'SEALED' ? 'ok' : 'warn'}">${escapeHtml(s.status || 'OPEN')}</span>
        </div>
        <div class="sess-meta">
          Profil: <strong>${escapeHtml(s.preset || 'p21')}</strong> · Paketi: ${Number(s.packets || 0).toLocaleString('sl-SI')} (izg8: ${s.lostSeq8 || 0}, izg16: ${s.lostPkt16 || 0})<br>
          WAL: ${s.chunksCount || 0} blokov (${formatBytes(s.rawBytes || 0)}) · Zadnja bat.: ${batEnd} · Reconnect: ${s.reconnects || 0}
        </div>
        <div class="sess-actions">
          <button class="btn ok" data-act="share" data-id="${escapeHtml(s.id)}" type="button">Deli / Shrani .TXT</button>
          <button class="btn primary" data-act="dl" data-id="${escapeHtml(s.id)}" type="button">Prenesi .TXT</button>
          <button class="btn ghost" data-act="json" data-id="${escapeHtml(s.id)}" type="button">Manifest .JSON</button>
          <button class="btn danger" data-act="del" data-id="${escapeHtml(s.id)}" type="button">Izbriši</button>
        </div>
      `;
      box.appendChild(div);
    }
  }

  function formatBytes(n) {
    if (!n) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sleepMs(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // -------------------------------------------------------------------------
  // Hold-2s safe stop button for OLED night screen
  // -------------------------------------------------------------------------
  function wireHoldStopButton() {
    const btn = $('oledHoldStop');
    let holdStart = 0;

    const cancelHold = () => {
      const wasActive = state.holdActive;
      state.holdActive = false;
      if (state.holdTimer) { clearTimeout(state.holdTimer); state.holdTimer = null; }
      if (state.holdTickTimer) { clearInterval(state.holdTickTimer); state.holdTickTimer = null; }
      btn.textContent = 'PRIDRŽI 2 s ZA KONEC & SHRANJEVANJE';
      if (wasActive && state.oledMode) scheduleAutoBlackout();
    };

    const startHold = (ev) => {
      if (ev && ev.cancelable) ev.preventDefault();
      if (state.holdActive) return;
      cancelHold();
      clearAutoBlackout();
      state.holdActive = true;
      holdStart = Date.now();
      btn.textContent = 'DRŽI… 1.8 s';
      state.holdTickTimer = setInterval(() => {
        const rem = Math.max(0, 1.8 - (Date.now() - holdStart) / 1000);
        btn.textContent = `DRŽI… ${rem.toFixed(1)} s`;
      }, 150);
      state.holdTimer = setTimeout(() => {
        cancelHold();
        stopAndSealRecording();
      }, 1800);
    };

    btn.addEventListener('touchstart', startHold, { passive: false });
    btn.addEventListener('touchend', cancelHold);
    btn.addEventListener('touchcancel', cancelHold);
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------
  async function boot() {
    const banner = $('bleCompatBanner');
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    if (!navigator.bluetooth) {
      banner.classList.remove('hidden');
banner.classList.add('ios-warn');
      banner.innerHTML = isIOS
        ? '<strong>iPhone Safari zaznan (brez Web Bluetootha):</strong> Za takojšnjo povezavo z Muse S Athena nocoj odpri ta isti URL v brezplačni aplikaciji <strong>Bluefy — Web BLE Browser</strong> (App Store). Pravi nativni <code>CFH-Muse Sleep</code> prek tvojega TestFlighta (za zaklenjen zaslon) pripravimo jutri.'
        : '<strong>Web Bluetooth ni zaznan:</strong> Odpri stran v brskalniku Chrome/Edge (Android/Windows) ali Bluefy (iPhone) prek HTTPS. Suhi test (WAL) deluje povsod.';
    }

    try {
      state.db = await openDb();
    } catch (err) {
      logStatus('Napaka IndexedDB: ' + (err && err.message ? err.message : err));
    }

    if (globalThis.CFH_DSP_V2 && typeof globalThis.CFH_DSP_V2.createEngine === 'function') {
      state.dsp = globalThis.CFH_DSP_V2.createEngine({
        writeCmdSafe: (cmd) => (state.ctrlChar ? writeCmdSafe(state.ctrlChar, cmd) : Promise.resolve()),
        recordMarker: (code, label) => recordMarker(code, label),
        logStatus: (msg) => logStatus(msg),
        setHeaderBadge: (text, cls) => setHeaderBadge(text, cls),
        getAppState: () => state,
        setAppPreset: (p) => { state.preset = p; },
        sleepMs: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      });
      bindDspMirrors();
    }

const normAuto = (v) => (!v || String(v).trim().toLowerCase() === 'off') ? '' : String(v).trim();

    const updateAdvSummary = () => {
      const sum = $('advSummary');
      if (!sum) return;
      const t = normAuto(state.autoTarget);
      const autoTxt = t ? 'AUTO→' + t : 'ROČNO';
      sum.textContent = '⚙ Nastavitve, profil (' + state.basePreset + ' · ' + autoTxt + ') & diagnostika';
    };

    const setAutoConfig = (cfg) => {
      if (!cfg || typeof cfg !== 'object') return;
      if (cfg.autoTarget !== undefined) state.autoTarget = normAuto(cfg.autoTarget);
      if (cfg.autoN1 !== undefined) state.autoN1 = Boolean(cfg.autoN1);
      if (cfg.autoHourly !== undefined) state.autoHourly = Boolean(cfg.autoHourly);
      if (state.dsp) {
        state.dsp.setAutoConfig({
          autoTarget: normAuto(state.autoTarget),
          autoN1: state.autoN1,
          autoHourly: state.autoHourly
        });
      }
      updateAdvSummary();
    };

    const setPostureProfile = (profile) => {
      const valid = (profile === 'right_side' || profile === 'left_side' || profile === 'supine') ? profile : 'auto';
      state.postureProfile = valid;
      if (state.dsp) state.dsp.setPostureProfile(valid);
    };

    const psSel = $('presetSelect');
    if (psSel && psSel.value) state.basePreset = psSel.value;
    const apSel = $('autoProfileSelect');
    state.autoTarget = apSel ? normAuto(apSel.value) : normAuto(state.autoTarget);
    const chkN1 = $('chkAutoN1');
    if (chkN1) state.autoN1 = Boolean(chkN1.checked);
    const chkHourly = $('chkAutoHourly');
    if (chkHourly) state.autoHourly = Boolean(chkHourly.checked);
    const posSel = $('postureProfileSelect');
    if (posSel && posSel.value) state.postureProfile = posSel.value;

    if (state.dsp) {
      state.dsp.reset(
        state.basePreset,
        {
          autoTarget: normAuto(state.autoTarget),
          autoN1: state.autoN1,
          autoHourly: state.autoHourly
        },
        state.postureProfile
      );
      syncDspState();
    }
    updateAdvSummary();
    $('btnConnect').addEventListener('click', () => connectAndStart(false));
    $('btnConnectAll').addEventListener('click', () => connectAndStart(true));
    $('btnDemoTest').addEventListener('click', () => runDemoSelftest());
    $('btnEnterOled').addEventListener('click', () => enterOledNightMode(true));
    const prevNight = $('btnPreviewNight');
    if (prevNight) prevNight.addEventListener('click', () => enterOledNightMode(false));
    $('btnStopNow').addEventListener('click', () => stopAndSealRecording());
    const backBtn = $('oledBackBtn');
    if (backBtn) backBtn.addEventListener('click', () => exitOledToMenu());

    if (psSel) {
      psSel.addEventListener('change', () => {
        const p = psSel.value || 'p21';
        state.basePreset = p;
        if (!state.recording) {
          state.preset = p;
          if (state.dsp) {
            state.dsp.reset(
              state.basePreset,
              {
                autoTarget: state.autoTarget,
                autoN1: state.autoN1,
                autoHourly: state.autoHourly
              },
              state.postureProfile
            );
            syncDspState();
          }
          logStatus('Izbran profil ' + p + '. Zapri uradni Muse app, nato poveži trak.');
        }
        updateAdvSummary();
      });
    }

    if (apSel) {
      apSel.addEventListener('change', () => {
        setAutoConfig({ autoTarget: apSel.value });
      });
    }
    if (chkN1) {
      chkN1.addEventListener('change', () => {
        setAutoConfig({ autoN1: Boolean(chkN1.checked) });
      });
    }
    if (chkHourly) {
      chkHourly.addEventListener('change', () => {
        setAutoConfig({ autoHourly: Boolean(chkHourly.checked) });
      });
    }
    if (posSel) {
      posSel.addEventListener('change', () => {
        setPostureProfile(posSel.value || 'auto');
        renderSetupTelemetry();
      });
    }

    const btnTestSwitch = $('btnTestSwitch');
    if (btnTestSwitch) {
      btnTestSwitch.addEventListener('click', async () => {
        if (!state.dsp || !state.recording || state.demoMode) return;
        btnTestSwitch.disabled = true;
        try {
          await state.dsp.runManualSwitchTest();
          syncDspState();
          renderSetupTelemetry();
        } finally {
          btnTestSwitch.disabled = !(state.recording && !state.demoMode);
        }
      });
    }

    const oledOv = $('oledOverlay');
    if (oledOv) {
      oledOv.addEventListener('click', (ev) => {
        if (!state.oledMode) return;
        if (oledOv.classList.contains('blackout')) {
          oledOv.classList.remove('blackout');
          renderOledStatus(false);
          scheduleAutoBlackout();
          return;
        }
        if (!ev.target.closest('button')) {
          clearAutoBlackout();
          oledOv.classList.add('blackout');
        } else {
          scheduleAutoBlackout();
        }
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (state.recording && document.visibilityState === 'visible') {
        acquireScreenWakeLock();
        if (state.wakeVideo && state.wakeVideo.paused) {
          state.wakeVideo.play().catch(() => {});
        }
      }
    });

    const wireMarkerRow = (rowEl) => {
      if (!rowEl) return;
      rowEl.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-marker]');
        if (!b) return;
        const code = b.getAttribute('data-marker');
        const labels = { N: 'B0_NORMAL', S: 'SPANJE', A: 'AC sync', W: 'Zbujen' };
        if (state.dsp) {
          if (code === 'N') state.dsp.setBlock('B0_NORMAL');
          else if (code === 'S') {
            state.dsp.onSleepMarked(Date.now());
            syncDspState();
          } else if (code === 'A') state.dsp.setBlock('S_AC');
          else if (code === 'W') state.dsp.setBlock('W');
        }
        recordMarker(code, labels[code] || code);
        if (!state.oledMode) {
          logStatus('Zapisana oznaka [' + code + '] (' + (labels[code] || code) + ') · ' + new Date().toLocaleTimeString('sl-SI'));
          renderSetupTelemetry();
        }
      });
    };
    wireMarkerRow($('oledMarkers'));
    wireMarkerRow($('setupMarkers'));

    const FONT_KEY = 'cfh_muse_sleep_font_pct';
    let fontPct = 100;
    try {
      const saved = parseInt(localStorage.getItem(FONT_KEY) || '100', 10);
      if (saved >= 80 && saved <= 150) fontPct = saved;
    } catch (_) {}
    const applyFontPct = (pct) => {
      fontPct = Math.max(80, Math.min(150, Math.round(pct / 10) * 10));
      document.documentElement.style.setProperty('--font-scale', (fontPct / 100).toFixed(2));
      const lbl = $('fontReset');
      if (lbl) lbl.textContent = fontPct + '%';
      try { localStorage.setItem(FONT_KEY, String(fontPct)); } catch (_) {}
    };
    applyFontPct(fontPct);
    const bDec = $('fontDec');
    const bRes = $('fontReset');
    const bInc = $('fontInc');
    if (bDec) bDec.addEventListener('click', () => applyFontPct(fontPct - 10));
    if (bRes) bRes.addEventListener('click', () => applyFontPct(100));
    if (bInc) bInc.addEventListener('click', () => applyFontPct(fontPct + 10));

    $('sessionsList').addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-act]');
      if (!b) return;
      const act = b.getAttribute('data-act');
      const sid = b.getAttribute('data-id');
      if (act === 'share') await exportSessionTxt(sid, true);
      else if (act === 'dl') await exportSessionTxt(sid, false);
      else if (act === 'json') await exportSessionManifest(sid);
      else if (act === 'del') {
        if (confirm('Izbrisati sejo ' + sid + ' iz telefona?')) {
          await idbDeleteSession(sid);
          await refreshSessionsList();
        }
      }
    });

    wireHoldStopButton();

    globalThis.__CFH_SLEEP_V2__ = {
      state,
      dsp: state.dsp,
      initNewSession,
      onDataPacket,
      runDspEpoch1Hz: (nowMs) => {
        if (!state.dsp) return null;
        const r = state.dsp.runDspEpoch1Hz(nowMs);
        syncDspState();
        return r;
      },
      evaluateDynamicPreset: (nowMs) => {
        if (!state.dsp) return;
        const r = state.dsp.evaluateDynamicPreset(nowMs);
        syncDspState();
        return r;
      },
      switchPresetSafe: async (targetPreset, reason) => {
        if (!state.dsp) return false;
        const r = await state.dsp.switchPresetSafe(targetPreset, reason);
        syncDspState();
        return r;
      },
      recordMarker,
      flushPendingToIdb,
      stopAndSealRecording,
      buildSessionTxtBlob,
      setAutoConfig,
      setPostureProfile
    };

    await refreshSessionsList();
  }

  window.addEventListener('beforeunload', () => {
    if (state.recording) flushPendingToIdb(false);
  });

  boot();
})();
