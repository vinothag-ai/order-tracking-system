import { motion } from 'framer-motion';

function ETADisplay({ eta, status }) {
  if (!eta || status === 'DELIVERED' || status === 'CANCELLED') {
    return null;
  }

  const getUrgencyColor = () => {
    if (eta.hoursRemaining <= 2) return 'from-green-500 to-emerald-600';
    if (eta.hoursRemaining <= 24) return 'from-orange-500 to-amber-600';
    return 'from-blue-500 to-primary-600';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-gradient-to-r ${getUrgencyColor()} rounded-2xl p-6 text-white`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/80 text-sm font-medium mb-1">Estimated Delivery</p>
          <p className="text-3xl font-bold">{eta.displayText}</p>
          <p className="text-white/80 text-sm mt-1">{formatDate(eta.estimated)}</p>
        </div>
        <div className="text-6xl opacity-50">
          {eta.hoursRemaining <= 2 ? '🚀' : eta.hoursRemaining <= 24 ? '🚚' : '📦'}
        </div>
      </div>

      {/* Progress indicator */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-sm text-white/80 mb-2">
          <span>Order Placed</span>
          <span>Delivery</span>
        </div>
        <div className="h-2 bg-white/20 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: `${Math.max(10, 100 - (eta.hoursRemaining / 72) * 100)}%`,
            }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="h-full bg-white rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );
}

export default ETADisplay;
