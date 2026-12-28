import { useEffect, useRef } from 'react';

/**
 * Listens for Cmd/Ctrl + S while mounted and invokes the latest save handler
 * when `enabled` is true (never calling window.alert or browser Save Page).
 */
export function useKeyboardSave(onSave: () => void, enabled: boolean) {
  const saveRef = useRef(onSave);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    saveRef.current = onSave;
    enabledRef.current = enabled;
  }, [onSave, enabled]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (enabledRef.current) {
          saveRef.current();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
