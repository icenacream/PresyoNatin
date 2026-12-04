// Demo fixtures and configured Firebase data use separate service paths.
export const dataMode = import.meta.env?.VITE_DATA_MODE || 'demo';

export function isDemoMode() {
  return dataMode === 'demo';
}
