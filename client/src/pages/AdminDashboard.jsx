import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import OrderCard from '../components/OrderCard';
import LoadingSpinner from '../components/LoadingSpinner';

function AdminDashboard() {
  const { socket, isConnected } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [stats, setStats] = useState({});

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      axios.get(`${import.meta.env.VITE_API_URL}/api/orders/${orderId}`)
      setOrders(response.data);
      calculateStats(response.data);
    } catch (err) {
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateStats = (ordersData) => {
    const stats = {
      total: ordersData.length,
      pending: ordersData.filter((o) =>
        ['PLACED', 'CONFIRMED', 'PROCESSING'].includes(o.status)
      ).length,
      inTransit: ordersData.filter((o) =>
        ['SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.status)
      ).length,
      delivered: ordersData.filter((o) => o.status === 'DELIVERED').length,
      cancelled: ordersData.filter((o) => o.status === 'CANCELLED').length,
    };
    setStats(stats);
  };

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('subscribe:admin');

    socket.on('order:created', (newOrder) => {
      setOrders((prev) => [newOrder, ...prev]);
      toast.success(`New order received: ${newOrder.id}`);
    });

    socket.on('order:statusChanged', ({ orderId, status, order }) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? order : o))
      );
      toast.success(`Order ${orderId} updated to ${status}`);
    });

    return () => {
      socket.off('order:created');
      socket.off('order:statusChanged');
    };
  }, [socket]);

  useEffect(() => {
    calculateStats(orders);
  }, [orders]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const response = await axios.patch(`/api/orders/${orderId}/status`, {
        status: newStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? response.data : o))
      );
      toast.success(`Order ${orderId} updated to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update order status');
    }
  };

  const handleCreateOrder = async () => {
    try {
      const response = await axios.post('/api/orders');
      setOrders((prev) => [response.data, ...prev]);
      toast.success(`New order created: ${response.data.id}`);
    } catch (err) {
      toast.error('Failed to create order');
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENDING')
      return ['PLACED', 'CONFIRMED', 'PROCESSING'].includes(order.status);
    if (filter === 'IN_TRANSIT')
      return ['SHIPPED', 'OUT_FOR_DELIVERY'].includes(order.status);
    return order.status === filter;
  });

  const statCards = [
    {
      label: 'Total Orders',
      value: stats.total || 0,
      icon: '📦',
      color: 'from-blue-500 to-blue-600',
    },
    {
      label: 'Pending',
      value: stats.pending || 0,
      icon: '⏳',
      color: 'from-yellow-500 to-orange-500',
    },
    {
      label: 'In Transit',
      value: stats.inTransit || 0,
      icon: '🚚',
      color: 'from-purple-500 to-purple-600',
    },
    {
      label: 'Delivered',
      value: stats.delivered || 0,
      icon: '✅',
      color: 'from-green-500 to-emerald-600',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Manage and monitor all orders in real-time</p>
        </div>
        <div className="flex items-center space-x-4">
          <div
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl ${
              isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
              }`}
            />
            <span className="font-medium">{isConnected ? 'Live' : 'Offline'}</span>
          </div>
          <button
            onClick={handleCreateOrder}
            className="px-6 py-2.5 gradient-primary text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all"
          >
            + New Order
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`bg-gradient-to-br ${stat.color} rounded-2xl p-6 text-white shadow-lg`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm font-medium">{stat.label}</p>
                <p className="text-4xl font-bold mt-1">{stat.value}</p>
              </div>
              <div className="text-4xl opacity-50">{stat.icon}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[
          { value: 'ALL', label: 'All Orders' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'IN_TRANSIT', label: 'In Transit' },
          { value: 'DELIVERED', label: 'Delivered' },
          { value: 'CANCELLED', label: 'Cancelled' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filter === f.value
                ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Orders Grid */}
      {loading ? (
        <LoadingSpinner text="Loading orders..." />
      ) : filteredOrders.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center text-4xl">
            📭
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders found</h3>
          <p className="text-gray-500">
            {filter === 'ALL'
              ? 'Create a new order to get started'
              : 'No orders match the selected filter'}
          </p>
        </motion.div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <OrderCard
                order={order}
                showActions
                onUpdateStatus={handleUpdateStatus}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
