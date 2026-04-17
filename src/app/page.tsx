'use client';

import { useState, useEffect, useRef } from 'react';
import Editor, { useMonaco } from '@monaco-editor/react';
import { Play, Activity, ShieldAlert, Cpu } from 'lucide-react';
import { useAgentExecutor } from '@/hooks/useAgentExecutor';
import { useAgentMonitor } from '@/hooks/useAgentMonitor';

export default function ExamPage() {
  const [code, setCode] = useState<string>("def sum(a, b):\n    # Write your code here\n    res = a + b\n    print(f'Calculated sum: {res}')\n    return res\n\n# You can test your function here\nsum(1, 2)\n");
  const [language, setLanguage] = useState<string>('python');

  const { executeCode, status, stdout, stderr, error } = useAgentExecutor();
  const { isAgentConnected, forbiddenProcesses, killProcesses } = useAgentMonitor();

  // Security constraints: block F12, context menu, etc.
  useEffect(() => {
    const handleContext = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent F12 and Ctrl+Shift+I
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'J') ||
        (e.ctrlKey && e.key === 'U')
      ) {
        e.preventDefault();
      }
    };

    // Attempting to block copy-paste outside editor is tricky;
    // We can block copy/paste on the document and let Monaco handle its own events.
    const handleCopyPaste = (e: ClipboardEvent) => {
      // Try to determine if the target is within the monaco editor
      const target = e.target as HTMLElement;
      if (!target.closest('.monaco-editor')) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContext);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    return () => {
      document.removeEventListener('contextmenu', handleContext);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, []);

  const handleRunCode = () => {
    executeCode(code, language);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Top Bar */}
      <header className="flex justify-between items-center px-6 py-3 bg-slate-900 border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <Cpu className="text-blue-500 w-6 h-6" />
          <h1 className="text-lg font-bold tracking-tight text-white">ARUST Secure Exam Environment</h1>
        </div>
        <div className="flex items-center gap-3 bg-slate-800 px-4 py-1.5 rounded-full border border-slate-700">
          <div className={`w-2.5 h-2.5 rounded-full ${isAgentConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-sm font-medium">
            {isAgentConnected ? 'Agent Connected' : 'Agent Disconnected'}
          </span>
        </div>
      </header>

      {/* Main Content Areas */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Pane: Question */}
        <aside className="w-1/3 p-6 bg-slate-900 overflow-y-auto border-r border-slate-800">
          <div className="bg-slate-800 rounded-lg p-5 border border-slate-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-white">Question 1</h2>
            <p className="text-slate-300 leading-relaxed mb-6">
              Write a function <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400 font-mono">sum(a, b)</code> that returns the sum of two integers.
            </p>

            <h3 className="font-semibold text-slate-400 uppercase tracking-wider text-xs mb-2">Constraints</h3>
            <ul className="list-disc list-inside text-sm text-slate-300 mb-6 space-y-1">
              <li>Time limit: 1.0s</li>
              <li>Memory limit: 256MB</li>
            </ul>

            <h3 className="font-semibold text-slate-400 uppercase tracking-wider text-xs mb-2">Dummy Test Case</h3>
            <div className="bg-slate-950 rounded p-4 font-mono text-sm shadow-inner border border-slate-800">
              <div className="text-slate-400 mb-1">Input: <span className="text-slate-200">1, 2</span></div>
              <div className="text-slate-400">Expected Output: <span className="text-green-400">3</span></div>
            </div>
          </div>
        </aside>

        {/* Center & Bottom Panes */}
        <div className="flex flex-col flex-1 min-w-0">
          {/* Editor Header */}
          <div className="flex justify-between items-center px-4 py-2 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <select
                className="bg-slate-800 border border-slate-700 text-sm rounded px-3 py-1.5 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="python">Python</option>
                <option value="java">Java</option>
              </select>
            </div>
            <button
              className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${status === 'Queued' || status === 'Running'
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'
                }`}
              onClick={handleRunCode}
              disabled={status === 'Queued' || status === 'Running'}
            >
              {status === 'Queued' || status === 'Running' ? (
                <Activity className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Run Code
            </button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 bg-[#1e1e1e] relative">
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                lineHeight: 1.6,
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorBlinking: "smooth"
              }}
            />
          </div>

          {/* Output Console */}
          <div className="h-64 bg-slate-950 border-t border-slate-800 flex flex-col shadow-[0_-4px_20px_rgba(0,0,0,0.5)] z-10 transition-all duration-300">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex justify-between items-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>Console Output</span>
              {status && (
                <span className={`px-2 py-0.5 rounded ${status === 'Completed' ? 'bg-green-500/20 text-green-400' :
                  status === 'Error' ? 'bg-red-500/20 text-red-400' :
                    'bg-blue-500/20 text-blue-400 animate-pulse'
                  }`}>
                  Status: {status === 'Queued' || status === 'Running' ? 'Compiling & Executing...' : status}
                </span>
              )}
            </div>
            <div className="flex-1 p-4 font-mono text-sm overflow-y-auto w-full max-w-full break-all">
              {!status && <span className="text-slate-600 italic">Click "Run Code" to see compilation and execution output.</span>}

              {(status === 'Queued' || status === 'Running') && (
                <div className="flex flex-col gap-2">
                  <span className="text-blue-400 flex items-center gap-2">
                    <Activity className="w-4 h-4 animate-spin" />
                    Compiling your code...
                  </span>
                  <span className="text-slate-500 text-xs pl-6">The ARUST agent is allocating resources and compiling on the host machine.</span>
                </div>
              )}

              {status === 'Completed' && (
                <div className="flex flex-col gap-4">
                  <div className="bg-green-950/30 border border-green-900 rounded p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="font-bold text-green-400">Passed</span>
                    </div>
                    {/* Real stdout to prove compilation worked */}
                    {stdout !== null && (
                      <div className="mt-2">
                        <span className="text-slate-500 text-xs mb-1 block">Standard Output:</span>
                        <pre className="text-slate-300 whitespace-pre-wrap pl-4 py-1.5 border-l-2 border-slate-800 bg-slate-900/50">{stdout || "No standard output generated."}</pre>
                      </div>
                    )}
                  </div>
                  {stderr && (
                    <div className="mt-2">
                      <span className="text-slate-500 text-xs mb-1 block">Standard Error:</span>
                      <pre className="text-yellow-400 whitespace-pre-wrap">{stderr}</pre>
                    </div>
                  )}
                </div>
              )}

              {status === 'Error' && (
                <div className="text-red-400 whitespace-pre-wrap">
                  <span className="font-bold text-red-500 block mb-2">Execution Failed</span>
                  {error || stderr || "Unknown error occurred"}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Malpractice Modal */}
      {forbiddenProcesses.length > 0 && (
        <div className="fixed inset-0 z-50 bg-red-950/90 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-slate-900 border-2 border-red-500 rounded-xl max-w-lg w-full p-8 shadow-2xl shadow-red-900/50 text-center transform scale-100 transition-all animate-in zoom-in-95 duration-200">
            <ShieldAlert className="w-20 h-20 text-red-500 mx-auto mb-6 animate-pulse" />
            <h2 className="text-3xl font-black text-white mb-2">Malpractice Detected</h2>
            <p className="text-slate-300 mb-6 text-lg">
              The Monitor Agent has detected forbidden applications running on your system.
            </p>

            <div className="bg-slate-950 rounded-lg p-4 mb-8 text-left border border-slate-800">
              <span className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3 block">Forbidden Processes:</span>
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {forbiddenProcesses.map((p, i) => (
                  <li key={i} className="text-red-400 font-mono text-sm flex items-center gap-2 bg-red-950/20 px-3 py-1.5 rounded">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={killProcesses}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 active:scale-[0.98]"
            >
              <Activity className="w-5 h-5" />
              Auto-Close Forbidden Apps
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
