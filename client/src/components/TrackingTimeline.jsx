import { motion } from 'framer-motion';

function TrackingTimeline({ history, currentStatus }) {
  return (
    <div className="relative">
      {history?.map((step, index) => {
        const isCompleted = step.completed;
        const isCurrent = step.status === currentStatus;
        const isPending = !step.completed && !isCurrent;

        return (
          <motion.div
            key={step.status}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="relative flex items-start pb-8 last:pb-0"
          >
            {/* Connector Line */}
            {index < history.length - 1 && (
              <div
                className={`absolute left-6 top-12 w-0.5 h-full -translate-x-1/2 ${
                  isCompleted ? 'bg-primary-500' : 'bg-gray-200'
                }`}
              />
            )}

            {/* Status Icon */}
            <div
              className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full text-xl
                ${
                  isCurrent
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30 status-pulse'
                    : isCompleted
                    ? 'bg-primary-100 text-primary-600'
                    : 'bg-gray-100 text-gray-400'
                }
              `}
            >
              {step.icon}
            </div>

            {/* Content */}
            <div className="ml-4 flex-1">
              <div className="flex items-center justify-between">
                <h4
                  className={`font-semibold ${
                    isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </h4>
                {isCurrent && (
                  <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs font-medium rounded-full">
                    Current
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {step.timestamp
                  ? new Date(step.timestamp).toLocaleString()
                  : isPending
                  ? 'Pending'
                  : ''}
              </p>
              {isCurrent && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm text-primary-600 mt-2 font-medium"
                >
                  {getStatusMessage(currentStatus)}
                </motion.p>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function getStatusMessage(status) {
  const messages = {
    PLACED: 'Your order has been received and is being processed.',
    CONFIRMED: 'Order confirmed! Preparing for shipment.',
    PROCESSING: 'Your items are being packed with care.',
    SHIPPED: 'Package is on its way to the delivery hub.',
    OUT_FOR_DELIVERY: 'Your package is out for delivery today!',
    DELIVERED: 'Package delivered successfully!',
    CANCELLED: 'This order has been cancelled.',
  };
  return messages[status] || '';
}

export default TrackingTimeline;
