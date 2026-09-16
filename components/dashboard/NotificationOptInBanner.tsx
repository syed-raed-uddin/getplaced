'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellRing, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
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

export default function NotificationOptInBanner() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Sync subscription if permission is granted
  const syncPushSubscription = async (reg: ServiceWorkerRegistration) => {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const keyData = await apiClient<{ publicKey?: string }>('/push/vapid-key');
      if (!keyData?.publicKey) {
        throw new Error('Push server key unavailable');
      }
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
      });
    }
    if (sub) {
      await apiClient('/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      setPermission('unsupported');
      return;
    }

    const currentPermission = Notification.permission;
    setPermission(currentPermission);

    if (currentPermission === 'granted') {
      navigator.serviceWorker.ready.then(async (reg) => {
        try {
          const synced = await syncPushSubscription(reg);
          if (synced) {
            setIsSubscribed(true);
          }
        } catch (err) {
          console.debug('[Push] Background sync notice:', err);
        }
      });
    }
  }, []);

  const handleEnableNotifications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) {
        setError('Push notifications are not supported by your browser.');
        return;
      }

      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        const reg = await navigator.serviceWorker.ready;
        await syncPushSubscription(reg);
        setIsSubscribed(true);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 5000);
      } else if (result === 'denied') {
        setError('Notifications are blocked for Placely. Enable them in your browser/site settings.');
      }
    } catch (err: any) {
      console.error('Failed to enable push notifications:', err);
      setError(err?.message || 'Failed to enable notifications. Please check site settings.');
    } finally {
      setIsLoading(false);
    }
  };

  // If already subscribed or dismissed or unsupported, hide banner
  if (permission === 'unsupported' || (permission === 'granted' && isSubscribed && !showSuccess) || dismissed) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FF7A00]/30 bg-gradient-to-r from-[#FF7A00]/10 via-[#0A0A0A] to-[#121212] p-4 md:p-5 shadow-xl transition-all">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Left icon + text */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FF7A00]/20 border border-[#FF7A00]/30 flex items-center justify-center text-[#FF7A00] shrink-0 mt-0.5 sm:mt-0">
            {showSuccess ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : permission === 'denied' ? (
              <AlertCircle className="w-5 h-5 text-amber-400" />
            ) : (
              <BellRing className="w-5 h-5 animate-pulse" />
            )}
          </div>

          <div>
            {showSuccess ? (
              <>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  Notifications Enabled!
                </h4>
                <p className="text-xs text-white/70 mt-0.5">
                  You will now receive your daily 9:00 AM &amp; 8:00 PM IST Kiro mentor check-ins.
                </p>
              </>
            ) : permission === 'denied' ? (
              <>
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
                  Notifications are Blocked
                </h4>
                <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
                  Notifications are blocked for Placely in your browser. Please enable them in your browser or site settings to receive daily Kiro mentor check-ins.
                </p>
              </>
            ) : (
              <>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  Don&apos;t miss your AI Mentor check-ins
                  <span className="hidden md:inline-flex px-2 py-0.5 text-[10px] font-semibold bg-[#FF7A00]/20 text-[#FF7A00] rounded-full border border-[#FF7A00]/30">
                    Daily 9 AM &amp; 8 PM IST
                  </span>
                </h4>
                <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
                  Enable notifications to receive daily Morning Check-ins and Evening Check-outs from Kiro directly on your device.
                </p>
              </>
            )}

            {error && (
              <p className="text-xs text-red-400 mt-2 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>
        </div>

        {/* Right CTA Button & Dismiss */}
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
          {permission === 'default' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              disabled={isLoading}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#FF8A1A] text-white font-semibold text-xs transition-all shadow-lg shadow-[#FF7A00]/25 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enabling...</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4" />
                  <span>Enable Notifications</span>
                </>
              )}
            </button>
          )}

          {permission !== 'granted' && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Dismiss banner"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
