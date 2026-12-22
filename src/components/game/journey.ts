export const outfits = [
  { name: 'Dəniz', shirt: '#147979', jeans: '#233953', stripe: '#f2dfb4' },
  { name: 'Albalı', shirt: '#b52a46', jeans: '#353239', stripe: '#b52a46' },
  { name: 'Günəş', shirt: '#eda837', jeans: '#315a84', stripe: '#fff3d8' },
] as const;

export const routeLength = 210;
export const roadX = (m: number) => 6 * (1 - Math.cos(2 * Math.PI * m / routeLength));

/** Duration in seconds for automatic transitions. All other steps wait for the player. */
const animation = {
  rising: [2.1, 'room'],
  approaching: [1.35, 'wardrobe'],
  collecting: [1.85, 'keys'],
  leaving: [1.6, 'street'],
  boarding: [1.35, 'car'],
  exiting: [1.3, 'entrance'],
  entering: [3.6, 'inside'],
} as const;
const actions = {
  sleep: 'rising', room: 'approaching', wardrobe: 'dressed', dressed: 'collecting',
  keys: 'leaving', street: 'boarding', car: 'navigator', navigator: 'route',
  route: 'driving', arrived: 'exiting', entrance: 'entering',
} as const;
export type Phase = keyof typeof animation | keyof typeof actions | 'driving' | 'inside';
export type Control = 'gas' | 'brake' | 'left' | 'right';
type Overlay = 'phone' | 'menu' | null;
export type JourneyView = {
  phase: Phase;
  overlay: Overlay;
  outfit: number;
  kmh: number;
  remaining: number;
};

export const canPhone = (phase: Phase) => ['room', 'dressed', 'keys', 'street', 'entrance'].includes(phase);

export class Journey {
  private view: JourneyView = { phase: 'sleep', overlay: null, outfit: 0, kmh: 0, remaining: routeLength };
  private listeners = new Set<() => void>();
  private elapsed = 0;
  readonly controls = new Set<Control>();
  speed = 0;
  distance = 0;
  offset = 0;
  steering = 0;
  fraction = 0;

  snapshot = () => this.view;
  subscribe = (notify: () => void) => {
    this.listeners.add(notify);
    return () => { this.listeners.delete(notify); };
  };
  private update(change: Partial<JourneyView>) {
    this.view = { ...this.view, ...change };
    this.listeners.forEach((notify) => notify());
  }
  private move(phase: Phase) {
    this.controls.clear();
    this.elapsed = this.fraction = 0;
    this.update({ phase });
  }
  overlay(overlay: Overlay) {
    if (overlay === 'phone' && !canPhone(this.view.phase)) return;
    this.controls.clear();
    this.update({ overlay });
  }
  choose(outfit: number) {
    if (this.view.phase === 'wardrobe' && outfits[outfit]) this.update({ outfit });
  }
  act() {
    const { phase, overlay } = this.view;
    if (overlay || !(phase in actions)) return;
    this.move(actions[phase as keyof typeof actions]);
  }
  tick(dt: number, reduce: boolean) {
    const { phase, overlay } = this.view;
    if (overlay) return;
    if (phase in animation) {
      const [duration, next] = animation[phase as keyof typeof animation];
      this.elapsed += dt;
      this.fraction = reduce ? 1 : Math.min(1, this.elapsed / duration);
      if (this.fraction >= 1) this.move(next);
    } else if (phase === 'driving') {
      this.drive(dt);
    }
  }
  private drive(dt: number) {
    const remaining = routeLength - this.distance;
    const accel = this.controls.has('brake') ? -10 : this.controls.has('gas') ? 4.6 : -2.8;
    // Lane assistance follows the bends. Ease into the parking bay on the final approach.
    this.speed = Math.max(0, Math.min(15, this.speed + accel * dt, Math.sqrt(12 * remaining)));
    this.distance = Math.min(routeLength, this.distance + this.speed * dt);
    const steer = Number(this.controls.has('right')) - Number(this.controls.has('left'));
    this.steering += (steer - this.steering) * (1 - Math.exp(-9 * dt));
    const limit = 2.25 * Math.min(1, (routeLength - this.distance) / 18);
    this.offset = Math.max(-limit, Math.min(limit, this.offset + this.steering * this.speed * dt * 0.29));
    if (this.distance >= routeLength - 0.01) {
      this.distance = routeLength;
      this.speed = this.steering = this.offset = 0;
      this.move('arrived');
    }
    const kmh = Math.round(this.speed * 3.6);
    const metres = Math.ceil(routeLength - this.distance);
    if (this.view.kmh !== kmh || this.view.remaining !== metres) this.update({ kmh, remaining: metres });
  }
}
