# BookIN - Sports Venue Booking Platform

## Project Overview

BookIN is a MERN-stack web application that allows customers to find sports venues, check availability and book facilities online. Venue owners can manage their venues and bookings, while administrators manage users and approve venue registrations.

The main aim of BookIN is to make it easier for customers to find and book sports facilities through one platform.

## Features

- Customer registration and login
- Role-based access for customers, venue owners and administrators
- Browse and search approved sports venues
- Venue details with multiple images
- Booking venues by selecting dates and available time slots
- Customer booking history
- Venue owner dashboard
- Owner booking management
- Venue creation and management
- Venue image uploads
- Admin dashboard
- Admin approval of venue owners and venues

## Technology Stack

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB and Mongoose
- **Authentication:** JWT and bcrypt
- **File uploads:** Multer
- **HTTP requests:** Axios

## Project Structure

```text
BookIN/
├── client/
├── server/
├── screenshots/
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

Open a terminal and run:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder. Use `.env.example` as a reference.

Add the required environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm start
```

### 3. Frontend Setup

Open another terminal and run:

```bash
cd client
npm install
npm run dev
```

Open the local URL provided by Vite in your browser.

## Environment Variables

The backend requires the following environment variables:

- `PORT` - Backend server port
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - Secret used for JWT authentication

See `server/.env.example` for the variable names.

Real credentials should be kept in the local `.env` file and should never be uploaded to GitHub.

## Testing and Verification

The following checks have been completed:

- Frontend production build completed successfully using `npm run build`.
- Backend syntax checked successfully using `node --check server.js`.
- MongoDB connection tested successfully.
- The application was started locally with the frontend and backend running.

Automated test coverage has not yet been demonstrated.

## Known Limitations

- Automated tests have not yet been added.
- Booking availability and booking creation could be improved to prevent overlapping bookings when multiple customers try to book the same slot at the same time.
- The dependency audit reported two moderate vulnerabilities involving `minimatch` through `nodemon`.

## AI-Assisted Development

I used CodeZero during the review and development of BookIN to help me understand parts of the application and examine the existing code.

### Activity 1: Understanding the Application Structure

I asked CodeZero to analyse my BookIN project without changing any files. It examined the backend and frontend code and explained how the different parts of the application work together.

It helped me understand the API routes, booking-related models, JWT authentication and how the frontend communicates with the backend using Axios.

I then checked the findings against the project files to make sure I understood the structure correctly. This helped me get a clearer picture of how the application works.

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

### Owner Booking Management

![Owner Booking Management](screenshots/owner-booking-management.png.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

## Project Repository

GitHub: https://github.com/kcsarun01/BookIN