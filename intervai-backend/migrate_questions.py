"""Compatibility command for applying database migrations."""

from migrations import upgrade_database


if __name__ == "__main__":
    upgrade_database()
