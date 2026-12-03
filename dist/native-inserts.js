(() => {
  'use strict';
  const bridge = window.niemiNativePlugins;
  if (!bridge) return;

  const installed = new WeakMap();
  const edited = new Set();
  let instanceNumber = 0;
  let scanPromise;

  const request = (command, args) => bridge.request(command, args);
  const prepare = context => {
    if (!installed.has(context)) installed.set(context, context.audioWorklet.addModule('./native-insert-worklet.js'));
    return installed.get(context);
  };
  function list() {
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
      connection.nodes.input.disconnect(connection.node);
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
        await request('open', { instance: connection.id, plugin: info.id, state: info.state, rate: context.sampleRate });
        if (connection.disposed) return;
        const node = new AudioWorkletNode(context, 'niemi-native-insert', {
          numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
        });
        connection.node = node;
        node.parameters.get('mix').value = slot.mix / 100;
        node.port.onmessage = async ({ data }) => {
          if (connection.disposed || connection.busy >= 4) return;
          connection.busy++;
          try {
            const reply = await request('process', { instance: connection.id, audio: encode(data.audio) });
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
        nodes.input.connect(node).connect(output).connect(nodes.out);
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

  window.niemiDesktopInserts = Object.freeze({ list, configure, disconnect, openEditor, flush });
})();
