export function DarkModeStyleInjector() {
  return (
    <style>{`
      /* Inject dark mode styles that respect .dark class */
      .dark {
        color-scheme: dark !important;
      }

      .dark,
      .dark body {
        background-color: #0f172a !important;
        color: #f1f5f9 !important;
      }

      /* Text colors */
      .dark .text-slate-900 { color: #f1f5f9 !important; }
      .dark .text-slate-800 { color: #e2e8f0 !important; }
      .dark .text-slate-700 { color: #cbd5e1 !important; }
      .dark .text-slate-600 { color: #94a3b8 !important; }
      .dark .text-slate-500 { color: #64748b !important; }
      .dark .text-slate-400 { color: #475569 !important; }

      /* Background colors */
      .dark .bg-white { background-color: #0f172a !important; }
      .dark .bg-slate-50 { background-color: #0f172a !important; }
      .dark .bg-slate-100 { background-color: #1e293b !important; }
      .dark .bg-slate-800 { background-color: #1e293b !important; }
      .dark .bg-slate-900 { background-color: #0f172a !important; }

      /* Border colors */
      .dark .border-slate-200 { border-color: #334155 !important; }
      .dark .border-slate-300 { border-color: #475569 !important; }
      .dark .border-slate-700 { border-color: #334155 !important; }
      .dark .border-white { border-color: rgba(255, 255, 255, 0.1) !important; }

      /* Form elements */
      .dark input,
      .dark textarea,
      .dark select {
        background-color: #1e293b !important;
        color: #f1f5f9 !important;
        border-color: #334155 !important;
      }

      /* Hover states */
      .dark .hover\\:bg-slate-100:hover { background-color: #1e293b !important; }
      .dark .hover\\:bg-slate-800:hover { background-color: #0f172a !important; }
      .dark .hover\\:text-slate-900:hover { color: #f1f5f9 !important; }
      .dark .hover\\:text-white:hover { color: #f1f5f9 !important; }
    `}</style>
  );
}
