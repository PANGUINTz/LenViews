import LensEditor from '@/components/LensEditor';
import { readLenses } from '@/lib/lenses';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการข้อมูลเลนส์ · Lensel' };

export default async function AdminPage() {
  return <LensEditor initial={await readLenses()} />;
}
