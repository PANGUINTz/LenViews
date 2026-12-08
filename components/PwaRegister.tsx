'use client';
import { useEffect, useState } from 'react';

/** Registers the service worker (production only) and shows a small badge while offline. */
export default function PwaRegister() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const upd = () => setOffline(!navigator.onLine);
    upd();
    window.addEventListener('online', upd);
    window.addEventListener('offline', upd);
    return () => { window.removeEventListener('online', upd); window.removeEventListener('offline', upd); };
  }, []);
  if (!offline) return null;
  return <div className="offline-badge" role="status">ออฟไลน์ · ใช้ข้อมูลเลนส์ที่บันทึกไว้ล่าสุด</div>;
}
