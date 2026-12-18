import os
import threading
import webbrowser

from flask import Flask, render_template

app = Flask(__name__)


@app.get("/")
def login():
    return render_template("login.html")


@app.get("/admin")
def admin():
    return render_template("admin.html")


@app.get("/coordinator")
def coordinator():
    return render_template("coordinator.html")


@app.get("/faculty")
def faculty():
    return render_template("faculty.html")


@app.get("/faculty-signup")
def faculty_signup():
    return render_template("faculty_signup.html")


@app.get("/student")
def student():
    return render_template("student.html")


if __name__ == "__main__":
    if os.environ.get("WERKZEUG_RUN_MAIN") == "true":
        threading.Timer(1, lambda: webbrowser.open("http://127.0.0.1:5000")).start()
    app.run(debug=True)
