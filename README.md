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
git clone YOUR_GITHUB_REPOSITORY_URL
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

## Screenshots
Add screenshots of:
- Login and registration
- Venue browsing
- Venue details and photo gallery
- Booking workflow
- Customer dashboard
- Venue owner dashboard
- Admin dashboard

## Author
BookIN - MERN Sports Venue Booking Application

## Application Screenshots

### Home Page
![BookIN Home Page](screenshots/Screenshot%202026-12-24%20223652.png)

### Login and Registration
![Login and Registration](screenshots/Screenshot%202026-12-24%20223717.png)

### Venue Browsing
![Venue Browsing](screenshots/Screenshot%202026-12-24%20223740.png)

### Venue Details
![Venue Details](screenshots/Screenshot%202026-12-24%20223800.png)

### Booking
![Booking](screenshots/Screenshot%202026-12-24%20223910.png)

### Customer Dashboard
![Customer Dashboard](screenshots/Screenshot%202026-12-24%20223924.png)

### Owner Dashboard
![Owner Dashboard](screenshots/Screenshot%202026-12-24%20224035.png)

### Admin Dashboard
![Admin Dashboard](screenshots/Screenshot%202026-12-24%20224123.png)