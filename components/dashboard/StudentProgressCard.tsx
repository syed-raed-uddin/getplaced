'use client';

import React from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  CheckCircle2,
  FolderGit2,
  BookOpen,
  ArrowRight,
  Zap,
  Trophy,
  Layers,
} from 'lucide-react';
import { useDashboard } from '@/components/dashboard/DashboardProvider';
import CircularRing from '@/components/ui/CircularRing';
import ProgressBar from '@/components/ui/ProgressBar';
import AnimatedNumber from '@/components/ui/AnimatedNumber';

export const StudentProgressCard: React.FC = () => {
  const { data: dashboardData } = useDashboard();
  const studentProgress = dashboardData.studentProgress;
  const roadmapName = dashboardData.currentRoadmap?.name || 'Your Curriculum Track';
  const nextPendingTask = dashboardData.todayTasks?.find((t) => !t.completed);

  const isStarted = (studentProgress?.roadmap?.completedTasks ?? 0) > 0;

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 md:p-8 shadow-xl space-y-6 flex flex-col justify-between relative overflow-hidden">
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
                  Live
                </span>
              </div>
              <p className="text-xs text-white/50">{roadmapName}</p>
            </div>
          </div>

          {/* XP / Level pill */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white/80">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-white">Level {studentProgress?.xp?.level ?? 1}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF7A00]/10 border border-[#FF7A00]/20 text-xs text-[#FF7A00] font-semibold">
              <Zap className="w-3.5 h-3.5 fill-[#FF7A00]" />
              <span>{(studentProgress?.xp?.total ?? 0).toLocaleString()} XP</span>
            </div>
          </div>
        </div>

        {/* Hero Overview: Circular Ring + High-Level Metrics */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
          <div className="relative shrink-0">
            <CircularRing
              progress={studentProgress?.overallScore ?? 0}
              size={110}
              strokeWidth={10}
              ringColor="#FF7A00"
              backgroundColor="rgba(255, 255, 255, 0.08)"
            >
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-white leading-none">
                  <AnimatedNumber value={studentProgress?.overallScore ?? 0} suffix="%" />
                </span>
                <span className="text-[10px] uppercase font-semibold text-white/40 tracking-wider mt-1">
                  Curriculum
                </span>
              </div>
            </CircularRing>
          </div>

          <div className="flex-1 w-full space-y-2 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h3 className="text-base font-bold text-white">
                {isStarted
                  ? `${studentProgress.roadmap.completedTasks} Tasks Completed`
                  : 'Ready to Begin'}
              </h3>
              <span className="text-xs text-white/40">
                / {studentProgress?.roadmap?.totalTasks ?? 0} total
              </span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              {isStarted
                ? `You've completed ${studentProgress.modules.completed} of ${studentProgress.modules.total} curriculum modules and started ${studentProgress.projects.totalStarted} real-world engineering projects.`
                : 'Begin your daily roadmap tasks to build your curriculum track progress and unlock production engineering projects.'}
            </p>

            {/* Sub-pill summary */}
            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] text-white/70 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <BookOpen className="w-3 h-3 text-blue-400" />
                {studentProgress?.modules?.completed ?? 0} / {studentProgress?.modules?.total ?? 0} Modules
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-white/70 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <FolderGit2 className="w-3 h-3 text-emerald-400" />
                {studentProgress?.projects?.completedCount ?? 0} Completed Projects
              </span>
            </div>
          </div>
        </div>

        {/* Granular Breakdown Bars */}
        <div className="space-y-4 pt-1">
          {/* 1. Roadmap Tasks */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white/80 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00]" />
                Roadmap Tasks
              </span>
              <span className="font-medium text-white/60">
                <span className="text-white font-semibold">{studentProgress?.roadmap?.completedTasks ?? 0}</span>
                {' '}/ {studentProgress?.roadmap?.totalTasks ?? 0} ({studentProgress?.roadmap?.percentage ?? 0}%)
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
                <span className="text-white font-semibold">{studentProgress?.modules?.completed ?? 0}</span>
                {' '}/ {studentProgress?.modules?.total ?? 0} Finished ({studentProgress?.modules?.percentage ?? 0}%)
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
                {studentProgress?.projects?.totalStarted && studentProgress.projects.totalStarted > 0 ? (
                  <>
                    <span className="text-white font-semibold">{studentProgress.projects.activeTitle || 'In Progress'}</span>
                    {' · '}
                    {studentProgress.projects.activeProgress}%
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

        {/* Next Action or Getting Started Prompt */}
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
              <p className="text-xs font-medium text-white truncate">
                {nextPendingTask.title}
              </p>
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
