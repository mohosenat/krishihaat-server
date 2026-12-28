# 🌱 KrishiHaat – Backend

**Farm-to-Home Harvest Pre-Order Platform**

KrishiHaat is a role-based agricultural marketplace backend that powers a digital pre-order platform connecting verified farmer groups directly with buyers across Bangladesh. It provides RESTful APIs for managing users, crops, harvest batches, orders, payments, and AI-powered assistance.

**Live Website:** https://krishihaat-client-two.vercel.app/

## ✨ Key Features

- **Authentication & Authorization:** Secure authentication and role-based access for Buyers, Operators, and Admins.
- **Operator Verification:** Admin-controlled operator verification before harvest batch publishing.
- **Crop Management:** Complete crop management with create, read, update, and delete operations.
- **Harvest Batch Management:** Create, update, retrieve, and manage harvest batches and their availability.
- **Pre-Order Management:** Handle buyer pre-orders, order validation, and order status updates.
- **Payment Processing:** Manage online payments and transaction records through Stripe.
- **Order & Batch Synchronization:** Update batch availability based on confirmed orders and manage order progress.
- **AI-Powered Assistance:** Integrate Google Gemini to generate conversational responses for agricultural and marketplace-related queries.
- **Dashboard Analytics:** Generate Operator and Admin statistics using MongoDB aggregation pipelines.
- **Centralized Error Handling:** Maintain consistent error handling and structured API responses.

## 🛠️ Technology Stack

| Category        | Technologies          |
| --------------- | --------------------- |
| Runtime         | Node.js               |
| Framework       | Express.js            |
| Language        | TypeScript            |
| Database        | MongoDB               |
| ODM             | Mongoose              |
| Database Driver | MongoDB Native Driver |
| Authentication  | Better Auth           |
| AI              | Google Gemini         |
| Payment         | Stripe                |

## ⚙️ Getting Started

### Prerequisites

- Node.js (LTS)
- npm
- MongoDB database

### Installation

```bash id="m7wj9d"
git clone <BACKEND_REPOSITORY_URL>
cd krishihaat-server
npm install
```

### Environment Configuration

Create a `.env` file in the root directory and configure the required environment variables.

```env id="9x7q4v"
PORT=your_server_port
MONGODB_URI=your_mongodb_connection_string
```

Configure the remaining authentication, payment, AI, and application variables according to your backend environment setup.

### Run Development Server

```bash id="f1vh9z"
npm run dev
```

### Production Build

```bash id="4t6d7e"
npm run build
npm start
```

## 🤖 AI Integration

KrishiHaat integrates **Google Gemini AI** to provide intelligent conversational assistance.

The backend AI service processes user queries and generates responses related to agricultural information, harvests, and marketplace guidance, making the platform more helpful and interactive.

## 🗄️ Database & Analytics

MongoDB powers the platform's data management.

- Mongoose for structured database operations.
- MongoDB Native Driver for authentication-related database integration.
- Aggregation pipelines using `$match`, `$group`, and `$sum` for dashboard statistics.

## 🔗 Related Project

**Frontend:** https://krishihaat-client-two.vercel.app/

**Frontend Repository:** https://github.com/mohosenat/krishihaat-client

## © License & Ownership

© 2026 Mohosenat Jahan. All rights reserved.

Designed, developed, and maintained by **Mohosenat Jahan** as an individual project.
