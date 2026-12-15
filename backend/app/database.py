import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./apivault.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread":False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


def add_missing_columns():
    """Add columns introduced after a database was first created.

    create_all() only creates missing tables, so older SQLite files need
    these columns added by hand.
    """
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as connection:
        columns = {
            row[1]
            for row in connection.exec_driver_sql(
                "PRAGMA table_info(saved_requests)"
            )
        }
        if columns and "body_mode" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE saved_requests "
                "ADD COLUMN body_mode VARCHAR(10) NOT NULL DEFAULT 'json'"
            )
