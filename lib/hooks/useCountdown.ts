import { useState, useEffect, useCallback } from 'react';

interface CountdownResult {
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
  isExpired: boolean;
  formatted: string;
}

export function useCountdown(closesAt: string | null): CountdownResult {
  const calculate = useCallback(() => {
    if (!closesAt) return { hours: 0, minutes: 0, seconds: 0, total: 0, isExpired: true, formatted: '00:00' };
    const total = Math.max(0, new Date(closesAt).getTime() - Date.now());
    const hours = Math.floor(total / 3_600_000);
    const minutes = Math.floor((total % 3_600_000) / 60_000);
    const seconds = Math.floor((total % 60_000) / 1_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatted = hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
    return { hours, minutes, seconds, total, isExpired: total === 0, formatted };
  }, [closesAt]);

  const [state, setState] = useState(calculate);

  useEffect(() => {
    setState(calculate());
    const id = setInterval(() => setState(calculate()), 1000);
    return () => clearInterval(id);
  }, [calculate]);

  return state;
}