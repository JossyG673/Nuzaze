import { useCallback } from 'react';
import { putRecord } from '../lib/vault';
import { useApp } from '../state/appStore';
import type { Activity, Goal } from '../types/planner';

/** Small write helpers shared by Home / Planner. */
export function useSchedule() {
  const bumpData = useApp((state) => state.bumpData);

  const completeActivity = useCallback(
    async (activity: Activity): Promise<Activity> => {
      const updated: Activity = { ...activity, done: !activity.done, updatedAt: new Date().toISOString() };
      await putRecord('activities', updated);
      bumpData();
      return updated;
    },
    [bumpData],
  );

  const advanceGoal = useCallback(
    async (goal: Goal, delta = 1): Promise<Goal> => {
      const progress = Math.max(0, Math.min(goal.target, goal.progress + delta));
      const updated: Goal = { ...goal, progress, updatedAt: new Date().toISOString() };
      await putRecord('goals', updated);
      bumpData();
      return updated;
    },
    [bumpData],
  );

  return { completeActivity, advanceGoal };
}
