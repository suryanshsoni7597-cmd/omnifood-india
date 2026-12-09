import { useState } from 'react';
import { Star } from 'lucide-react';

// Read-only when onChange is not given; otherwise a keyboard- and hover-friendly picker.
export default function StarRating({ value = 0, onChange, size = 16, className = '' }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const interactive = typeof onChange === 'function';
  return (
    <div className={`inline-flex items-center gap-0.5 ${className}`} role={interactive ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}
      onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(shown);
        const star = <Star size={size} className={`transition-colors duration-150 ${filled ? 'fill-yellow-400 text-yellow-400' : 'text-slate-500/50'}`} />;
        return interactive ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} className="p-0.5 hover:scale-110 transition-transform">{star}</button>
        ) : <span key={n}>{star}</span>;
      })}
    </div>
  );
}
