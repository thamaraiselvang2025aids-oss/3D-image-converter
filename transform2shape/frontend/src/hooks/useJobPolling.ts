import { useEffect, useRef } from "react";
import { getJobStatus } from "../services/api";
import type { JobStatusResponse } from "../types/generation";

export function useJobPolling(
  jobId: string | null,
  isActive: boolean,
  onUpdate: (status: JobStatusResponse) => void,
  onError: (message: string) => void
) {
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!jobId || !isActive) return;

    let cancelled = false;

    const poll = async () => {
      try {
        const res = await getJobStatus(jobId);
        if (cancelled) return;
        onUpdate(res);
        if (res.status !== "COMPLETED" && res.status !== "FAILED") {
          timerRef.current = window.setTimeout(poll, 1500);
        }
      } catch (err) {
        if (cancelled) return;
        onError(err instanceof Error ? err.message : "Failed to poll job status");
      }
    };

    poll();

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [jobId, isActive, onUpdate, onError]);
}
