const mysql = require("mysql2");

const db = mysql.createConnection({

    host: "localhost",
    user: "root",
    password: "root123",
    database: "bike_rental"

});

db.connect((err) => {

    if (err) {

        console.log("Database Connection Failed");
        console.log(err.message);

    } else {

        console.log("Connected to MySQL Database");

    }

});

module.exports = db;