'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function DustText({ children, isStarted }) {
  const containerRef = useRef();

  useEffect(() => {
    if (!containerRef.current) return;
    const chars = containerRef.current.children;

    // 先杀掉未完成的动画，防止冲突
    gsap.killTweensOf(chars);

    if (!isStarted) {
      // === 入场动画：沙粒凝聚（时间倒流） ===
      gsap.fromTo(chars,
        {
          x: () => (Math.random() - 0.5) * 300,
          y: () => (Math.random() - 0.5) * 300 + 100,
          rotation: () => (Math.random() - 0.5) * 180,
          opacity: 0,
          scale: 0.2,
          filter: 'blur(12px)',
        },
        {
          duration: 2.5,
          x: 0,
          y: 0,
          rotation: 0,
          opacity: 1,
          scale: 1,
          filter: 'blur(0px)',
          stagger: {
            amount: 1.5,
            from: 'random',
          },
          ease: 'power2.out',
        }
      );
    } else {
      // === 退场动画：沙粒消散（风化） ===
      gsap.to(chars, {
        duration: 1.5,
        x: () => (Math.random() - 0.5) * 300,
        y: () => (Math.random() - 0.5) * 300 - 100,
        rotation: () => (Math.random() - 0.5) * 180,
        opacity: 0,
        scale: 0,
        filter: 'blur(12px)',
        stagger: {
          amount: 0.5,
          from: 'random',
        },
        ease: 'power2.inOut',
      });
    }
  }, [isStarted]);

  const textStr = typeof children === 'string' ? children : '';

  return (
    <div ref={containerRef} style={{ display: 'inline-flex', flexWrap: 'wrap' }}>
      {textStr.split('').map((char, i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            whiteSpace: char === ' ' ? 'pre' : 'normal',
            willChange: 'transform, opacity, filter',
            opacity: 0,
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </div>
  );
}
