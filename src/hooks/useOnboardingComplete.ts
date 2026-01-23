import { useState, useEffect, useCallback } from 'react';

const ONBOARDING_STORAGE_KEY = 'egoless_onboarding_seen';

export const useOnboardingComplete = () => {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean>(() => {
    // Check localStorage on initial render
    if (typeof window !== 'undefined') {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
    }
    return false;
  });

  useEffect(() => {
    // Sync with localStorage on mount
    const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (stored === 'true') {
      setHasSeenOnboarding(true);
    }
  }, []);

  const markOnboardingComplete = useCallback(() => {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    setHasSeenOnboarding(true);
  }, []);

  const resetOnboarding = useCallback(() => {
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    setHasSeenOnboarding(false);
  }, []);

  return {
    hasSeenOnboarding,
    markOnboardingComplete,
    resetOnboarding
  };
};
