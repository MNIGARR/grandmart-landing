/** CSS quarter turns. Screen coordinates have a downward Y axis. */
export type Turn = -1 | 0 | 1;

export function toggleTurn(turn: Turn, landscape: boolean): Turn {
  return turn ? 0 : landscape ? -1 : 1;
}

/** Undo the visual rotation before interpreting joystick or camera movement. */
export function localVector(x: number, y: number, turn: Turn) {
  if (turn === 1) return { x: y, y: -x };
  if (turn === -1) return { x: -y, y: x };
  return { x, y };
}

/** First normalize in the visible rectangle, then undo rotation and flip Y for WebGL. */
export function pickPoint(x: number, y: number, rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>, turn: Turn) {
  if (!x && !y) return { x: 0, y: 0 };
  const p = localVector((2 * (x - rect.left)) / rect.width - 1, (2 * (y - rect.top)) / rect.height - 1, turn);
  return { x: p.x, y: -p.y };
}
