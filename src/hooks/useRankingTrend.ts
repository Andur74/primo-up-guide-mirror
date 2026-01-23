import { useState, useEffect, useCallback } from 'react';

const RANKING_STORAGE_KEY = 'egoless_clinic_ranking_history';

interface RankingHistory {
  clinicId: string;
  previousRank: number | null;
  lastUpdated: string;
}

export const useRankingTrend = (clinicId: string | undefined, currentRank: number | undefined) => {
  const [trend, setTrend] = useState<{
    direction: 'up' | 'down' | 'same' | null;
    difference: number;
    previousRank: number | null;
  }>({
    direction: null,
    difference: 0,
    previousRank: null
  });

  useEffect(() => {
    if (!clinicId || currentRank === undefined) return;

    const stored = localStorage.getItem(RANKING_STORAGE_KEY);
    const history: RankingHistory = stored ? JSON.parse(stored) : null;

    if (history && history.clinicId === clinicId && history.previousRank !== null) {
      const diff = history.previousRank - currentRank;
      
      if (diff > 0) {
        setTrend({
          direction: 'up',
          difference: diff,
          previousRank: history.previousRank
        });
      } else if (diff < 0) {
        setTrend({
          direction: 'down',
          difference: Math.abs(diff),
          previousRank: history.previousRank
        });
      } else {
        setTrend({
          direction: 'same',
          difference: 0,
          previousRank: history.previousRank
        });
      }
    }

    // Update stored rank for next comparison (only once per day)
    const today = new Date().toDateString();
    if (!history || history.lastUpdated !== today) {
      const newHistory: RankingHistory = {
        clinicId,
        previousRank: currentRank,
        lastUpdated: today
      };
      localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify(newHistory));
    }
  }, [clinicId, currentRank]);

  return trend;
};
