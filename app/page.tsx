import LensViewApp from '@/components/LensViewApp';
import { readLenses } from '@/lib/lenses';

export const dynamic = 'force-dynamic'; // always read the latest data/lenses.json

export default async function Page() {
  const lenses = await readLenses();
  return <LensViewApp lenses={lenses} />;
}
