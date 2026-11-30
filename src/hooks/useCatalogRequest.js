import { useEffect, useState } from 'react';

export function useCatalogRequest(load, key) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', data: null, error: null });
    Promise.resolve()
      .then(load)
      .then((data) => {
        if (active) setState({ status: 'success', data, error: null });
      })
      .catch((error) => {
        if (active) setState({ status: 'error', data: null, error: error.message });
      });
    return () => { active = false; };
  }, [key, attempt]); // The key names the request, including route and query values.

  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
