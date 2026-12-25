import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthContext from "../contexts/AuthContext";

const API = process.env.REACT_APP_API_URL || "https://e-commerce-server-yxxc.onrender.com";

export default function useWishlist(userId) {
  const navigate = useNavigate();
  const authUser = useContext(AuthContext);
  const activeUserId = userId === undefined
    ? authUser?.id || authUser?._id || null
    : userId;
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWishlist = useCallback(async () => {
    if (!activeUserId) {
      setWishlist([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/wishlist`, {
        credentials: "include",
      });

      if (res.status === 401) {
        setWishlist([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load wishlist.");
      if (!Array.isArray(data)) throw new Error("Unexpected wishlist response.");
      setWishlist(data);
    } catch (err) {
      console.error("Wishlist fetch error:", err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeUserId]);

  const toggleWishlist = async (productId, isInWishlist) => {
    if (!activeUserId) {
      navigate("/login");
      return;
    }

    const method = isInWishlist ? "DELETE" : "POST";
    const action = isInWishlist ? "remove" : "add";

    try {
      const res = await fetch(`${API}/wishlist/${action}/${productId}`, {
        method,
        credentials: "include",
      });

      if (res.ok) {
        await fetchWishlist();
      } else {
        const err = await res.json();
        if (res.status === 401) {
          navigate('/login');
          return;
        }
        alert(err.message || "Failed to update wishlist");
      }
    } catch (err) {
      console.error("Error toggling wishlist:", err.message);
    }
  };

  const moveToCart = async (productId) => {
    if (!activeUserId) {
      navigate("/login");
      return;
    }

    try {
      const addResponse = await fetch(`${API}/cart/add/${productId}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: 1 }),
      });
      const addData = await addResponse.json();
      if (!addResponse.ok) {
        if (addResponse.status === 401) {
          navigate("/login");
          return;
        }
        throw new Error(addData.message || "Failed to add product to cart.");
      }

      const removeResponse = await fetch(`${API}/wishlist/remove/${productId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const removeData = await removeResponse.json();
      if (!removeResponse.ok) {
        if (removeResponse.status === 401) {
          navigate("/login");
          return;
        }
        throw new Error(removeData.message || "Product was added to cart but could not be removed from wishlist.");
      }
      await fetchWishlist();
    } catch (err) {
      setError(err.message);
      alert(err.message);
    }
  };

  useEffect(() => {
    if (!activeUserId) {
      setWishlist([]);
      setError(null);
      setLoading(false);
      return;
    }
    fetchWishlist();
  }, [activeUserId, fetchWishlist]);

  return {
    wishlist,
    loading,
    error,
    fetchWishlist,
    toggleWishlist,
    moveToCart,
  };
}
