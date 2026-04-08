import { motion } from 'framer-motion';

function StatusBadge({ status, statusInfo, size = 'md' }) {
  const colorClasses = {
    PLACED: 'bg-blue-100 text-blue-700 border-blue-200',
    CONFIRMED: 'bg-green-100 text-green-700 border-green-200',
    PROCESSING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    SHIPPED: 'bg-purple-100 text-purple-700 border-purple-200',
    OUT_FOR_DELIVERY: 'bg-orange-100 text-orange-700 border-orange-200',
    DELIVERED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-red-100 text-red-700 border-red-200',
  };

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  return (
    <motion.span
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center space-x-1.5 rounded-full font-medium border ${
        colorClasses[status] || 'bg-gray-100 text-gray-700 border-gray-200'
      } ${sizeClasses[size]}`}
    >
      <span>{statusInfo?.icon || '📦'}</span>
      <span>{statusInfo?.label || status}</span>
    </motion.span>
  );
}

export default StatusBadge;
