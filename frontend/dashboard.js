
const API_URL = "http://127.0.0.1:5000";

const student = JSON.parse(
    localStorage.getItem("careerconnectStudent")
);

if (!student) {
    window.location.href = "index.html";
} else {
    document.getElementById("student-name").textContent = student.name;
    document.getElementById("profile-name").textContent = student.name;
    document.getElementById("profile-email").textContent = student.email;
    document.getElementById("profile-skills").textContent =
        student.skills || "Not added yet";

    loadApplications();
}

async function loadApplications() {
    const container = document.getElementById("applications-list");

    if (!container) return;

    container.textContent = "Loading applications...";

    try {
        const response = await fetch(
            `${API_URL}/applications/${student.student_id}`
        );

        if (!response.ok) {
            throw new Error("Unable to load applications");
        }

        const applications = await response.json();

        container.innerHTML = "";

        if (applications.length === 0) {
            container.textContent = "You have not applied for any jobs yet.";
            return;
        }

        applications.forEach(application => {
            const card = document.createElement("div");
            card.className = "job-card";

            const title = document.createElement("h3");
            title.textContent = application.title;

            const company = document.createElement("p");
            company.textContent = "Company: " + application.company;

            const location = document.createElement("p");
            location.textContent = "Location: " + application.location;

            const status = document.createElement("p");
            status.textContent = "Status: " + application.status;

            card.append(title, company, location, status);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = "Unable to load applications. Please try again.";
        console.error(error);
    }
}

function logout() {
    localStorage.removeItem("careerconnectStudent");
    window.location.href = "index.html";
}
