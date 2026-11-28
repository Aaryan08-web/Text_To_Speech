import sys
from pathlib import Path
from sqlalchemy import text

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database.connection import engine

def test_db_ping():
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar()
            print("DB ping returned:", result)
            return True, "SUCCESS"
    except Exception as e:
        print("DB ping failed:", str(e))
        return False, str(e)

if __name__ == "__main__":
    success, msg = test_db_ping()
    if not success:
        sys.exit(1)
