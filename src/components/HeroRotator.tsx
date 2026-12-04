'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import type { ProductClip } from '@/data/videos';
export type HeroItem = { slug: string; name: string; src: string; clip?: ProductClip };

/** Hero: one large product at a time, crossfading every few seconds, with float and pointer tilt. Pauses on hover; static for reduced motion. */
export default function HeroRotator({ items }: { items: HeroItem[] }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % items.length), items[i].clip ? 6500 : 3800);
    return () => clearTimeout(t);
  }, [hold, i, items]);
  useEffect(() => {
    const root = stage.current; if (!root) return;
    root.querySelectorAll('video').forEach((v, k) => {
      const idx = Number(v.dataset.idx); void k;
      if (idx === i) { v.currentTime = 0; if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {}); } else v.pause();
    });
  }, [i]);
  const move = (e: React.PointerEvent) => {
    const el = stage.current; if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--tx', String(((e.clientX - r.left) / r.width - 0.5) * 2));
    el.style.setProperty('--ty', String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };
  const leave = () => { setHold(false); stage.current?.style.setProperty('--tx', '0'); stage.current?.style.setProperty('--ty', '0'); };
  const cur = items[i];
  return (
    <div className="hr" ref={stage} onPointerMove={move} onPointerEnter={() => setHold(true)} onPointerLeave={leave}>
      <div className="hr-tilt">
        {items.map((it, n) => (
          <div key={it.slug} className={`hr-slide${n === i ? ' on' : ''}${it.clip ? ' vid' : ''}`} aria-hidden={n !== i}>
            {it.clip ? (
              <video data-idx={n} src={it.clip.src} poster={it.clip.poster} muted loop playsInline preload={n === 0 ? 'auto' : 'metadata'} autoPlay={n === 0} aria-label={n === i ? `${it.name} child-resistant packaging by CR Collective` : undefined} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it.src} alt={n === i ? `${it.name} child-resistant packaging by CR Collective` : ''} loading={n === 0 ? 'eager' : 'lazy'} />
            )}
          </div>
        ))}
      </div>
      <div className="hr-foot">
        <Link href={`/catalog/${cur.slug}`} className="hr-name" data-track="product_category_click" data-track-location="hero_product">{cur.name} <span aria-hidden="true">→</span></Link>
        <div className="hr-dots" role="group" aria-label="Choose product">
          {items.map((it, n) => <button key={it.slug} aria-label={it.name} aria-pressed={n === i} className={n === i ? 'on' : ''} onClick={() => setI(n)} />)}
        </div>
      </div>
    </div>
  );
}
