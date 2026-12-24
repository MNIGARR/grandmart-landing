import { B2B } from '@/components/home/B2B';
import { Campaigns } from '@/components/home/Campaigns';
import { Catalog } from '@/components/home/Catalog';
import { Hero } from '@/components/home/Hero';
import { LoyaltyCard } from '@/components/home/LoyaltyCard';
import { Mascots } from '@/components/home/Mascots';
import { GameTeaser } from '@/components/home/GameTeaser';
import { HomeLease } from '@/components/home/HomeLease';
import { HomePartner } from '@/components/home/HomePartner';
import { HeroIntro } from '@/components/mascot/HeroIntro';

export default function HomePage() {
  return (
    <>
      <HeroIntro />
      <Hero />
      <GameTeaser />
      <Catalog />
      <Campaigns />
      <LoyaltyCard />
      <Mascots />
      <HomePartner />
      <HomeLease />
      <B2B />
    </>
  );
}
