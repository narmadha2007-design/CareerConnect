
const API_URL = "http://127.0.0.1:5000";

const loginSection = document.getElementById("admin-login-section");
const addJobSection = document.getElementById("add-job-section");

const loginForm = document.getElementById("admin-login-form");
const loginMessage = document.getElementById("admin-login-message");

const jobForm = document.getElementById("job-form");
const jobMessage = document.getElementById("job-message");
const logoutButton = document.getElementById("admin-logout");

// Check whether admin is already logged in
async function checkAdminLogin() {
    try {
        const response = await fetch(`${API_URL}/admin-check`, {
            credentials: "include"
        });

       if (response.ok) {
    showAdminPanel();
} else {
    showLoginForm();
    loginMessage.textContent = "";
}
    } catch (error) {
        showLoginForm();
        loginMessage.textContent = "Cannot connect to backend.";
    }
}

function showAdminPanel() {
    loginSection.style.display = "none";
    addJobSection.style.display = "block";
}

function showLoginForm() {
    loginSection.style.display = "block";
    addJobSection.style.display = "none";
}

// Admin login
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("admin-username").value.trim();
    const password = document.getElementById("admin-password").value;

    loginMessage.textContent = "Logging in...";

    try {
        const response = await fetch(`${API_URL}/admin-login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (response.ok) {
            loginMessage.textContent = "Login successful!";
            showAdminPanel();
            loginForm.reset();
        } else {
            loginMessage.textContent = result.error || "Login failed.";
        }
    } catch (error) {
        loginMessage.textContent = "Cannot connect to backend.";
    }
});

// Add a job
jobForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = document.getElementById("job-title").value.trim();
    const company = document.getElementById("job-company").value.trim();
    const location = document.getElementById("job-location").value.trim();
    const description = document.getElementById("job-description").value.trim();
    const salary = document.getElementById("job-salary").value.trim();

    jobMessage.textContent = "Adding job...";

    try {
        const response = await fetch(`${API_URL}/add-job`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                title,
                company,
                location,
                description,
                salary
            })
        });

        const result = await response.json();

        if (response.ok) {
            jobMessage.textContent = result.message;
            jobForm.reset();
        } else {
            jobMessage.textContent = result.error || "Could not add job.";
        }
    } catch (error) {
        jobMessage.textContent = "Cannot connect to backend.";
    }
});

// Admin logout
logoutButton.addEventListener("click", async function() {
    try {
        await fetch(`${API_URL}/admin-logout`, {
            method: "POST",
            credentials: "include"
        });
    } catch (error) {
        console.error("Logout error:", error);
    }

    showLoginForm();
    jobMessage.textContent = "";
});

// Check login when page opens
checkAdminLogin();
