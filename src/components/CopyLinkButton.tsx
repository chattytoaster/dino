import React, { useEffect, useRef, useState } from 'react';

export interface CopyLinkButtonProps {
  label?: string;
  className?: string;
}

export const CopyLinkButton: React.FC<CopyLinkButtonProps> = ({
  label = 'Скопировать ссылку',
  className = 'chip-btn',
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (!currentUrl) return;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(currentUrl);
      }
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={className}
      onClick={() => void handleCopy()}
      aria-live="polite"
    >
      {copied ? 'Ссылка скопирована ✓' : `🔗 ${label}`}
    </button>
  );
};
