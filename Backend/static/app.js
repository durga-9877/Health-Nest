/*************************
 PAGE NAVIGATION (SAFE)
*************************/
function showPage(id) {
    document.querySelectorAll(".page").forEach(p => {
        p.style.display = "none";
    });

    const page = document.getElementById(id);
    if (!page) {
        console.error("Page not found:", id);
        return;
    }
    page.style.display = "block";
}

/*************************
 INITIAL LOAD
*************************/
document.addEventListener("DOMContentLoaded", () => {
    showPage("landing-page");
    renderAppointments();
});

/*************************
 PATIENT REGISTER
*************************/
function patientRegister() {
    const name = document.getElementById("reg-name");
    const age = document.getElementById("reg-age");
    const email = document.getElementById("reg-email");
    const password = document.getElementById("reg-password");

    if (!name || !email || !password) {
        alert("Form error. Refresh page.");
        return;
    }

    if (!name.value || !email.value || !password.value) {
        alert("Please fill all fields");
        return;
    }

    const patients = JSON.parse(localStorage.getItem("patients") || "[]");

    if (patients.find(p => p.email === email.value)) {
        alert("Email already registered. Please login.");
        showPage("patient-login");
        return;
    }

    patients.push({
        name: name.value,
        age: age.value,
        email: email.value,
        password: password.value
    });

    localStorage.setItem("patients", JSON.stringify(patients));

    alert("Registration successful");
    showPage("patient-login");
}

/*************************
 PATIENT LOGIN
*************************/
function patientLogin() {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const patients = JSON.parse(localStorage.getItem("patients") || "[]");
    const user = patients.find(
        p => p.email === email && p.password === password
    );

    if (!user) {
        alert("Invalid login details");
        return;
    }

    localStorage.setItem("loggedPatient", JSON.stringify(user));
    showPage("patient-dashboard");
}

/*************************
 LOGOUT
*************************/
function logout() {
    localStorage.clear();
    showPage("landing-page");
}

/*************************
 STATE → CITY MAP
*************************/
const stateCityMap = {
    "Andhra Pradesh": ["Nellore", "Tirupati", "Vijayawada"],
    "Telangana": ["Hyderabad", "Warangal"],
    "Tamil Nadu": ["Chennai", "Madurai"],
    "Karnataka": ["Bangalore", "Mysore"],
    "Kerala": ["Kochi", "Trivandrum"]
};

function loadCities() {
    const state = document.getElementById("state-select").value;
    const citySelect = document.getElementById("city-select");

    citySelect.innerHTML = `<option value="">Select City</option>`;
    if (!stateCityMap[state]) return;

    stateCityMap[state].forEach(city => {
        const opt = document.createElement("option");
        opt.value = city;
        opt.textContent = city;
        citySelect.appendChild(opt);
    });
}

/*************************
 GOOGLE MAPS
*************************/
function openHospitals() {
    const city = document.getElementById("city-select").value;
    if (!city) {
        alert("Select city first");
        return;
    }
    window.open(
        `https://www.google.com/maps/search/hospitals+in+${city}`,
        "_blank"
    );
}

/*************************
 AI SUGGESTION
*************************/
document.getElementById("appt-reason")?.addEventListener("input", () => {
    const reason = document.getElementById("appt-reason").value.toLowerCase();
    const box = document.getElementById("ai-box");
    const text = document.getElementById("ai-text");

    if (!reason) {
        box.style.display = "none";
        return;
    }

    let suggestion = "Please consult a doctor.";
    if (reason.includes("fever")) suggestion = "Drink fluids & rest.";
    else if (reason.includes("headache")) suggestion = "Avoid screens, rest.";
    else if (reason.includes("pain")) suggestion = "Avoid strain.";

    text.innerText = suggestion;
    box.style.display = "block";
});

/*************************
 SAVE APPOINTMENT (SAFE)
*************************/
function saveAppointment() {
    const reason = document.getElementById("appt-reason")?.value.trim();
    const date = document.getElementById("appt-date")?.value;
    const state = document.getElementById("state-select")?.value;
    const city = document.getElementById("city-select")?.value;

    if (!reason || !date || !state || !city) {
        alert("Fill all fields");
        return;
    }

    const patient = JSON.parse(localStorage.getItem("loggedPatient") || "{}");
    const list = JSON.parse(localStorage.getItem("appointments") || "[]");

    list.push({
        name: patient.name || "Patient",
        reason,
        state,
        city,
        date,
        status: "Pending"
    });

    localStorage.setItem("appointments", JSON.stringify(list));

    const modalEl = document.getElementById("appointmentModal");
    if (modalEl) {
        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.hide();
    }

    renderAppointments();
}

/*************************
 PATIENT DASHBOARD LIST
*************************/
function renderAppointments() {
    const box = document.getElementById("appointments-list");
    if (!box) return;

    const list = JSON.parse(localStorage.getItem("appointments") || "[]");

    if (list.length === 0) {
        box.innerHTML = "<p class='text-muted'>No appointments yet</p>";
        return;
    }

    box.innerHTML = list.map(a => `
        <div class="card p-2 mb-2">
            <strong>${a.reason}</strong><br>
            ${a.city}, ${a.state}<br>
            Date: ${a.date}<br>
            <small>Status: ${a.status}</small>
        </div>
    `).join("");
}

/*************************
 DOCTOR LOGIN (FIXED)
*************************/
function doctorLogin() {
    const email = document.getElementById("doctor-email")?.value;
    const password = document.getElementById("doctor-password")?.value;

    if (email === "doctor@hospital.com" && password === "doctor123") {
        showPage("doctor-dashboard");
        loadDoctorAppointments();
    } else {
        alert("Invalid doctor credentials");
    }
}

function doctorLogout() {
    showPage("landing-page");
}

/*************************
 DOCTOR DASHBOARD
*************************/
function loadDoctorAppointments() {
    const tbody = document.getElementById("doctor-appointments");
    const list = JSON.parse(localStorage.getItem("appointments") || "[]");

    if (!tbody) return;

    if (list.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="6" class="text-center">No Appointments</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map((a, i) => `
        <tr>
            <td>${a.name}</td>
            <td>${a.reason}</td>
            <td>${a.city}, ${a.state}</td>
            <td>${a.date}</td>
            <td>${a.status}</td>
            <td>
                <button class="btn btn-success btn-sm"
                    onclick="updateStatus(${i}, 'Accepted')"
                    ${a.status !== 'Pending' ? 'disabled' : ''}>
                    Accept
                </button>
                <button class="btn btn-danger btn-sm ms-1"
                    onclick="updateStatus(${i}, 'Rejected')"
                    ${a.status !== 'Pending' ? 'disabled' : ''}>
                    Reject
                </button>
            </td>
        </tr>
    `).join("");
}

function updateStatus(index, status) {
    const list = JSON.parse(localStorage.getItem("appointments") || "[]");
    list[index].status = status;
    localStorage.setItem("appointments", JSON.stringify(list));
    loadDoctorAppointments();
    renderAppointments();
    // UPDATE STATS
const total = list.length;
const pending = list.filter(a => a.status === "Pending").length;
const accepted = list.filter(a => a.status === "Accepted").length;

document.getElementById("stat-total").innerText = total;
document.getElementById("stat-pending").innerText = pending;
document.getElementById("stat-accepted").innerText = accepted;
}
