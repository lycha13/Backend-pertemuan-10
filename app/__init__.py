from flask import Flask
from flask_cors import CORS

from app.config import Config
from app.extensions import db
from app.models.administrasi_model import AdministrasiModel
from app.models.analisisdata_model import TanamanModel
from app.models.ppkl_model import LahanModel
from app.routes.administrasi_routes import admin_bp
from app.routes.analisisdata_routes import analisisdata_bp
from app.routes.mongo_log_routes import mongo_bp
from app.routes.ppkl_routes import ppkl_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app)  # Wajib agar Fetch API dari Live Server tidak diblokir browser

    db.init_app(app)

    app.register_blueprint(ppkl_bp)
    app.register_blueprint(analisisdata_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(mongo_bp)

    with app.app_context():
        db.create_all()

    return app