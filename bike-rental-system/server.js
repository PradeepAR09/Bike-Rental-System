const express = require("express");
const cors = require("cors");
const fs = require("fs");
const db = require("./db");
const path = require("path");

const app = express();
const frontendInputsPath = path.join(__dirname, "frontend_input_data.json");

async function saveFrontendInput(route, data) {
    const entry = {
        timestamp: new Date().toISOString(),
        route,
        source: 'body',
        data
    };

    try {
        const existing = await fs.promises.readFile(frontendInputsPath, "utf8");
        const items = existing ? JSON.parse(existing) : [];
        if (!Array.isArray(items)) {
            throw new Error("frontend_input_data.json is not an array");
        }
        items.push(entry);
        await fs.promises.writeFile(frontendInputsPath, JSON.stringify(items, null, 2), "utf8");
    } catch (err) {
        if (err.code === 'ENOENT') {
            await fs.promises.writeFile(frontendInputsPath, JSON.stringify([entry], null, 2), "utf8");
        } else {
            console.error("Failed to save frontend input data:", err.message);
        }
    }
}

app.use(express.json());
app.use(cors());
app.use(async (req, res, next) => {
    if (req.method === "POST" && req.body && Object.keys(req.body).length > 0) {
        const route = `${req.method} ${req.path}`;
        try {
            await saveFrontendInput(route, req.body);
        } catch (err) {
            console.error("Failed to save frontend input data:", err.message);
        }
    }
    next();
});
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public/index.html"));
});


// ADD BIKE
app.post("/add-bike", (req, res) => {
    
    const bikeName = req.body.bike_name;

    if (!bikeName || bikeName.trim().length < 2) {
        return res.status(400).json({
            error: "Bike name must be at least 2 characters long."
        });
    }

    db.query(
        "INSERT INTO Bikes (bike_name, status) VALUES (?, 'available')",
        [bikeName.trim()],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                success: true,
                message: "Bike Added",
                id: result.insertId
            });

        }
    );

});


// ADD CUSTOMER
app.post("/add-customer", (req, res) => {

    const { name, phone } = req.body;

    if (!name || !phone) {

        return res.status(400).json({
            error: "Name and phone required"
        });

    }

    db.query(
        "INSERT INTO Customers (name, phone) VALUES (?, ?)",
        [name, phone],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                success: true,
                message: "Customer Added",
                id: result.insertId
            });

        }
    );

});


// AVAILABLE BIKES
app.get("/available-bikes", (req, res) => {

    db.query(
        "SELECT * FROM Bikes WHERE status='available'",
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results || []);

        }
    );

});


// RENTED BIKES
app.get("/rented-bikes", (req, res) => {

    db.query(
        "SELECT * FROM Bikes WHERE status='rented'",
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results || []);

        }
    );

});


// CUSTOMERS
app.get("/customers", (req, res) => {

    db.query(
        "SELECT * FROM Customers",
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results || []);

        }
    );

});


// ALL BIKES
app.get("/all-bikes", (req, res) => {

    db.query(
        "SELECT * FROM Bikes ORDER BY bike_id DESC",
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results || []);

        }
    );

});


// ALL RENTALS
app.get("/all-rentals", (req, res) => {

    db.query(
        `SELECT 
            r.rental_id,
            b.bike_name,
            c.name AS customer_name,
            r.rent_date,
            r.return_date,
            r.amount,
            IF(r.return_date IS NULL,'active','completed') AS status
        FROM Rentals r
        JOIN Bikes b ON r.bike_id = b.bike_id
        JOIN Customers c ON r.customer_id = c.customer_id
        ORDER BY r.rental_id DESC`,
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results || []);

        }
    );

});


// RENT BIKE
app.post("/rent-bike", (req, res) => {

    const {
        bike_id,
        customer_id,
        rent_date
    } = req.body;

    if (!bike_id || !customer_id || !rent_date) {

        return res.status(400).json({
            error: "Missing fields"
        });

    }

    const parsedRentDate = new Date(rent_date);
    if (Number.isNaN(parsedRentDate.getTime())) {
        return res.status(400).json({
            error: "Invalid rent date format. Use YYYY-MM-DD."
        });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    parsedRentDate.setHours(0, 0, 0, 0);
    if (parsedRentDate < today) {
        return res.status(400).json({
            error: "Rent date must be today or a future date."
        });
    }

    db.query(
        "INSERT INTO Rentals (bike_id, customer_id, rent_date) VALUES (?, ?, ?)",
        [bike_id, customer_id, rent_date],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            db.query(
                "UPDATE Bikes SET status='rented' WHERE bike_id=?",
                [bike_id],
                (err2) => {

                    if (err2) {
                        return res.status(500).json({
                            error: err2.message
                        });
                    }

                    res.json({
                        success: true,
                        message: "Bike Rented",
                        rentalId: result.insertId
                    });

                }
            );

        }
    );

});


// RETURN BIKE
app.post("/return-bike", (req, res) => {

    const {
        rental_id,
        return_date
    } = req.body;

    if (!rental_id || !return_date) {
        return res.status(400).json({
            error: "Rental ID and return date are required."
        });
    }

    const parsedReturnDate = new Date(return_date);
    if (Number.isNaN(parsedReturnDate.getTime())) {
        return res.status(400).json({
            error: "Invalid return date format. Use YYYY-MM-DD."
        });
    }

    db.query(
        "SELECT * FROM Rentals WHERE rental_id=?",
        [rental_id],
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            if (!results || results.length === 0) {
                return res.status(404).json({
                    error: "Rental not found."
                });
            }

            const rental = results[0];

            if (rental.return_date) {
                return res.status(400).json({
                    error: "This rental has already been returned."
                });
            }

            const rentDate = new Date(rental.rent_date);
            rentDate.setHours(0, 0, 0, 0);
            parsedReturnDate.setHours(0, 0, 0, 0);

            if (parsedReturnDate < rentDate) {
                return res.status(400).json({
                    error: "Return date cannot be before the rent date."
                });
            }

            const days = Math.max(
                1,
                Math.ceil(
                    (parsedReturnDate - rentDate) /
                    (1000 * 60 * 60 * 24)
                )
            );

            const amount = days * 200;

            db.query(
                "UPDATE Rentals SET return_date=?, amount=? WHERE rental_id=?",
                [return_date, amount, rental_id],
                (err2) => {

                    if (err2) {
                        return res.status(500).json({
                            error: err2.message
                        });
                    }

                    db.query(
                        "UPDATE Bikes SET status='available' WHERE bike_id=?",
                        [rental.bike_id],
                        (err3) => {

                            if (err3) {
                                return res.status(500).json({
                                    error: err3.message
                                });
                            }

                            res.json({
                                success: true,
                                message: `Returned ₹${amount}`,
                                amount
                            });

                        }
                    );

                }
            );

        }
    );

});


// PAYMENT
app.post("/make-payment", (req, res) => {

    const { rental_id } = req.body;

    if (!rental_id) {
        return res.status(400).json({
            error: "Rental ID is required."
        });
    }

    db.query(
        "SELECT amount, return_date FROM Rentals WHERE rental_id=?",
        [rental_id],
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            if (!results || results.length === 0) {
                return res.status(404).json({
                    error: "Rental not found."
                });
            }

            const rental = results[0];

            if (!rental.return_date) {
                return res.status(400).json({
                    error: "Payment can only be made after the bike has been returned."
                });
            }

            if (rental.amount == null) {
                return res.status(400).json({
                    error: "Return amount is not calculated yet."
                });
            }

            db.query(
                "SELECT COUNT(*) AS count FROM Payments WHERE rental_id=?",
                [rental_id],
                (err2, paymentResults) => {
                    if (err2) {
                        return res.status(500).json({
                            error: err2.message
                        });
                    }

                    if (paymentResults[0].count > 0) {
                        return res.status(400).json({
                            error: "Payment has already been made for this rental."
                        });
                    }

                    db.query(
                        "INSERT INTO Payments (rental_id, amount, payment_date) VALUES (?, ?, CURDATE())",
                        [rental_id, rental.amount],
                        (err3) => {

                            if (err3) {
                                return res.status(500).json({
                                    error: err3.message
                                });
                            }

                            res.json({
                                success: true,
                                message: `Payment Done ₹${rental.amount}`
                            });

                        }
                    );
                }
            );

        }
    );

});


// REVENUE
app.get("/revenue", (req, res) => {

    db.query(
        "SELECT IFNULL(SUM(amount),0) AS totalRevenue FROM Payments",
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(results[0]);

        }
    );

});


// RESET DATABASE
app.post("/reset-database", (req, res) => {
    const queries = [
        "DELETE FROM Payments",
        "DELETE FROM Rentals",
        "DELETE FROM Bikes",
        "DELETE FROM Customers",
        "ALTER TABLE Bikes AUTO_INCREMENT = 1",
        "ALTER TABLE Customers AUTO_INCREMENT = 1",
        "ALTER TABLE Rentals AUTO_INCREMENT = 1",
        "ALTER TABLE Payments AUTO_INCREMENT = 1"
    ];
    // Run queries sequentially and temporarily disable foreign key checks
    const runQuery = (q) => new Promise((resolve, reject) => {
        db.query(q, (err) => {
            if (err) return reject(err);
            resolve();
        });
    });

    (async () => {
        try {
            await runQuery('SET FOREIGN_KEY_CHECKS=0');
            for (const q of queries) {
                await runQuery(q);
            }
            await runQuery('SET FOREIGN_KEY_CHECKS=1');
            return res.json({ success: true, message: 'Database reset successfully. All records cleared.' });
        } catch (err) {
            console.error('Reset error:', err.message);
            try { await runQuery('SET FOREIGN_KEY_CHECKS=1'); } catch (e) {}
            return res.status(500).json({ error: err.message || 'Reset failed' });
        }
    })();
});


// START SERVER
app.listen(3000, () => {

    console.log("Server running on http://localhost:3000");

});