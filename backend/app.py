import os
import sys

# Ensure backend directory is in sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from flask import Flask, jsonify
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

try:
    from .config import Config
    from .extensions import db, bcrypt, jwt, cors, mail
    from .routes.auth_routes import auth_bp
    from .routes.doctor_routes import doctor_bp
    from .routes.appointment_routes import appointment_bp
    from .routes.ai_routes import ai_bp
    from .routes.admin_routes import admin_bp
except (ImportError, ValueError):
    from config import Config
    from extensions import db, bcrypt, jwt, cors, mail
    from routes.auth_routes import auth_bp
    from routes.doctor_routes import doctor_bp
    from routes.appointment_routes import appointment_bp
    from routes.ai_routes import ai_bp
    from routes.admin_routes import admin_bp

load_dotenv()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # extensions
    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    mail.init_app(app)

    cors_origins = os.getenv("CORS_ORIGINS", "*")
    if cors_origins == "*":
        allowed_origins = "*"
    else:
        allowed_origins = [o.strip() for o in cors_origins.split(",") if o.strip()]

    cors.init_app(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    with app.app_context():
        try:
            from . import models
        except (ImportError, ValueError):
            import models
        db.create_all()

    # blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(doctor_bp)
    app.register_blueprint(appointment_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(admin_bp)

    # background scheduler
    try:
        try:
            from .jobs import init_scheduler
        except (ImportError, ValueError):
            from jobs import init_scheduler
        init_scheduler(app)
    except Exception as e:
        print("Scheduler initialization error:", e)

    @app.route("/")
    def home():
        return "Backend running!"

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"message": "Not found"}), 404

    return app

# Top-level WSGI entry point for Gunicorn / Render (gunicorn app:app)
app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
