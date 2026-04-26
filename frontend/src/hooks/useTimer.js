import { useState, useEffect, useCallback } from 'react';
import useUiStore from '../store/uiStore';

export function useTimer() {
  const { activeTimer, setTimer, clearTimer } = useUiStore();
  const [elapsed, setElapsed] = useState(0);

  // Update elapsed every second when a timer is running
  useEffect(() => {
    if (!activeTimer) {
      setElapsed(0);
      return;
    }

    const tick = () => {
      const now = Date.now();
      const seconds = Math.floor((now - activeTimer.startTime) / 1000);
      setElapsed(seconds);
    };

    tick(); // immediate update
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const start = useCallback(
    (task) => {
      setTimer({
        taskId: task.id,
        taskTitle: task.title,
        startTime: Date.now(),
      });
    },
    [setTimer]
  );

  const stop = useCallback(() => {
    if (!activeTimer) return 0;
    const elapsedMs = Date.now() - activeTimer.startTime;
    const elapsedHours = elapsedMs / 1000 / 3600;
    clearTimer();
    return elapsedHours;
  }, [activeTimer, clearTimer]);

  return {
    start,
    stop,
    elapsed,
    isRunning: !!activeTimer,
    activeTimer,
  };
}
