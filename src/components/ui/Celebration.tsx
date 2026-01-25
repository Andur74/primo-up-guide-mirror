import confetti from 'canvas-confetti';

type CelebrationType = 'quiz' | 'levelup' | 'streak' | 'rank' | 'simulator';

const celebrationConfigs: Record<CelebrationType, confetti.Options> = {
  quiz: {
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b']
  },
  levelup: {
    particleCount: 150,
    spread: 100,
    origin: { y: 0.5 },
    colors: ['#fbbf24', '#f59e0b', '#d97706'],
    shapes: ['star']
  },
  streak: {
    particleCount: 80,
    spread: 60,
    origin: { y: 0.7 },
    colors: ['#f97316', '#ef4444', '#fbbf24'],
  },
  rank: {
    particleCount: 120,
    spread: 80,
    origin: { y: 0.5 },
    colors: ['#3b82f6', '#8b5cf6', '#06b6d4'],
  },
  simulator: {
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#22c55e', '#10b981', '#34d399'],
  }
};

export const triggerCelebration = (type: CelebrationType = 'quiz') => {
  const config = celebrationConfigs[type];
  
  // First burst
  confetti(config);
  
  // For special events, add side bursts
  if (type === 'levelup' || type === 'rank') {
    setTimeout(() => {
      confetti({
        ...config,
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 }
      });
      confetti({
        ...config,
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 }
      });
    }, 150);
  }
};

export const triggerFireworks = () => {
  const duration = 3000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

  const interval = window.setInterval(() => {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);
    
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
    });
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
    });
  }, 250);
};

export default { triggerCelebration, triggerFireworks };
