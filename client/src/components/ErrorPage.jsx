const ErrorPage = () => {
    return (
        <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center">
            <p className="rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold uppercase tracking-[0.3em] text-orange-700">Navigation issue</p>
            <h1 className="font-serif text-5xl font-bold text-stone-900">This route does not exist.</h1>
            <p className="max-w-xl text-stone-600">Return to the MangoMart homepage or the dashboard menu and try a valid buyer, seller, or admin route.</p>
        </div>
    );
};

export default ErrorPage;