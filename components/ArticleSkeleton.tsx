export function ArticleSkeleton() {
  return (
    <div className="news-card animate-pulse">
      <div className="h-40 bg-[#1f2937]" />
      <div className="p-4 space-y-3">
        <div className="h-3 bg-[#1f2937] rounded w-1/3" />
        <div className="space-y-2">
          <div className="h-4 bg-[#1f2937] rounded" />
          <div className="h-4 bg-[#1f2937] rounded w-5/6" />
        </div>
        <div className="h-3 bg-[#1f2937] rounded w-4/5 mt-4" />
        <div className="flex justify-between pt-3">
          <div className="h-3 bg-[#1f2937] rounded w-1/4" />
          <div className="h-3 bg-[#1f2937] rounded w-1/6" />
        </div>
      </div>
    </div>
  );
}
