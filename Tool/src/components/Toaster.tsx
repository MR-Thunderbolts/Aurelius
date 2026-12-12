import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStudio } from '@/store/StudioContext';
import type { LogEntry } from '@/types/studio';

export const Toaster: React.FC = () => {
  const { logs } = useStudio();
  const [visibleEntry, setVisibleEntry] = useState<LogEntry | null>(null);
  const latest = logs[0];

  useEffect(() => {
    if (!latest || latest.level === 'info') return;
    setVisibleEntry(latest);
    const timer = window.setTimeout(() => {
      setVisibleEntry((cur) => (cur?.id === latest.id ? null : cur));
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [latest?.id]);

  const isWarn = visibleEntry?.level === 'warn';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 transition-all duration-200 ${
        visibleEntry ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      }`}
    >
      {visibleEntry && (
        <div
          className={`flex items-center gap-2 rounded border bg-atrum px-3.5 py-2 font-mono text-xs shadow-xl ${
            isWarn
              ? 'border-aureo text-denario'
              : 'border-bolinus/40 text-denario'
          }`}
        >
          {isWarn ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-aureo" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-bolinus" />
          )}
          <span>{visibleEntry.message}</span>
        </div>
      )}
    </div>
  );
};

