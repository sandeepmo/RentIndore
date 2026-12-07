import os
from pathlib import Path

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

from .models import db

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "frontend" / "dist"


def create_app():
    app = Flask(__name__, static_folder=None)
    app.config.update(
        SECRET_KEY=os.environ.get("RENTINDORE_SECRET", "rentindore-local-dev-secret-key-2026"),
        SQLALCHEMY_DATABASE_URI=f"sqlite:///{(ROOT / 'data' / 'rentindore.db').as_posix()}",
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JSON_SORT_KEYS=False,
    )

    (ROOT / "data").mkdir(exist_ok=True)

    db.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": ["http://127.0.0.1:5173", "http://localhost:5173"]}})

    from .routes.auth import auth_bp
    from .routes.properties import properties_bp
    from .routes.customer import customer_bp
    from .routes.owner import owner_bp
    from .routes.admin import admin_bp
    from .routes.assistant import assistant_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(properties_bp, url_prefix="/api")
    app.register_blueprint(customer_bp, url_prefix="/api/me")
    app.register_blueprint(owner_bp, url_prefix="/api/owner")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(assistant_bp, url_prefix="/api/assistant")

    @app.errorhandler(404)
    def not_found(err):
        from flask import request

        if request.path.startswith("/api/"):
            return jsonify({"error": "Not found"}), 404
        return serve_spa()

    @app.errorhandler(500)
    def server_error(err):  # pragma: no cover - defensive
        db.session.rollback()
        return jsonify({"error": "Something went wrong on our side. Please try again."}), 500

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "rentindore"})

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_spa(path=""):
        if path.startswith("api/"):
            return jsonify({"error": "Not found"}), 404
        if DIST.exists():
            candidate = DIST / path
            if path and candidate.is_file():
                return send_from_directory(DIST, path)
            return send_from_directory(DIST, "index.html")
        return (
            "<h1>RentIndore API is running</h1><p>Build the frontend with "
            "<code>cd frontend && bun run build</code> to serve the app here.</p>",
            200,
        )

    with app.app_context():
        db.create_all()
        from .schema import ensure_schema
        from .seed import seed_if_empty

        ensure_schema()
        seed_if_empty()

        from .importer import seed_import_if_needed

        seed_import_if_needed()

    return app
