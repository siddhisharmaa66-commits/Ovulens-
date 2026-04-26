from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_FILE = BASE_DIR / "tracker.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_FILE}"
MINIMUM_HISTORY_MONTHS = 6
