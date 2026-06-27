import { useEffect, useState } from "react";

const TAVILY_KEY = "truthcheck.tavilyKey";
const OPENAI_KEY = "truthcheck.openaiKey";
const HIVE_KEY = "truthcheck.hiveKey";

// Keys can be provided up-front via a .env file (see .env.example). Anything set
// there is used as the default; the Settings dialog still lets you override per
// browser via localStorage. localStorage wins when present so you can change
// keys without editing files.
const ENV_TAVILY = import.meta.env.VITE_TAVILY_API_KEY ?? "";
const ENV_OPENAI = import.meta.env.VITE_OPENAI_API_KEY ?? "";
const ENV_HIVE = import.meta.env.VITE_HIVE_API_KEY ?? "";

export function useApiKeys() {
  const [tavilyKey, setTavilyKey] = useState(ENV_TAVILY);
  const [openaiKey, setOpenaiKey] = useState(ENV_OPENAI);
  const [hiveKey, setHiveKey] = useState(ENV_HIVE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setTavilyKey(localStorage.getItem(TAVILY_KEY) || ENV_TAVILY);
    setOpenaiKey(localStorage.getItem(OPENAI_KEY) || ENV_OPENAI);
    setHiveKey(localStorage.getItem(HIVE_KEY) || ENV_HIVE);
    setLoaded(true);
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
    setTavilyKey(ENV_TAVILY);
    setOpenaiKey(ENV_OPENAI);
    setHiveKey(ENV_HIVE);
  };

  return {
    tavilyKey,
    openaiKey,
    hiveKey,
    save,
    clear,
    loaded,
    hasKeys: !!tavilyKey && !!openaiKey,
  };
}
