import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';

const OrderConfirmationPage = () => {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <FiCheckCircle className="mx-auto text-6xl text-green-600 mb-4" />
        <h1 className="text-2xl font-bold text-[#0F2C59] mb-3">Order placed successfully</h1>
        {order?._id && <p className="text-gray-600 mb-4">Order ID: <strong>{order._id}</strong></p>}
        <p className="text-gray-600 mb-6">Your order is confirmed and will be processed shortly.</p>
        <div className="flex gap-3 justify-center">
          <Link to="/orders" className="px-5 py-2 rounded bg-[#0F2C59] text-white hover:bg-[#1a3b7a]">View Orders</Link>
          <Link to="/shop" className="px-5 py-2 rounded border border-[#0F2C59] text-[#0F2C59]">Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
