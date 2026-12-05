# Bike Rental System - Setup Guide

## Database Setup

### Step 1: Create the Database
Run the SQL script to create the database and tables:

```bash
mysql -u root -p < bike_rental.sql
```

Or copy and paste the SQL from `bike_rental.sql` into your MySQL client.

### Step 2: Verify Database Connection
Edit `db.js` to match your MySQL credentials:

```javascript
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root123", // Change if needed
    database: "bike_rental"
});
```

## Installation & Running

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Start the Server
```bash
npm start
```

The server will run on **http://localhost:3000**

## Database Schema

### Bikes Table
- `bike_id` - Auto-generated ID
- `bike_name` - Name of the bike
- `status` - 'available' or 'rented'
- `created_at` - Timestamp

### Customers Table
- `customer_id` - Auto-generated ID
- `name` - Customer name
- `phone` - Phone number
- `created_at` - Timestamp

### Rentals Table
- `rental_id` - Auto-generated ID (shown to user)
- `bike_id` - Reference to bike
- `customer_id` - Reference to customer
- `rent_date` - When rental started
- `return_date` - When rental ended
- `amount` - Total cost (₹200/day)
- `created_at` - Timestamp

### Payments Table
- `payment_id` - Auto-generated ID
- `rental_id` - Reference to rental
- `amount` - Payment amount
- `payment_date` - When payment was made
- `status` - 'pending' or 'completed'
- `created_at` - Timestamp

## Features

✅ **ID Generation**: All entities (Bikes, Customers, Rentals) get auto-generated IDs
✅ **Error Handling**: Comprehensive error handling on backend and frontend
✅ **Input Validation**: All user inputs are validated
✅ **Responsive UI**: Modern, mobile-friendly interface
✅ **Real-time Feedback**: Generated IDs are displayed to users

## API Endpoints

- `POST /add-bike` - Add new bike (returns bike_id)
- `POST /add-customer` - Add new customer (returns customer_id)
- `GET /available-bikes` - List available bikes
- `GET /rented-bikes` - List rented bikes
- `GET /customers` - List all customers
- `POST /rent-bike` - Rent a bike (returns rental_id)
- `POST /return-bike` - Return a rented bike
- `POST /make-payment` - Process payment

## Troubleshooting

If the server doesn't start:
1. Check MySQL is running
2. Verify database credentials in `db.js`
3. Run `bike_rental.sql` to create tables
4. Check port 3000 isn't already in use
