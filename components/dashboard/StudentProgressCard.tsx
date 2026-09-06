'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  CheckCircle2,
  FolderGit2,
  BookOpen,
  ArrowRight,
  Zap,
  Trophy,
  Layers,
  Flame,
  Calendar,
  Activity,
  Award,
  Info,
} from 'lucide-react';
import { useDashboard } from '@/components/dashboard/DashboardProvider';
import ProgressBar from '@/components/ui/ProgressBar';
import { HistoryDataPoint } from '@/lib/mockData';

type MetricTab = 'roadmap' | 'activity' | 'streak' | 'projects' | 'xp';
type TimeRange = '7D' | '30D' | '90D' | 'ALL';

export const StudentProgressCard: React.FC = () => {
  const { data: dashboardData } = useDashboard();
  const studentProgress = dashboardData.studentProgress;
  const analytics = dashboardData.progressAnalytics;
  const roadmapName = dashboardData.currentRoadmap?.name || 'Your Curriculum Track';
  const nextPendingTask = dashboardData.todayTasks?.find((t) => !t.completed);

  const [activeTab, setActiveTab] = useState<MetricTab>('roadmap');
  const [timeRange, setTimeRange] = useState<TimeRange>('30D');
  const [hoveredPoint, setHoveredPoint] = useState<{
    point: HistoryDataPoint;
    x: number;
    y: number;
  } | null>(null);

  const isStarted = (studentProgress?.roadmap?.completedTasks ?? 0) > 0;
  const totalTasks = studentProgress?.roadmap?.totalTasks ?? 29;

  // Filter raw points by selected TimeRange
  const filterByTimeRange = (points: HistoryDataPoint[], range: TimeRange) => {
    if (range === 'ALL' || points.length === 0) return points;
    const now = new Date();
    const daysLimit = range === '7D' ? 7 : range === '30D' ? 30 : 90;
    const cutoffTime = now.getTime() - daysLimit * 24 * 60 * 60 * 1000;
    return points.filter((p) => {
      const pTime = new Date(p.date + 'T00:00:00Z').getTime();
      return pTime >= cutoffTime;
    });
  };

  const filteredRoadmapPoints = useMemo(() => {
    const raw = analytics?.roadmapProgress.points || [];
    return filterByTimeRange(raw, timeRange);
  }, [analytics?.roadmapProgress.points, timeRange]);

  const filteredActivityPoints = useMemo(() => {
    const raw = analytics?.dailyActivity.points || [];
    return filterByTimeRange(raw, timeRange);
  }, [analytics?.dailyActivity.points, timeRange]);

  const filteredProjectPoints = useMemo(() => {
    const raw = analytics?.projectProgress.points || [];
    return filterByTimeRange(raw, timeRange);
  }, [analytics?.projectProgress.points, timeRange]);

  const filteredXPPoints = useMemo(() => {
    const raw = analytics?.xpGrowth.points || [];
    return filterByTimeRange(raw, timeRange);
  }, [analytics?.xpGrowth.points, timeRange]);

  // SVG dimensions
  const svgWidth = 540;
  const svgHeight = 170;
  const paddingLeft = 40;
  const paddingRight = 30;
  const paddingTop = 25;
  const paddingBottom = 30;
  const plotWidth = svgWidth - paddingLeft - paddingRight;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  // Render SVG Line & Step Area for Cumulative Roadmap
  const renderCumulativeRoadmapChart = () => {
    const points = filteredRoadmapPoints;
    if (points.length === 0) {
      return (
        <div className="h-44 flex flex-col items-center justify-center p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="p-3 rounded-2xl bg-[#FF7A00]/10 border border-[#FF7A00]/20 text-[#FF7A00]">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">No roadmap activity in this range</h4>
            <p className="text-xs text-white/50 max-w-sm">
              {timeRange === 'ALL'
                ? 'Complete your first daily roadmap task to start plotting your progress curve.'
                : `No tasks completed within the last ${timeRange}. Switch to ALL to view full history.`}
            </p>
          </div>
          {timeRange !== 'ALL' ? (
            <button
              onClick={() => setTimeRange('ALL')}
              className="text-xs text-[#FF7A00] font-semibold hover:underline"
            >
              Show All History
            </button>
          ) : (
            <Link
              href="/dashboard/roadmap"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF7A00] text-white text-xs font-semibold hover:bg-[#FF7A00]/90 transition-all"
            >
              Start Day 1 <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      );
    }

    if (points.length === 1) {
      const p = points[0];
      return (
        <div className="h-44 flex flex-col items-center justify-center p-6 text-center space-y-2 rounded-2xl bg-white/5 border border-white/10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF7A00]/10 border border-[#FF7A00]/20 text-xs text-[#FF7A00] font-semibold">
            <span>First Activity Logged</span>
            <span>·</span>
            <span>{p.displayDate}</span>
          </div>
          <p className="text-base font-bold text-white">
            {p.cumulativeValue} of {totalTasks} Tasks Completed ({p.percentage}%)
          </p>
          <p className="text-xs text-white/50 max-w-sm">
            Your progress history has started! Complete tasks across multiple days to reveal your
            full historical trajectory curve.
          </p>
        </div>
      );
    }

    // Step-wise cumulative calculation
    const maxY = Math.max(totalTasks, ...points.map((p) => p.cumulativeValue));
    const coords = points.map((p, idx) => {
      const x = paddingLeft + (idx / (points.length - 1)) * plotWidth;
      const y = paddingTop + plotHeight - (p.cumulativeValue / maxY) * plotHeight;
      return { x, y, p };
    });

    // Build step path (horizontal hold between events)
    let pathD = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      // Step: horizontal from prev.x to curr.x at prev.y, then vertical to curr.y
      pathD += ` L ${curr.x} ${prev.y} L ${curr.x} ${curr.y}`;
    }

    const areaD = `${pathD} L ${coords[coords.length - 1].x} ${paddingTop + plotHeight} L ${
      coords[0].x
    } ${paddingTop + plotHeight} Z`;

    return (
      <div className="relative">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-44 overflow-visible select-none"
        >
          <defs>
            <linearGradient id="roadmapGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7A00" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#FF7A00" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid horizontal lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = paddingTop + plotHeight - ratio * plotHeight;
            const val = Math.round(ratio * maxY);
            return (
              <g key={ratio}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="rgba(255,255,255,0.3)"
                  fontWeight="600"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <motion.path
            d={areaD}
            fill="url(#roadmapGradient)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          />

          {/* Step-wise Line */}
          <motion.path
            d={pathD}
            fill="none"
            stroke="#FF7A00"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />

          {/* Interactive Points */}
          {coords.map((c, i) => {
            const isHovered = hoveredPoint?.point.date === c.p.date;
            return (
              <g key={c.p.date} className="cursor-pointer">
                {/* Active glow pulse */}
                {isHovered && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="9"
                    fill="#FF7A00"
                    fillOpacity="0.25"
                    className="animate-ping"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 5.5 : 4}
                  fill="#0A0A0A"
                  stroke="#FF7A00"
                  strokeWidth={isHovered ? '3' : '2'}
                  onMouseEnter={() => setHoveredPoint({ point: c.p, x: c.x, y: c.y })}
                  onTouchStart={() => setHoveredPoint({ point: c.p, x: c.x, y: c.y })}
                />
                {/* Date Label on X axis */}
                <text
                  x={c.x}
                  y={paddingTop + plotHeight + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHovered ? '#FF7A00' : 'rgba(255,255,255,0.5)'}
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {c.p.displayDate}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        <AnimatePresence>
          {hoveredPoint && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute z-30 pointer-events-none p-2.5 rounded-xl bg-[#0f0f0f]/95 border border-[#FF7A00]/40 backdrop-blur-md shadow-xl text-xs space-y-0.5"
              style={{
                left: `${Math.min(Math.max(hoveredPoint.x - 60, 10), svgWidth - 140)}px`,
                top: `${Math.max(hoveredPoint.y - 65, 0)}px`,
              }}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-1 text-white/50 text-[10px]">
                <span className="font-semibold text-white/80">{hoveredPoint.point.displayDate}</span>
                <span className="text-[#FF7A00] font-bold">+{hoveredPoint.point.value} on date</span>
              </div>
              <p className="font-bold text-white text-xs pt-0.5">
                {hoveredPoint.point.cumulativeValue} / {totalTasks} Tasks
              </p>
              <p className="text-[10px] text-white/60">
                {hoveredPoint.point.percentage}% of track completed
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Render Daily Activity Bar Chart
  const renderDailyActivityChart = () => {
    const points = filteredActivityPoints;
    if (points.length === 0) {
      return (
        <div className="h-44 flex flex-col items-center justify-center p-6 text-center space-y-2 rounded-2xl bg-white/5 border border-white/10">
          <Activity className="w-5 h-5 text-white/40" />
          <h4 className="text-sm font-bold text-white">No recorded daily activity</h4>
          <p className="text-xs text-white/50">Complete tasks to populate daily activity metrics.</p>
        </div>
      );
    }

    const maxVal = Math.max(1, ...points.map((p) => p.value));
    const barWidth = Math.min(24, Math.max(12, plotWidth / (points.length * 2)));

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-44 overflow-visible select-none">
          {/* Y Axis Grid */}
          {[0, 0.5, 1].map((ratio) => {
            const y = paddingTop + plotHeight - ratio * plotHeight;
            const val = Math.round(ratio * maxVal);
            return (
              <g key={ratio}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="rgba(255,255,255,0.3)"
                  fontWeight="600"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Activity Bars */}
          {points.map((p, idx) => {
            const xCenter =
              paddingLeft +
              (points.length === 1 ? plotWidth / 2 : (idx / (points.length - 1)) * plotWidth);
            const barH = (p.value / maxVal) * plotHeight;
            const y = paddingTop + plotHeight - barH;
            const isHovered = hoveredPoint?.point.date === p.date;

            return (
              <g
                key={p.date}
                className="cursor-pointer"
                onMouseEnter={() =>
                  setHoveredPoint({ point: p, x: xCenter, y: y })
                }
                onTouchStart={() =>
                  setHoveredPoint({ point: p, x: xCenter, y: y })
                }
              >
                <rect
                  x={xCenter - barWidth / 2}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="4"
                  fill={isHovered ? '#FF7A00' : 'rgba(255, 122, 0, 0.65)'}
                  className="transition-colors"
                />
                <text
                  x={xCenter}
                  y={paddingTop + plotHeight + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHovered ? '#FF7A00' : 'rgba(255,255,255,0.5)'}
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {p.displayDate}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip */}
        <AnimatePresence>
          {hoveredPoint && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute z-30 pointer-events-none p-2 rounded-xl bg-[#0f0f0f]/95 border border-[#FF7A00]/40 backdrop-blur-md shadow-xl text-xs space-y-0.5"
              style={{
                left: `${Math.min(Math.max(hoveredPoint.x - 50, 10), svgWidth - 120)}px`,
                top: `${Math.max(hoveredPoint.y - 45, 0)}px`,
              }}
            >
              <div className="text-[10px] text-white/50">{hoveredPoint.point.displayDate}</div>
              <div className="font-bold text-white text-xs">
                {hoveredPoint.point.value} {hoveredPoint.point.value === 1 ? 'Task' : 'Tasks'} Completed
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Render Streak Tab
  const renderStreakChart = () => {
    const streak = analytics?.streakData || {
      currentStreak: 0,
      longestStreak: 0,
      totalActiveDays: 0,
      activeDates: [],
      last7Days: [],
    };

    return (
      <div className="h-44 flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4">
        {/* Streak headline counters */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] uppercase font-semibold text-white/50 tracking-wider block">
              Current Streak
            </span>
            <span className="text-xl font-black text-[#FF7A00] flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-[#FF7A00]" />
              {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] uppercase font-semibold text-white/50 tracking-wider block">
              Longest Streak
            </span>
            <span className="text-xl font-black text-amber-400">
              {streak.longestStreak} {streak.longestStreak === 1 ? 'Day' : 'Days'}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] uppercase font-semibold text-white/50 tracking-wider block">
              Active Days
            </span>
            <span className="text-xl font-black text-emerald-400">
              {streak.totalActiveDays}
            </span>
          </div>
        </div>

        {/* Last 7 Days Activity Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-white/60">
            <span className="font-semibold text-white/80">Last 7 Calendar Days</span>
            <span className="text-[11px] text-white/40">Verified UTC timestamps</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {streak.last7Days.map((d) => (
              <div
                key={d.date}
                className={`py-2 rounded-xl border flex flex-col items-center justify-center space-y-1 transition-all ${
                  d.isActive
                    ? 'bg-[#FF7A00]/15 border-[#FF7A00]/40 text-[#FF7A00]'
                    : 'bg-white/5 border-white/10 text-white/40'
                }`}
              >
                <span className="text-[10px] font-semibold">{d.dayName}</span>
                {d.isActive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 fill-[#FF7A00] text-black" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-white/20" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Render Projects Tab
  const renderProjectsChart = () => {
    const projectData = analytics?.projectProgress;
    if (!projectData || !projectData.hasProjectData || filteredProjectPoints.length === 0) {
      return (
        <div className="h-44 flex flex-col items-center justify-center p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">No project task completions yet</h4>
            <p className="text-xs text-white/50 max-w-sm">
              Work on milestone execution tasks in your engineering projects to record verified
              project timeline events.
            </p>
          </div>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-semibold border border-emerald-500/40 transition-colors"
          >
            Browse Projects <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      );
    }

    const points = filteredProjectPoints;
    const maxVal = Math.max(1, ...points.map((p) => p.cumulativeValue));

    const coords = points.map((p, idx) => {
      const x = paddingLeft + (points.length === 1 ? plotWidth / 2 : (idx / (points.length - 1)) * plotWidth);
      const y = paddingTop + plotHeight - (p.cumulativeValue / maxVal) * plotHeight;
      return { x, y, p };
    });

    let pathD = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      pathD += ` L ${coords[i].x} ${coords[i - 1].y} L ${coords[i].x} ${coords[i].y}`;
    }

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-44 overflow-visible select-none">
          <path
            d={pathD}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {coords.map((c) => (
            <g key={c.p.date}>
              <circle cx={c.x} cy={c.y} r="4.5" fill="#0A0A0A" stroke="#10b981" strokeWidth="2" />
              <text
                x={c.x}
                y={paddingTop + plotHeight + 16}
                textAnchor="middle"
                fontSize="10"
                fill="rgba(255,255,255,0.6)"
              >
                {c.p.displayDate}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  // Render XP Growth Tab
  const renderXPChart = () => {
    const xpData = analytics?.xpGrowth;
    if (!xpData || !xpData.hasXPData || filteredXPPoints.length === 0) {
      return (
        <div className="h-44 flex flex-col items-center justify-center p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">No XP ledger events logged yet</h4>
            <p className="text-xs text-white/50 max-w-sm">
              Complete daily roadmap challenges and verify engineering projects to start logging
              authoritative XP history.
            </p>
          </div>
          <div className="text-xs text-white/60">
            Current balance: <span className="text-[#FF7A00] font-bold">{studentProgress?.xp?.total ?? 0} XP</span>
          </div>
        </div>
      );
    }

    const points = filteredXPPoints;
    const maxXP = Math.max(1, ...points.map((p) => p.cumulativeValue));

    const coords = points.map((p, idx) => {
      const x = paddingLeft + (points.length === 1 ? plotWidth / 2 : (idx / (points.length - 1)) * plotWidth);
      const y = paddingTop + plotHeight - (p.cumulativeValue / maxXP) * plotHeight;
      return { x, y, p };
    });

    let pathD = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      pathD += ` L ${coords[i].x} ${coords[i - 1].y} L ${coords[i].x} ${coords[i].y}`;
    }

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-44 overflow-visible select-none">
          <path
            d={pathD}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {coords.map((c) => (
            <g key={c.p.date}>
              <circle cx={c.x} cy={c.y} r="4.5" fill="#0A0A0A" stroke="#f59e0b" strokeWidth="2" />
              <text
                x={c.x}
                y={paddingTop + plotHeight + 16}
                textAnchor="middle"
                fontSize="10"
                fill="rgba(255,255,255,0.6)"
              >
                {c.p.displayDate}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div
      className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 md:p-8 shadow-xl space-y-6 flex flex-col justify-between relative overflow-hidden"
      onMouseLeave={() => setHoveredPoint(null)}
    >
      {/* Top Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#FF7A00]/10 border border-[#FF7A00]/20 text-[#FF7A00]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">Your Progress</h2>
                <span className="px-2 py-0.5 rounded-full bg-[#FF7A00]/10 border border-[#FF7A00]/30 text-[#FF7A00] text-[10px] font-semibold">
                  Live Analytics
                </span>
              </div>
              <p className="text-xs text-white/50">{roadmapName}</p>
            </div>
          </div>

          {/* XP / Level pill */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white/80">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-white">
                Level {studentProgress?.xp?.level ?? 1}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF7A00]/10 border border-[#FF7A00]/20 text-xs text-[#FF7A00] font-semibold">
              <Zap className="w-3.5 h-3.5 fill-[#FF7A00]" />
              <span>{(studentProgress?.xp?.total ?? 0).toLocaleString()} XP</span>
            </div>
          </div>
        </div>

        {/* Controls: Metric Switcher & Time Range Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          {/* Metric Selector Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 overflow-x-auto scrollbar-none">
            {[
              { id: 'roadmap', label: 'Roadmap' },
              { id: 'activity', label: 'Activity' },
              { id: 'streak', label: 'Streak' },
              { id: 'projects', label: 'Projects' },
              { id: 'xp', label: 'XP' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as MetricTab);
                  setHoveredPoint(null);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#FF7A00] text-white shadow-sm'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Time Range Selector (only for time-series charts) */}
          {activeTab !== 'streak' && (
            <div className="flex items-center gap-1 self-end sm:self-auto">
              {(['7D', '30D', '90D', 'ALL'] as TimeRange[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => {
                    setTimeRange(range);
                    setHoveredPoint(null);
                  }}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                    timeRange === range
                      ? 'bg-white/20 text-white'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Analytics Graph Visualization Canvas */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white/[0.03] border border-white/10 relative">
          {activeTab === 'roadmap' && renderCumulativeRoadmapChart()}
          {activeTab === 'activity' && renderDailyActivityChart()}
          {activeTab === 'streak' && renderStreakChart()}
          {activeTab === 'projects' && renderProjectsChart()}
          {activeTab === 'xp' && renderXPChart()}
        </div>

        {/* Preserved Phase 33 Summary Breakdown Bars */}
        <div className="space-y-4 pt-2">
          {/* 1. Roadmap Tasks */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white/80 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00]" />
                Roadmap Progress
              </span>
              <span className="font-medium text-white/60">
                <span className="text-white font-semibold">
                  {studentProgress?.roadmap?.completedTasks ?? 0}
                </span>{' '}
                / {studentProgress?.roadmap?.totalTasks ?? 0} Tasks (
                {studentProgress?.roadmap?.percentage ?? 0}%)
              </span>
            </div>
            <ProgressBar
              value={studentProgress?.roadmap?.percentage ?? 0}
              colorClass="bg-[#FF7A00]"
              heightClass="h-2"
            />
          </div>

          {/* 2. Curriculum Modules */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white/80 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                Curriculum Modules
              </span>
              <span className="font-medium text-white/60">
                <span className="text-white font-semibold">
                  {studentProgress?.modules?.completed ?? 0}
                </span>{' '}
                / {studentProgress?.modules?.total ?? 0} Finished (
                {studentProgress?.modules?.percentage ?? 0}%)
              </span>
            </div>
            <ProgressBar
              value={studentProgress?.modules?.percentage ?? 0}
              colorClass="bg-blue-500"
              heightClass="h-2"
            />
          </div>

          {/* 3. Engineering Projects */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white/80 flex items-center gap-1.5">
                <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
                Engineering Projects
              </span>
              <span className="font-medium text-white/60">
                {studentProgress?.projects?.totalStarted &&
                studentProgress.projects.totalStarted > 0 ? (
                  <>
                    <span className="text-white font-semibold">
                      {studentProgress.projects.activeTitle || 'In Progress'}
                    </span>{' '}
                    · {studentProgress.projects.activeProgress}%
                  </>
                ) : (
                  <span className="text-white/40">Not started yet</span>
                )}
              </span>
            </div>
            <ProgressBar
              value={studentProgress?.projects?.activeProgress ?? 0}
              colorClass="bg-emerald-500"
              heightClass="h-2"
            />
          </div>
        </div>

        {/* Contextual Next Task or Starting Banner */}
        {!isStarted ? (
          <div className="p-3.5 rounded-2xl bg-[#FF7A00]/5 border border-[#FF7A00]/20 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white">Starting line</p>
              <p className="text-[11px] text-white/60">
                Complete Day 1 in your roadmap to log your first verified progress.
              </p>
            </div>
            <Link
              href="/dashboard/roadmap"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF7A00] text-white text-xs font-semibold hover:bg-[#FF7A00]/90 transition-colors shadow-sm"
            >
              Start Day 1
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : nextPendingTask ? (
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-semibold text-[#FF7A00] tracking-wider block">
                Next Task
              </span>
              <p className="text-xs font-medium text-white truncate">{nextPendingTask.title}</p>
            </div>
            <Link
              href="/dashboard/roadmap"
              className="shrink-0 inline-flex items-center gap-1 text-xs text-[#FF7A00] hover:text-[#FF7A00]/80 font-semibold"
            >
              Resume
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : null}
      </div>

      {/* Footer CTAs */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <Link
          href="/dashboard/roadmap"
          className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white font-medium transition-colors"
        >
          <span>View Full Roadmap</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-xs text-[#FF7A00] hover:text-[#FF7A00]/90 font-semibold transition-colors"
        >
          <span>Engineering Projects</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default StudentProgressCard;
