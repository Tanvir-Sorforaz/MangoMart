import { useContext, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection } from '../../services/localStore';
import { SkeletonBlock } from '../SharedComponents/SkeletonCard';

const palette = ['#ff8c42', '#ffb347', '#3d2b1f', '#8b5e34'];

const normalizePaymentStatus = (status) => (status === 'paid' ? 'cash on delivery' : (status || 'Pending'));

const AdminHome = () => {
    const { profile } = useContext(AuthContext);
    const [analytics, setAnalytics] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const fallbackAnalytics = useMemo(() => {
        const products = readLocalCollection(LOCAL_KEYS.products, []);
        const orders = readLocalCollection(LOCAL_KEYS.orders, []);
        const users = readLocalCollection(LOCAL_KEYS.users, []);

        if (profile?.role === 'admin') {
            return {
                totalUsers: users.length,
                totalSellers: users.filter((user) => user.role === 'seller').length,
                pendingSellers: users.filter((user) => user.sellerVerification === 'pending').length,
                blockedUsers: users.filter((user) => user.status === 'blocked').length,
                totalOrders: orders.length,
                totalProducts: products.length,
                totalRevenue: orders.reduce((sum, order) => sum + (order.total || 0), 0),
                monthlySales: orders.map((order) => ({ label: order.createdAt.slice(5, 10), sales: order.total })),
            };
        }

        if (profile?.role === 'seller') {
            const sellerProducts = products.filter((item) => item.sellerEmail === profile.email);
            const sellerOrders = orders.filter((order) => order.items.some((item) => item.sellerEmail === profile.email));
            return {
                totalProducts: sellerProducts.length,
                availableStock: sellerProducts.reduce((sum, item) => sum + item.stock, 0),
                totalOrders: sellerOrders.length,
                revenue: sellerOrders.reduce((sum, order) => sum + order.items.filter((item) => item.sellerEmail === profile.email).reduce((itemSum, item) => itemSum + item.price * item.quantity, 0), 0),
                salesHistory: sellerOrders.map((order) => ({
                    label: order.createdAt.slice(5, 10),
                    revenue: order.items.filter((item) => item.sellerEmail === profile.email).reduce((sum, item) => sum + item.price * item.quantity, 0),
                    quantity: order.items.filter((item) => item.sellerEmail === profile.email).reduce((sum, item) => sum + item.quantity, 0),
                })),
            };
        }

        const buyerOrders = orders.filter((order) => order.buyerEmail === profile?.email);
        return {
            totalOrders: buyerOrders.length,
            spent: buyerOrders.reduce((sum, order) => sum + (order.total || 0), 0),
            tracking: buyerOrders.map((order) => ({
                id: order._id,
                fulfillmentStatus: order.fulfillmentStatus,
                paymentStatus: order.paymentStatus,
                total: order.total,
            })),
        };
    }, [profile?.email, profile?.role]);

    useEffect(() => {
        const loadAnalytics = async () => {
            if (!profile?.role) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            try {
                const endpoint = profile.role === 'admin' ? '/analytics/admin' : profile.role === 'seller' ? '/analytics/seller' : '/analytics/buyer';
                const response = await api.get(endpoint);
                setAnalytics(response.data);
            } catch {
                setAnalytics(fallbackAnalytics);
            } finally {
                setIsLoading(false);
            }
        };

        loadAnalytics();
    }, [fallbackAnalytics, profile?.role]);

    const data = analytics || fallbackAnalytics;

    const statCards = profile?.role === 'admin'
        ? [
                { label: 'Users', value: data.totalUsers },
                { label: 'Sellers', value: data.totalSellers },
                { label: 'Orders', value: data.totalOrders },
                { label: 'Revenue', value: `৳${data.totalRevenue}` },
            ]
        : profile?.role === 'seller'
            ? [
                    { label: 'Products', value: data.totalProducts },
                    { label: 'Available stock', value: `${data.availableStock} kg` },
                    { label: 'Orders', value: data.totalOrders },
                    { label: 'Revenue', value: `৳${data.revenue}` },
                ]
            : [
                    { label: 'Orders', value: data.totalOrders },
                    { label: 'Total spent', value: `৳${data.spent}` },
                    { label: 'Latest status', value: data.tracking?.[0]?.fulfillmentStatus || 'No orders yet' },
                    { label: 'Payment', value: normalizePaymentStatus(data.tracking?.[0]?.paymentStatus) },
                ];

    const pieData = profile?.role === 'admin'
        ? [
                { name: 'Active sellers', value: data.totalSellers || 0 },
                { name: 'Pending sellers', value: data.pendingSellers || 0 },
                { name: 'Blocked users', value: data.blockedUsers || 0 },
            ]
        : profile?.role === 'seller'
            ? [
                    { name: 'Available stock', value: data.availableStock || 0 },
                    { name: 'Orders', value: data.totalOrders || 0 },
                    { name: 'Products', value: data.totalProducts || 0 },
                ]
            : (data.tracking || []).map((item, index) => ({ name: item.fulfillmentStatus || `Order ${index + 1}`, value: item.total || 0 }));

    const chartData = data.monthlySales || data.salesHistory || data.tracking || [];

    return (
        <div className="space-y-8">
            <Helmet>
                <title>MangoMart | Dashboard Overview</title>
            </Helmet>

            <div>
                <p className="eyebrow">{profile?.role || 'buyer'} dashboard</p>
                <h1 className="section-title">{profile?.role === 'admin' ? 'Platform analytics and quality control' : profile?.role === 'seller' ? 'Sales history and fulfillment snapshot' : 'Your MangoMart buying summary'}</h1>
            </div>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                        <article key={index} className="rounded-[1.5rem] bg-[linear-gradient(180deg,_#fff,_#fff2de)] p-5 shadow-sm ring-1 ring-orange-100">
                            <SkeletonBlock className="h-3 w-20" />
                            <SkeletonBlock className="mt-4 h-8 w-24" />
                        </article>
                    ))
                ) : (
                    statCards.map((card) => (
                        <article key={card.label} className="rounded-[1.5rem] bg-[linear-gradient(180deg,_#fff,_#fff2de)] p-5 shadow-sm ring-1 ring-orange-100">
                            <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">{card.label}</p>
                            <h2 className="mt-4 font-serif text-3xl font-bold text-stone-900">{card.value}</h2>
                        </article>
                    ))
                )}
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
                <article className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                    <h2 className="font-serif text-2xl font-bold text-stone-900">{profile?.role === 'buyer' ? 'Recent order movement' : 'Performance trend'}</h2>
                    <div className="mt-6 h-72">
                        {isLoading ? (
                            <div className="flex h-full items-end gap-3">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <SkeletonBlock key={index} className={`h-${(index % 4) + 3}0 w-full`} />
                                ))}
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f5d7b2" />
                                    <XAxis dataKey="label" stroke="#7c5a3a" />
                                    <YAxis stroke="#7c5a3a" />
                                    <Tooltip />
                                    <Bar dataKey={profile?.role === 'buyer' ? 'total' : 'sales' in (chartData[0] || {}) ? 'sales' : 'revenue'} radius={[12, 12, 0, 0]} fill="#ff8c42" />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </article>

                <article className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                    <h2 className="font-serif text-2xl font-bold text-stone-900">{profile?.role === 'admin' ? 'Role balance' : profile?.role === 'seller' ? 'Seller capacity mix' : 'Tracked order value'}</h2>
                    <div className="mt-6 h-72">
                        {isLoading ? (
                            <div className="flex h-full items-center justify-center">
                                <div className="h-48 w-48 animate-pulse rounded-full bg-orange-100" />
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={100} innerRadius={55}>
                                        {pieData.map((entry, index) => (
                                            <Cell key={entry.name} fill={palette[index % palette.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </article>
            </section>
        </div>
    );
};

export default AdminHome;