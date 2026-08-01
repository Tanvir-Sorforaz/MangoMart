import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection } from '../../services/localStore';
import { SkeletonBlock } from '../SharedComponents/SkeletonCard';

const AdminShop = () => {
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                const [categoryResponse, productResponse] = await Promise.all([
                    api.get('/categories'),
                    api.get('/products/seller/my'),
                ]);

                setCategories(categoryResponse.data || []);
                setProducts(productResponse.data || []);

                try {
                    const orderResponse = await api.get('/orders/seller');
                    setOrders(orderResponse.data || []);
                } catch {
                    setOrders(readLocalCollection(LOCAL_KEYS.orders, []));
                }
            } catch {
                setCategories(readLocalCollection(LOCAL_KEYS.categories, []));
                setProducts(readLocalCollection(LOCAL_KEYS.products, []));
                setOrders(readLocalCollection(LOCAL_KEYS.orders, []));
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, []);

    const sellerRanking = Array.from(new Set(products.map((product) => product.sellerEmail))).map((sellerEmail) => {
        const revenue = orders.reduce((sum, order) => sum + order.items.filter((item) => item.sellerEmail === sellerEmail).reduce((itemSum, item) => itemSum + item.price * item.quantity, 0), 0);
        return {
            sellerEmail,
            sellerName: products.find((product) => product.sellerEmail === sellerEmail)?.sellerName || sellerEmail,
            revenue,
        };
    }).sort((left, right) => right.revenue - left.revenue);

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Seasonal insights</p>
                <h1 className="section-title">Availability windows and seller performance ranking</h1>
            </div>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                        <article key={index} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-orange-100">
                            <SkeletonBlock className="h-6 w-28" />
                            <SkeletonBlock className="mt-3 h-4 w-24" />
                            <SkeletonBlock className="mt-4 h-3 w-full" />
                        </article>
                    ))
                ) : (
                    categories.map((category) => (
                        <article key={category.name} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-orange-100">
                            <p className="font-serif text-2xl font-bold text-stone-900">{category.name}</p>
                            <p className="mt-2 text-sm text-stone-500">Peak season: {category.season}</p>
                            <p className="mt-3 text-xs font-bold uppercase tracking-[0.25em] text-orange-600">Grades: {category.qualityGrades.join(', ')}</p>
                        </article>
                    ))
                )}
            </section>

            <section className="space-y-4 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                <h2 className="font-serif text-2xl font-bold text-stone-900">Seller performance ranking</h2>
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="flex flex-wrap items-center justify-between rounded-[1.25rem] bg-orange-50 px-4 py-3">
                            <SkeletonBlock className="h-4 w-32" />
                            <SkeletonBlock className="h-4 w-20" />
                        </div>
                    ))
                ) : (
                    <>
                        {sellerRanking.length === 0 && <p className="text-sm text-stone-500">No order performance data yet.</p>}
                        {sellerRanking.map((seller, index) => (
                            <div key={seller.sellerEmail} className="flex flex-wrap items-center justify-between rounded-[1.25rem] bg-orange-50 px-4 py-3">
                                <p className="font-semibold text-stone-900">#{index + 1} {seller.sellerName}</p>
                                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-600">Revenue ৳{seller.revenue}</p>
                            </div>
                        ))}
                    </>
                )}
            </section>
        </div>
    );
};

export default AdminShop;