import { Glyph } from './Glyph';

/** Oyunun ilk saniyələrində (yalnız siçanlı cihazda) görünən idarəetmə ipucları */
export function ControlHints() {
  return (
    <div className="game__hints" aria-hidden="true">
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Gəzmək</span>
      <span><kbd className="game__kbd-ico"><Glyph name="mouse" /></kbd> Baxmaq</span>
      <span><kbd>Klik</kbd> Götürmək</span>
      <span><kbd>Backspace</kbd> Geri qoymaq</span>
      <span><kbd>Esc</kbd> Fasilə</span>
    </div>
  );
}
