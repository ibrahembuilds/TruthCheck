import { useEffect, useState } from "react";

interface ServerKeys {
  tavily: boolean;
  openai: boolean;
  hive: boolean;
}

// Keys live only on the server (set via .env locally or your host's environment
// variables) and are used by the /api/* proxies. The client never sees them and
// there is no in-app key entry. This hook just reports which capabilities the
// server has configured so the UI can react.
export function useApiKeys() {
  const [serverKeys, setServerKeys] = useState<ServerKeys>({
    tavily: false,
    openai: false,
    hive: false,
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setServerKeys({ tavily: !!d.tavily, openai: !!d.openai, hive: !!d.hive });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  return {
    loaded,
    hasKeys: serverKeys.tavily && serverKeys.openai,
    hasHive: serverKeys.hive,
  };
}
