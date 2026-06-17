'use client';

import { useEffect, useState } from 'react';

export default function FadeTransition({ isFading, onFadeComplete }) {
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (isFading) {
      setOpacity(1);
      const timer = setTimeout(() => {
        if (onFadeComplete) onFadeComplete();
      }, 600);
      return () => clearTimeout(timer);
    } else {
      setOpacity(0);
    }
  }, [isFading, onFadeComplete]);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: '#000',
      opacity: opacity,
      transition: 'opacity 0.6s ease-in-out',
      pointerEvents: isFading ? 'auto' : 'none',
      zIndex: 999999,
    }} />
  );
}
