"""
Database migration script for OR Solver Platform
Adds AI-related tables and fields
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import create_engine, text
from database import Base, engine
from models import AIGeneratedModel, SolveTask
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def migrate_database():
    """Run database migrations"""

    logger.info("Starting database migration...")

    try:
        # Create all tables (including new AIGeneratedModel table)
        Base.metadata.create_all(bind=engine)
        logger.info("✓ Created all tables")

        # Add new columns to existing solve_tasks table
        with engine.connect() as conn:
            # Check if columns already exist
            result = conn.execute(text("PRAGMA table_info(solve_tasks)"))
            columns = [row[1] for row in result]

            if 'business_description' not in columns:
                logger.info("Adding business_description column to solve_tasks...")
                conn.execute(text(
                    "ALTER TABLE solve_tasks ADD COLUMN business_description TEXT"
                ))
                conn.commit()
                logger.info("✓ Added business_description column")
            else:
                logger.info("✓ business_description column already exists")

            if 'input_format' not in columns:
                logger.info("Adding input_format column to solve_tasks...")
                conn.execute(text(
                    "ALTER TABLE solve_tasks ADD COLUMN input_format VARCHAR DEFAULT 'json'"
                ))
                conn.commit()
                logger.info("✓ Added input_format column")
            else:
                logger.info("✓ input_format column already exists")

        logger.info("✓ Database migration completed successfully!")
        return True

    except Exception as e:
        logger.error(f"✗ Migration failed: {str(e)}")
        return False


if __name__ == "__main__":
    success = migrate_database()
    sys.exit(0 if success else 1)
