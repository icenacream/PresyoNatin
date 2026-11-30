import { isDemoMode } from '../config/dataMode.js';

export function DemoNotice() {
  const demo = isDemoMode();
  const emulator = import.meta.env.VITE_USE_EMULATORS === 'true';
  if (!demo && !emulator) return null;

  return (
    <div className="demo-notice" role="status">
      <span className="status-dot" aria-hidden="true" />
      {demo
        ? 'Local demo preview — no live prices or accounts are connected.'
        : 'Local Firebase emulator - test data only, not real market prices.'}
    </div>
  );
}
