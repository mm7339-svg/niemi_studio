(() => {
  'use strict';
  const bridge = window.niemiNativePlugins;
  if (!bridge) return;

  const installed = new WeakMap();
  const edited = new Set();
  let instanceNumber = 0;
  let noteNumber = 0;
  const instruments = new Map();
  let scanPromise;

  const request = (command, args) => bridge.request(command, args);
  const audioKey = 'niemi-native-audio-options';
  let activeContext;
  function audioOptions() {
    try { return JSON.parse(localStorage.getItem(audioKey)) ?? {}; } catch { return {}; }
  }
  const bufferModes = new Map([
    [128, { blockSize: 64, blocks: 2 }],
    [256, { blockSize: 128, blocks: 2 }],
    [512, { blockSize: 256, blocks: 2 }],
    [1024, { blockSize: 512, blocks: 2 }],
    [2048, { blockSize: 512, blocks: 4 }],
    [4096, { blockSize: 512, blocks: 8 }],
  ]);
  function bufferFrames() {
    const { frames, blocks } = audioOptions();
    if (bufferModes.has(frames)) return frames;
    return [2, 4, 8].includes(blocks) ? 512 * blocks : 2048;
  }
  function latencyHint() {
    return bufferFrames() === 4096 ? 'playback' : 'interactive';
  }
  function useAudioContext(context) {
    activeContext = context;
    const sink = audioOptions().sink;
    if (sink && typeof context.setSinkId === 'function')
      context.setSinkId(sink).catch(error => console.warn('Audio output:', error.message));
  }

  async function showAudioOptions(root) {
    if (document.getElementById('ngNativeAudioOptions')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'ngNativeAudioOptions';
    dialog.className = 'native-insert-picker';
    dialog.innerHTML = '<form method="dialog"><h2>오디오 드라이버 및 레이턴시</h2><p data-driver></p><label>출력 장치 <select data-output></select></label><label>플러그인 버퍼 <select data-buffer></select></label><p class="sub">버퍼 설정은 페이지를 다시 열면 적용됩니다.</p><p role="status"></p><div class="row"><button class="btn" type="button" data-apply>적용</button><button class="btn">닫기</button></div></form>';
    const saved = audioOptions();
    const outputs = dialog.querySelector('[data-output]');
    const buffer = dialog.querySelector('[data-buffer]');
    const status = dialog.querySelector('[role="status"]');
    const apply = dialog.querySelector('[data-apply]');
    const canChoose = typeof globalThis.AudioContext?.prototype.setSinkId === 'function';
    dialog.querySelector('[data-driver]').textContent = '오디오 백엔드 · ' + (/mac/i.test(navigator.platform) ? 'Core Audio' : 'Windows 시스템 오디오');
    outputs.replaceChildren(new Option('시스템 기본 출력', ''));
    outputs.disabled = !canChoose;
    if (!canChoose) status.textContent = '이 브라우저의 출력 장치는 운영체제에서 변경할 수 있습니다.';
    for (const frames of bufferModes.keys()) {
      const ms = Math.round(1000 * frames / (activeContext?.sampleRate ?? 48000));
      buffer.add(new Option(frames + ' 샘플 · 약 ' + ms + ' ms', String(frames)));
    }
    buffer.value = String(bufferFrames());
    apply.onclick = async () => {
      apply.disabled = true;
      try {
        const sink = canChoose ? outputs.value : saved.sink ?? '';
        if (canChoose && activeContext && activeContext.state !== 'closed' && typeof activeContext.setSinkId === 'function')
          await activeContext.setSinkId(sink);
        localStorage.setItem(audioKey, JSON.stringify({ sink, frames: Number(buffer.value) }));
        dialog.close();
      } catch (error) {
        status.textContent = '오디오 설정 · ' + error.message;
        apply.disabled = false;
      }
    };
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    root.append(dialog);
    dialog.showModal();
    if (!canChoose) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const available = devices.filter(device => device.kind === 'audiooutput' && device.deviceId && device.deviceId !== 'default');
      available.forEach((device, index) => outputs.add(new Option(device.label || '출력 장치 ' + (index + 1), device.deviceId)));
      outputs.value = available.some(device => device.deviceId === saved.sink) ? saved.sink : '';
    } catch (error) {
      status.textContent = '출력 장치를 읽을 수 없습니다 · ' + error.message;
    }
  }

  async function activeInstrument(connection) {
    if (!connection) throw new Error('플러그인 호스트에 연결할 수 없습니다.');
    await connection.ready;
    if (connection.disposed || !connection.node) throw new Error('플러그인을 열 수 없습니다.');
    return connection.id;
  }

  async function programs(connection) {
    return request('programs', { instance: await activeInstrument(connection) });
  }

  async function setProgram(connection, program) {
    const instance = await activeInstrument(connection);
    const state = await request('setProgram', { instance, program });
    if (!connection.disposed) connection.slot.native.state = state;
  }

  const prepare = context => {
    if (!installed.has(context)) installed.set(context, context.audioWorklet.addModule('./native-insert-worklet.js'));
    return installed.get(context);
  };
  function list(refresh = false) {
    if (refresh) scanPromise = null;
    if (!scanPromise) scanPromise = request('scan').catch(error => { scanPromise = null; throw error; });
    return scanPromise;
  }

  function encode(audio) {
    return btoa(String.fromCharCode(...new Uint8Array(audio.buffer, audio.byteOffset, audio.byteLength)));
  }

  function decode(value) {
    const raw = atob(value);
    const bytes = Uint8Array.from(raw, letter => letter.charCodeAt(0));
    return new Float32Array(bytes.buffer);
  }

  function disconnect(connection) {
    if (!connection) return;
    connection.disposed = true;
    edited.delete(connection);
    clearTimeout(connection.sessionTimer);
    if (connection.node) {
      connection.node.port.onmessage = null;
      if (!connection.slot.instrument) connection.nodes.input.disconnect(connection.node);
      connection.node.disconnect();
      connection.output.disconnect();
    }
    connection.ready.finally(() => request('close', { instance: connection.id }).catch(() => {})).catch(() => {});
  }

  function configure(nodes, slot, context, onError) {
    const info = slot?.native;
    const key = info?.id;
    if (!key || nodes.nativeConnection?.slot !== slot) {
      disconnect(nodes.nativeConnection);
      nodes.nativeConnection = null;
    }
    if (!key || typeof context.startRendering === 'function') return null;
    let connection = nodes.nativeConnection;
    if (!connection) {
      connection = { nodes, slot, id: 'insert-' + (++instanceNumber), busy: 0, disposed: false };
      nodes.nativeConnection = connection;
      connection.ready = (async () => {
        await prepare(context);
        if (connection.disposed) return;
        const frames = bufferFrames();
        const { blockSize, blocks } = bufferModes.get(frames);
        const opened = await request('open', {
          instance: connection.id, plugin: info.id, state: info.state, rate: context.sampleRate,
          instrument: slot.instrument === true, blockSize,
        });
        if (opened.blockSize !== blockSize) throw new Error('플러그인 호스트 버퍼 설정이 일치하지 않습니다.');
        connection.bufferFrames = frames;
        if (connection.disposed) return;
        const node = new AudioWorkletNode(context, 'niemi-native-insert', {
          numberOfInputs: slot.instrument ? 0 : 1, numberOfOutputs: 1,
          outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
          processorOptions: { blockFrames: blockSize, lookaheadBlocks: blocks },
        });
        connection.node = node;
        node.parameters.get('mix').value = slot.mix / 100;
        let deferredMidi = [];
        node.port.onmessage = async ({ data }) => {
          if (connection.disposed) return;
          if (connection.busy >= Math.max(4, blocks)) {
            // Preserve note-offs when rendering misses a block deadline.
            for (const [, status, first, second] of data.midi)
              deferredMidi.push([0, status, first, second]);
            if (deferredMidi.length > 512)
              deferredMidi = Array.from({ length: 16 }, (_, channel) => [0, 0xb0 | channel, 123, 0]);
            return;
          }
          const midi = deferredMidi.length ? [...deferredMidi, ...data.midi].slice(0, 1024) : data.midi;
          deferredMidi = [];
          connection.busy++;
          try {
            const reply = await request('process', { instance: connection.id, audio: encode(data.audio), midi });
            if (connection.disposed) return;
            const audio = decode(reply);
            node.port.postMessage({ sequence: data.sequence, audio }, [audio.buffer]);
          } catch (error) {
            if (connection.disposed) return;
            disconnect(connection);
            if (nodes.nativeConnection === connection) nodes.nativeConnection = null;
            nodes.dry.gain.setTargetAtTime(1, context.currentTime, .01);
            onError(error.message);
          } finally {
            connection.busy--;
          }
        };
        const output = context.createGain();
        connection.output = output;
        output.gain.value = slot.on && slot.mix > 0 ? 1 : 0;
        if (!slot.instrument) nodes.input.connect(node);
        node.connect(output).connect(nodes.out);
        nodes.dry.gain.setTargetAtTime(output.gain.value ? 0 : 1, context.currentTime, .01);
      })().catch(error => {
        if (!connection.disposed) onError(error.message);
      });
    }
    if (connection.node) {
      connection.node.parameters.get('mix').setTargetAtTime(slot.mix / 100, context.currentTime, .01);
      connection.output.gain.setTargetAtTime(slot.on && slot.mix > 0 ? 1 : 0, context.currentTime, .01);
    }
    return connection;
  }

  function onInstrumentKey(handler) {
    bridge.onKey?.(event => {
      for (const [track, { connection }] of instruments) {
        if (connection.id !== event.instance || connection.disposed) continue;
        handler(track, event);
        break;
      }
    });
  }

  function instrument(track, context, destination, onError) {
    const existing = instruments.get(track);
    if (existing && existing.context === context && !existing.connection.disposed) return existing.connection;
    if (existing) disconnect(existing.connection);
    const slot = { native: track.nativeInstrument, instrument: true, on: true, mix: 100 };
    const nodes = { input: context.createGain(), out: destination, dry: context.createGain() };
    const connection = configure(nodes, slot, context, onError);
    if (connection) instruments.set(track, { context, connection });
    return connection;
  }

  function playInstrument(connection, context, note, velocity, at, duration) {
    const id = ++noteNumber;
    const frameAt = time => Math.max(0, Math.round(time * context.sampleRate) - connection.bufferFrames);
    const post = event => {
      if (!connection.disposed) connection.node?.port.postMessage({ event });
    };
    let released = false;
    connection.ready.then(() => {
      if (released) return;
      post({ id, frame: frameAt(at), bytes: [144, note, velocity] });
      if (Number.isFinite(duration)) post({ id, frame: frameAt(at + duration), bytes: [128, note, 0] });
    });
    return {
      start: at,
      end: Number.isFinite(duration) ? at + duration : Infinity,
      nativeRelease(time = context.currentTime) {
        if (released) return;
        released = true;
        post({ id, cancel: true, frame: frameAt(time), bytes: [128, note, 0] });
      },
    };
  }

  function sendInstrumentMidi(connection, bytes) {
    connection.ready.then(() => {
      if (!connection.disposed) connection.node?.port.postMessage({event: {frame: 0, bytes}});
    });
  }

  function syncInstruments(tracks) {
    for (const [track, state] of instruments) if (!tracks.includes(track)) {
      disconnect(state.connection);
      instruments.delete(track);
    }
  }

  function stopInstruments() {
    for (const { connection } of instruments.values()) connection.node?.port.postMessage({ resetMidi: true });
  }

  async function openEditor(connection, onState, onError) {
    await connection.ready;
    if (!connection.node || connection.disposed) throw new Error('플러그인을 열 수 없습니다.');
    await request('editor', { instance: connection.id });
    connection.onState = onState;
    edited.add(connection);
    clearTimeout(connection.sessionTimer);
    const read = async () => {
      if (connection.disposed) return;
      try {
        if (await readState(connection)) connection.sessionTimer = setTimeout(read, 1000);
      } catch (error) { if (!connection.disposed) onError(error.message); }
    };
    void read();
  }

  async function readState(connection) {
    if (connection.disposed) return false;
    const result = await request('state', { instance: connection.id });
    if (connection.disposed) return false;
    if (result.data !== connection.slot.native.state) {
      connection.slot.native.state = result.data;
      connection.onState();
    }
    return result.editorOpen;
  }

  async function flush() {
    await Promise.allSettled(Array.from(edited, readState));
  }

  window.niemiDesktopInserts = Object.freeze({ list, onInstrumentKey, programs, setProgram, latencyHint, useAudioContext, showAudioOptions, configure, disconnect, openEditor, flush, instrument, playInstrument, sendInstrumentMidi, syncInstruments, stopInstruments });
})();
