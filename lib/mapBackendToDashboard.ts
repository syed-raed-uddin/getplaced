import { dashboardData as fallbackData, DashboardData, TaskItem, HistoryDataPoint } from '@/lib/mockData';

// XP per completed task
const XP_PER_TASK = 100;

// Placement journey stages — driven by % of course completed
// 0-14% → Stage 1 current (just started), 15-29% → Stage 2, etc.
const PLACEMENT_STAGES = [
  { id: 'stage-1', stage: 'Profile Building', icon: 'UserCheck' },
  { id: 'stage-2', stage: 'Skill Building', icon: 'Award' },
  { id: 'stage-3', stage: 'Project Work', icon: 'FileCheck' },
  { id: 'stage-4', stage: 'Mock Interviews', icon: 'MessageSquare' },
  { id: 'stage-5', stage: 'Applications', icon: 'Send' },
  { id: 'stage-6', stage: 'HR Round', icon: 'Briefcase' },
  { id: 'stage-7', stage: 'Offer Letter', icon: 'FileText' },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBackendToDashboard(backendData: any): DashboardData {
  const merged = JSON.parse(JSON.stringify(fallbackData)) as DashboardData;
  if (!backendData) return merged;

  try {
    // ── 0. Plan & Entitlement ─────────────────────────────────────────────
    const plan = backendData.user_plan || (backendData.is_pro ? 'pro' : 'basic');
    merged.userPlan = plan;
    merged.isPro = backendData.is_pro || plan === 'pro' || plan === 'advanced';

    // ── 1. Student name & initials ────────────────────────────────────────
    if (backendData.student) {
      const name: string = backendData.student.name || '';
      merged.user.name = name;
      merged.user.initials = name
        .split(' ')
        .filter(Boolean)
        .map((n: string) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
    }

    // ── 2. Streak (backend returns integer, not object) ───────────────────
    const streakValue: number =
      typeof backendData.streak === 'number' ? backendData.streak : 0;
    merged.streak.current = streakValue;
    merged.streak.longest = streakValue; // No separate longest in backend — use current

    // Derive weekly activity from streak count
    // If streak is N, last N days were active (fill backwards from today = Sunday index 6)
    const today = new Date().getDay(); // 0=Sun, 1=Mon, ... 6=Sat
    const weeklyActivity = [false, false, false, false, false, false, false];
    for (let i = 0; i < Math.min(streakValue, 7); i++) {
      // Fill backwards from today's position in Mon-Sun (Mon=0)
      const mondayBased = ((today - 1) - i + 7) % 7;
      weeklyActivity[mondayBased] = true;
    }
    merged.streak.weeklyActivity = weeklyActivity;

    // ── 3. Phases & task completion ──────────────────────────────────────
    if (backendData.skill) {
      merged.currentRoadmap.name = backendData.skill.name || 'Your Track';
    }

    const currentDay: number = backendData.enrollment?.current_day || 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const phases: any[] = backendData.phases || [];

    let currentModuleTitle = 'Getting Started';
    let doneTasks = 0;
    let totalTasks = 0;
    let completedModules = 0;
    const totalModules = phases.length;
    const todayTasksList: TaskItem[] = [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    phases.forEach((phase: any) => {
      let hasCurrentDayTask = false;
      const phaseTasks: any[] = phase.tasks || [];
      let phaseDoneTasks = 0;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      phaseTasks.forEach((task: any) => {
        totalTasks++;
        const isDone =
          task.progress?.status === 'done' ||
          task.progress?.status === 'completed';
        if (isDone) {
          doneTasks++;
          phaseDoneTasks++;
        }
        if (task.day_number === currentDay) {
          hasCurrentDayTask = true;
          todayTasksList.push({
            id: String(task.id),
            title: task.title,
            estimatedTime: '45 mins',
            xpReward: XP_PER_TASK,
            priority: 'High',
            completed: isDone,
            subProgress: isDone ? 100 : 0,
          });
        }
      });
      if (phaseTasks.length > 0 && phaseDoneTasks === phaseTasks.length) {
        completedModules++;
      }
      if (hasCurrentDayTask) currentModuleTitle = phase.title;
    });

    merged.currentRoadmap.currentModule = currentModuleTitle;
    merged.currentRoadmap.modulesCompleted = Math.max(0, currentDay - 1);
    merged.currentRoadmap.totalModules = backendData.skill?.total_days || 0;

    const progressPercent =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    merged.careerReadiness.score = progressPercent;

    if (todayTasksList.length > 0) {
      merged.todayTasks = todayTasksList;
    }

    // ── 4. XP — authoritative total from backend xp_ledger ─────────────────
    const authoritativeXP =
      typeof backendData.total_xp === 'number'
        ? backendData.total_xp
        : typeof backendData.xp?.total_xp === 'number'
        ? backendData.xp.total_xp
        : doneTasks * XP_PER_TASK;

    const earnedXP = authoritativeXP;

    // Level progression derived from authoritative XP
    const level = Math.max(1, Math.floor(earnedXP / 500) + 1);
    const nextLevelXP = level * 500;

    merged.xp = {
      current: earnedXP,
      total: earnedXP,
      level,
      nextLevelXP,
    };

    // ── 5. Next milestone ─────────────────────────────────────────────────
    if (backendData.next_milestone?.title) {
      merged.careerReadiness.nextMilestone = backendData.next_milestone.title;
    } else {
      merged.careerReadiness.nextMilestone = `Day ${currentDay + 1} Task`;
    }

    // ── 6. Notifications: unread badge count ──────────────────────────────
    const earnedBadges = backendData.badges || [];
    merged.notifications.unreadCount = earnedBadges.length;

    // ── 7. Career breakdown — real phase completion percentages ───────────
    if (phases.length > 0) {
      merged.careerBreakdown = phases.map((phase) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const phaseTasks: any[] = phase.tasks || [];
        const phaseDone = phaseTasks.filter(
          (t) =>
            t.progress?.status === 'done' || t.progress?.status === 'completed'
        ).length;
        const pct =
          phaseTasks.length > 0
            ? Math.round((phaseDone / phaseTasks.length) * 100)
            : 0;
        return {
          name: phase.title,
          icon: 'BookOpen',
          percentage: pct,
          suggestion:
            pct === 0
              ? 'Focus on this phase'
              : pct < 50
              ? 'Keep going!'
              : pct < 100
              ? 'Almost done!'
              : 'Phase complete! 🎉',
          status: (pct >= 80 ? 'Excellent' : pct >= 50 ? 'On Track' : 'Needs Work') as
            | 'On Track'
            | 'Needs Work'
            | 'Excellent',
        };
      });
    } else {
      merged.careerBreakdown = [];
    }

    // ── 8. Placement Journey — driven by real course progress % ──────────
    // Map course completion % to which stage the student is at
    // 0%=Stage1, 14%=Stage2, 28%=Stage3, 43%=Stage4, 57%=Stage5, 71%=Stage6, 85%=Stage7
    const stageThresholds = [0, 14, 28, 43, 57, 71, 85];
    const currentStageIdx = stageThresholds.reduce((acc, threshold, idx) => {
      return progressPercent >= threshold ? idx : acc;
    }, 0);

    merged.placementJourney = PLACEMENT_STAGES.map((stage, idx) => ({
      ...stage,
      status:
        idx < currentStageIdx
          ? 'Completed'
          : idx === currentStageIdx
          ? 'Current'
          : 'Locked',
    }));

    // ── 9. Projects from student_projects / recommended_projects ──────────
    const studentProjects = backendData.student_projects || [];
    const recommendedProjects = backendData.recommended_projects || [];

    const activeSp =
      studentProjects.find((sp: any) =>
        ['STARTED', 'IN_PROGRESS', 'VERIFYING', 'VERIFIED', 'DEFENSE_ACTIVE'].includes(sp.status)
      ) || studentProjects[0];

    if (activeSp) {
      const matchedRec = recommendedProjects.find((p: any) => p.id === activeSp.project_id);
      const title = activeSp.projects?.title || matchedRec?.title || 'Active Project';
      merged.currentProject = {
        name: title,
        progress: typeof activeSp.progress === 'number' ? activeSp.progress : 0,
        currentMilestone: activeSp.status || matchedRec?.description?.substring(0, 60) || 'In Progress',
        remainingTasks: activeSp.projects?.estimated_hours || matchedRec?.estimated_hours || 10,
        estimatedCompletion: 'Based on your pace',
      };
    } else if (recommendedProjects.length > 0) {
      const p = recommendedProjects[0];
      merged.currentProject = {
        name: p.title,
        progress: 0,
        currentMilestone: p.description?.substring(0, 60) || 'Get started',
        remainingTasks: p.estimated_hours || 10,
        estimatedCompletion: 'Based on your pace',
      };
    } else {
      merged.currentProject = null as unknown as typeof merged.currentProject;
    }

    // ── 10. AI Mentor ─────────────────────────────────────────────────────
    merged.aiMentor.suggestedQuestions = [
      "What should I focus on today?",
      "Explain my current task simply",
      "Give me a practice problem",
      "How am I progressing overall?",
      "What are my weak areas?",
    ];
    merged.aiMentor.lastMessage =
      `You're on Day ${currentDay}. ${
        streakValue > 0
          ? `🔥 ${streakValue}-day streak — keep it up!`
          : 'Start your streak today!'
      }`;

    // ── 11. Placement Tracker — deprecated legacy placeholder ───────────
    merged.placementTracker = {
      applicationsSent: 0,
      repliesReceived: 0,
      interviewsScheduled: 0,
      offers: 0,
      responseRate: 0,
      daysSinceLastApplication: 0,
      aiRecommendation:
        'Focus on completing your roadmap first before applying to companies.',
    };

    // ── 12. Student Progress Summary — authoritative real database data ───
    const modulesPercentage =
      totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
    const totalStartedProjects = studentProjects.length;
    const completedProjectsCount = studentProjects.filter(
      (sp: any) => sp.status === 'COMPLETED'
    ).length;

    merged.studentProgress = {
      overallScore: progressPercent,
      roadmap: {
        completedTasks: doneTasks,
        totalTasks,
        percentage: progressPercent,
        currentModule: currentModuleTitle,
      },
      projects: {
        completedCount: completedProjectsCount,
        totalStarted: totalStartedProjects,
        activeTitle: activeSp ? (activeSp.projects?.title || 'Active Project') : null,
        activeProgress: activeSp && typeof activeSp.progress === 'number' ? activeSp.progress : 0,
      },
      modules: {
        completed: completedModules,
        total: totalModules,
        percentage: modulesPercentage,
      },
      xp: {
        total: earnedXP,
        level,
      },
    };

    // ── 13. Progress Analytics Time Series (Phase 34) ──────────────────────
    const rawProgressHistory = backendData.progress_history || {};
    const roadmapTasksRaw: Array<{ task_id: string; completed_at: string }> = [
      ...(rawProgressHistory.roadmap_tasks || []),
    ];

    // Fallback: If progress_history is empty, check phase tasks for completed_at
    if (roadmapTasksRaw.length === 0) {
      phases.forEach((phase: any) => {
        (phase.tasks || []).forEach((task: any) => {
          if (
            (task.progress?.status === 'done' || task.progress?.status === 'completed') &&
            task.progress?.completed_at
          ) {
            roadmapTasksRaw.push({
              task_id: String(task.id),
              completed_at: task.progress.completed_at,
            });
          }
        });
      });
    }

    // Helper to format ISO date "YYYY-MM-DD" to human readable "Jul 9"
    const formatDisplayDate = (isoDateStr: string): string => {
      const parts = isoDateStr.split('-');
      if (parts.length < 3) return isoDateStr;
      const m = parseInt(parts[1], 10);
      const d = parseInt(parts[2], 10);
      const months = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ];
      return `${months[m - 1] || ''} ${d}`;
    };

    // 1. Group roadmap tasks by UTC calendar day (YYYY-MM-DD)
    const roadmapDayMap = new Map<string, number>();
    roadmapTasksRaw.forEach((item) => {
      if (item.completed_at) {
        const dateKey = String(item.completed_at).slice(0, 10);
        roadmapDayMap.set(dateKey, (roadmapDayMap.get(dateKey) || 0) + 1);
      }
    });

    const uniqueRoadmapDates = Array.from(roadmapDayMap.keys()).sort();
    let cumulativeTasks = 0;
    const roadmapPoints: HistoryDataPoint[] = [];

    uniqueRoadmapDates.forEach((dStr) => {
      const count = roadmapDayMap.get(dStr) || 0;
      cumulativeTasks += count;
      const pct = totalTasks > 0 ? Math.round((cumulativeTasks / totalTasks) * 100) : 0;
      roadmapPoints.push({
        date: dStr,
        displayDate: formatDisplayDate(dStr),
        value: count,
        cumulativeValue: cumulativeTasks,
        percentage: pct,
        label: `${cumulativeTasks} of ${totalTasks} tasks (${pct}%)`,
      });
    });

    // 2. Daily Activity points
    const activityPoints: HistoryDataPoint[] = uniqueRoadmapDates.map((dStr) => {
      const count = roadmapDayMap.get(dStr) || 0;
      return {
        date: dStr,
        displayDate: formatDisplayDate(dStr),
        value: count,
        cumulativeValue: count,
        label: `${count} ${count === 1 ? 'task' : 'tasks'} completed`,
      };
    });

    const maxTasksInDay = activityPoints.reduce(
      (max, p) => Math.max(max, p.value),
      0
    );

    // 3. Streak & Activity Days
    let longestStreak = streakValue;
    let currentCalcStreak = 0;
    for (let i = 0; i < uniqueRoadmapDates.length; i++) {
      if (i === 0) {
        currentCalcStreak = 1;
      } else {
        const prev = new Date(uniqueRoadmapDates[i - 1] + 'T00:00:00Z').getTime();
        const curr = new Date(uniqueRoadmapDates[i] + 'T00:00:00Z').getTime();
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          currentCalcStreak++;
        } else {
          currentCalcStreak = 1;
        }
      }
      if (currentCalcStreak > longestStreak) {
        longestStreak = currentCalcStreak;
      }
    }

    // Last 7 days grid ending today (UTC)
    const nowUTC = new Date();
    const last7Days: Array<{ date: string; dayName: string; isActive: boolean }> = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate() - i));
      const iso = d.toISOString().slice(0, 10);
      const dayName = dayNames[d.getUTCDay()];
      const isActive = roadmapDayMap.has(iso);
      last7Days.push({ date: iso, dayName, isActive });
    }

    // 4. Project tasks timeline
    const projectTasksRaw: Array<{
      id: string;
      student_project_id: string;
      task_id: string;
      completed_at: string;
    }> = rawProgressHistory.project_tasks || [];

    const projectDayMap = new Map<string, number>();
    projectTasksRaw.forEach((pt) => {
      if (pt.completed_at) {
        const dKey = String(pt.completed_at).slice(0, 10);
        projectDayMap.set(dKey, (projectDayMap.get(dKey) || 0) + 1);
      }
    });
    const uniqueProjectDates = Array.from(projectDayMap.keys()).sort();
    let cumulativeProjectTasks = 0;
    const projectPoints: HistoryDataPoint[] = [];
    uniqueProjectDates.forEach((dStr) => {
      const count = projectDayMap.get(dStr) || 0;
      cumulativeProjectTasks += count;
      projectPoints.push({
        date: dStr,
        displayDate: formatDisplayDate(dStr),
        value: count,
        cumulativeValue: cumulativeProjectTasks,
        label: `${cumulativeProjectTasks} project ${
          cumulativeProjectTasks === 1 ? 'task' : 'tasks'
        } completed`,
      });
    });

    const projectsSummary = studentProjects.map((sp: any) => ({
      id: String(sp.id),
      title: sp.projects?.title || 'Project',
      progress: typeof sp.progress === 'number' ? sp.progress : 0,
      status: sp.status || 'STARTED',
    }));

    // 5. XP timeline
    const xpEventsRaw: Array<{
      id: string;
      activity_type: string;
      xp_amount: number;
      created_at: string;
    }> = rawProgressHistory.xp_events || [];

    const xpDayMap = new Map<string, number>();
    xpEventsRaw.forEach((evt) => {
      if (evt.created_at) {
        const dKey = String(evt.created_at).slice(0, 10);
        xpDayMap.set(dKey, (xpDayMap.get(dKey) || 0) + (evt.xp_amount || 0));
      }
    });
    const uniqueXPDates = Array.from(xpDayMap.keys()).sort();
    let cumulativeXP = 0;
    const xpPoints: HistoryDataPoint[] = [];
    uniqueXPDates.forEach((dStr) => {
      const amt = xpDayMap.get(dStr) || 0;
      cumulativeXP += amt;
      xpPoints.push({
        date: dStr,
        displayDate: formatDisplayDate(dStr),
        value: amt,
        cumulativeValue: cumulativeXP,
        label: `+${amt} XP (Total: ${cumulativeXP} XP)`,
      });
    });

    merged.progressAnalytics = {
      roadmapProgress: {
        points: roadmapPoints,
        totalTasks,
        currentCompleted: doneTasks,
        currentPercentage: progressPercent,
      },
      dailyActivity: {
        points: activityPoints,
        totalActiveDays: uniqueRoadmapDates.length,
        maxTasksInDay,
      },
      streakData: {
        currentStreak: streakValue,
        longestStreak: Math.max(longestStreak, streakValue),
        totalActiveDays: uniqueRoadmapDates.length,
        activeDates: uniqueRoadmapDates,
        last7Days,
      },
      projectProgress: {
        hasProjectData: projectPoints.length > 0,
        points: projectPoints,
        totalCompletedTasks: cumulativeProjectTasks,
        projectsSummary,
      },
      xpGrowth: {
        hasXPData: xpPoints.length > 0,
        points: xpPoints,
        totalXP: earnedXP,
      },
    };

  } catch (err) {
    console.error('Error mapping backend data:', err);
  }

  return merged;
}
