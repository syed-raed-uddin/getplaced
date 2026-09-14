'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Bell, Menu, X, LayoutDashboard, Map, FolderGit2, Bot, Settings, Code2, ChevronDown, Bug, ShieldAlert, Swords, Trophy, Target, Activity, Sparkles, Briefcase, Check, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { useDashboard } from '@/components/dashboard/DashboardProvider';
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

const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/roadmap', label: 'Roadmap', icon: Map, exact: false },
  { href: '/dashboard/dsa', label: 'DSA', icon: Code2, exact: false },
  { href: '/dashboard/projects', label: 'Projects', icon: FolderGit2, exact: false },
  { href: '/dashboard/mentor', label: 'AI Mentor', icon: Bot, exact: false },
];

const MORE_LINKS = [
  { href: '/dashboard/opportunities', label: 'Opportunities', icon: Briefcase },
  { href: '/dashboard/career', label: 'Career X-Ray', icon: Target },
  { href: '/dashboard/readiness', label: 'Readiness', icon: Activity },
  { href: '/dashboard/bug-hunter', label: 'Bug Hunter', icon: Bug },
  { href: '/dashboard/battles', label: 'Battles', icon: Swords },
  { href: '/dashboard/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export const Navbar: React.FC = () => {
  const { data: dashboardData } = useDashboard();
  const { user, notifications } = dashboardData;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMore, setShowMore] = useState(false);

  // Web Push states
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loadingSub, setLoadingSub] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const [testScheduling, setTestScheduling] = useState(false);
  const [testScheduledTime, setTestScheduledTime] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator) {
      if (Notification.permission === 'granted') {
        navigator.serviceWorker.ready.then((reg) => {
          reg.pushManager.getSubscription().then((sub) => {
            if (sub) {
              setIsSubscribed(true);
            }
          });
        }).catch(() => {});
      }
    }
  }, []);

  async function handleEnablePush() {
    setLoadingSub(true);
    setSubError(null);
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) {
        setSubError('Push notifications are not supported by your browser.');
        setLoadingSub(false);
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setSubError('Notifications blocked. Please allow notifications in site settings.');
        setLoadingSub(false);
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const keyData = await apiClient<{ publicKey?: string }>('/push/vapid-key');
      if (!keyData?.publicKey) {
        setSubError('Push server key unavailable.');
        setLoadingSub(false);
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
      });
      await apiClient('/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      setIsSubscribed(true);
    } catch (err: any) {
      console.error('Failed to subscribe:', err);
      setSubError(err?.message || 'Failed to subscribe to push notifications.');
    } finally {
      setLoadingSub(false);
    }
  }

  async function handleScheduleTest(seconds: number = 120) {
    setTestScheduling(true);
    setTestScheduledTime(null);
    setSubError(null);
    try {
      const res = await apiClient<{ success: boolean; scheduled_at: string }>('/push/schedule-test', {
        method: 'POST',
        body: JSON.stringify({ delay_seconds: seconds }),
      });
      if (res?.success) {
        const d = new Date(res.scheduled_at);
        setTestScheduledTime(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (err: any) {
      console.error('Failed to schedule test:', err);
      setSubError(err?.message || 'Failed to schedule test.');
    } finally {
      setTestScheduling(false);
    }
  }

  const isActive = (link: typeof NAV_LINKS[0]) =>
    link.exact ? pathname === link.href : pathname.startsWith(link.href);

  return (
    <>
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0A0A]/80 border-b border-white/10 px-4 md:px-8 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 bg-[#FF7A00] rounded-xl flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-[#FF7A00]/20">
              P
            </div>
            <span className="text-white font-bold text-xl tracking-tight hidden sm:inline-block">
              Placely
            </span>
          </Link>

          {/* Navigation Tabs (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 ml-4 relative">
            {NAV_LINKS.map((link) => {
              const active = isActive(link as any);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <link.icon className={`w-4 h-4 ${active ? 'text-[#FF7A00]' : ''}`} />
                    {link.label}
                  </div>
                </Link>
              );
            })}
            
            {/* More Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMore(!showMore)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
                  showMore ? 'bg-white/10 text-white shadow-sm' : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                More
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showMore ? 'rotate-180' : ''}`} />
              </button>

              {showMore && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-[#121212] border border-white/10 rounded-2xl shadow-2xl py-2 z-50 overflow-hidden">
                  {MORE_LINKS.map((link) => {
                    const active = pathname.startsWith(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setShowMore(false)}
                        className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors flex items-center gap-3 ${
                          active
                            ? 'bg-white/10 text-white'
                            : 'text-white/70 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <link.icon className={`w-4 h-4 ${active ? 'text-[#FF7A00]' : 'text-white/40'}`} />
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex-1 md:hidden" />

          {/* Search (Desktop) */}
          <div className="hidden lg:block flex-1 max-w-md mx-8">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="text"
                placeholder="Search topics, tasks, roadmaps..."
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#FF7A00]/50 focus:ring-1 focus:ring-[#FF7A00]/50 transition-all"
                readOnly
              />
            </div>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 rounded-full bg-white/5 border border-white/10 text-white/80 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {notifications.unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-[#FF7A00] text-white text-[10px] font-bold rounded-full border border-[#0A0A0A]">
                    {notifications.unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-72 bg-[#121212] border border-white/10 rounded-2xl shadow-2xl py-2 px-2 z-50">
                  <div className="p-3 border-b border-white/10 mb-2">
                    <h3 className="text-sm font-bold text-white">Notifications</h3>
                  </div>
                  <div className="p-3 space-y-3">
                    {subError && (
                      <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-left">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{subError}</span>
                      </div>
                    )}

                    {isSubscribed ? (
                      <div className="space-y-3 text-left">
                        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </span>
                          <span className="text-xs font-semibold">Push Notifications Active</span>
                        </div>

                        <p className="text-[11px] text-white/50 leading-relaxed">
                          Daily Kiro mentors: <strong className="text-white/80">09:00 AM</strong> &amp; <strong className="text-white/80">08:00 PM IST</strong>. Delivered via OS notifications even when Placely is closed.
                        </p>

                        {testScheduledTime ? (
                          <div className="p-2.5 rounded-xl bg-[#FF7A00]/10 border border-[#FF7A00]/30 text-xs text-white/90">
                            <div className="flex items-center gap-1.5 font-bold text-[#FF7A00] mb-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Test Scheduled: {testScheduledTime}</span>
                            </div>
                            <p className="text-[11px] text-white/60">
                              Close or minimize this tab. Your OS notification will fire at the scheduled time!
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleScheduleTest(120)}
                            disabled={testScheduling}
                            className="w-full py-2 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
                          >
                            {testScheduling ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Scheduling...</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5 text-[#FF7A00]" />
                                <span>Schedule 2-Min Test Notification</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-center space-y-3">
                        <p className="text-xs text-white/60">
                          Receive daily check-ins at 09:00 AM &amp; 08:00 PM IST directly on your device.
                        </p>
                        <button
                          type="button"
                          onClick={handleEnablePush}
                          disabled={loadingSub}
                          className="w-full py-2 bg-[#FF7A00] hover:bg-[#FF7A00]/90 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-[#FF7A00]/20 flex items-center justify-center gap-2"
                        >
                          {loadingSub ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Enabling...</span>
                            </>
                          ) : (
                            <>
                              <Bell className="w-3.5 h-3.5" />
                              <span>Enable Push Notifications</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar */}
            <div className="flex items-center gap-3 pl-2 border-l border-white/10">
              {dashboardData.isPro && (
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-500 text-xs font-bold tracking-wide uppercase shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  PRO
                </div>
              )}
              <Link href="/dashboard/settings">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#FF7A00] to-amber-500 text-white font-bold flex items-center justify-center text-sm shadow-md cursor-pointer ring-2 ring-white/10 hover:ring-[#FF7A00]/60 transition-all">
                  {user.initials}
                </div>
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              className="md:hidden p-2.5 rounded-full bg-white/5 border border-white/10 text-white/80 hover:text-white transition-all"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-xl flex flex-col overflow-y-auto pt-20 px-6 pb-8 gap-2">
          {NAV_LINKS.map((link) => {
            const active = isActive(link as any);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-4 px-5 py-4 rounded-2xl text-base font-semibold transition-all ${
                  active
                    ? 'text-[#FF7A00] bg-[#FF7A00]/10 border border-[#FF7A00]/40'
                    : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}
          
          <div className="mt-4 mb-2 pl-4 text-xs font-bold text-white/40 uppercase tracking-wider">
            More
          </div>
          
          {MORE_LINKS.map((link) => {
            const active = pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-4 px-5 py-3.5 rounded-2xl text-base font-semibold transition-all ${
                  active
                    ? 'text-[#FF7A00] bg-[#FF7A00]/10 border border-[#FF7A00]/40'
                    : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
};

export default Navbar;
