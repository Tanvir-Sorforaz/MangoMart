import { useContext, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { Rating } from '@smastrom/react-rating';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Search, ShieldCheck, Loader2 } from 'lucide-react';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from '../../services/localStore';
import '@smastrom/react-rating/style.css';

// Visual-only maps for the admin moderation design. Purely presentational —
// none of these touch the actual verification/status values coming from data.
const statusRail = {
    approved: 'bg-emerald-500',
    pending: 'bg-amber-400',
    rejected: 'bg-stone-300',
};

const sellerPill = {
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    rejected: 'bg-stone-100 text-stone-600 ring-stone-200',
};

const rolePill = {
    admin: 'bg-red-400 text-black ring-violet-200',
    seller: 'bg-blue-50 text-blue-700 ring-blue-200',
    buyer: 'bg-stone-50 text-stone-600 ring-stone-200',
};

// Same decision the reference design makes: once a seller is approved there's
// no Approve button left; rejected sellers can still be approved, just not
// rejected again; blocked accounts only ever show Unblock. Purely about which
// buttons render — updateVerification/toggleUserStatus themselves are unchanged.
function adminActionsFor(user) {
    if (user.role === 'admin') {
        return [];
    }
    if (user.status === 'blocked') {
        return ['unblock'];
    }
    if (user.sellerVerification === 'pending') {
        return ['approve', 'reject', 'block'];
    }
    if (user.sellerVerification === 'approved') {
        return ['reject', 'block'];
    }
    if (user.sellerVerification === 'rejected') {
        return ['approve', 'block'];
    }
    return ['block'];
}

const AllUsers = () => {
    const { profile } = useContext(AuthContext);
    const [users, setUsers] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [buyerOrders, setBuyerOrders] = useState([]);
    const [rating, setRating] = useState(4);
    const reviewForm = useForm();

    // UI-only state for the admin moderation view (search, filter, per-row loading).
    // Does not change any existing data-fetching or mutation logic.
    const [adminSearch, setAdminSearch] = useState('');
    const [adminFilter, setAdminFilter] = useState('all');
    const [pendingUserId, setPendingUserId] = useState(null);

    const localUsers = useMemo(() => readLocalCollection(LOCAL_KEYS.users, []), []);
    const localOrders = useMemo(() => readLocalCollection(LOCAL_KEYS.orders, []), []);
    const productNameMap = useMemo(() => {
        const map = {};
        buyerOrders.forEach((order) => {
            order.items.forEach((item) => {
                if (item.productId && item.productName) {
                    map[item.productId] = item.productName;
                }
            });
        });
        return map;
    }, [buyerOrders]);

    useEffect(() => {
        if (profile?.role === 'admin') {
            const loadUsers = async () => {
                try {
                    const response = await api.get('/users');
                    setUsers(response.data);
                } catch {
                    setUsers(localUsers);
                }
            };

            loadUsers();
            return;
        }

        if (profile?.role === 'buyer') {
            const loadBuyerData = async () => {
                try {
                    const [ordersResponse, reviewsResponse] = await Promise.all([
                        api.get('/orders/my'),
                        api.get('/reviews'),
                    ]);
                    setBuyerOrders(ordersResponse.data || []);
                    setReviews(reviewsResponse.data || []);
                } catch {
                    setBuyerOrders(localOrders.filter((order) => order.buyerEmail === profile?.email));
                    setReviews(readLocalCollection(LOCAL_KEYS.reviews, []));
                }
            };

            loadBuyerData();
            return;
        }

        if (profile?.role === 'seller') {
            const loadSellerOrders = async () => {
                try {
                    const response = await api.get('/orders/seller');
                    setBuyerOrders(response.data || []);
                } catch {
                    setBuyerOrders(localOrders.filter((order) => order.items.some((item) => item.sellerEmail === profile?.email)));
                }
            };

            loadSellerOrders();
        }
    }, [localOrders, localUsers, profile?.email, profile?.role]);

    const toggleUserStatus = async (userId, status) => {
        try {
            await api.patch(`/users/${userId}/status`, { status });
        } catch {
            writeLocalCollection(
                LOCAL_KEYS.users,
                localUsers.map((user) => user._id === userId ? { ...user, status } : user)
            );
        }

        setUsers((previous) => previous.map((user) => user._id === userId ? { ...user, status } : user));
    };

    const updateVerification = async (userId, decision) => {
        try {
            await api.patch(`/users/${userId}/verification`, { decision });
        } catch {
            writeLocalCollection(
                LOCAL_KEYS.users,
                localUsers.map((user) => user._id === userId ? {
                    ...user,
                    sellerVerification: decision,
                    role: decision === 'approved' ? 'seller' : 'buyer',
                } : user)
            );
        }

        setUsers((previous) => previous.map((user) => user._id === userId ? {
            ...user,
            sellerVerification: decision,
            role: decision === 'approved' ? 'seller' : 'buyer',
        } : user));
    };

    // Thin UI-only wrapper so buttons can show a per-row spinner while
    // toggleUserStatus/updateVerification run. The functions themselves are untouched.
    const runAdminAction = async (userId, action) => {
        setPendingUserId(userId);
        try {
            await action();
        } finally {
            setPendingUserId(null);
        }
    };

    const submitReview = async (values) => {
        const payload = {
            productId: values.productId,
            productName: productNameMap[values.productId] || values.productId,
            reviewerName: profile?.name,
            rating,
            comment: values.comment,
        };

        try {
            await api.post('/reviews', payload);
            const response = await api.get('/reviews');
            setReviews(response.data || []);
        } catch {
            const localReviewData = readLocalCollection(LOCAL_KEYS.reviews, []);
            localReviewData.unshift(payload);
            writeLocalCollection(LOCAL_KEYS.reviews, localReviewData);
            setReviews(localReviewData);
        }

        reviewForm.reset();
        setRating(4);
        Swal.fire({ icon: 'success', title: 'Review saved', timer: 1000, showConfirmButton: false });
    };

    if (profile?.role === 'admin') {
        const adminCounts = {
            pending: users.filter((user) => user.sellerVerification === 'pending').length,
            approved: users.filter((user) => user.sellerVerification === 'approved' && user.status !== 'blocked').length,
            blocked: users.filter((user) => user.status === 'blocked').length,
        };

        const visibleUsers = users
            .filter((user) => {
                if (adminFilter === 'pending') return user.sellerVerification === 'pending';
                if (adminFilter === 'approved') return user.sellerVerification === 'approved' && user.status !== 'blocked';
                if (adminFilter === 'blocked') return user.status === 'blocked';
                return true;
            })
            .filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(adminSearch.toLowerCase()));

        return (
            <div className="space-y-6 rounded-[2rem] bg-orange-50/60 p-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="eyebrow flex items-center gap-2">
                            <ShieldCheck size={14} />
                            Admin moderation
                        </p>
                        <h1 className="section-title">Approve sellers and manage user access</h1>
                    </div>

                    <div className="flex gap-3">
                        <AdminStatChip label="Pending" value={adminCounts.pending} tone="text-amber-600" />
                        <AdminStatChip label="Approved" value={adminCounts.approved} tone="text-emerald-600" />
                        <AdminStatChip label="Blocked" value={adminCounts.blocked} tone="text-red-600" />
                    </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-1 rounded-full bg-orange-50 p-1">
                        {[
                            ['all', 'All'],
                            ['pending', 'Pending'],
                            ['approved', 'Approved'],
                            ['blocked', 'Blocked'],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                onClick={() => setAdminFilter(key)}
                                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                                    adminFilter === key ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                            value={adminSearch}
                            onChange={(event) => setAdminSearch(event.target.value)}
                            placeholder="Search name or email"
                            className="w-full rounded-full border border-orange-100 bg-white py-2 pl-9 pr-4 text-sm text-stone-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 sm:w-64"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    {visibleUsers.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-orange-100 bg-white py-14 text-center text-sm text-stone-400">
                            No one matches this filter yet.
                        </div>
                    )}

                    {visibleUsers.map((user) => {
                        const isUpdating = pendingUserId === user._id;
                        const actions = adminActionsFor(user);

                        return (
                            <article key={user._id} className="flex overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
                                <div className={`w-1.5 shrink-0 ${statusRail[user.sellerVerification] || 'bg-stone-200'}`} />

                                <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-serif text-lg font-bold text-stone-900">{user.name}</span>
                                            {user.status === 'blocked' && (
                                                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600 ring-1 ring-rose-200">
                                                    Blocked
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-mono text-sm text-stone-700">{user.email}</p>

                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${rolePill[user.role] || 'bg-stone-50 text-stone-600 ring-stone-200'}`}>
                                                {user.role}
                                            </span>
                                            {user.role !== 'admin' && (
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${sellerPill[user.sellerVerification] || 'bg-stone-50 text-stone-500 ring-stone-200'}`}>
                                                    Seller: {(user.sellerVerification || 'not requested').replace('-', ' ')}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 gap-2">
                                        {isUpdating ? (
                                            <span className="flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-sm text-stone-500">
                                                <Loader2 size={14} className="animate-spin" />
                                                Saving
                                            </span>
                                        ) : (
                                            <>
                                                {actions.includes('approve') && (
                                                    <button
                                                        onClick={() => runAdminAction(user._id, () => updateVerification(user._id, 'approved'))}
                                                        className="rounded-lg bg-green-600 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-green-700"
                                                    >
                                                        Approve
                                                    </button>
                                                )}
                                                {actions.includes('reject') && (
                                                    <button
                                                        onClick={() => runAdminAction(user._id, () => updateVerification(user._id, 'rejected'))}
                                                        className="rounded-lg bg-red-500 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-red-600"
                                                    >
                                                        Reject
                                                    </button>
                                                )}
                                                {actions.includes('block') && (
                                                    <button
                                                        onClick={() => runAdminAction(user._id, () => toggleUserStatus(user._id, 'blocked'))}
                                                        className="rounded-lg bg-stone-950 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-black"
                                                    >
                                                        Block
                                                    </button>
                                                )}
                                                {actions.includes('unblock') && (
                                                    <button
                                                        onClick={() => runAdminAction(user._id, () => toggleUserStatus(user._id, 'active'))}
                                                        className="rounded-lg bg-stone-400 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-stone-500"
                                                    >
                                                        Unblock
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (profile?.role === 'seller') {
        const sellerSales = buyerOrders
            .filter((order) => order.items.some((item) => item.sellerEmail === profile?.email))
            .map((order) => ({
                label: order.createdAt?.slice(5, 10) || 'n/a',
                revenue: order.items.filter((item) => item.sellerEmail === profile?.email).reduce((sum, item) => sum + item.price * item.quantity, 0),
            }));

        return (
            <div className="space-y-6 rounded-[2rem] bg-amber-50/60 p-6">
                <div>
                    <p className="eyebrow">Seller performance</p>
                    <h1 className="section-title">Sales history and ranking signals</h1>
                </div>
                <div className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={sellerSales}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f5d7b2" />
                                <XAxis dataKey="label" stroke="#7c5a3a" />
                                <YAxis stroke="#7c5a3a" />
                                <Tooltip />
                                <Bar dataKey="revenue" fill="#ff8c42" radius={[12, 12, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        );
    }

    const buyerProducts = Array.from(new Set(buyerOrders.flatMap((order) => order.items.map((item) => item.productId))));

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Buyer reviews</p>
                <h1 className="section-title">Rate and review your purchases</h1>
            </div>
            <form onSubmit={reviewForm.handleSubmit(submitReview)} className="space-y-4 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                <select {...reviewForm.register('productId', { required: true })} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
                    <option value="">Choose a purchased product</option>
                    {buyerProducts.map((productId) => (
                        <option key={productId} value={productId}>{productNameMap[productId] || productId}</option>
                    ))}
                </select>
                <div><Rating style={{ maxWidth: 160 }} value={rating} onChange={setRating} /></div>
                <textarea {...reviewForm.register('comment', { required: true })} rows="4" className="textarea textarea-bordered w-full rounded-[1.25rem] border-stone-200 bg-white" placeholder="Describe quality, packaging, and delivery." />
                <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white">Submit review</button>
            </form>

            <div className="grid gap-4 md:grid-cols-2">
                {reviews.map((review, index) => (
                    <article key={`${review.productId}-${index}`} className="rounded-[1.5rem] bg-orange-50 p-5">
                        <p className="font-bold text-stone-900">{review.productName}</p>
                        <div className="my-3"><Rating style={{ maxWidth: 96 }} value={review.rating} readOnly /></div>
                        <p className="text-sm leading-7 text-stone-600">{review.comment}</p>
                    </article>
                ))}
            </div>
        </div>
    );
};

function AdminStatChip({ label, value, tone }) {
    return (
        <div className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-center">
            <div className={`text-lg font-semibold ${tone}`}>{value}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-stone-900">{label}</div>
        </div>
    );
}

export default AllUsers;