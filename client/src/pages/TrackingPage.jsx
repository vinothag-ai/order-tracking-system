import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import TrackingTimeline from '../components/TrackingTimeline';
import LiveMap from '../components/LiveMap';
import ETADisplay from '../components/ETADisplay';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

function TrackingPage() {
  const { orderId } = useParams();
  const { socket, isConnected } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(
  `${import.meta.env.VITE_API_URL}/api/orders/${orderId}`
);
      setOrder(response.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch order');
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!socket || !orderId) return;

    socket.emit('subscribe:order', orderId);

    socket.on('order:updated', (updatedOrder) => {
      setOrder(updatedOrder);
      toast.success(`Order status updated: ${updatedOrder.statusInfo.label}`, {
        icon: updatedOrder.statusInfo.icon,
      });
    });

    socket.on('order:locationUpdated', ({ location }) => {
      setOrder((prev) =>
        prev ? { ...prev, currentLocation: location } : prev
      );
    });

    return () => {
      socket.emit('unsubscribe:order', orderId);
      socket.off('order:updated');
      socket.off('order:locationUpdated');
    };
  }, [socket, orderId]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading order details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center text-4xl">
            😕
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link
            to="/"
            className="inline-flex items-center px-6 py-3 gradient-primary text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            ← Track Another Order
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <Link
          to="/"
          className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-4 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to search
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order {order.id}</h1>
            <p className="text-gray-500 mt-1">
              Placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <StatusBadge status={order.status} statusInfo={order.statusInfo} size="lg" />
            <div
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-sm ${
                isConnected ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                }`}
              />
              <span>{isConnected ? 'Live updates' : 'Connecting...'}</span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* ETA Display */}
          <AnimatePresence mode="wait">
            <ETADisplay eta={order.eta} status={order.status} />
          </AnimatePresence>

          {/* Live Map */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-lg overflow-hidden"
          >
            <div className="p-5 border-b border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900">Live Location</h2>
              <p className="text-sm text-gray-500">{order.currentLocation?.address}</p>
            </div>
            <LiveMap
              currentLocation={order.currentLocation}
              destination={order.destination}
              status={order.status}
            />
          </motion.div>

          {/* Order Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items?.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl"
                >
                  <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center text-2xl shadow">
                    {item.image}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{item.name}</h3>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
              <span className="font-medium text-gray-600">Total</span>
              <span className="text-xl font-bold text-gray-900">
                $
                {order.items
                  ?.reduce((sum, item) => sum + item.price * item.quantity, 0)
                  .toFixed(2)}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Tracking Timeline */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Tracking History</h2>
            <TrackingTimeline history={order.history} currentStatus={order.status} />
          </motion.div>

          {/* Shipping Details */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Shipping Details</h2>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <span className="text-gray-400">📍</span>
                <div>
                  <p className="text-sm text-gray-500">Delivery Address</p>
                  <p className="font-medium text-gray-900">{order.shippingAddress?.street}</p>
                  <p className="text-gray-600">
                    {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
                    {order.shippingAddress?.zip}
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <span className="text-gray-400">🚚</span>
                <div>
                  <p className="text-sm text-gray-500">Carrier</p>
                  <p className="font-medium text-gray-900">{order.carrier}</p>
                  <p className="text-sm text-gray-600 font-mono">{order.trackingNumber}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <span className="text-gray-400">👤</span>
                <div>
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900">{order.customerName}</p>
                  <p className="text-sm text-gray-600">{order.customerEmail}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default TrackingPage;
