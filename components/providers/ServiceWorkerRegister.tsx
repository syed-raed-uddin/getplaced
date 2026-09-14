'use client';

import { useEffect } from 'react';
import { apiClient } from '@/lib/api';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js')
      .then(async (reg) => {
        // Auto-subscribe if notification permission is already granted
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              const keyData = await apiClient<{ publicKey?: string }>('/push/vapid-key');
              if (keyData?.publicKey) {
                sub = await reg.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
                });
              }
            }
            if (sub) {
              await apiClient('/push/subscribe', {
                method: 'POST',
                body: JSON.stringify({ subscription: sub.toJSON() }),
              });
            }
          } catch (err) {
            // Silently ignore background push sync failures (e.g. unauthenticated guest)
            console.debug('[SW] Push sync notice:', err);
          }
        }
      })
      .catch((err) => {
        console.warn('[SW] ServiceWorker registration failed:', err);
      });
  }, []);

  return null;
}
