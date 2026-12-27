export default function LoadingScreen({ message = 'Loading' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-900">
      <div className="w-full max-w-xs space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">IntervAI</span>
          <span className="font-mono text-xs text-slate-500">Please wait</span>
        </div>
        <p className="text-sm text-slate-500">{message}</p>
      </div>
    </div>
  );
}
