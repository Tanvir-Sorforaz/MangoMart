import { useContext, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from '../../services/localStore';
import { SkeletonBlock } from '../SharedComponents/SkeletonCard';

const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
    ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
    : null;

const StripeCheckoutForm = ({ amount, onSuccess }) => {
    const stripe = useStripe();
    const elements = useElements();
    const [clientSecret, setClientSecret] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const createIntent = async () => {
            if (!amount) {
                return;
            }

            try {
                const response = await api.post('/payments/create-payment-intent', { amount });
                setClientSecret(response.data.clientSecret);
            } catch {
                setClientSecret('');
            }
        };

        createIntent();
    }, [amount]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!stripe || !elements || !clientSecret) {
            return;
        }

        setSubmitting(true);
        const card = elements.getElement(CardElement);
        const result = await stripe.confirmCardPayment(clientSecret, {
            payment_method: {
                card,
            },
        });
        setSubmitting(false);

        if (result.error) {
            Swal.fire({ icon: 'error', title: 'Payment failed', text: result.error.message });
            return;
        }

        onSuccess(result.paymentIntent.id);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-[1.5rem] bg-stone-950 p-5 text-white">
            <CardElement options={{ style: { base: { fontSize: '16px', color: '#ffffff' } } }} />
            <button type="submit" disabled={!stripe || !clientSecret || submitting} className="rounded-full bg-orange-500 px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white disabled:cursor-not-allowed disabled:opacity-50">
                {submitting ? 'Processing order' : 'Cash on delivery'}
            </button>
        </form>
    );
};

const ManageItems = () => {
    const { cart, cartSubtotal, clearCart, profile, removeFromCart, updateCartQuantity } = useContext(AuthContext);
    const checkoutForm = useForm();
    const [checkoutData, setCheckoutData] = useState(null);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const sellerProducts = useMemo(() => {
        if (profile?.role === 'admin') {
            return products;
        }

        return products.filter((product) => product.sellerEmail === profile?.email);
    }, [products, profile?.email, profile?.role]);

    const pageTitle = profile?.role === 'seller' ? 'My Products' : 'Manage stock, pricing, and listing approval';

    useEffect(() => {
        if (profile?.role === 'buyer') {
            return;
        }

        const loadProducts = async () => {
            setIsLoading(true);
            try {
                const endpoint = profile?.role === 'admin' ? '/products' : '/products/seller/my';
                const response = await api.get(endpoint);
                setProducts(response.data);
            } catch {
                const localProducts = readLocalCollection(LOCAL_KEYS.products, []);
                setProducts(localProducts);
            } finally {
                setIsLoading(false);
            }
        };

        loadProducts();
    }, [profile?.role]);

    const persistOrder = async (transactionId) => {
        const values = checkoutData;
        const orderPayload = {
            buyerPhone: values.phone,
            shippingAddress: values.address,
            note: values.note,
            paymentStatus: 'cash on delivery',
            fulfillmentStatus: 'processing',
            transactionId,
            total: cartSubtotal,
            items: cart.map((item) => ({
                productId: item._id,
                productName: item.name,
                sellerEmail: item.sellerEmail,
                quantity: item.quantity,
                price: item.price,
            })),
        };

        try {
            const orderResponse = await api.post('/orders', orderPayload);
            await api.post('/payments/record', { orderId: orderResponse.data.insertedId || 'remote-order', amount: cartSubtotal, transactionId });
        } catch {
            const localOrders = readLocalCollection(LOCAL_KEYS.orders, []);
            localOrders.unshift({
                ...orderPayload,
                _id: `local-order-${Date.now()}`,
                buyerEmail: profile?.email,
                buyerName: profile?.name,
                createdAt: new Date().toISOString(),
            });
            writeLocalCollection(LOCAL_KEYS.orders, localOrders);
        }

        await clearCart();
        checkoutForm.reset();
        setCheckoutData(null);
        Swal.fire({ icon: 'success', title: 'Order placed', text: 'Your order is now available in the tracking panel.' });
    };

    const saveProduct = async (product) => {
        try {
            await api.patch(`/products/${product._id}`, product);
            Swal.fire({ icon: 'success', title: 'Product updated', timer: 1000, showConfirmButton: false });
            return;
        } catch {
            const localProducts = readLocalCollection(LOCAL_KEYS.products, []);
            const index = localProducts.findIndex((item) => item._id === product._id);

            if (index >= 0) {
                localProducts[index] = product;
            } else {
                localProducts.push(product);
            }

            writeLocalCollection(LOCAL_KEYS.products, localProducts);
            Swal.fire({ icon: 'success', title: 'Saved locally', timer: 1000, showConfirmButton: false });
        }
    };

    const deleteProduct = async (productId) => {
        const result = await Swal.fire({
            icon: 'warning',
            title: 'Delete this product?',
            text: 'This removes it from the marketplace and dashboard.',
            showCancelButton: true,
            confirmButtonText: 'Delete',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#ef4444',
        });

        if (!result.isConfirmed) {
            return;
        }

        try {
            await api.delete(`/products/${productId}`);
            Swal.fire({ icon: 'success', title: 'Product deleted', timer: 1000, showConfirmButton: false });
        } catch {
            const localProducts = readLocalCollection(LOCAL_KEYS.products, []);
            writeLocalCollection(LOCAL_KEYS.products, localProducts.filter((item) => item._id !== productId));
            Swal.fire({ icon: 'success', title: 'Removed locally', timer: 1000, showConfirmButton: false });
        }

        setProducts((previous) => previous.filter((item) => item._id !== productId));
    };

    if (profile?.role === 'buyer') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="eyebrow">Checkout desk</p>
                    <h1 className="section-title">Cart, shipping, and secure checkout</h1>
                </div>

                <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                    <div className="space-y-4 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                        {cart.length === 0 ? (
                            <p className="text-sm text-stone-500">Your cart is empty. Add products from the marketplace first.</p>
                        ) : (
                            cart.map((item) => (
                                <article key={item._id} className="grid gap-4 rounded-[1.5rem] bg-orange-50 p-4 md:grid-cols-[100px_1fr_auto] md:items-center">
                                    <img src={item.image} alt={item.name} className="h-24 w-full rounded-[1.25rem] object-cover" />
                                    <div>
                                        <p className="font-serif text-2xl font-bold text-stone-900">{item.name}</p>
                                        <p className="text-sm text-stone-500">Seller: {item.sellerName}</p>
                                        <p className="text-sm text-stone-500">৳{item.price}/kg</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => updateCartQuantity(item._id, item.quantity - 1)} className="btn btn-sm">-</button>
                                        <span className="w-8 text-center font-bold">{item.quantity}</span>
                                        <button onClick={() => updateCartQuantity(item._id, item.quantity + 1)} className="btn btn-sm">+</button>
                                        <button onClick={() => removeFromCart(item._id)} className="btn btn-sm btn-error text-white">Remove</button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>

                    <div className="space-y-5 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">Order total</p>
                            <h2 className="mt-2 font-serif text-4xl font-bold text-stone-900">৳{cartSubtotal.toFixed(2)}</h2>
                        </div>
                        <form onSubmit={checkoutForm.handleSubmit((values) => setCheckoutData(values))} className="space-y-4">
                            <input {...checkoutForm.register('phone', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Phone number" />
                            <textarea {...checkoutForm.register('address', { required: true })} rows="4" className="textarea textarea-bordered w-full rounded-[1.25rem] border-stone-200 bg-white" placeholder="Shipping address" />
                            <textarea {...checkoutForm.register('note')} rows="3" className="textarea textarea-bordered w-full rounded-[1.25rem] border-stone-200 bg-white" placeholder="Delivery note" />
                            <button type="submit" disabled={!cart.length} className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white disabled:opacity-40">
                                Continue to payment
                            </button>
                        </form>

                        {checkoutData && (
                            stripePromise ? (
                                <Elements stripe={stripePromise}>
                                    <StripeCheckoutForm amount={Number(cartSubtotal.toFixed(2))} onSuccess={persistOrder} />
                                </Elements>
                            ) : (
                                <button onClick={() => persistOrder(`OFFLINE-${Date.now()}`)} className="rounded-full bg-orange-500 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white">
                                    Complete offline checkout
                                </button>
                            )
                        )}

                        <div className="rounded-[1.25rem] bg-orange-50 p-4 text-sm leading-7 text-stone-600">
                            Stripe Elements is enabled when a publishable key is configured. Without one, this panel completes in offline mode and still generates an order record.
                        </div>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Inventory control</p>
                <h1 className="section-title">{pageTitle}</h1>
            </div>

            <div className="space-y-4">
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, index) => (
                        <article key={index} className="flex flex-col gap-5 rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-orange-100 lg:flex-row lg:items-start">
                            <SkeletonBlock className="h-24 w-full rounded-[1.25rem] lg:h-24 lg:w-24" />
                            <div className="flex-1 space-y-4">
                                <SkeletonBlock className="h-6 w-40" />
                                <SkeletonBlock className="h-4 w-24" />
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <SkeletonBlock className="h-12 w-full" />
                                    <SkeletonBlock className="h-12 w-full" />
                                    <SkeletonBlock className="h-12 w-full" />
                                </div>
                                <div className="flex gap-3">
                                    <SkeletonBlock className="h-10 w-32" />
                                    <SkeletonBlock className="h-10 w-28" />
                                </div>
                            </div>
                        </article>
                    ))
                ) : (
                    sellerProducts.map((product) => (
                        <article
                            key={product._id}
                            className="flex flex-col gap-5 rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-orange-100 lg:flex-row lg:items-start"
                        >
                        <img
                            src={product.image}
                            alt={product.name}
                            className="h-28 w-full rounded-[1.25rem] object-cover lg:h-24 lg:w-24 lg:shrink-0"
                        />

                        <div className="flex-1 space-y-4">
                            <div>
                                <p className="font-serif text-2xl font-bold leading-tight text-stone-900">{product.name}</p>
                                <p className="text-sm text-stone-500">{product.variety}</p>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <label className="space-y-1.5 text-sm font-semibold text-stone-700">
                                    <span>Price</span>
                                    <input
                                        type="number"
                                        value={product.price}
                                        onChange={(event) => setProducts((previous) => previous.map((item) => item._id === product._id ? { ...item, price: Number(event.target.value) } : item))}
                                        className="input input-bordered w-full rounded-2xl border-stone-200 bg-white"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-semibold text-stone-700">
                                    <span>Stock</span>
                                    <input
                                        type="number"
                                        value={product.stock}
                                        onChange={(event) => setProducts((previous) => previous.map((item) => item._id === product._id ? { ...item, stock: Number(event.target.value) } : item))}
                                        className="input input-bordered w-full rounded-2xl border-stone-200 bg-white"
                                    />
                                </label>

                                {profile?.role === 'admin' && (
                                    <div className="flex flex-col gap-3 self-end pb-2.5 sm:col-span-2 lg:col-span-1">
                                        <label className="flex items-center gap-3 text-sm font-semibold text-stone-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(product.approved)}
                                                onChange={(event) => setProducts((previous) => previous.map((item) => item._id === product._id ? { ...item, approved: event.target.checked } : item))}
                                                className="checkbox checkbox-warning"
                                            />
                                            Approved
                                        </label>

                                        <label className="flex items-center gap-3 text-sm font-semibold text-stone-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(product.featured)}
                                                onChange={(event) => setProducts((previous) => previous.map((item) => item._id === product._id ? { ...item, featured: event.target.checked } : item))}
                                                className="checkbox checkbox-warning"
                                            />
                                            Add to top rated
                                        </label>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-3 pt-1">
                                <button onClick={() => saveProduct(product)} className="rounded-full bg-stone-900 px-4 py-2 text-sm font-bold uppercase tracking-[0.2em] text-white">Save changes</button>
                                <button onClick={() => deleteProduct(product._id)} className="rounded-full bg-red-500 px-4 py-2 text-sm font-bold uppercase tracking-[0.2em] text-white">Delete product</button>
                            </div>
                        </div>
                    </article>
                    ))
                )}
            </div>
        </div>
    );
};

export default ManageItems;