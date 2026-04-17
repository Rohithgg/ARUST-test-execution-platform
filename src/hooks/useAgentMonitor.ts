import { useState, useEffect, useCallback } from 'react';

export function useAgentMonitor() {
  const [forbiddenProcesses, setForbiddenProcesses] = useState<string[]>([]);
  const [isAgentConnected, setIsAgentConnected] = useState<boolean>(false);

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8765/status', {
        mode: 'cors',
      });
      if (response.ok) {
        setIsAgentConnected(true);
        const data = await response.json();
        setForbiddenProcesses(data.forbidden_processes || []);
      } else {
        setIsAgentConnected(false);
      }
    } catch (err) {
      setIsAgentConnected(false);
    }
  }, []);

  useEffect(() => {
    // Poll every 2 seconds
    fetchStatus(); // immediate call
    const intervalId = setInterval(fetchStatus, 2000);
    return () => clearInterval(intervalId);
  }, [fetchStatus]);

  const killProcesses = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8765/processes', {
        method: 'DELETE',
        mode: 'cors',
      });
      if (response.ok) {
        // Will be reflected on next poll
        fetchStatus();
      }
    } catch (err) {
      console.error('Failed to kill processes', err);
    }
  }, [fetchStatus]);

  return { isAgentConnected, forbiddenProcesses, killProcesses };
}
