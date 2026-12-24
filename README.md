# BookIN - Sports Venue Booking Platform

## Project Overview
BookIN is a MERN-stack web application that allows customers to discover sports venues, check availability, and book facilities online. Venue owners can manage their venues and bookings, while administrators oversee platform users and venue approvals.

## Features
- Customer registration and login
- Role-based access for customers, venue owners, and administrators
- Browse and search approved sports venues
- Venue details and multiple image galleries
- Venue booking with date and time availability checks
- Customer booking history
- Venue owner dashboard and booking management
- Admin dashboard and venue approval
- Venue management and photo uploads

## Technology Stack
- Frontend: React, Vite, CSS
- Backend: Node.js, Express.js
- Database: MongoDB and Mongoose
- Authentication: JWT and bcrypt
- File uploads: Multer

## Project Structure
```text
BookIN/
├── client/
├── server/
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository
```bash
git clone https://github.com/kcsarun01/BookIN.git
cd BookIN
```

### 2. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file inside the server folder using `.env.example` as a template.

Configure:
- PORT
- MONGO_URI
- JWT_SECRET

Start the backend:
```bash
npm start
```

### 3. Frontend Setup
Open another terminal:
```bash
cd client
npm install
npm run dev
```

Open the local URL provided by Vite.

## Environment Variables
See `server/.env.example` for the required environment variable names. Never commit real credentials.

## Testing
- Frontend production build: passed using `npm run build`.
- Backend syntax check: passed using `node --check server.js`.
- MongoDB connection: successfully verified.
- Manual functional testing: results to be documented after completing workflow checks.

## Known Limitations
- Automated test coverage has not yet been demonstrated.
- Booking availability and booking creation should be strengthened against simultaneous booking requests.
- The dependency audit reports two moderate vulnerabilities involving minimatch through nodemon.

## AI-Assisted Development
Document 3-5 genuine Code0 activities here. For each activity, explain:
- What Code0 helped with.
- What you independently verified.
- The final outcome.

Only include activities actually performed using Code0.
## Application Screenshots

### Home Page
![Home Page](screenshots/home-page.png)

### Login
![Login](screenshots/login.png)

### Registration
![Registration](screenshots/register.png)

### Venue Browsing
![Venue Browsing](screenshots/venue-browsing.png)

### Venue Details
![Venue Details](screenshots/venue-details.png)

### Venue Booking
![Venue Booking](screenshots/venue-booking-time.png)

### Customer Dashboard
![Customer Dashboard](screenshots/customer-dashboard.png)

### Owner Dashboard
![Owner Dashboard](screenshots/owner-dashboard.png)

### Owner Booking Managemen![Owner Booking Management](screenshots/owner-booking-management.png.png)

### Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)