import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Pause, Play } from 'lucide-react';

// Responsive photo carousel: arrows, dots, swipe, keyboard arrows and an automatic slideshow.
// The slideshow pauses on hover, keyboard focus and touch, and has a Pause/Play button. It stays off when the
// visitor's device asks for reduced motion.
export default function ImageCarousel({ images, interval = 5000 }) {
  const n = images.length;
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [touching, setTouching] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [broken, setBroken] = useState({});
  const touchX = useRef(null);
  const reduced = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paused = hover || focus || touching || userPaused || reduced;

  useEffect(() => { if (index >= n) setIndex(0); }, [n, index]);
  useEffect(() => {
    if (n < 2 || paused) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % n), interval);
    return () => clearTimeout(t);
  }, [index, paused, n, interval]);

  const go = (i) => setIndex(((i % n) + n) % n);
  const onKey = (e) => { if (e.key === 'ArrowLeft') go(index - 1); if (e.key === 'ArrowRight') go(index + 1); };
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
    touchX.current = null;
    setTimeout(() => setTouching(false), 3000);
  };

  return (
    <div
      role="region" aria-roledescription="carousel" aria-label="Photo gallery" tabIndex={0}
      className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-brown-200 bg-cream-50 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500"
      onKeyDown={onKey}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setTouching(true); }} onTouchEnd={onTouchEnd}
    >
      <div className="relative">
        <div className="flex transition-transform duration-500 motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }} aria-live={paused ? 'polite' : 'off'}>
          {images.map((img, i) => (
            <figure key={img.id} className="m-0 w-full min-w-full" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} aria-hidden={i !== index}>
              <div className="flex aspect-[4/3] items-center justify-center bg-cream-200 sm:aspect-[16/9]">
                {broken[img.id]
                  ? <div className="flex flex-col items-center gap-2 text-brown-700"><ImageOff size={40} aria-hidden="true" /><span className="text-sm">Photo unavailable</span></div>
                  : <img src={img.url} alt={img.caption} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover" onError={() => setBroken((b) => ({ ...b, [img.id]: true }))} />}
              </div>
              <figcaption className="px-4 py-3 text-center font-display text-base font-semibold sm:text-lg">{img.caption}</figcaption>
            </figure>
          ))}
        </div>
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className="absolute left-2 top-1/3 -translate-y-1/2 rounded-full bg-brown-900/60 p-2 text-cream-100 hover:bg-brown-900/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500"><ChevronLeft /></button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className="absolute right-2 top-1/3 -translate-y-1/2 rounded-full bg-brown-900/60 p-2 text-cream-100 hover:bg-brown-900/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500"><ChevronRight /></button>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="flex items-center justify-between gap-2 border-t border-brown-200/60 px-3 py-2">
          <span className="text-xs text-brown-700">{index + 1} / {n}</span>
          <div className="flex flex-wrap justify-center">
            {images.map((img, i) => (
              <button key={img.id} type="button" onClick={() => go(i)} aria-label={`Go to photo ${i + 1}`} aria-current={i === index} className="p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500">
                <span className={`block h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-tea-500' : 'w-2.5 bg-brown-200'}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'} className="rounded-full p-1.5 hover:bg-cream-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500">
            {userPaused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
      )}
    </div>
  );
}