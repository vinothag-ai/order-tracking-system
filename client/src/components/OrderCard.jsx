import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import StatusBadge from './StatusBadge';

function OrderCard({ order, showActions = false, onUpdateStatus }) {
  const statusColors = {
    PLACED: 'from-blue-500 to-blue-600',
    CONFIRMED: 'from-green-500 to-green-600',
    PROCESSING: 'from-yellow-500 to-yellow-600',
    SHIPPED: 'from-purple-500 to-purple-600',
    OUT_FOR_DELIVERY: 'from-orange-500 to-orange-600',
    DELIVERED: 'from-emerald-500 to-emerald-600',
    CANCELLED: 'from-red-500 to-red-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-lg overflow-hidden card-hover"
    >
      {/* Header */}
      <div
        className={`bg-gradient-to-r ${
          statusColors[order.status] || 'from-gray-500 to-gray-600'
        } p-4`}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm font-medium">Order ID</p>
            <p className="text-white font-bold text-lg font-mono">{order.id}</p>
          </div>
          <div className="text-right">
            <p className="text-white/80 text-sm">ETA</p>
            <p className="text-white font-bold">{order.eta?.displayText || 'Calculating...'}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        {/* Status */}
        <div className="flex items-center justify-between mb-4">
          <StatusBadge status={order.status} statusInfo={order.statusInfo} />
          <span className="text-sm text-gray-500">
            {new Date(order.updatedAt).toLocaleString()}
          </span>
        </div>

        {/* Items Preview */}
        <div className="flex items-center space-x-3 mb-4 p-3 bg-gray-50 rounded-xl">
          <div className="flex -space-x-2">
            {order.items?.slice(0, 3).map((item, i) => (
              <div
                key={i}
                className="w-10 h-10 bg-white rounded-lg border-2 border-white shadow flex items-center justify-center text-xl"
              >
                {item.image}
              </div>
            ))}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">
              {order.items?.[0]?.name}
              {order.items?.length > 1 && ` +${order.items.length - 1} more`}
            </p>
            <p className="text-xs text-gray-500">
              {order.items?.reduce((sum, item) => sum + item.quantity, 0)} items
            </p>
          </div>
        </div>

        {/* Shipping Info */}
        <div className="flex items-start space-x-3 text-sm">
          <span className="text-gray-400">📍</span>
          <div>
            <p className="text-gray-600">{order.shippingAddress?.street}</p>
            <p className="text-gray-400">
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
              {order.shippingAddress?.zip}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center space-x-3">
          <Link
            to={`/track/${order.id}`}
            className="flex-1 py-2.5 text-center bg-primary-50 text-primary-600 font-semibold rounded-xl hover:bg-primary-100 transition-colors"
          >
            View Details
          </Link>
          {showActions && onUpdateStatus && (
            <select
              value={order.status}
              onChange={(e) => onUpdateStatus(order.id, e.target.value)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="PLACED">Placed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PROCESSING">Processing</option>
              <option value="SHIPPED">Shipped</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default OrderCard;
