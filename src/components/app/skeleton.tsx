// Grey shapes with a moving shine, laid out like the screen that's coming.

export function Bone({ className = "" }: { className?: string }) {
  return <span className={`bone block ${className}`} />;
}

export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <Bone className="h-8 w-48 rounded-lg" />
      <Bone className="h-44 rounded-3xl" />
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="aspect-square rounded-3xl" />
        ))}
      </div>
      <Bone className="h-24 rounded-3xl" />
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-40 w-36 shrink-0 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Bone className="h-8 w-40 rounded-lg" />
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="h-11 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-3xl border border-line bg-paper p-3">
          <Bone className="size-16 shrink-0 rounded-2xl" />
          <span className="flex-1 space-y-2">
            <Bone className="h-4 w-2/3 rounded" />
            <Bone className="h-3 w-1/3 rounded" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function RegisterSkeleton() {
  return (
    <div role="status" aria-label="Loading the register" className="min-h-dvh bg-mist">
      <div className="flex h-[68px] items-center gap-3 border-b border-line bg-paper px-3">
        <Bone className="h-10 w-44 rounded-xl" />
        <Bone className="ml-auto size-11 rounded-full" />
        <Bone className="size-11 rounded-full" />
      </div>
      <div className="space-y-3 p-4">
        <Bone className="h-12 rounded-full" />
        <div className="flex gap-4 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-6 w-24 shrink-0 rounded" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex gap-3 rounded-3xl border border-line bg-paper p-3 sm:flex-col-reverse">
            <span className="flex-1 space-y-2 py-1">
              <Bone className="h-4 w-3/4 rounded" />
              <Bone className="h-3 w-1/3 rounded" />
            </span>
            <Bone className="size-24 shrink-0 rounded-2xl sm:aspect-[4/3] sm:size-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
