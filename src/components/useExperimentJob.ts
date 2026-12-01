import { useEffect, useRef, useState } from "react";

export function useExperimentJob<T>() {
  const worker = useRef<Worker | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => worker.current?.terminate(), []);
  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    setProgress(null);
  }
  function run(next: Worker, request: unknown, onResult: (result: T) => void) {
    cancel();
    setError("");
    setProgress("Starting simulation");
    worker.current = next;
    next.onmessage = ({ data }) => {
      if (worker.current !== next) return;
      if (data.type === "progress") {
        const phase = data.phase === "validation" ? "Validation" : "Search";
        setProgress(
          `${phase} · ${data.done.toLocaleString()} / ${data.total.toLocaleString()}`,
        );
      } else if (data.type === "result") {
        cancel();
        onResult(data.result);
      } else if (data.type === "error") {
        cancel();
        setError(data.message);
      }
    };
    next.onerror = ({ message }) => {
      if (worker.current !== next) return;
      cancel();
      setError(message);
    };
    next.postMessage(request);
  }
  return { progress, error, run, cancel };
}
