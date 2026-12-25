import React from 'react';

const content = {
  consultation: { title: 'Free Design Consultation', text: 'Contact our design team to plan furniture, measurements, finishes, and room layouts.' },
  terms: { title: 'Terms and Conditions', text: 'By using FurniHaven, you agree to provide accurate order and payment information and to use the service lawfully.' },
  privacy: { title: 'Privacy Policy', text: 'FurniHaven uses account, order, and shipping information only to operate and improve the shopping experience.' },
};

const StaticInfoPage = ({ type }) => {
  const page = content[type] || content.terms;
  return (
    <div className="min-h-[60vh] px-4 py-12">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold text-[#0F2C59] mb-4">{page.title}</h1>
        <p className="text-gray-700 leading-7">{page.text}</p>
      </div>
    </div>
  );
};

export default StaticInfoPage;
