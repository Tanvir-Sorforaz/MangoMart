export const SkeletonBlock = ({ className = "" }) => <div className={`animate-pulse rounded-xl bg-stone-200/80 ${className}`} />;

const SkeletonCard = ({ className = "", compact = false }) => (
	<div className={`animate-pulse rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100 ${className}`}>
		<SkeletonBlock className="h-64 w-full rounded-[1.5rem]" />
		<div className="mt-5 space-y-3">
			<div className="flex items-start justify-between gap-4">
				<div className="flex-1 space-y-2">
					<SkeletonBlock className="h-3 w-20" />
					<SkeletonBlock className="h-6 w-3/4" />
				</div>
				<SkeletonBlock className="h-8 w-16" />
			</div>
			<div className="space-y-2">
				<SkeletonBlock className="h-3 w-full" />
				<SkeletonBlock className="h-3 w-5/6" />
			</div>
			<div className="flex items-center justify-between">
				<SkeletonBlock className="h-4 w-24" />
				<SkeletonBlock className="h-4 w-20" />
			</div>
			{!compact && (
				<div className="flex items-center justify-between border-t border-stone-100 pt-3">
					<SkeletonBlock className="h-4 w-24" />
					<SkeletonBlock className="h-6 w-20" />
				</div>
			)}
		</div>
	</div>
);

export default SkeletonCard;
