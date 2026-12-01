
import os


class Config:
    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL',
        'mysql+pymysql://root:@localhost/db_backend_stikom'
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    MONGO_URI = os.getenv(
        'MONGO_URI', 'mongodb://localhost:27017/'
    )

    MONGO_DB_NAME = os.getenv(
        'MONGO_DB_NAME', 'db_backend_logs'
    )
