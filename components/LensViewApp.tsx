'use client';
import { useEffect } from 'react';
import type { Lens } from '@/lib/lenses';
import { markup } from './markup';

export default function LensViewApp({ lenses }: { lenses: Lens[] }) {
  useEffect(() => {
    import('@/lib/engine/index').then((m) => m.mount(lenses));
  }, [lenses]);
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}
