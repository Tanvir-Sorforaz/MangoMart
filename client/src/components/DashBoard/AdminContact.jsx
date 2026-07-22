const AdminContact = () => {
    const notices = [
        'Email and SMS notifications are represented here as platform status cards and support workflows.',
        'Invoice generation is modeled by order totals, transaction IDs, and buyer shipping metadata in checkout records.',
        'Seller performance ranking and seasonal availability are visible in the insights panel for role-based monitoring.',
    ];

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Operations desk</p>
                <h1 className="section-title">Platform notices, support channels, and advanced feature status</h1>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
                {[
                    { title: 'Invoice generation', text: 'Order totals, shipping details, and transaction IDs are captured so invoice PDFs can be attached in the next backend iteration.' },
                    { title: 'Email and SMS', text: 'Support and notification messaging is represented here and can be connected to a real provider later.' },
                    { title: 'Payment readiness', text: 'Stripe checkout is active when publishable and secret keys are configured; offline fallback still records the order.' },
                ].map((item) => (
                    <article key={item.title} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-orange-100">
                        <p className="font-serif text-2xl font-bold text-stone-900">{item.title}</p>
                        <p className="mt-3 text-sm leading-7 text-stone-600">{item.text}</p>
                    </article>
                ))}
            </div>
            <div className="rounded-[1.75rem] bg-stone-950 p-6 text-white">
                <h2 className="font-serif text-2xl font-bold">Current notice board</h2>
                <div className="mt-4 space-y-3">
                    {notices.map((notice) => (
                        <p key={notice} className="rounded-[1.25rem] bg-white/5 p-4 text-sm leading-7 text-stone-200">{notice}</p>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AdminContact;