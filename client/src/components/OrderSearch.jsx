import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

function OrderSearch() {
  const [orderId, setOrderId] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (orderId.trim()) {
      navigate(`/track/${orderId.trim().toUpperCase()}`);
    }
  };

  const demoOrders = ['ORD-DEMO123456', 'ORD-TEST789012', 'ORD-SAMPLE3456'];

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <motion.div
          animate={{
            boxShadow: isFocused
              ? '0 0 0 4px rgba(14, 165, 233, 0.15), 0 20px 40px rgba(0, 0, 0, 0.1)'
              : '0 10px 30px rgba(0, 0, 0, 0.08)',
          }}
          className="relative bg-white rounded-2xl overflow-hidden"
        >
          <div className="flex items-center">
            <div className="pl-6 text-gray-400">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Enter your order ID (e.g., ORD-DEMO123456)"
              className="flex-1 px-4 py-5 text-lg outline-none placeholder-gray-400"
            />
            <button
              type="submit"
              className="m-2 px-8 py-3 gradient-primary text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300 disabled:opacity-50"
              disabled={!orderId.trim()}
            >
              Track
            </button>
          </div>
        </motion.div>
      </form>

      {/* Demo Orders */}
      <div className="mt-6 text-center">
        <p className="text-sm text-gray-500 mb-3">Try these demo orders:</p>
        <div className="flex flex-wrap justify-center gap-2">
          {demoOrders.map((demo) => (
            <button
              key={demo}
              onClick={() => navigate(`/track/${demo}`)}
              className="px-4 py-2 bg-white rounded-lg text-sm font-mono text-primary-600 hover:bg-primary-50 border border-gray-200 hover:border-primary-300 transition-all"
            >
              {demo}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default OrderSearch;
