import { useContext, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from '../../services/localStore';

const normalizePaymentStatus = (status) => (status === 'paid' ? 'cash on delivery' : (status || 'pending'));
const formatOrderTime = (timestamp) => timestamp
    ? new Date(timestamp).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'Time unavailable';

const fulfillmentBadgeStyle = (status) => {
    const statusStyles = {
        processing: 'bg-orange-100 text-orange-800',
        packed: 'bg-amber-100 text-amber-900',
        shipped: 'bg-sky-100 text-sky-800',
        delivered: 'bg-emerald-100 text-emerald-900',
    };

    return statusStyles[status] || 'bg-stone-100 text-stone-700';
};

const ManageBookings = () => {
    const { profile } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);

    const fallbackOrders = useMemo(() => readLocalCollection(LOCAL_KEYS.orders, []), []);

    useEffect(() => {
        const loadOrders = async () => {
            try {
                const endpoint = profile?.role === 'admin' ? '/orders' : profile?.role === 'seller' ? '/orders/seller' : '/orders/my';
                const response = await api.get(endpoint);
                setOrders(response.data);
            } catch {
                const scopedOrders = profile?.role === 'admin'
                    ? fallbackOrders
                    : profile?.role === 'seller'
                        ? fallbackOrders.filter((order) => order.items.some((item) => item.sellerEmail === profile?.email))
                        : fallbackOrders.filter((order) => order.buyerEmail === profile?.email || order.buyerEmail === 'buyer@mangomart.com');
                setOrders(scopedOrders);
            }
        };

        loadOrders();
    }, [fallbackOrders, profile?.email, profile?.role]);

    const updateStatus = async (orderId, fulfillmentStatus) => {
        try {
            await api.patch(`/orders/${orderId}/status`, { fulfillmentStatus });
        } catch {
            const localOrders = readLocalCollection(LOCAL_KEYS.orders, []);
            writeLocalCollection(
                LOCAL_KEYS.orders,
                localOrders.map((order) => order._id === orderId ? { ...order, fulfillmentStatus } : order)
            );
        }

        setOrders((previous) => previous.map((order) => order._id === orderId ? { ...order, fulfillmentStatus } : order));
        Swal.fire({ icon: 'success', title: 'Status updated', timer: 1000, showConfirmButton: false });
    };

    if (profile?.role === 'buyer') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="eyebrow">Order tracking</p>
                    <h1 className="section-title">Track your mango deliveries</h1>
                </div>
                <div className="grid gap-4">
                    {orders.map((order) => (
                        <article key={order._id} className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">Order {order._id}</p>
                                    <h2 className="mt-2 font-serif text-2xl font-bold text-stone-900">{order.items.map((item) => item.productName).join(', ')}</h2>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-stone-500">Payment: {normalizePaymentStatus(order.paymentStatus)}</p>
                                    <p className="text-lg font-bold text-stone-900">{order.fulfillmentStatus}</p>
                                </div>
                            </div>
                            <div className="mt-5 flex flex-wrap gap-3 text-sm text-stone-600">
                                <span className="rounded-full bg-orange-50 px-3 py-2">Total: ৳{order.total}</span>
                                <span className="rounded-full bg-orange-50 px-3 py-2">Transaction: {order.transactionId || 'pending'}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Order operations</p>
                <h1 className="section-title">{profile?.role === 'admin' ? 'Monitor orders and transactions' : 'Update fulfillment status for received orders'}</h1>
            </div>

            <div className="space-y-4">
                {orders.map((order) => (
                    <article key={order._id} className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">Buyer {order.buyerName}</p>
                                <h2 className="mt-2 font-serif text-2xl font-bold text-stone-900">৳{order.total} total</h2>
                                <p className="mt-2 text-sm text-stone-500">{order.items.map((item) => `${item.productName} x${item.quantity}`).join(', ')}</p>
                            </div>
                            <div className="flex flex-col gap-2 text-sm">
                                <span className="rounded-full bg-orange-50 px-3 py-2">Payment: {normalizePaymentStatus(order.paymentStatus)}</span>
                                <span className="rounded-full bg-orange-50 px-3 py-2">Ordered On: {formatOrderTime(order.createdAt)}</span>
                                {profile?.role === 'seller' ? (
                                    <select value={order.fulfillmentStatus} onChange={(event) => updateStatus(order._id, event.target.value)} className="select select-bordered rounded-2xl border-stone-200 bg-white">
                                        {['processing', 'packed', 'shipped', 'delivered'].map((status) => (
                                            <option key={status} value={status}>{status}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <span className={`rounded-full px-3 py-2 text-sm font-semibold ${fulfillmentBadgeStyle(order.fulfillmentStatus)}`}>{order.fulfillmentStatus}</span>
                                )}
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default ManageBookings;