import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()


def normalize_database_url(url: str) -> str:
    """Point hosted Postgres URLs at the psycopg 3 driver that SQLAlchemy needs.

    Providers hand out `postgres://` or `postgresql://`, which SQLAlchemy would
    otherwise resolve to the older psycopg2 driver.
    """
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


# SQLite file by default; set DATABASE_URL to use Postgres in production.
DATABASE_URL = normalize_database_url(
    os.getenv("DATABASE_URL", "sqlite:///./apivault.db")
)

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    # Serverless Postgres closes idle connections, so test them before use.
    engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_recycle=300)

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
