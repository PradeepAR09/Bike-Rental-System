function show(sectionId) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active");
    });
    document.getElementById(sectionId).classList.add("active");

    document.querySelectorAll(".sidebar button").forEach(button => {
        button.classList.remove("active");
        if (button.getAttribute("onclick") === `show('${sectionId}')`) {
            button.classList.add("active");
        }
    });

    if (sectionId === "dashboard") {
        loadDashboard();
    }
    if (sectionId === "manage") {
        loadRentals();
        loadCustomers();
        loadBikes();
    }
}

async function apiCall(url, method = "GET", data = null) {
    const options = { method, headers: { "Content-Type": "application/json" } };
    if (data) options.body = JSON.stringify(data);
    try {
        const response = await fetch(url, options);
        const json = await response.json();
        if (!response.ok) {
            return { error: json.error || json.message || "Request failed" };
        }
        return json;
    } catch (error) {
        return { error: error.message || "Network error" };
    }
}

function showMessage(text, type = "success") {
    const message = document.getElementById("message");
    if (!text) {
        message.className = "message hidden";
        message.innerText = "";
        return;
    }
    message.className = `message ${type}`;
    message.innerText = text;
    setTimeout(() => {
        message.className = "message hidden";
    }, 4200);
}

function setResult(id, text, type = "success") {
    const target = document.getElementById(id);
    if (!target) return;
    target.innerText = text;
    target.style.color = type === "success" ? "#065f46" : "#b91c1c";
}

async function loadInitialData() {
    const bikes = await apiCall("/available-bikes");
    const bikeSelect = document.getElementById("bikeId");
    bikeSelect.innerHTML = "";
    if (!bikes || bikes.error || bikes.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No bikes available";
        bikeSelect.appendChild(option);
    } else {
        bikes.forEach(b => {
            const option = document.createElement("option");
            option.value = b.bike_id;
            option.textContent = b.bike_name;
            bikeSelect.appendChild(option);
        });
    }

    const customers = await apiCall("/customers");
    const custSelect = document.getElementById("custId");
    custSelect.innerHTML = "";
    if (!customers || customers.error || customers.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No customers found";
        custSelect.appendChild(option);
    } else {
        customers.forEach(c => {
            const option = document.createElement("option");
            option.value = c.customer_id;
            option.textContent = c.name;
            custSelect.appendChild(option);
        });
    }
}

async function addBike() {
    const bikeName = document.getElementById("bikeName").value.trim();
    if (!bikeName) {
        setResult("bikeResult", "Please enter a bike name.", "error");
        return;
    }
    const result = await apiCall("/add-bike", "POST", { bike_name: bikeName });
    if (result.error) {
        setResult("bikeResult", result.error, "error");
        return;
    }
    setResult("bikeResult", result.message || "Bike added successfully.");
    document.getElementById("bikeName").value = "";
    await loadInitialData();
    await loadDashboard();
    showMessage(result.message || "Bike added successfully.", "success");
}

async function addCustomer() {
    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    if (!name || !phone) {
        setResult("customerResult", "Please enter both name and phone.", "error");
        return;
    }
    const result = await apiCall("/add-customer", "POST", { name, phone });
    if (result.error) {
        setResult("customerResult", result.error, "error");
        return;
    }
    setResult("customerResult", result.message || "Customer added successfully.");
    document.getElementById("name").value = "";
    document.getElementById("phone").value = "";
    await loadInitialData();
    showMessage(result.message || "Customer added successfully.", "success");
}

async function rentBike() {
    const bike_id = document.getElementById("bikeId").value;
    const customer_id = document.getElementById("custId").value;
    const rent_date = document.getElementById("rentDate").value;
    if (!bike_id || !customer_id || !rent_date) {
        setResult("rentalResult", "Please select bike, customer, and rent date.", "error");
        return;
    }
    const result = await apiCall("/rent-bike", "POST", { bike_id, customer_id, rent_date });
    if (result.error) {
        setResult("rentalResult", result.error, "error");
        return;
    }
    setResult("rentalResult", result.message || "Bike rented successfully.");
    document.getElementById("rentDate").value = "";
    await loadInitialData();
    await loadDashboard();
    showMessage(result.message || "Bike rented successfully.", "success");
}

async function returnBike() {
    const rental_id = document.getElementById("rentalId").value;
    const return_date = document.getElementById("returnDate").value;
    if (!rental_id || !return_date) {
        setResult("returnResult", "Please enter rental ID and return date.", "error");
        return;
    }
    const result = await apiCall("/return-bike", "POST", { rental_id, return_date });
    if (result.error) {
        setResult("returnResult", result.error, "error");
        return;
    }
    setResult("returnResult", result.message || "Bike returned successfully.");
    document.getElementById("rentalId").value = "";
    document.getElementById("returnDate").value = "";
    await loadInitialData();
    await loadDashboard();
    showMessage(result.message || "Bike returned successfully.", "success");
}

async function makePayment() {
    const rental_id = document.getElementById("payRentalId").value;
    if (!rental_id) {
        setResult("paymentResult", "Please enter rental ID.", "error");
        return;
    }
    const result = await apiCall("/make-payment", "POST", { rental_id });
    if (result.error) {
        setResult("paymentResult", result.error, "error");
        return;
    }
    setResult("paymentResult", result.message || "Payment processed successfully.");
    document.getElementById("payRentalId").value = "";
    await loadDashboard();
    showMessage(result.message || "Payment processed successfully.", "success");
}

async function resetDatabase() {
    if (!confirm("This will clear all bikes, customers, rentals, and payments. Continue?")) {
        return;
    }
    const result = await apiCall("/reset-database", "POST");
    if (result.error) {
        showMessage(result.error, "error");
        return;
    }
    showMessage(result.message || "Database reset successfully.", "success");
    await loadInitialData();
    await loadDashboard();
    const activeSection = document.querySelector(".section.active");
    if (activeSection && activeSection.id === "manage") {
        await loadManageData();
    }
}

async function loadDashboard() {
    const [available, rented, revenue, customers, rentals] = await Promise.all([
        apiCall("/available-bikes"),
        apiCall("/rented-bikes"),
        apiCall("/revenue"),
        apiCall("/customers"),
        apiCall("/all-rentals")
    ]);

    const availableCount = Array.isArray(available) ? available.length : 0;
    const rentedCount = Array.isArray(rented) ? rented.length : 0;
    const totalCustomers = Array.isArray(customers) ? customers.length : 0;
    const totalRevenue = revenue && !revenue.error ? revenue.totalRevenue : 0;

    document.getElementById("availableBikes").innerText = availableCount;
    document.getElementById("rentedBikes").innerText = rentedCount;
    document.getElementById("totalBikes").innerText = availableCount + rentedCount;
    document.getElementById("totalCustomers").innerText = totalCustomers;
    document.getElementById("revenue").innerText = `₹${totalRevenue}`;
    await loadAvailableBikes();
    await loadRentedBikes();
}

async function loadAvailableBikes() {
    const bikes = await apiCall("/available-bikes");
    const container = document.getElementById("availableList");
    container.innerHTML = "";
    if (!bikes || bikes.error || bikes.length === 0) {
        container.innerText = "No available bikes.";
        return;
    }
    const list = document.createElement("div");
    list.className = "small-list";
    bikes.forEach(b => {
        const item = document.createElement("div");
        item.className = "list-item";
        item.textContent = `${b.bike_name} (ID: ${b.bike_id})`;
        list.appendChild(item);
    });
    container.appendChild(list);
}

async function loadRentedBikes() {
    const bikes = await apiCall("/rented-bikes");
    const container = document.getElementById("rentedList");
    container.innerHTML = "";
    if (!bikes || bikes.error || bikes.length === 0) {
        container.innerText = "No rented bikes.";
        return;
    }
    const list = document.createElement("div");
    list.className = "small-list";
    bikes.forEach(b => {
        const item = document.createElement("div");
        item.className = "list-item";
        item.textContent = `${b.bike_name} (ID: ${b.bike_id})`;
        list.appendChild(item);
    });
    container.appendChild(list);
}

async function loadCustomers() {
    const customers = await apiCall("/customers");
    const tbody = document.querySelector("#customersTable tbody");
    tbody.innerHTML = "";
    if (!customers || customers.error || customers.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="3" style="text-align:center; padding: 16px; color: #94a3b8;">No customers found.</td>`;
        tbody.appendChild(row);
        return;
    }
    customers.forEach(c => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${c.customer_id}</td>
            <td>${c.name}</td>
            <td>${c.phone}</td>
        `;
        tbody.appendChild(row);
    });
}

async function loadBikes() {
    const bikes = await apiCall("/all-bikes");
    const tbody = document.querySelector("#bikesTable tbody");
    tbody.innerHTML = "";
    if (!bikes || bikes.error || bikes.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="3" style="text-align:center; padding: 16px; color: #94a3b8;">No bikes found.</td>`;
        tbody.appendChild(row);
        return;
    }
    bikes.forEach(b => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${b.bike_id}</td>
            <td>${b.bike_name}</td>
            <td>${b.status}</td>
        `;
        tbody.appendChild(row);
    });
}

async function loadManageData() {
    await Promise.all([loadRentals(), loadCustomers(), loadBikes()]);
}

async function loadRentals() {
    const rentals = await apiCall("/all-rentals");
    const tbody = document.querySelector("#rentalsTable tbody");
    tbody.innerHTML = "";
    if (!rentals || rentals.error || rentals.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="7" style="text-align:center; padding: 16px; color: #6b7280;">No rentals found.</td>`;
        tbody.appendChild(row);
        return;
    }
    rentals.forEach(r => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${r.rental_id}</td>
            <td>${r.bike_name}</td>
            <td>${r.customer_name}</td>
            <td>${r.rent_date}</td>
            <td>${r.return_date || "-"}</td>
            <td>${r.amount || "-"}</td>
            <td>${r.status}</td>
        `;
        tbody.appendChild(row);
    });
}

window.onload = async () => {
    await loadInitialData();
    await loadDashboard();
};