'use client';
import { useState } from 'react';

/** Click-to-load YouTube embed: no third-party request until the visitor presses play (privacy-enhanced domain). */
export default function YouTubeEmbed({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  const [bad, setBad] = useState(false);
  return (
    <div className="yt">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" className="yt-btn" onClick={() => setOn(true)} aria-label={`Play video: ${title}`} data-track="video_play" data-track-product={id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {!bad && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} />}
          <span className="yt-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
        </button>
      )}
    </div>
  );
}
