import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { nanoid } from 'nanoid';
import Redis from 'ioredis';

dotenv.config();

const app = express();
const server = createServer(app);

// Redis connection with fallback to in-memory storage
let redis = null;
let useRedis = false;
const inMemoryStore = new Map();
const orderSubscribers = new Map();

try {
  if (process.env.REDIS_URL) {
    redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
    });
    redis.on('connect', () => {
      console.log('✅ Connected to Redis');
      useRedis = true;
    });
    redis.on('error', (err) => {
      console.log('⚠️ Redis error, falling back to in-memory:', err.message);
      useRedis = false;
    });
  }
} catch (err) {
  console.log('⚠️ Redis not available, using in-memory storage');
}

// Socket.IO setup with connection pooling for high traffic
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'],
  allowUpgrades: true,
});

app.use(cors());
app.use(express.json());

// Order statuses with metadata
const ORDER_STATUSES = {
  PLACED: { step: 1, label: 'Order Placed', icon: '📦', color: 'blue' },
  CONFIRMED: { step: 2, label: 'Order Confirmed', icon: '✅', color: 'green' },
  PROCESSING: { step: 3, label: 'Processing', icon: '⚙️', color: 'yellow' },
  SHIPPED: { step: 4, label: 'Shipped', icon: '🚚', color: 'purple' },
  OUT_FOR_DELIVERY: { step: 5, label: 'Out for Delivery', icon: '🛵', color: 'orange' },
  DELIVERED: { step: 6, label: 'Delivered', icon: '🎉', color: 'green' },
  CANCELLED: { step: -1, label: 'Cancelled', icon: '❌', color: 'red' },
};

// Storage helpers
async function getOrder(orderId) {
  if (useRedis) {
    const data = await redis.get(`order:${orderId}`);
    return data ? JSON.parse(data) : null;
  }
  return inMemoryStore.get(`order:${orderId}`) || null;
}

async function setOrder(orderId, order) {
  if (useRedis) {
    await redis.set(`order:${orderId}`, JSON.stringify(order), 'EX', 86400 * 7);
  } else {
    inMemoryStore.set(`order:${orderId}`, order);
  }
}

async function getAllOrders() {
  if (useRedis) {
    const keys = await redis.keys('order:*');
    if (keys.length === 0) return [];
    const orders = await redis.mget(keys);
    return orders.map((o) => JSON.parse(o)).filter(Boolean);
  }
  return Array.from(inMemoryStore.entries())
    .filter(([key]) => key.startsWith('order:'))
    .map(([, value]) => value);
}

// Calculate ETA based on status and location
function calculateETA(order) {
  const now = new Date();
  const baseDeliveryHours = {
    PLACED: 72,
    CONFIRMED: 68,
    PROCESSING: 48,
    SHIPPED: 24,
    OUT_FOR_DELIVERY: 2,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  const hoursRemaining = baseDeliveryHours[order.status] || 48;
  const eta = new Date(now.getTime() + hoursRemaining * 60 * 60 * 1000);

  return {
    estimated: eta.toISOString(),
    hoursRemaining,
    displayText: hoursRemaining === 0 
      ? 'Delivered' 
      : hoursRemaining <= 2 
        ? 'Arriving soon!' 
        : `${hoursRemaining} hours`,
  };
}

// Generate tracking history
function generateTrackingHistory(status) {
  const statuses = Object.keys(ORDER_STATUSES).filter((s) => s !== 'CANCELLED');
  const currentIndex = statuses.indexOf(status);
  const history = [];

  for (let i = 0; i <= currentIndex && i < statuses.length; i++) {
    const s = statuses[i];
    const timestamp = new Date(Date.now() - (currentIndex - i) * 3600000 * 8);
    history.push({
      status: s,
      ...ORDER_STATUSES[s],
      timestamp: timestamp.toISOString(),
      completed: true,
    });
  }

  // Add pending statuses
  for (let i = currentIndex + 1; i < statuses.length; i++) {
    const s = statuses[i];
    history.push({
      status: s,
      ...ORDER_STATUSES[s],
      timestamp: null,
      completed: false,
    });
  }

  return history;
}

// Create sample order
function createSampleOrder(orderId = null) {
  const id = orderId || `ORD-${nanoid(10).toUpperCase()}`;
  const statuses = ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];

  const order = {
    id,
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    status,
    statusInfo: ORDER_STATUSES[status],
    items: [
      { name: 'Wireless Headphones', quantity: 1, price: 99.99, image: '🎧' },
      { name: 'Phone Case', quantity: 2, price: 19.99, image: '📱' },
    ],
    shippingAddress: {
      street: '123 Main Street',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'USA',
    },
    carrier: 'FastShip Express',
    trackingNumber: `FS${nanoid(12).toUpperCase()}`,
    currentLocation: {
      lat: 40.7128 + (Math.random() - 0.5) * 0.1,
      lng: -74.006 + (Math.random() - 0.5) * 0.1,
      address: 'Distribution Center, Newark, NJ',
    },
    destination: {
      lat: 40.7589,
      lng: -73.9851,
      address: '123 Main Street, New York, NY',
    },
    history: generateTrackingHistory(status),
    eta: null,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  order.eta = calculateETA(order);
  return order;
}

// Initialize sample orders
async function initializeSampleOrders() {
  const sampleIds = ['ORD-DEMO123456', 'ORD-TEST789012', 'ORD-SAMPLE3456'];
  for (const id of sampleIds) {
    const existing = await getOrder(id);
    if (!existing) {
      const order = createSampleOrder(id);
      await setOrder(id, order);
      console.log(`📦 Created sample order: ${id}`);
    }
  }
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    redis: useRedis ? 'connected' : 'in-memory',
    connections: io.engine.clientsCount,
  });
});

// Get order statuses
app.get('/api/statuses', (req, res) => {
  res.json(ORDER_STATUSES);
});

// Track order
app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    let order = await getOrder(orderId);

    if (!order) {
      // Create new order for demo purposes
      order = createSampleOrder(orderId);
      await setOrder(orderId, order);
    }

    // Refresh ETA
    order.eta = calculateETA(order);
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Get all orders (admin)
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await getAllOrders();
    res.json(orders.map((o) => ({ ...o, eta: calculateETA(o) })));
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Create order
app.post('/api/orders', async (req, res) => {
  try {
    const order = createSampleOrder();
    if (req.body.customerName) order.customerName = req.body.customerName;
    if (req.body.customerEmail) order.customerEmail = req.body.customerEmail;
    if (req.body.items) order.items = req.body.items;
    if (req.body.shippingAddress) order.shippingAddress = req.body.shippingAddress;

    await setOrder(order.id, order);

    io.emit('order:created', order);
    res.status(201).json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Update order status
app.patch('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!ORDER_STATUSES[status]) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    let order = await getOrder(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    order.status = status;
    order.statusInfo = ORDER_STATUSES[status];
    order.history = generateTrackingHistory(status);
    order.eta = calculateETA(order);
    order.updatedAt = new Date().toISOString();

    // Update location for shipped/out for delivery
    if (status === 'OUT_FOR_DELIVERY') {
      order.currentLocation = {
        lat: order.destination.lat - 0.01,
        lng: order.destination.lng - 0.01,
        address: 'Local Delivery Hub, New York, NY',
      };
    }

    await setOrder(orderId, order);

    // Broadcast update to all subscribers
    io.to(`order:${orderId}`).emit('order:updated', order);
    io.emit('order:statusChanged', { orderId, status, order });

    res.json(order);
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// Update order location (for delivery tracking)
app.patch('/api/orders/:orderId/location', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { lat, lng, address } = req.body;

    let order = await getOrder(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    order.currentLocation = { lat, lng, address };
    order.updatedAt = new Date().toISOString();

    await setOrder(orderId, order);

    io.to(`order:${orderId}`).emit('order:locationUpdated', {
      orderId,
      location: order.currentLocation,
    });

    res.json(order);
  } catch (error) {
    console.error('Error updating location:', error);
    res.status(500).json({ error: 'Failed to update location' });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Subscribe to order updates
  socket.on('subscribe:order', async (orderId) => {
    socket.join(`order:${orderId}`);
    console.log(`👀 ${socket.id} subscribed to order: ${orderId}`);

    // Send current order data
    const order = await getOrder(orderId);
    if (order) {
      order.eta = calculateETA(order);
      socket.emit('order:updated', order);
    }
  });

  // Unsubscribe from order updates
  socket.on('unsubscribe:order', (orderId) => {
    socket.leave(`order:${orderId}`);
    console.log(`👋 ${socket.id} unsubscribed from order: ${orderId}`);
  });

  // Subscribe to all orders (admin)
  socket.on('subscribe:admin', () => {
    socket.join('admin');
    console.log(`👑 ${socket.id} subscribed to admin updates`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Simulate order updates (for demo)
async function simulateOrderUpdates() {
  const orders = await getAllOrders();
  const activeOrders = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED'].includes(o.status)
  );

  if (activeOrders.length === 0) return;

  const order = activeOrders[Math.floor(Math.random() * activeOrders.length)];
  const statuses = ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const currentIndex = statuses.indexOf(order.status);

  if (currentIndex < statuses.length - 1 && Math.random() > 0.7) {
    const newStatus = statuses[currentIndex + 1];
    order.status = newStatus;
    order.statusInfo = ORDER_STATUSES[newStatus];
    order.history = generateTrackingHistory(newStatus);
    order.eta = calculateETA(order);
    order.updatedAt = new Date().toISOString();

    // Update location
    if (newStatus === 'OUT_FOR_DELIVERY') {
      order.currentLocation = {
        lat: order.destination.lat - 0.005,
        lng: order.destination.lng - 0.005,
        address: 'On the way to delivery address',
      };
    } else if (newStatus === 'DELIVERED') {
      order.currentLocation = order.destination;
    }

    await setOrder(order.id, order);

    io.to(`order:${order.id}`).emit('order:updated', order);
    io.to('admin').emit('order:statusChanged', { orderId: order.id, status: newStatus, order });

    console.log(`📍 Order ${order.id} updated to ${newStatus}`);
  }

  // Simulate location updates for out-for-delivery orders
  const outForDelivery = activeOrders.filter((o) => o.status === 'OUT_FOR_DELIVERY');
  for (const o of outForDelivery) {
    if (Math.random() > 0.5) {
      const progress = Math.random() * 0.002;
      o.currentLocation.lat += (o.destination.lat - o.currentLocation.lat) * progress;
      o.currentLocation.lng += (o.destination.lng - o.currentLocation.lng) * progress;
      o.currentLocation.address = 'In transit - approaching delivery address';

      await setOrder(o.id, o);
      io.to(`order:${o.id}`).emit('order:locationUpdated', {
        orderId: o.id,
        location: o.currentLocation,
      });
    }
  }
}

// Run simulation every 30 seconds
setInterval(simulateOrderUpdates, 30000);

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  
  await initializeSampleOrders();

  // ✅ FORCE ADD ORDER
  const testOrder = createSampleOrder("ORD-TEST789012");
  await setOrder("ORD-TEST789012", testOrder);

  console.log("✅ Test order added");
});
