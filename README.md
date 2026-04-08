# 🚚 Real-Time Order Tracking System

A production-ready e-commerce order tracking system with real-time updates, interactive maps, and delivery ETA calculations.

## ✨ Features

- **✔ Real-Time Order Status Sync** - Live updates via WebSocket (Socket.IO)
- **✔ High Traffic Handling** - Redis-backed storage with connection pooling
- **✔ Delivery ETA** - Dynamic ETA calculations based on order status
- **📍 Interactive Maps** - Live package location with Leaflet
- **🎨 Modern UI** - Beautiful, responsive design with Tailwind CSS
- **👑 Admin Dashboard** - Manage orders and update statuses

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Docker (optional, for Redis)

### Local Development

1. **Clone and install dependencies:**

```bash
# Server
cd server
cp .env.example .env
npm install

# Client (new terminal)
cd client
npm install
