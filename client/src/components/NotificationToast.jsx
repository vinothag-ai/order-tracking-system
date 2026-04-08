import { motion } from 'framer-motion';

function NotificationToast({ message, type = 'info', onClose }) {
  const typeStyles = {
    info: 'bg-blue-500',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.9 }}
      className={`${typeStyles[type]} text-white px-6 py-4 rounded-xl shadow-lg flex items-center space-x-3`}
    >
      <span className="text-xl">
        {type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️'}
      </span>
      <span className="font-medium">{message}</span>
      <button
        onClick={onClose}
        className="ml-auto text-white/80 hover:text-white transition-colors"
      >
        ✕
      </button>
    </motion.div>
  );
}

export default NotificationToast;
