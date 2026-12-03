import { B2B } from '@/components/home/B2B';
import { Campaigns } from '@/components/home/Campaigns';
import { Catalog } from '@/components/home/Catalog';
import { Hero } from '@/components/home/Hero';
import { LoyaltyCard } from '@/components/home/LoyaltyCard';
import { GameTeaser } from '@/components/home/GameTeaser';

export default function HomePage() {
  return (
    <>
      <Hero />
      <GameTeaser />
      <Catalog />
      <Campaigns />
      <LoyaltyCard />
      <B2B />
    </>
  );
}
