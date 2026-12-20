// A stand-in for VTube Studio's plugin API, to try "Follow the avatar" without VTube Studio:
//
//   node tools/fake_vts.mjs [--port 8001] [--deny] [--no-tracking] [--still]
//
// It allows the plugin at once (--deny: says no), "clicks" the avatar's head 1.5 s after a viewer
// asks for a click, and moves a made-up model: it drifts, turns and zooms slowly, and its head
// tilts faster on top of that. --no-tracking: an older VTube Studio that cannot track a point
// (only "Follow the whole model" works). --still: nothing moves.
// Parameters, for the second halo: the input parameter "HaloSwitch" flips between 0 and 1 every
// 4 s, the Live2D parameter "ParamForm" every 6 s.
// Only the messages the viewer uses (viewer/src/vts.ts) are answered. No dependencies.

import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';

const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const port = Number(args[args.indexOf('--port') + 1]) || 8001;
const ASPECT = 16 / 9;
const MODEL_ID = 'fa4efa4efa4efa4efa4efa4efa4efa4e';
const tokens = new Set();
const t0 = Date.now();

/** The made-up model at time t (s): its placement, and the tracked point on its head. */
function scene(t) {
  if (flag('still')) t = 0;
  const model = {
    positionX: 0.25 * Math.sin(0.5 * t), positionY: 0.08 * Math.sin(0.8 * t),
    rotation: (360 + 8 * Math.sin(0.7 * t)) % 360, size: -60 + 10 * Math.sin(0.3 * t),
  };
  const scale = 1 + 0.15 * Math.sin(0.3 * t); // what "size" does to the picture
  const tilt = 12 * Math.sin(1.7 * t); // the head, on top of the model's own turn (degrees, clockwise)
  const rot = (deg, x, y) => {
    const a = (-deg * Math.PI) / 180; // clockwise
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  };
  // In window-height units about the model's middle: the neck, then the head point above it.
  const [nx, ny] = rot(model.rotation, 0, 0.3 * scale);
  const [hx, hy] = rot(model.rotation + tilt, 0, 0.25 * scale);
  return {
    model,
    point: {
      position: { x: model.positionX + (nx + hx) / ASPECT, y: model.positionY + ny + hy },
      rotation: (360 + model.rotation + tilt) % 360, size: 0.1 * scale,
    },
  };
}

const server = createServer((_, res) => res.writeHead(426).end('WebSocket only'));
server.on('upgrade', (req, socket) => {
  const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const c = { socket, authed: false, timers: new Map(), lastModel: '' };
  console.log('viewer connected');
  const send = (messageType, requestID, data) => {
    if (socket.destroyed) return;
    const body = Buffer.from(JSON.stringify({ apiName: 'VTubeStudioPublicAPI', apiVersion: '1.0', timestamp: Date.now(), requestID, messageType, data }));
    const head = body.length < 126 ? Buffer.from([0x81, body.length])
      : body.length < 65536 ? Buffer.from([0x81, 126, body.length >> 8, body.length & 255])
        : Buffer.concat([Buffer.from([0x81, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(body.length)); return b; })()]);
    socket.write(Buffer.concat([head, body]));
  };
  const error = (requestID, errorID, message) => send('APIError', requestID, { errorID, message });
  const stop = (name) => {
    clearInterval(c.timers.get(name));
    clearTimeout(c.timers.get(name));
    c.timers.delete(name);
  };
  const now = () => (Date.now() - t0) / 1000;

  function subscribe(id, d) {
    const name = d.eventName;
    stop(name);
    if (d.subscribe) {
      if (name === 'ArtMeshTrackingEvent') {
        if (flag('no-tracking')) return error(id, 100000, 'Unknown event: ArtMeshTrackingEvent');
        const pts = d.config?.trackingPoints ?? [];
        let n = 0;
        c.timers.set(name, setInterval(() => send(name, 'event', {
          modelLoaded: true, modelID: MODEL_ID, windowSize: { x: 1920, y: 1080 }, subscribedPointsCount: pts.length,
          foundPointsCount: pts.length, eventCounter: n++,
          trackingPoints: pts.filter((p) => p.artMeshCoords?.modelID === MODEL_ID)
            .map((p) => ({ trackingPointID: p.trackingPointID, artMeshVisible: true, ...scene(now()).point })),
        }), 1000 / Math.min(60, Math.max(1, d.config?.frequency ?? 30))));
      } else if (name === 'ModelMovedEvent') {
        c.lastModel = '';
        c.timers.set(name, setInterval(() => {
          const modelPosition = scene(now()).model, key = JSON.stringify(modelPosition);
          if (key === c.lastModel) return;
          c.lastModel = key;
          send(name, 'event', { modelID: MODEL_ID, modelName: 'Fake model', modelPosition });
        }, 1000 / 60));
      } else if (name === 'ModelClickedEvent') {
        console.log('a viewer waits for a click: clicking the head in 1.5 s');
        c.timers.set(name, setTimeout(() => send(name, 'event', {
          modelLoaded: true, loadedModelID: MODEL_ID, loadedModelName: 'Fake model', modelWasClicked: true, mouseButtonID: 0,
          clickPosition: { x: 960, y: 300 }, windowSize: { x: 1920, y: 1080 }, clickedArtMeshCount: 1,
          artMeshHits: [{ artMeshOrder: 0, isMasked: false, hitInfo: {
            modelID: MODEL_ID, artMeshID: 'ArtMesh_hair front', angle: 12.5, size: 0.42,
            vertexID1: 12, vertexID2: 13, vertexID3: 27, vertexWeight1: 0.2, vertexWeight2: 0.5, vertexWeight3: 0.3,
          } }],
        }), 1500));
      }
    }
    send('EventSubscriptionResponse', id, { subscribedEventCount: c.timers.size, subscribedEvents: [...c.timers.keys()] });
  }

  function handle(m) {
    const id = m.requestID, d = m.data ?? {};
    if (m.messageType === 'AuthenticationTokenRequest') {
      console.log(`"${d.pluginName}" by ${d.pluginDeveloper} asks for permission: ${flag('deny') ? 'no' : 'yes'}`);
      return setTimeout(() => {
        if (flag('deny')) return error(id, 50, 'User has denied API access for your plugin.');
        const authenticationToken = randomBytes(24).toString('hex');
        tokens.add(authenticationToken);
        send('AuthenticationTokenResponse', id, { authenticationToken });
      }, 500);
    }
    if (m.messageType === 'AuthenticationRequest') {
      c.authed = tokens.has(d.authenticationToken);
      console.log('sign-in: ' + (c.authed ? 'ok' : 'unknown token'));
      return send('AuthenticationResponse', id, { authenticated: c.authed, reason: c.authed ? 'Token valid.' : 'Token invalid.' });
    }
    if (!c.authed) return error(id, 8, 'Not authenticated.');
    if (m.messageType === 'CurrentModelRequest')
      return send('CurrentModelResponse', id, { modelLoaded: true, modelName: 'Fake model', modelID: MODEL_ID, modelPosition: scene(now()).model });
    if (m.messageType === 'EventSubscriptionRequest') return subscribe(id, d);
    if (m.messageType === 'ParameterValueRequest') {
      if (d.name !== 'HaloSwitch') return error(id, 500, 'Parameter not found: ' + d.name);
      return send('ParameterValueResponse', id, { name: d.name, addedBy: 'Fake plugin', value: Math.floor(now() / 4) % 2, min: 0, max: 1, defaultValue: 0 });
    }
    if (m.messageType === 'Live2DParameterListRequest')
      return send('Live2DParameterListResponse', id, { modelLoaded: true, modelName: 'Fake model', modelID: MODEL_ID, parameters: [
        { name: 'ParamAngleX', value: 30 * Math.sin(now()), min: -30, max: 30, defaultValue: 0 },
        { name: 'ParamForm', value: Math.floor(now() / 6) % 2, min: 0, max: 1, defaultValue: 0 },
      ] });
    error(id, 1, 'Not in the fake: ' + m.messageType);
  }

  let buf = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      let len = buf[1] & 127, at = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        at = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        at = 10;
      }
      const masked = (buf[1] & 128) !== 0, end = at + (masked ? 4 : 0) + len;
      if (buf.length < end) return;
      const op = buf[0] & 15, payload = Buffer.from(buf.subarray(end - len, end));
      if (masked) for (let i = 0; i < len; i++) payload[i] ^= buf[at + (i & 3)];
      buf = buf.subarray(end);
      if (op === 8) return socket.end();
      if (op !== 1) continue;
      try {
        handle(JSON.parse(payload.toString('utf8')));
      } catch (e) {
        console.log('bad message: ' + e.message);
      }
    }
  });
  const gone = () => {
    for (const name of [...c.timers.keys()]) stop(name);
  };
  socket.on('close', () => {
    gone();
    console.log('viewer gone');
  });
  socket.on('error', gone);
});
server.listen(port, '127.0.0.1', () => console.log(`fake VTube Studio API on ws://localhost:${port}`));
