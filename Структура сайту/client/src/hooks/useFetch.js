import { useCallback, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "../api.js";

export default function useFetch(url = null) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(async (config) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.request({ method: "GET", ...config });
      setData(response.data);
      return response.data;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (url) {
      request({ url });
    }
  }, [request, url]);

  return { data, loading, error, request };
}
