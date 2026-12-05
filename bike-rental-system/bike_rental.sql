CREATE DATABASE bike_rental;

USE bike_rental;

CREATE TABLE Bikes (

    bike_id INT AUTO_INCREMENT PRIMARY KEY,
    bike_name VARCHAR(100),
    status VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

CREATE TABLE Customers (

    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

CREATE TABLE Rentals (

    rental_id INT AUTO_INCREMENT PRIMARY KEY,

    bike_id INT,
    customer_id INT,

    rent_date DATE,
    return_date DATE,

    amount DECIMAL(10,2),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (bike_id)
    REFERENCES Bikes(bike_id),

    FOREIGN KEY (customer_id)
    REFERENCES Customers(customer_id)

);

CREATE TABLE Payments (

    payment_id INT AUTO_INCREMENT PRIMARY KEY,

    rental_id INT,

    amount DECIMAL(10,2),

    payment_date DATE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (rental_id)
    REFERENCES Rentals(rental_id)

);