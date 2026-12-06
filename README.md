# Wanderly — Travel Planning & Booking Platform (MERN Stack | Project 7)

Wanderly is a full-stack Indian travel planning and booking platform built with **MongoDB (Mongoose)**, **Express**, **React (Vite + Tailwind CSS)**, and **Node.js**.

## Tech Stack
- **Backend**: Node.js (ES Modules), Express, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Frontend**: React 18 (Vite), React Router v7, Tailwind CSS v3, Axios

---

## Setup Steps

### 1. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=<your-mongodb-or-atlas-connection-string>
JWT_SECRET=<your-jwt-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GST_RATE=0.05
CANCEL_WINDOW_DAYS=3
```

Seed the database (12 Indian destinations, 20 packages, 10 users, sample trips, bookings, reviews, and notifications):
```bash
npm run seed
```

Start the backend API server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:
```bash
npm run dev
```

---

## Seeded Accounts (Password: `Demo@1234`)
- **Admin**: `admin@wanderly.com`
- **Provider (Approved)**: `provider@wanderly.com`
- **Provider (Pending Verification)**: `heritage.pending@wanderly.com`
- **Traveller**: `traveller@wanderly.com`

---

## Database Schema Overview (10 Mongoose Models)
1. **User**: `name`, `email` (unique), `passwordHash` (`select: false`), `role` (`traveller` | `provider` | `admin`), `phone`, `avatarUrl`, `bio`, `isActive`, `providerProfile` (`businessName`, `description`, `website`, `verificationStatus`), `preferences` (`interests[]`, `budgetRange`, `preferredSeason`), `savedTravellers[]`.
2. **Destination**: `name`, `slug`, `state`, `region`, `shortDescription`, `description`, `coverImage`, `images[]`, `categories[]`, `bestSeason[]`, `bestTimeToVisit`, `avgBudgetPerDay`, `highlights[]`, `coordinates`, `avgRating`, `reviewCount`, `isFeatured`, `status`.
3. **Package**: `providerId`, `destinationId`, `type` (`tour` | `hotel` | `activity`), `title`, `slug`, `description`, `durationDays`, `durationNights`, `pricePerPerson`, `capacityPerDate`, `availableFrom`, `availableTo`, `blackoutDates[]`, `inclusions[]`, `exclusions[]`, `itineraryOutline[]`, `images[]`, `difficulty`, `avgRating`, `reviewCount`, `status` (`draft` | `published` | `unpublished`).
4. **Availability**: `packageId`, `date` (normalized UTC day), `bookedSeats` (unique compound index on `(packageId, date)`).
5. **Trip**: `userId`, `destinationId`, `title`, `startDate`, `endDate`, `travellers` (`adults`, `children`), `notes`, `status` (`draft` | `planned` | `booked` | `completed`), `bookingId`.
6. **ItineraryItem**: `tripId`, `userId`, `dayNumber`, `order`, `title`, `location`, `notes`, `time` (`HH:mm`), `category`, `estimatedCost`.
7. **Booking**: `bookingRef` (`WBK-YYYYMMDD-XXXX`), `userId`, `packageId`, `providerId`, `destinationId`, `tripId`, `startDate`, `endDate`, `travellers[]`, `travellerCount`, `contact`, `price` (`pricePerPerson`, `subtotal`, `taxRate`, `taxAmount`, `total`), `status` (`Pending` | `Confirmed` | `Completed` | `Cancelled` | `Rejected`), `payment` (`method`, `status`, `transactionId`, `paidAt`, `amount`, `isTest: true`), `statusHistory[]`, `cancellationReason`, `rejectionReason`.
8. **Review**: `userId`, `packageId`, `destinationId`, `bookingId` (unique per `(userId, bookingId)`), `rating`, `title`, `comment`, `isHidden`.
9. **SavedDestination**: `userId`, `destinationId` (unique compound index).
10. **Notification**: `userId`, `type`, `message`, `link`, `entityId`, `readAt`.

---

## REST API Endpoint Overview (`/api`)

### Auth & Users
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/change-password`
- `GET /api/users/me`, `PATCH /api/users/me`
- `GET /api/users/me/travellers`, `POST /api/users/me/travellers`, `PUT /api/users/me/travellers/:id`, `DELETE /api/users/me/travellers/:id`

### Destinations, Saved Places & Packages
- `GET /api/destinations`, `GET /api/destinations/featured`, `GET /api/destinations/:idOrSlug`, `GET /api/destinations/:id/reviews`
- `POST /api/destinations`, `PUT /api/destinations/:id`, `DELETE /api/destinations/:id` *(Admin)*
- `GET /api/saved`, `POST /api/saved/:destinationId`, `DELETE /api/saved/:destinationId` *(Traveller)*
- `GET /api/packages`, `GET /api/packages/mine`, `GET /api/packages/:id`, `GET /api/packages/:id/availability`, `GET /api/packages/:id/reviews`
- `POST /api/packages`, `PUT /api/packages/:id`, `PATCH /api/packages/:id/status`, `DELETE /api/packages/:id`

### Trips, Itineraries, Bookings & Reviews
- `GET /api/trips`, `POST /api/trips`, `GET /api/trips/:id`, `PUT /api/trips/:id`, `DELETE /api/trips/:id`
- `GET /api/trips/:tripId/itinerary`, `POST /api/trips/:tripId/itinerary`, `PUT /api/trips/:tripId/itinerary/:itemId`, `DELETE /api/trips/:tripId/itinerary/:itemId`
- `POST /api/bookings/quote`, `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/provider`, `GET /api/bookings/:id`
- `PATCH /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/confirm`, `PATCH /api/bookings/:id/reject`, `PATCH /api/bookings/:id/complete`
- `GET /api/reviews/mine`, `POST /api/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id`

### Notifications, Provider & Admin
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `GET /api/provider/stats`
- `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `PATCH /api/admin/providers/:id/verification`, `DELETE /api/admin/users/:id`
- `GET /api/admin/bookings`, `PATCH /api/admin/bookings/:id/status`, `GET /api/admin/packages`, `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id/hide`

---

## Key Features & Rules
- **Role-Based Access Control**: Traveller, Provider (admin-approved before publishing packages), and Admin (seeded only; blocked on public registration).
- **Atomic Booking Engine**: Seat reservation via atomic `Availability.findOneAndUpdate` upsert, server-side INR + 5% GST calculation, duplicate booking prevention (`409`), and cancellation window enforcement (`CANCEL_WINDOW_DAYS`).
- **Checkout & Payment Flow**: Supports UPI, Card, and Net Banking checkout with atomic seat reservation and INR pricing.
- **Trip Planner & Itineraries**: Day-by-day activities ordered by `(dayNumber, order)` with optional trip-to-booking synchronization.
- **In-App Notifications & Reviews**: Status changes notify the counterparty; verified reviews on `Completed` bookings recalculate `avgRating` and `reviewCount` on both `Package` and `Destination`.

## Image Source Attributions
All destination and package photography is loaded via static [Unsplash](https://unsplash.com) URLs (`images.unsplash.com`).
