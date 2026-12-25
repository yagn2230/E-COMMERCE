import { useState, useEffect, useCallback, useContext } from 'react';
import AuthContext from '../contexts/AuthContext';

const useCart = () => {
    const user = useContext(AuthContext);
    const userId = user?.id || user?._id || null;
    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const API = process.env.REACT_APP_API_URL || 'https://e-commerce-server-yxxc.onrender.com';

    const fetchCart = useCallback(async () => {
        if (!userId) {
            setCart([]);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setError(null);
            setLoading(true);
            const res = await fetch(`${API}/cart`, { credentials: 'include' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch cart');
            setCart(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [API, userId]);

    const addToCart = async (productId, quantity = 1) => {
        if (!userId) {
            const authError = new Error('Please log in to add items to your cart.');
            authError.status = 401;
            setError(authError.message);
            throw authError;
        }

        try {
            const res = await fetch(`${API}/cart/add/${productId}`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity })
            });
            const data = await res.json();
            if (!res.ok) {
                const authError = new Error(data.message || 'Failed to add item');
                authError.status = res.status;
                throw authError;
            }
            await fetchCart();
            return data;
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };
    const removeFromCart = async (productId) => {
        try {
            const res = await fetch(`${API}/cart/remove/${productId}`, {
                method: 'DELETE',
                credentials: 'include',
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Failed to remove item from cart');
            }

            await fetchCart(); // Refresh local cart after successful deletion
        } catch (err) {
            console.error('Remove from cart failed:', err);
            setError(err.message || 'Something went wrong while removing the item.');
        }
    };


    const updateCartItem = async (productId, quantity) => {
        try {
            const res = await fetch(`${API}/cart/update/${productId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ quantity })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            await fetchCart();
        } catch (err) {
            setError(err.message);
        }
    };

    const clearCart = async () => {
        try {
            await Promise.all(cart.map(item => removeFromCart(item.productId._id)));
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    return { cart, loading, error, addToCart, removeFromCart, updateCartItem, clearCart, refreshCart: fetchCart };
};

export default useCart;
