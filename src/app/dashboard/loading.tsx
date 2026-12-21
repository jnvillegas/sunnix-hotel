export default function DashboardLoading() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-[#131d3d]" />
          <div className="h-4 w-96 max-w-full rounded-md bg-[#131d3d]/70" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-36 rounded-xl bg-[#131d3d]" />
          <div className="h-10 w-28 rounded-xl bg-[#131d3d]/70" />
        </div>
      </div>

      {/* KPI Cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-[#0b1329] border border-[#1e293b] p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 rounded bg-[#131d3d]" />
              <div className="w-9 h-9 rounded-xl bg-[#131d3d]" />
            </div>
            <div className="space-y-2">
              <div className="h-7 w-24 rounded bg-[#131d3d]" />
              <div className="h-3 w-36 rounded bg-[#131d3d]/70" />
            </div>
          </div>
        ))}
      </div>

      {/* Main content panel skeleton */}
      <div className="rounded-2xl bg-[#0b1329] border border-[#1e293b] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
          <div className="h-4 w-48 rounded bg-[#131d3d]" />
          <div className="h-4 w-28 rounded bg-[#131d3d]/70" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-[#080d1d] border border-[#1e293b]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
