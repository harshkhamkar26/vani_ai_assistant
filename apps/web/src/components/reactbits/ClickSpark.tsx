import React, { useEffect, useRef } from 'react';

export interface ClickSparkProps {
  children: React.ReactNode;
  sparkColor?: string;
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  duration?: number;
  className?: string;
}

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
}

/**
 * React Bits-inspired ClickSpark canvas overlay for tactile confirmation feedback.
 * Automatically disables sparks when prefers-reduced-motion is active.
 */
export function ClickSpark({
  children,
  sparkColor = '#B34222',
  sparkSize = 9,
  sparkRadius = 18,
  sparkCount = 8,
  duration = 380,
  className = '',
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width));
      canvas.height = Math.max(1, Math.floor(rect.height));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    let rafId = 0;
    const draw = (ts: number) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        sparksRef.current = sparksRef.current.filter((spark) => {
          const elapsed = ts - spark.startTime;
          if (elapsed >= duration) return false;
          const progress = elapsed / duration;
          const eased = 1 - Math.pow(1 - progress, 3);
          const dist = eased * sparkRadius;
          const lineLen = sparkSize * (1 - eased);
          const x1 = spark.x + dist * Math.cos(spark.angle);
          const y1 = spark.y + dist * Math.sin(spark.angle);
          const x2 = spark.x + (dist + lineLen) * Math.cos(spark.angle);
          const y2 = spark.y + (dist + lineLen) * Math.sin(spark.angle);

          ctx.strokeStyle = sparkColor;
          ctx.globalAlpha = 1 - progress;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          return true;
        });
        ctx.globalAlpha = 1;
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [duration, sparkColor, sparkRadius, sparkSize]);

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();
    for (let i = 0; i < sparkCount; i += 1) {
      sparksRef.current.push({
        x,
        y,
        angle: (2 * Math.PI * i) / sparkCount,
        startTime: now,
      });
    }
  }

  return (
    <div className={`relative ${className}`} onClick={handleClick}>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full" />
      {children}
    </div>
  );
}
