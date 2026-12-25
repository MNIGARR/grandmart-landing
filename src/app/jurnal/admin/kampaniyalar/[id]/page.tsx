import { CampaignEdit } from '@/components/flyer/admin/CampaignEdit';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  return <CampaignEdit id={(await params).id} isNew={(await searchParams).new === '1'} />;
}
