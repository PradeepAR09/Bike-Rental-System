@echo off
echo 🔄 Resetting Bike Rental Database...
echo.

cd /d "%~dp0"
node -e "
const mysql = require('mysql2');
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root123',
    database: 'bike_rental'
});

connection.connect((err) => {
    if (err) {
        console.error('❌ Database Connection Failed:', err.message);
        process.exit(1);
    }
    console.log('✅ Connected to MySQL database');
});

const queries = [
    'DELETE FROM Payments',
    'DELETE FROM Rentals',
    'DELETE FROM Bikes',
    'DELETE FROM Customers',
    'ALTER TABLE Bikes AUTO_INCREMENT = 1',
    'ALTER TABLE Customers AUTO_INCREMENT = 1',
    'ALTER TABLE Rentals AUTO_INCREMENT = 1',
    'ALTER TABLE Payments AUTO_INCREMENT = 1'
];

let completed = 0;
queries.forEach((query, index) => {
    connection.query(query, (err) => {
        if (err) {
            console.error(\`❌ Query \${index + 1} failed:\`, err.message);
        } else {
            console.log(\`✓ Query \${index + 1} completed\`);
        }

        completed++;
        if (completed === queries.length) {
            console.log('');
            console.log('🎉 Database reset successful!');
            console.log('All data cleared and counters reset to 1.');
            connection.end();
            process.exit(0);
        }
    });
});
"

echo.
echo Press any key to exit...
pause > nul