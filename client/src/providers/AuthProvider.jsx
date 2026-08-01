import { useEffect, useState } from "react";
import {
    GoogleAuthProvider,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    updateProfile,
    updatePassword,
} from "firebase/auth";
import auth from "../firebase/firebase.config";
import { AuthContext } from "./AuthContext";
import api from "../services/api";

const PROFILE_KEY = "mangomart-profile";

const getStoredJson = (key, fallbackValue) => {
    try {
        const storedValue = localStorage.getItem(key);
        return storedValue ? JSON.parse(storedValue) : fallbackValue;
    } catch {
        return fallbackValue;
    }
};

const buildFallbackProfile = (currentUser) => {
    const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || "tanvirsf826@gmail.com")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

    return {
        name: currentUser.displayName || currentUser.email?.split("@")[0] || "Buyer",
        email: currentUser.email,
        photoURL: currentUser.photoURL || "",
        role: adminEmails.includes(currentUser.email) ? "admin" : "buyer",
        status: "active",
        sellerVerification: "not-requested",
    };
};

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(getStoredJson(PROFILE_KEY, null));
    const [loading, setLoading] = useState(true);
    const [cart, setCart] = useState([]);

    const googleProvider = new GoogleAuthProvider();

    const getCartStorageKey = (email) => `mangomart-cart-${email || "guest"}`;

    const normalizeCartItems = (items = []) => {
        const byProduct = new Map();

        items.forEach((item) => {
            const productId = item.productId || item._id;
            if (!productId) {
                return;
            }

            const existingItem = byProduct.get(productId);
            const safeQuantity = Number(item.quantity) > 0 ? Number(item.quantity) : 1;

            if (existingItem) {
                existingItem.quantity += safeQuantity;
                return;
            }

            byProduct.set(productId, {
                ...item,
                _id: productId,
                productId,
                quantity: safeQuantity,
            });
        });

        return [...byProduct.values()];
    };

    const loadUserCart = async (email) => {
        try {
            const response = await api.get("/cart/my");
            const serverCart = normalizeCartItems(response.data);
            setCart(serverCart);
            localStorage.setItem(getCartStorageKey(email), JSON.stringify(serverCart));
            return serverCart;
        } catch {
            const localCart = normalizeCartItems(getStoredJson(getCartStorageKey(email), []));
            setCart(localCart);
            return localCart;
        }
    };

    const syncProfile = async (currentUser) => {
        if (!currentUser?.email) {
            return null;
        }

        const payload = {
            email: currentUser.email,
            name: currentUser.displayName || currentUser.email.split("@")[0],
            photoURL: currentUser.photoURL || "",
        };

        try {
            await api.put("/users/sync", payload);
            const tokenResponse = await api.post("/jwt", payload);
            localStorage.setItem("access-token", tokenResponse.data.token);
            const profileResponse = await api.get("/users/me");
            setProfile(profileResponse.data);
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profileResponse.data));
            return profileResponse.data;
        } catch {
            const fallbackProfile = buildFallbackProfile(currentUser);
            setProfile(fallbackProfile);
            localStorage.setItem(PROFILE_KEY, JSON.stringify(fallbackProfile));
            return fallbackProfile;
        }
    };

    const registerUser = async (name, email, password, phone) => {
        setLoading(true);
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: name });

        // Persist initial profile including phone to backend
        try {
            const payload = {
                email: result.user.email,
                name: name,
                photoURL: result.user.photoURL || "",
                phone: phone?.trim() || "",
            };

            await api.put("/users/sync", payload);
            await syncProfile(result.user);
        } catch (err) {
            // non-fatal: continue with client-side profile
        }

        return result;
    };

    const signIn = (email, password) => {
        setLoading(true);
        return signInWithEmailAndPassword(auth, email, password);
    };

    const googleSignIn = () => {
        setLoading(true);
        return signInWithPopup(auth, googleProvider);
    };

    const logOut = async () => {
        setLoading(true);
        localStorage.removeItem("access-token");
        localStorage.removeItem(PROFILE_KEY);
        setProfile(null);
        setCart([]);
        await signOut(auth);
    };

    const updateUserProfile = async (name, photo) => {
        await updateProfile(auth.currentUser, {
            displayName: name,
            photoURL: photo,
        });

        if (auth.currentUser) {
            await syncProfile(auth.currentUser);
        }
    };

    const updateUserDetails = async (name, phone) => {
        if (!user) {
            throw new Error("No authenticated user");
        }

        const payload = {
            name: name?.trim() || profile?.name || user.displayName || "",
            phone: phone?.trim() || "",
        };

        if (payload.name && auth.currentUser) {
            await updateProfile(auth.currentUser, { displayName: payload.name });
        }

        await api.patch("/users/me", payload);
        await syncProfile(auth.currentUser);
    };

    const changePassword = async (newPassword) => {
        if (!auth.currentUser) {
            throw new Error("No authenticated user");
        }

        await updatePassword(auth.currentUser, newPassword);
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);

            if (!currentUser) {
                localStorage.removeItem("access-token");
                setProfile(null);
                setCart([]);
                setLoading(false);
                return;
            }

            await syncProfile(currentUser);
            await loadUserCart(currentUser.email);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const addToCart = (product) => {
        const productId = product._id;

        if (!productId) {
            return;
        }

        setCart((previousCart) => {
            const existingItem = previousCart.find((item) => item._id === productId);

            if (existingItem) {
                return previousCart.map((item) =>
                    item._id === productId ? { ...item, quantity: item.quantity + 1 } : item
                );
            }

            return [...previousCart, { ...product, _id: productId, productId, quantity: 1 }];
        });

        if (user?.email) {
            api.post("/cart", {
                productId,
                name: product.name,
                image: product.image,
                price: product.price,
                sellerName: product.sellerName,
                sellerEmail: product.sellerEmail,
                stock: product.stock,
                quantity: 1,
            }).catch(() => {
                const localCart = normalizeCartItems(getStoredJson(getCartStorageKey(user.email), []));
                const existingItem = localCart.find((item) => item._id === productId);
                const nextCart = existingItem
                    ? localCart.map((item) => item._id === productId ? { ...item, quantity: item.quantity + 1 } : item)
                    : [...localCart, { ...product, _id: productId, productId, quantity: 1 }];
                localStorage.setItem(getCartStorageKey(user.email), JSON.stringify(nextCart));
            });
        }
    };

    const removeFromCart = (productId) => {
        setCart((previousCart) => previousCart.filter((item) => item._id !== productId));

        if (user?.email) {
            api.delete(`/cart/${productId}`).catch(() => {
                const localCart = normalizeCartItems(getStoredJson(getCartStorageKey(user.email), []));
                const nextCart = localCart.filter((item) => item._id !== productId);
                localStorage.setItem(getCartStorageKey(user.email), JSON.stringify(nextCart));
            });
        }
    };

    const updateCartQuantity = (productId, quantity) => {
        if (quantity < 1) {
            removeFromCart(productId);
            return;
        }

        setCart((previousCart) =>
            previousCart
                .map((item) =>
                    item._id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
                )
                .filter((item) => item.quantity > 0)
        );

        if (user?.email) {
            api.patch(`/cart/${productId}`, { quantity: Math.max(1, quantity) }).catch(() => {
                const localCart = normalizeCartItems(getStoredJson(getCartStorageKey(user.email), []));
                const nextCart = localCart.map((item) =>
                    item._id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
                );
                localStorage.setItem(getCartStorageKey(user.email), JSON.stringify(nextCart));
            });
        }
    };

    const clearCart = async () => {
        setCart([]);

        if (user?.email) {
            try {
                await api.delete("/cart/clear/my");
            } catch {
                localStorage.setItem(getCartStorageKey(user.email), JSON.stringify([]));
            }
        }
    };

    const cartCount = cart.length;
    const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const authInfo = {
        user,
        profile,
        loading,
        cart,
        cartCount,
        cartSubtotal,
        isAdmin: profile?.role === "admin",
        isSeller: profile?.role === "seller",
        registerUser,
        signIn,
        googleSignIn,
        logOut,
        updateUserProfile,
        syncProfile,
        updateUserDetails,
        changePassword,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
    };

    return <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>;
};

export default AuthProvider;