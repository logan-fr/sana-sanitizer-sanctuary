import { useEffect, useRef } from 'react';
import { Clock, Droplets, Sparkles } from 'lucide-react';

interface WelcomeModalProps {
  open: boolean;
  onDismiss: () => void;
}

export function WelcomeModal({ open, onDismiss }: WelcomeModalProps) {
  const okRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      okRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="welcome-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      aria-describedby="welcome-desc"
      onClick={onDismiss}
    >
      <div className="welcome-card" onClick={(e) => e.stopPropagation()}>
        <div className="welcome-brand-row">
          <h2 id="welcome-title" className="welcome-title">
            SANA
          </h2>
          <p className="welcome-tagline">A quiet little break from the internet.</p>
        </div>

        <p id="welcome-desc" className="welcome-body">
          Welcome to your calm corner of the web. Slow down, turn on soothing music, follow a
          gentle breath, or tap the bottle whenever you need a moment to reset.
        </p>

        <ul className="welcome-list">
          <li>
            <Clock size={14} className="welcome-icon" aria-hidden="true" />
            <span>
              <strong>Stay &amp; unwind</strong> to grow your daily streak and earn coins
            </span>
          </li>
          <li>
            <Droplets size={14} className="welcome-icon" aria-hidden="true" />
            <span>
              <strong>Pump &amp; breathe</strong> for soft tactile sound and calm bonuses
            </span>
          </li>
          <li>
            <Sparkles size={14} className="welcome-icon" aria-hidden="true" />
            <span>
              <strong>Unlock editions</strong> — premium bottles, serene spaces &amp; YouTube playlists
            </span>
          </li>
        </ul>

        <button ref={okRef} className="welcome-ok-btn" onClick={onDismiss}>
          OK
        </button>
      </div>
    </div>
  );
}
