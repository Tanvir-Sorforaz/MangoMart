import { useContext, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { Rating } from '@smastrom/react-rating';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from '../../services/localStore';
import '@smastrom/react-rating/style.css';

const AllUsers = () => {
    const { profile } = useContext(AuthContext);
    const [users, setUsers] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [buyerOrders, setBuyerOrders] = useState([]);
    const [rating, setRating] = useState(4);
    const reviewForm = useForm();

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
        return (
            <div className="space-y-6">
                <div>
                    <p className="eyebrow">Admin moderation</p>
                    <h1 className="section-title">Approve sellers and manage user access</h1>
                </div>
                <div className="space-y-4">
                    {users.map((user) => (
                        <article key={user._id} className="grid gap-4 rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-orange-100 lg:grid-cols-[1fr_auto] lg:items-center">
                            <div>
                                <p className="font-serif text-2xl font-bold text-stone-900">{user.name}</p>
                                <p className="text-sm text-stone-500">{user.email}</p>
                                <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-[0.2em]">
                                    <span className="rounded-full bg-orange-50 px-3 py-2 text-orange-600">Role: {user.role}</span>
                                    <span className="rounded-full bg-orange-50 px-3 py-2 text-orange-600">Seller status: {user.sellerVerification}</span>
                                    <span className="rounded-full bg-orange-50 px-3 py-2 text-orange-600">Account: {user.status}</span>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <button onClick={() => updateVerification(user._id, 'approved')} className="rounded-full bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white">Approve</button>
                                <button onClick={() => updateVerification(user._id, 'rejected')} className="rounded-full bg-amber-500 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white">Reject</button>
                                <button onClick={() => toggleUserStatus(user._id, user.status === 'blocked' ? 'active' : 'blocked')} className="rounded-full bg-red-500 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white">
                                    {user.status === 'blocked' ? 'Unblock' : 'Block'}
                                </button>
                            </div>
                        </article>
                    ))}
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
            <div className="space-y-6">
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

export default AllUsers;