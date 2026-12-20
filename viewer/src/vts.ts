// Link to VTube Studio's plugin API (a WebSocket, ws://localhost:8001 by default), so the whole
// picture follows the avatar: it is pinned either to one point on the model (a spot on an ArtMesh,
// tracked every frame with ArtMeshTrackingEvent: position, rotation and size on screen) or to the
// model as a whole (ModelMovedEvent: only where you drag, turn and zoom it).
//
//   VtsLink      the connection: permission, the token, picking the point, the pose stream
//   PinFollower  the pose, eased, and how fast it is changing (what the branch springs feel)
//   pinDrag      that speed as a pull on one layer's springs: branches trail behind the avatar
//   pinMatrix    the eased pose as a transform of halo space (renderer: u_pin, u_pinT)
//
// Both the token and the pin are ordinary settings (vts.token, vts.pin: hidden rows), so they are
// saved and reach the OBS page through Sprout.exe like any other setting. Only a page with a panel
// asks VTube Studio for permission; the OBS page waits for the token to arrive.

const PLUGIN = { pluginName: 'Sprouting Halo', pluginDeveloper: 'khovretto' };
const POINT_ID = 'sprout-pin';

/** A pose in VTube Studio's units: x, y in -1..1 (left to right, bottom to top of its window),
 *  rot in degrees (clockwise), size in its own units (only ratios are used). */
export interface Pose {
  x: number;
  y: number;
  rot: number;
  size: number;
}

/** The spot on the model, as VTube Studio describes a click on it. */
interface MeshPoint {
  modelID: string;
  artMeshID: string;
  vertexID1: number;
  vertexID2: number;
  vertexID3: number;
  vertexWeight1: number;
  vertexWeight2: number;
  vertexWeight3: number;
  angle: number;
  size: number;
}

export type Pin =
  | { kind: 'point'; point: MeshPoint; ref: Pose }
  | { kind: 'model'; ref: Pose };

const num = (s: string | undefined) => {
  const v = Number(s);
  return Number.isFinite(v) ? v : 0;
};
const f = (v: number) => String(+v.toFixed(5));
const poseText = (p: Pose) => [f(p.x), f(p.y), f(p.rot), f(p.size)];
const poseOf = (a: string[]): Pose => ({ x: num(a[0]), y: num(a[1]), rot: num(a[2]), size: num(a[3]) });

/** vts.pin: fields joined by "|" (no quotes or braces: Sprout.exe keeps settings as raw text).
 *  p|modelID|artMeshID|v1|v2|v3|w1|w2|w3|angle|size|refX|refY|refRot|refSize, or m|refX|refY|refRot|refSize. */
export function parsePin(s: string): Pin | null {
  const a = s.split('|');
  if (a[0] === 'm' && a.length >= 5) return { kind: 'model', ref: poseOf(a.slice(1)) };
  if (a[0] === 'p' && a.length >= 15) {
    let artMeshID = a[2];
    try {
      artMeshID = decodeURIComponent(a[2]);
    } catch {
      /* as it is */
    }
    return {
      kind: 'point',
      point: {
        modelID: a[1], artMeshID,
        vertexID1: num(a[3]), vertexID2: num(a[4]), vertexID3: num(a[5]),
        vertexWeight1: num(a[6]), vertexWeight2: num(a[7]), vertexWeight3: num(a[8]),
        angle: num(a[9]), size: num(a[10]),
      },
      ref: poseOf(a.slice(11)),
    };
  }
  return null;
}

export function formatPin(pin: Pin): string {
  if (pin.kind === 'model') return ['m', ...poseText(pin.ref)].join('|');
  const q = pin.point;
  return ['p', q.modelID, encodeURIComponent(q.artMeshID), q.vertexID1, q.vertexID2, q.vertexID3,
    f(q.vertexWeight1), f(q.vertexWeight2), f(q.vertexWeight3), f(q.angle), f(q.size), ...poseText(pin.ref)].join('|');
}

/** What the link reads and writes in the settings. */
export interface VtsStore {
  /** May this page ask VTube Studio for permission (it has a panel)? */
  canAsk: boolean;
  token(): string;
  setToken(t: string): void;
  pin(): string;
  setPin(s: string): void;
}

type State = 'off' | 'connecting' | 'asking' | 'denied' | 'noToken' | 'signing' | 'ready';
type Msg = { messageType?: string; requestID?: string; data?: Record<string, unknown> };

export class VtsLink {
  state: State = 'off';
  /** Waiting for a click on the avatar in VTube Studio. */
  picking = false;
  /** This VTube Studio cannot track a point on the model (ArtMeshTrackingEvent is missing). */
  noPointTracking = false;
  /** The latest pose of what the pin follows, and when it came (performance.now()). */
  pose: Pose | null = null;
  poseAt = 0;

  private ws?: WebSocket;
  private url = '';
  private retry = 0;
  /** A token VTube Studio turned down: not tried again until it changes. */
  private badToken: string | null = null;
  /** What the event subscriptions were last set up for. */
  private subscribed = '';
  /** A point just clicked: it becomes the pin with the first pose that comes for it. */
  private pending: MeshPoint | null = null;
  private wantModelPin = false;
  private pointFound = true;
  private modelLoaded = true;

  /** A parameter to read (halo2.param): '' = none. An input parameter (tracking, or one a plugin
   *  added) is asked for by name; a name VTube Studio does not know that way is looked up among
   *  the loaded model's Live2D parameters. Asked ten times a second: there is no event for it. */
  paramName = '';
  /** Its value now (null: not known, or no such parameter). */
  paramValue: number | null = null;
  private paramFrom: 'input' | 'live2d' = 'input';
  private paramAsked = 0;
  private paramSeen = 0;

  constructor(private store: VtsStore) {}

  /** Call every frame: keeps the connection and the subscriptions in step with the settings. */
  update(enabled: boolean, port: number) {
    const url = enabled ? `ws://localhost:${Math.round(port)}` : '';
    if (url !== this.url) {
      this.url = url;
      this.close();
      this.state = 'off';
      this.badToken = null;
      if (url) this.connect();
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    // The token arrived from another page (or changed): sign in with it.
    if ((this.state === 'noToken' || this.state === 'denied') && this.store.token() && this.store.token() !== this.badToken) this.signIn();
    if (this.state === 'ready') {
      this.subscribe();
      this.askParam();
    }
  }

  private askParam() {
    const now = performance.now();
    if (now - this.paramSeen > 1500) this.paramValue = null; // no answer for a while: not known
    if (!this.paramName || now - this.paramAsked < 100) return;
    this.paramAsked = now;
    if (this.paramFrom === 'input') this.send('ParameterValueRequest', 'param', { name: this.paramName });
    else this.send('Live2DParameterListRequest', 'param-l2d');
  }

  /** Read this parameter from now on ('' = none). */
  watch(name: string) {
    name = name.trim();
    if (name === this.paramName) return;
    this.paramName = name;
    this.paramValue = null;
    this.paramFrom = 'input';
  }

  /** The pin as the settings have it (null: nothing to follow). */
  get pin(): Pin | null {
    return parsePin(this.store.pin());
  }

  /** The pose stream is alive (a pose in the last second). */
  get following(): boolean {
    return this.state === 'ready' && !!this.pose && performance.now() - this.poseAt < 1000 && !!this.pin;
  }

  // ---- What the panel's buttons do ----

  /** Pin to a point: the next click on the avatar in VTube Studio's window chooses it. */
  pick() {
    this.again();
    this.picking = true;
    this.pending = null;
  }

  /** Follow the model as a whole, from where it is now. */
  followModel() {
    this.again();
    this.picking = false;
    this.pending = null;
    this.wantModelPin = true;
    if (this.state === 'ready') this.send('CurrentModelRequest', 'model-now');
  }

  /** The avatar as it is right now is where the picture fits it ("Fit to avatar" was done here). */
  recentre() {
    const pin = this.pin;
    if (!pin || !this.pose) return false;
    this.store.setPin(formatPin({ ...pin, ref: { ...this.pose } }));
    return true;
  }

  unpin() {
    this.picking = false;
    this.pending = null;
    this.wantModelPin = false;
    this.store.setPin('');
  }

  /** One line for the panel. */
  status(port: number): string {
    switch (this.state) {
      case 'off': return 'off';
      case 'connecting': return `waiting for VTube Studio (:${port})`;
      case 'asking': return 'allow "Sprouting Halo" in VTube Studio';
      case 'denied': return 'VTube Studio said no (press a pin button to ask again)';
      case 'noToken': return 'waiting for permission (open the panel in a browser)';
      case 'signing': return 'signing in';
    }
    if (this.picking) return 'click your avatar in VTube Studio';
    return this.pinStatus() + (this.paramName ? ` · ${this.paramName} ${this.paramValue === null ? 'not found' : +this.paramValue.toFixed(2)}` : '');
  }

  private pinStatus(): string {
    const pin = this.pin;
    if (this.noPointTracking && pin?.kind !== 'model') return 'this VTube Studio cannot pin to a point (use Follow the whole model)';
    if (!pin) return 'connected, not pinned';
    if (!this.modelLoaded) return 'no model loaded';
    if (pin.kind === 'model') return 'following the model';
    if (this.noPointTracking) return 'this VTube Studio cannot track a point (follow the model instead)';
    if (!this.pointFound) return 'pin point not on this model (pin again)';
    return this.following ? 'pinned to a point' : 'pinned, waiting for the avatar';
  }

  // ---- Connection ----

  private close() {
    clearTimeout(this.retry);
    const ws = this.ws;
    this.ws = undefined;
    ws?.close();
    this.subscribed = '';
    this.pose = null;
  }

  private connect() {
    this.state = 'connecting';
    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.noPointTracking = false;
      if (this.store.token() && this.store.token() !== this.badToken) this.signIn();
      else this.askToken();
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws || typeof ev.data !== 'string') return;
      try {
        this.receive(JSON.parse(ev.data));
      } catch {
        /* not ours */
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = undefined;
      this.subscribed = '';
      this.pose = null;
      this.scheduleRetry();
    };
  }

  private scheduleRetry() {
    this.state = 'connecting';
    clearTimeout(this.retry);
    this.retry = window.setTimeout(() => this.url && this.connect(), 2000);
  }

  private send(messageType: string, requestID: string, data?: unknown) {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ apiName: 'VTubeStudioPublicAPI', apiVersion: '1.0', requestID, messageType, data }));
  }

  private askToken() {
    if (!this.store.canAsk) {
      this.state = 'noToken';
      return;
    }
    this.state = 'asking';
    this.send('AuthenticationTokenRequest', 'token', PLUGIN);
  }

  private signIn() {
    this.state = 'signing';
    this.send('AuthenticationRequest', 'auth', { ...PLUGIN, authenticationToken: this.store.token() });
  }

  /** After a "no": a button press asks again. */
  private again() {
    if (this.state === 'denied') this.askToken();
  }

  // ---- Events ----

  private event(eventName: string, subscribe: boolean, config: unknown = {}) {
    this.send('EventSubscriptionRequest', 'sub-' + eventName, { eventName, subscribe, config });
  }

  /** Subscribe to what the pin (or a pick in progress) needs; unsubscribe from the rest. */
  private subscribe() {
    const pin = this.pin;
    const point = this.pending ?? (pin?.kind === 'point' ? pin.point : null);
    const pointKey = point ? JSON.stringify(point) : '';
    const want = [this.picking ? 'click' : '', pointKey ? 'point:' + pointKey : '', !point && pin?.kind === 'model' ? 'model' : ''].join(';');
    if (want === this.subscribed) return;
    const had = this.subscribed.split(';');
    const now = want.split(';');
    this.subscribed = want;
    if (now[0] !== (had[0] ?? '')) this.event('ModelClickedEvent', !!now[0], { onlyClicksOnModel: true });
    if (now[1] !== (had[1] ?? '')) {
      this.pose = null;
      this.pointFound = true;
      this.event('ArtMeshTrackingEvent', !!point, point
        ? { frequency: 60, trackingPoints: [{ trackingPointID: POINT_ID, artMeshCoords: point, visualize: false }] } : {});
    }
    if (now[2] !== (had[2] ?? '')) {
      this.pose = null;
      this.event('ModelMovedEvent', !!now[2]);
    }
    if (now[1] !== (had[1] ?? '') || now[2] !== (had[2] ?? '')) this.event('ModelLoadedEvent', !!(now[1] || now[2]));
  }

  private receive(m: Msg) {
    const d = m.data ?? {};
    switch (m.messageType) {
      case 'AuthenticationTokenResponse':
        if (typeof d.authenticationToken === 'string' && d.authenticationToken) {
          this.badToken = null;
          this.store.setToken(d.authenticationToken);
          this.signIn();
        }
        break;
      case 'AuthenticationResponse':
        if (d.authenticated === true) {
          this.state = 'ready';
          if (this.wantModelPin) this.send('CurrentModelRequest', 'model-now');
        } else {
          // The token is no longer good (revoked, or VTube Studio's settings were reset).
          this.badToken = this.store.token();
          this.askToken();
        }
        break;
      case 'APIError':
        if (m.requestID === 'token') this.state = 'denied';
        else if (m.requestID === 'auth') {
          this.badToken = this.store.token();
          this.askToken();
        } else if (m.requestID === 'sub-ArtMeshTrackingEvent' && this.subscribed.split(';')[1]) {
          this.noPointTracking = true;
          this.pending = null;
        } else if (m.requestID === 'model-now') this.wantModelPin = false;
        else if (m.requestID === 'param') this.paramFrom = 'live2d'; // not an input parameter
        else if (m.requestID === 'param-l2d') this.paramFrom = 'input'; // no model: ask the other way again
        break;
      case 'ParameterValueResponse':
        if (d.name === this.paramName && typeof d.value === 'number') {
          this.paramValue = d.value;
          this.paramSeen = performance.now();
        }
        break;
      case 'Live2DParameterListResponse': {
        const list = (Array.isArray(d.parameters) ? d.parameters : []) as { name?: string; value?: number }[];
        const hit = list.find((q) => q.name === this.paramName);
        if (hit && typeof hit.value === 'number') {
          this.paramValue = hit.value;
          this.paramSeen = performance.now();
        } else this.paramFrom = 'input';
        break;
      }
      case 'ModelClickedEvent': {
        if (!this.picking) break;
        const hits = (Array.isArray(d.artMeshHits) ? d.artMeshHits : []) as { artMeshOrder?: number; isMasked?: boolean; hitInfo?: MeshPoint }[];
        hits.sort((a, b) => (a.artMeshOrder ?? 0) - (b.artMeshOrder ?? 0));
        const hit = (hits.find((h) => !h.isMasked && h.hitInfo) ?? hits.find((h) => h.hitInfo))?.hitInfo;
        if (!hit || typeof hit.artMeshID !== 'string') break;
        this.picking = false;
        this.wantModelPin = false;
        const clicked: MeshPoint = {
          modelID: String(hit.modelID ?? d.loadedModelID ?? ''), artMeshID: hit.artMeshID,
          vertexID1: num(String(hit.vertexID1)), vertexID2: num(String(hit.vertexID2)), vertexID3: num(String(hit.vertexID3)),
          vertexWeight1: num(String(hit.vertexWeight1)), vertexWeight2: num(String(hit.vertexWeight2)), vertexWeight3: num(String(hit.vertexWeight3)),
          angle: num(String(hit.angle)), size: num(String(hit.size)),
        };
        // In the pin's own rounding, so the subscription is the same before and after it is saved.
        const round = parsePin(formatPin({ kind: 'point', point: clicked, ref: { x: 0, y: 0, rot: 0, size: 1 } }));
        this.pending = round?.kind === 'point' ? round.point : clicked;
        this.subscribe();
        break;
      }
      case 'ArtMeshTrackingEvent': {
        if (d.modelLoaded === false) {
          this.modelLoaded = false;
          break;
        }
        this.modelLoaded = true;
        const pts = (Array.isArray(d.trackingPoints) ? d.trackingPoints : []) as { trackingPointID?: string; position?: { x?: number; y?: number }; rotation?: number; size?: number }[];
        const pt = pts.find((q) => q.trackingPointID === POINT_ID);
        this.pointFound = !!pt;
        if (!pt || typeof pt.position?.x !== 'number' || typeof pt.position?.y !== 'number') break;
        this.setPose({ x: pt.position.x, y: pt.position.y, rot: num(String(pt.rotation)), size: Math.max(1e-6, num(String(pt.size))) });
        if (this.pending) {
          // The point just picked: it is the pin from here, and here is where the picture fits.
          const point = this.pending;
          this.pending = null;
          this.store.setPin(formatPin({ kind: 'point', point, ref: { ...this.pose! } }));
        }
        break;
      }
      case 'ModelMovedEvent': {
        const mp = d.modelPosition as { positionX?: number; positionY?: number; rotation?: number; size?: number } | undefined;
        if (!mp || typeof mp.positionX !== 'number' || typeof mp.positionY !== 'number') break;
        this.modelLoaded = true;
        this.setPose({ x: mp.positionX, y: mp.positionY, rot: num(String(mp.rotation)), size: num(String(mp.size)) });
        break;
      }
      case 'CurrentModelResponse': {
        if (m.requestID !== 'model-now' || !this.wantModelPin) break;
        this.wantModelPin = false;
        const mp = d.modelPosition as { positionX?: number; positionY?: number; rotation?: number; size?: number } | undefined;
        if (d.modelLoaded !== true || !mp) break;
        this.store.setPin(formatPin({ kind: 'model', ref: { x: num(String(mp.positionX)), y: num(String(mp.positionY)), rot: num(String(mp.rotation)), size: num(String(mp.size)) } }));
        break;
      }
      case 'ModelLoadedEvent':
        this.modelLoaded = d.modelLoaded === true;
        break;
    }
  }

  private setPose(p: Pose) {
    this.pose = p;
    this.poseAt = performance.now();
  }
}

/** How far the avatar is from where the picture was fitted to it (what the picture is moved by). */
export interface PinOffset {
  /** VTube Studio units (half-windows). */
  dx: number;
  dy: number;
  /** Degrees, clockwise. */
  rot: number;
  /** Natural log of the size ratio. */
  logSize: number;
}

const wrapDeg = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

export class PinFollower implements PinOffset {
  dx = 0;
  dy = 0;
  rot = 0;
  logSize = 0;
  /** Still catching up, or the avatar is moving: draw at the full rate. */
  moving = false;
  /** How fast the offset changes, eased over about 0.1 s (per second; units as above). */
  vx = 0;
  vy = 0;
  vRot = 0;
  vLogSize = 0;
  private fresh = true;

  /** One step toward the pose (null: back to where the picture sits unpinned). smooth = seconds. */
  update(dt: number, pin: Pin | null, pose: Pose | null, smooth: number) {
    let tx = 0, ty = 0, tr = 0, ts = 0;
    if (pin && pose) {
      tx = pose.x - pin.ref.x;
      ty = pose.y - pin.ref.y;
      tr = wrapDeg(pose.rot - pin.ref.rot);
      // The model's own "size" (-100..100) is not a scale VTube Studio documents: point pins only.
      if (pin.kind === 'point' && pose.size > 0 && pin.ref.size > 0) ts = Math.log(pose.size / pin.ref.size);
    }
    const k = smooth > 1e-4 ? 1 - Math.exp(-dt / smooth) : 1;
    const ex = tx - this.dx, ey = ty - this.dy, er = wrapDeg(tr - this.rot), es = ts - this.logSize;
    this.dx += ex * k;
    this.dy += ey * k;
    this.rot = wrapDeg(this.rot + er * k);
    this.logSize += es * k;
    // Speed, for the physics. A pose that appears or goes (pinned, re-centred, connection lost) is
    // a jump, not a movement: nothing is thrown about by it.
    const live = !!(pin && pose);
    const jump = this.fresh || !live || Math.abs(ex) + Math.abs(ey) > 0.5 || Math.abs(er) > 60;
    this.fresh = !live;
    if (dt > 1e-4) {
      const kv = 1 - Math.exp(-dt / 0.1);
      const to = (v: number, d: number) => v + ((jump ? 0 : d / dt) - v) * kv;
      this.vx = to(this.vx, ex * k);
      this.vy = to(this.vy, ey * k);
      this.vRot = to(this.vRot, er * k);
      this.vLogSize = to(this.vLogSize, es * k);
    }
    this.moving = Math.abs(ex) + Math.abs(ey) > 2e-4 || Math.abs(er) > 0.02 || Math.abs(es) > 2e-4;
  }

  get identity() {
    return Math.abs(this.dx) + Math.abs(this.dy) < 1e-6 && Math.abs(this.rot) < 1e-4 && Math.abs(this.logSize) < 1e-6;
  }
}

/** The pin as a transform of halo space: P' = M P + T (M columns: [a, b], [c, d]). */
export interface PinTransform {
  a: number;
  b: number;
  c: number;
  d: number;
  tx: number;
  ty: number;
  /** The scale in M. */
  k: number;
}

/**
 * view: halo-space centre (cx, cy) and half-extents (hw, hh) of the frame. VTube Studio's window is
 * taken to fill the same frame (its source and this one both cover the OBS canvas), so its -1..1
 * maps onto it; `gains` (move, rotate, size) make up for a source that is scaled or cropped.
 */
export function pinMatrix(o: PinOffset, ref: Pose, view: { cx: number; cy: number; hw: number; hh: number },
                          gains: { move: number; rotate: number; size: number }): PinTransform {
  // Where the pin sat when the picture was fitted, and where it is now.
  const ax0 = view.cx + ref.x * view.hw, ay0 = view.cy + ref.y * view.hh;
  const ax = ax0 + gains.move * o.dx * view.hw, ay = ay0 + gains.move * o.dy * view.hh;
  const th = (-gains.rotate * o.rot * Math.PI) / 180; // VTube Studio turns clockwise; halo space counter-clockwise
  const k = Math.exp(gains.size * o.logSize);
  const a = k * Math.cos(th), b = k * Math.sin(th), c = -b, d = a;
  return { a, b, c, d, tx: ax - (a * ax0 + c * ay0), ty: ay - (b * ax0 + d * ay0), k };
}

/** Radians of lean per halo radius per second of movement, at vts.sway 1. */
const DRAG = 0.16;
/** The most the avatar's movement leans a layer (radians). */
const DRAG_MAX = 0.6;

/**
 * Physics, step one: the pull of the avatar's movement on a layer's springs (motion.ts), as a lean
 * in halo space (radians at the tips). A layer is dragged through the air by the pin: it leans
 * against the way its middle is moving, and the springs make it swing back when the avatar stops.
 * (px, py): the layer's middle, halo space, as fitted. Moving the model drags every layer the same
 * way; tilting drags the two sides opposite ways; growing blows them outward.
 */
export function pinDrag(o: PinFollower, ref: Pose, view: { cx: number; cy: number; hw: number; hh: number },
                        gains: { move: number; rotate: number; size: number; sway: number; swayTurn: number },
                        px: number, py: number): [number, number] {
  if (gains.sway <= 0) return [0, 0];
  const th = (-gains.rotate * o.rot * Math.PI) / 180, k = Math.exp(gains.size * o.logSize);
  // The pin's own speed on screen, in the picture's frame (before the pin turns and scales it).
  const sx = gains.move * o.vx * view.hw, sy = gains.move * o.vy * view.hh;
  const c = Math.cos(th) / k, s = Math.sin(th) / k;
  let vx = c * sx + s * sy, vy = -s * sx + c * sy;
  // Turning and growing about the pin: the further out the layer, the faster it moves.
  const rx = px - (view.cx + ref.x * view.hw), ry = py - (view.cy + ref.y * view.hh);
  const w = (-gains.rotate * o.vRot * Math.PI) / 180 * gains.swayTurn, g = gains.size * o.vLogSize * gains.swayTurn;
  vx += -w * ry + g * rx;
  vy += w * rx + g * ry;
  let fx = -DRAG * gains.sway * vx, fy = -DRAG * gains.sway * vy;
  const m = Math.hypot(fx, fy);
  if (m > DRAG_MAX) {
    fx *= DRAG_MAX / m;
    fy *= DRAG_MAX / m;
  }
  return [fx, fy];
}
