import { isDemoMode } from '../config/dataMode.js';

export function DemoNotice() {
  return (
    <div className="demo-notice" role="status">
      <span className="status-dot" aria-hidden="true" />
      {isDemoMode()
        ? 'Local demo preview — no live prices or accounts are connected.'
        : (import.meta.env.VITE_USE_EMULATORS === 'true' ? 'Local Firebase emulator ? test data only, not real market prices.' : 'Live mode ? only published price reports are used. Estimates are not guaranteed prices.')}
    </div>
  );
}
