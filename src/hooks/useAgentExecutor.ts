import { useState, useCallback, useEffect } from 'react';

export type JobStatus = 'Queued' | 'Running' | 'Completed' | 'Error';

export interface JobStatusResponse {
  status: string; // usually 'completed', 'queued', 'running', etc.
  result?: {
    status?: string;
    results?: Array<{
      stdout?: string;
      stderr?: string;
    }>;
  };
  error?: string | null;
}

export function useAgentExecutor() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [stdout, setStdout] = useState<string | null>(null);
  const [stderr, setStderr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeCode = useCallback(async (code: string, language: string) => {
    setStatus('Queued');
    setStdout(null);
    setStderr(null);
    setError(null);

    // Map "python" from the UI to "python3" as expected by the backend
    const apiLanguage = language === 'python' ? 'python3' : language;

    try {
      const response = await fetch('http://localhost:8910/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify({ 
          code, 
          language: apiLanguage,
          testcases: [
            { id: 1, input: "1, 2", expected_output: "3" }
          ]
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit code');
      }

      const data = await response.json();
      setJobId(data.id?.toString());
    } catch (err: any) {
      setError(err.message || 'Execution failed');
      setStatus('Error');
    }
  }, []);

  useEffect(() => {
    if (!jobId || status === 'Completed' || status === 'Error') return;

    const interval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:8910/status/${jobId}`, {
          mode: 'cors',
        });

        if (!response.ok) {
          throw new Error('Failed to fetch status');
        }

        const data: JobStatusResponse = await response.json();
        
        let normalizedStatus: JobStatus = 'Running';
        if (data.status === 'queued') normalizedStatus = 'Queued';
        if (data.status === 'running') normalizedStatus = 'Running';
        if (data.status === 'completed') normalizedStatus = 'Completed';
        if (data.status === 'error') normalizedStatus = 'Error';
        
        setStatus(normalizedStatus);
        
        if (normalizedStatus === 'Completed' || normalizedStatus === 'Error') {
          if (data.result && data.result.results && data.result.results.length > 0) {
             const firstResult = data.result.results[0];
             setStdout(typeof firstResult.stdout === 'string' ? firstResult.stdout : null);
             setStderr(typeof firstResult.stderr === 'string' ? firstResult.stderr : null);
          }
          setError(data.error || null);
          setJobId(null); // Stop polling when done
        }
      } catch (err: any) {
        console.error('Polling error', err);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [jobId, status]);

  return { executeCode, status, stdout, stderr, error };
}
