/** Məhsulu qövslə arabaya uçurur (WAAPI, ~650ms, fırlanaraq kiçilir). */
export function flyToCart(imgSrc: string, from: DOMRect, size: number, done: () => void): void {
  const target = document.getElementById('cartLoad')?.getBoundingClientRect();
  if (!target) {
    done();
    return;
  }
  const sx = from.left + from.width / 2;
  const sy = from.top + from.height / 2;
  const tx = target.left + target.width / 2;
  const ty = target.top + target.height * 0.6;
  const cx = (sx + tx) / 2;
  const cy = Math.min(sy, ty) - 140 - Math.abs(tx - sx) * 0.08;

  const el = document.createElement('div');
  el.className = 'fly';
  el.style.fontSize = `${size}px`;
  const img = document.createElement('img');
  img.className = 'pimg';
  img.src = imgSrc;
  img.alt = '';
  img.draggable = false;
  el.appendChild(img);
  document.body.appendChild(el);

  const steps = 16;
  const frames: Keyframe[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const u = 1 - t;
    const x = u * u * sx + 2 * u * t * cx + t * t * tx;
    const y = u * u * sy + 2 * u * t * cy + t * t * ty;
    frames.push({
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${380 * t}deg) scale(${1 - 0.72 * t})`,
      opacity: t > 0.92 ? 0.6 : 1
    });
  }
  const anim = el.animate(frames, { duration: 650, easing: 'cubic-bezier(.35, .1, .55, 1)', fill: 'forwards' });
  anim.onfinish = () => {
    el.remove();
    done();
  };
}
