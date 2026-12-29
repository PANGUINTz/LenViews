import LensEditor from '@/components/LensEditor';
import { readBrands, readLenses } from '@/lib/lenses';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการข้อมูลเลนส์ · Lensel' };

export default async function AdminPage() {
  const [lenses, brands] = await Promise.all([readLenses(), readBrands()]);
  return <LensEditor initial={lenses} brandNames={brands.map((b) => b.name)} />;
}
