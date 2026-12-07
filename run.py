"""RentIndore — application entry point.

Run the API + built frontend:
    .venv/Scripts/python.exe run.py

The Flask app serves the React build from frontend/dist when it exists, so a
single process powers the whole product. During frontend development, run
`bun run dev` inside frontend/ (Vite proxies /api to this server).
"""

from backend import create_app

app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
