import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from './api';

export default function useFetch(url, params) {
  const [state, setState] = useState({ data: null, loading: true, error: '', for: null });
  const key = JSON.stringify(params || {});
  const id = url ? `${url}?${key}` : null;

  const load = useCallback(() => {
    if (!url) return setState({ data: null, loading: false, error: '', for: null });
    setState((s) => ({ ...s, loading: true, error: '' }));
    api
      .get(url, { params: JSON.parse(key) })
      .then(({ data }) => setState({ data, loading: false, error: '', for: `${url}?${key}` }))
      .catch((err) => setState({ data: null, loading: false, error: errorMessage(err), for: `${url}?${key}` }));
  }, [url, key]);

  useEffect(load, [load]);
  // Until the response for the current url/params arrives, report loading.
  const loading = state.loading || (id !== null && state.for !== id);
  return { data: state.data, error: state.error, loading, reload: load };
}
