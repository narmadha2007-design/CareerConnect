
const API_URL = "http://127.0.0.1:5000";

function showSignup() {
    document.getElementById("signup-section").style.display = "block";
    document.getElementById("login-section").style.display = "none";
    document.getElementById("signup-section").scrollIntoView({ behavior: "smooth" });
}

function showLogin() {
    document.getElementById("login-section").style.display = "block";
    document.getElementById("signup-section").style.display = "none";
    document.getElementById("login-section").scrollIntoView({ behavior: "smooth" });
}

const loginButton = document.querySelector(".login");
if (loginButton) {
    loginButton.addEventListener("click", showLogin);
}

const signupForm = document.getElementById("signup-form");

if (signupForm) {
    signupForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const password = document.getElementById("signup-password").value;
        const skills = document.getElementById("signup-skills").value;
        const message = document.getElementById("signup-message");

        try {
            const response = await fetch(`${API_URL}/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, skills })
            });

            const result = await response.json();

            if (response.ok) {
                message.textContent = "Signup successful!";
                message.style.color = "green";
                signupForm.reset();
            } else {
                message.textContent = result.error || "Signup failed.";
                message.style.color = "red";
            }
        } catch (error) {
            message.textContent = "Server connection failed!";
            message.style.color = "red";
        }
    });
}

const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;
        const message = document.getElementById("login-message");

        try {
            const response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (response.ok) {
                localStorage.setItem(
                    "careerconnectStudent",
                    JSON.stringify(result.student)
                );
                message.textContent = "Login successful! Redirecting...";
                message.style.color = "green";
                window.location.href = "dashboard.html";
            } else {
                message.textContent = result.error || "Login failed.";
                message.style.color = "red";
            }
        } catch (error) {
            message.textContent = "Server connection failed!";
            message.style.color = "red";
        }
    });
}

async function searchJobs() {
    const searchInput = document.getElementById("search-input");
    const searchText = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const jobContainer = document.getElementById("job-results");

    if (!jobContainer) return;

    jobContainer.textContent = "Loading jobs...";

    try {
        const response = await fetch(`${API_URL}/jobs`);

        if (!response.ok) {
            throw new Error("Unable to load jobs");
        }

        const jobs = await response.json();

        const results = jobs.filter(job =>
            (job.title || "").toLowerCase().includes(searchText) ||
            (job.location || "").toLowerCase().includes(searchText) ||
            (job.company || "").toLowerCase().includes(searchText)
        );

        jobContainer.innerHTML = "";

        if (results.length === 0) {
            jobContainer.textContent = "No jobs found.";
            return;
        }

        results.forEach(job => {
            const card = document.createElement("div");
            card.className = "job-card";

            const title = document.createElement("h3");
            title.textContent = job.title;

            const company = document.createElement("p");
            company.textContent = "Company: " + job.company;

            const location = document.createElement("p");
            location.textContent = "Location: " + job.location;

            const description = document.createElement("p");
            description.textContent = job.description || "";

            const salary = document.createElement("p");
            salary.textContent = "Salary: " + (job.salary || "Not specified");

            const applyButton = document.createElement("button");
            applyButton.textContent = "Apply Now";

            const message = document.createElement("p");
            message.className = "apply-message";

            applyButton.addEventListener("click", () => {
                applyForJob(job.job_id, message);
            });

            card.append(title, company, location, description, salary, applyButton, message);
            jobContainer.appendChild(card);
        });

    } catch (error) {
        jobContainer.textContent = "Unable to load jobs.";
        console.error(error);
    }
}

async function applyForJob(jobId, message) {
    const studentData = localStorage.getItem("careerconnectStudent");

    if (!studentData) {
        message.textContent = "Please login before applying.";
        message.style.color = "red";
        showLogin();
        return;
    }

    const student = JSON.parse(studentData);

    try {
        const response = await fetch(`${API_URL}/apply`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_id: student.student_id,
                job_id: jobId
            })
        });

        const result = await response.json();

        if (response.ok) {
            message.textContent = result.message || "Application submitted successfully!";
            message.style.color = "green";
        } else {
            message.textContent = result.error || "Application failed.";
            message.style.color = "red";
        }

    } catch (error) {
        message.textContent = "Server connection failed!";
        message.style.color = "red";
    }
}

if (document.getElementById("job-results")) {
    searchJobs();
}
