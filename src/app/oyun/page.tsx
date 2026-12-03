import type { Metadata } from 'next';
import { Game } from '@/components/game/Game';

export const metadata: Metadata = { title: 'Alış-veriş oyunu' };

export default function GamePage() {
  return <Game />;
}
