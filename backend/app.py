
import os
from dotenv import load_dotenv
load_dotenv()
from functools import wraps

from flask import Flask, jsonify, request, session
from flask_cors import CORS
from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)
import mysql.connector


app = Flask(__name__)

# Secret key must be set in your environment
app.secret_key = os.environ.get("CAREERCONNECT_SECRET_KEY")

if not app.secret_key:
    raise RuntimeError("Set CAREERCONNECT_SECRET_KEY before starting.")

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False  # Local development only; use True with HTTPS
)

CORS(app, supports_credentials=True)


def get_db_connection():
    return mysql.connector.connect(
        host="127.0.0.1",
        port=3306,
        user="root",
        password=os.environ.get("CAREERCONNECT_DB_PASSWORD"),
        database="careerconnect_db"
    )


# ADMIN CREDENTIALS FROM ENVIRONMENT
ADMIN_USERNAME = os.environ.get("CAREERCONNECT_ADMIN_USERNAME")
ADMIN_PASSWORD_HASH = os.environ.get("CAREERCONNECT_ADMIN_PASSWORD_HASH")


def admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if not session.get("is_admin"):
            return jsonify({"error": "Admin login required"}), 401
        return function(*args, **kwargs)
    return wrapper


@app.route("/")
def home():
    return "Welcome to CareerConnect!"


# GET ALL JOBS
@app.route("/jobs", methods=["GET"])
def get_jobs():
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM jobs ORDER BY created_at DESC")
        return jsonify(cursor.fetchall()), 200
    finally:
        cursor.close()
        db.close()


# GET ALL STUDENTS
@app.route("/students", methods=["GET"])
def get_students():
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT student_id, name, email, skills FROM students"
        )
        return jsonify(cursor.fetchall()), 200
    finally:
        cursor.close()
        db.close()


# STUDENT SIGNUP
@app.route("/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    password = data.get("password", "")
    skills = data.get("skills", "").strip()

    if not name or not email or not password:
        return jsonify({
            "error": "Name, email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters"
        }), 400

    hashed_password = generate_password_hash(password)

    db = get_db_connection()
    cursor = db.cursor()

    try:
        cursor.execute(
            """INSERT INTO students (name, email, password, skills)
               VALUES (%s, %s, %s, %s)""",
            (name, email, hashed_password, skills)
        )
        db.commit()

        return jsonify({"message": "Signup successful!"}), 201

    except mysql.connector.IntegrityError:
        db.rollback()
        return jsonify({"error": "Email already exists"}), 409

    finally:
        cursor.close()
        db.close()


# STUDENT LOGIN
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM students WHERE email = %s",
            (email,)
        )
        student = cursor.fetchone()

        if student and check_password_hash(student["password"], password):
            return jsonify({
                "message": "Login successful!",
                "student": {
                    "student_id": student["student_id"],
                    "name": student["name"],
                    "email": student["email"],
                    "skills": student["skills"]
                }
            }), 200

        return jsonify({"error": "Invalid email or password"}), 401

    finally:
        cursor.close()
        db.close()


# RESET PASSWORD - LOCAL TESTING ONLY
@app.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip()
    new_password = data.get("new_password", "")

    if not email or not new_password:
        return jsonify({
            "error": "Email and new password are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters"
        }), 400

    db = get_db_connection()
    cursor = db.cursor()

    try:
        hashed_password = generate_password_hash(new_password)

        cursor.execute(
            "UPDATE students SET password = %s WHERE email = %s",
            (hashed_password, email)
        )
        db.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Email not found"}), 404

        return jsonify({
            "message": "Password updated successfully!"
        }), 200

    finally:
        cursor.close()
        db.close()


# GET STUDENT APPLICATIONS
@app.route("/applications/<int:student_id>", methods=["GET"])
def get_applications(student_id):
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                applications.application_id,
                applications.status,
                applications.applied_at,
                jobs.title,
                jobs.company,
                jobs.location
            FROM applications
            JOIN jobs ON applications.job_id = jobs.job_id
            WHERE applications.student_id = %s
            ORDER BY applications.applied_at DESC
        """, (student_id,))

        return jsonify(cursor.fetchall()), 200

    finally:
        cursor.close()
        db.close()


# APPLY FOR A JOB
@app.route("/apply", methods=["POST"])
def apply_job():
    data = request.get_json(silent=True) or {}

    student_id = data.get("student_id")
    job_id = data.get("job_id")

    if not student_id or not job_id:
        return jsonify({
            "error": "Student ID and Job ID are required"
        }), 400

    db = get_db_connection()
    cursor = db.cursor()

    try:
        cursor.execute(
            """INSERT INTO applications
               (student_id, job_id, status)
               VALUES (%s, %s, %s)""",
            (student_id, job_id, "Pending")
        )
        db.commit()

        return jsonify({
            "message": "Application submitted successfully!"
        }), 201

    except mysql.connector.IntegrityError:
        db.rollback()
        return jsonify({
            "error": "Invalid student or job ID"
        }), 400

    finally:
        cursor.close()
        db.close()


# ADMIN LOGIN
@app.route("/admin-login", methods=["POST"])
def admin_login():
    if not ADMIN_USERNAME or not ADMIN_PASSWORD_HASH:
        return jsonify({"error": "Admin credentials are not configured"}), 500

    data = request.get_json(silent=True) or {}

    username = data.get("username", "")
    password = data.get("password", "")

    if (
        username == ADMIN_USERNAME
        and check_password_hash(ADMIN_PASSWORD_HASH, password)
    ):
        session.clear()
        session["is_admin"] = True

        return jsonify({"message": "Admin login successful!"}), 200

    return jsonify({"error": "Invalid admin username or password"}), 401


# CHECK ADMIN SESSION
@app.route("/admin-check", methods=["GET"])
@admin_required
def admin_check():
    return jsonify({"message": "Admin session active"}), 200


# ADMIN LOGOUT
@app.route("/admin-logout", methods=["POST"])
def admin_logout():
    session.clear()
    return jsonify({"message": "Admin logged out"}), 200


# ADMIN - ADD NEW JOB
@app.route("/add-job", methods=["POST"])
@admin_required
def add_job():
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    company = data.get("company", "").strip()
    location = data.get("location", "").strip()
    description = data.get("description", "").strip()
    salary = data.get("salary", "").strip()

    if not title or not company or not location or not description:
        return jsonify({
            "error": "Please fill all required fields"
        }), 400

    db = get_db_connection()
    cursor = db.cursor()

    try:
        cursor.execute(
            """INSERT INTO jobs
               (title, company, location, description, salary)
               VALUES (%s, %s, %s, %s, %s)""",
            (title, company, location, description, salary)
        )
        db.commit()

        return jsonify({"message": "Job added successfully!"}), 201

    finally:
        cursor.close()
        db.close()


if __name__ == "__main__":
    app.run(debug=False)
