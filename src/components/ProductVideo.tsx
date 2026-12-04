'use client';
import { useEffect, useRef } from 'react';
import type { ProductClip } from '@/data/videos';

/**
 * Muted looping product clip. mode="hover": plays while the pointer is over the nearest .card (or, on touch screens, while in view).
 * mode="auto": plays while in view. Reduced-motion users get the still poster only.
 */
export default function ProductVideo({ clip, alt, mode = 'auto', className = '', eager = false }: { clip: ProductClip; alt: string; mode?: 'auto' | 'hover'; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const play = () => { v.play().catch(() => {}); };
    const stop = () => { v.pause(); };
    const touch = window.matchMedia('(hover: none)').matches;
    const io = new IntersectionObserver(([e]) => { if (mode === 'auto' || touch) (e.isIntersecting ? play() : stop()); }, { threshold: 0.4 });
    io.observe(v);
    const host = mode === 'hover' && !touch ? v.closest('.card') : null;
    const on = () => { v.currentTime = 0; play(); }; const off = () => stop();
    host?.addEventListener('pointerenter', on); host?.addEventListener('pointerleave', off); host?.addEventListener('focusin', on); host?.addEventListener('focusout', off);
    return () => { io.disconnect(); host?.removeEventListener('pointerenter', on); host?.removeEventListener('pointerleave', off); host?.removeEventListener('focusin', on); host?.removeEventListener('focusout', off); };
  }, [mode]);
  return (
    <video ref={ref} className={`pvid ${className}`} src={clip.src} poster={clip.poster} width={clip.w} height={clip.h}
      muted loop playsInline preload={eager ? 'auto' : 'metadata'} aria-label={alt} />
  );
}
