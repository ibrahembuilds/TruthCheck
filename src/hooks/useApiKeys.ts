import { useEffect, useState } from "react";

const TAVILY_KEY = "truthcheck.tavilyKey";
const OPENAI_KEY = "truthcheck.openaiKey";
const HIVE_KEY = "truthcheck.hiveKey";

interface ServerKeys {
  tavily: boolean;
  openai: boolean;
  hive: boolean;
}

// Keys are no longer read from VITE_ env vars — those get bundled into the
// client and are visible to anyone who loads the page. Instead the deployment's
// keys live on the server (TAVILY_API_KEY / OPENAI_API_KEY / HIVE_API_KEY) and
// are used by the /api/* proxies. The Settings dialog still lets each visitor
// store their own keys in this browser's localStorage, which take precedence.
export function useApiKeys() {
  const [tavilyKey, setTavilyKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [hiveKey, setHiveKey] = useState("");
  const [serverKeys, setServerKeys] = useState<ServerKeys>({
    tavily: false,
    openai: false,
    hive: false,
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setTavilyKey(localStorage.getItem(TAVILY_KEY) || "");
    setOpenaiKey(localStorage.getItem(OPENAI_KEY) || "");
    setHiveKey(localStorage.getItem(HIVE_KEY) || "");
    setLoaded(true);

    // Discover which keys the server already holds so visitors don't need their
    // own. Only booleans are returned — never the key values.
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setServerKeys({ tavily: !!d.tavily, openai: !!d.openai, hive: !!d.hive });
      })
      .catch(() => {});
  }, []);

  const save = (t: string, o: string, h: string = "") => {
    localStorage.setItem(TAVILY_KEY, t);
    localStorage.setItem(OPENAI_KEY, o);
    localStorage.setItem(HIVE_KEY, h);
    setTavilyKey(t);
    setOpenaiKey(o);
    setHiveKey(h);
  };

  const clear = () => {
    localStorage.removeItem(TAVILY_KEY);
    localStorage.removeItem(OPENAI_KEY);
    localStorage.removeItem(HIVE_KEY);
    setTavilyKey("");
    setOpenaiKey("");
    setHiveKey("");
  };

  return {
    tavilyKey,
    openaiKey,
    hiveKey,
    save,
    clear,
    loaded,
    // A capability is available if this browser has a key OR the server does.
    hasKeys: (!!tavilyKey || serverKeys.tavily) && (!!openaiKey || serverKeys.openai),
    hasHive: !!hiveKey || serverKeys.hive,
  };
}
