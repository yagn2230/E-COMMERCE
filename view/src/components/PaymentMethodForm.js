import React from 'react';
import { MdLocalShipping } from 'react-icons/md';

const PaymentMethodForm = () => {
  return (
    <>
      <h2 className="text-lg font-medium text-[#0F2C59] mb-4">Payment Method</h2>
      <div className="flex items-center gap-3 p-3 border rounded-md border-[#0F2C59]">
        <MdLocalShipping aria-hidden="true" />
        <span>Cash on Delivery</span>
      </div>
      <p className="mt-3 text-sm text-gray-600">
        Online payments are temporarily unavailable. You can pay when your order is delivered.
      </p>
    </>
  );
};

export default PaymentMethodForm;
