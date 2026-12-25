import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import 'react-toastify/dist/ReactToastify.css';
import Footer from './components/Footer';
import Login from './components/Login';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Collection from './components/Collection';
import AdminDashboard from './components/AdminDashboard';
import './App.css';
import GroupedCategoryProducts from './components/GroupedCategoryProducts';
import SearchResults from './components/SearchResults';
import WishlistPage from './components/WishlistPage';
import CartPage from './components/CartPage';
import CheckoutPage from './components/CheckoutPage';
import MyOrders from './components/MyOrders';
import UserProfile from './components/UserProfile';
import ProductViewPage from './components/ProductViewPage';
import ContactPage from './components/ContactPage';
import About from './components/About';
import OrderSummaryPage from './components/OrderSummaryPage';
import CouponList from './components/CouponList';
import { ToastContainer } from 'react-toastify';
import OrderConfirmationPage from './components/OrderConfirmationPage';
import StaticInfoPage from './components/StaticInfoPage';
import AuthContext from './contexts/AuthContext';

const API = process.env.REACT_APP_API_URL || 'https://e-commerce-server-yxxc.onrender.com';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch(`${API}/users/session`, {
          method: 'GET',
          credentials: 'include',
        });
        const data = await res.json();
        if (res.ok) setUser(data.user);
      } catch (error) {
        console.error('Session check failed:', error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const handleLogin = async () => {
    const res = await fetch(`${API}/users/session`, {
      method: 'GET',
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok || !data.user) {
      throw new Error('Your session could not be confirmed. Please try logging in again.');
    }
    setUser(data.user);
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API}/users/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout failed:', error);
    }
    setUser(null);
  };

  if (loading) return <h2>Loading...</h2>;

  const RequireAuth = ({ children }) => {
    return user ? children : <Navigate to="/login" replace />;
  };

  const RequireAdmin = ({ children }) => {
    return user?.role === 'admin' ? children : <Navigate to="/" replace />;
  };

  return (
    <AuthContext.Provider value={user}>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div className="min-h-screen font-sans bg-[#F8F0E5] flex flex-col items-center">
          <Navbar user={user} handleLogout={handleLogout} />
          <ToastContainer position="top-right" autoClose={3000} />

          <main className="w-full flex-grow">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<GroupedCategoryProducts />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/about" element={<About />} />
              <Route path="/collections" element={<Collection />} />
              <Route path="/products/:slug" element={<ProductViewPage />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/wishlist" element={<RequireAuth><WishlistPage /></RequireAuth>} />
              <Route path="/cart" element={<RequireAuth><CartPage /></RequireAuth>} />
              <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
              <Route path="/coupon" element={<CouponList />} />
              <Route path="/order-summery" element={<RequireAuth><OrderSummaryPage /></RequireAuth>} />
              <Route path="/order-confirmation" element={<RequireAuth><OrderConfirmationPage /></RequireAuth>} />
              <Route path="/orders" element={<RequireAuth><MyOrders /></RequireAuth>} />
              <Route path="/profile" element={<RequireAuth><UserProfile user={user} /></RequireAuth>} />
              <Route path="/login" element={<Login onLogin={handleLogin} />} />
              <Route path="/register" element={<Login onLogin={handleLogin} initialRegister />} />
              <Route path="/design-consultation" element={<StaticInfoPage type="consultation" />} />
              <Route path="/terms" element={<StaticInfoPage type="terms" />} />
              <Route path="/privacy" element={<StaticInfoPage type="privacy" />} />

              {/* Admin Panel */}
              <Route path="/admin-panel" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Footer />
        </div>
      </Router>
    </AuthContext.Provider>
  );
}

export default App;
