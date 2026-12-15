import datetime as dt
import json
import sqlite3
import uuid
from pathlib import Path
from typing import Optional
from ..schemas import AuthUser, SitePermission, UserPreferences

DEFAULT_SENSITIVE_DOMAINS = (
    "chase.com",
    "bankofamerica.com",
    "hdfcbank.com",
    "icicibank.com",
    "sbi.co.in",
    "paypal.com",
    "stripe.com",
    "incometax.gov.in",
)


class Repository:
    """SQLite-backed local repository mirroring the PostgreSQL schema (postgres_schema.sql)."""

    def __init__(self, database_url: str):
        db_path = database_url.replace("sqlite:///", "")
        if db_path != ":memory:":
            Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA foreign_keys = ON;")
        self._init_schema()

    def _init_schema(self) -> None:
        self._conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
              id TEXT PRIMARY KEY,
              email TEXT NOT NULL UNIQUE,
              password_hash TEXT NOT NULL,
              display_name TEXT NOT NULL,
              created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS user_preferences (
              user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
              payload_json TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS site_permissions (
              user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
              domain TEXT NOT NULL,
              status TEXT NOT NULL,
              PRIMARY KEY (user_id, domain)
            );
            CREATE TABLE IF NOT EXISTS usage_counters (
              subject_key TEXT NOT NULL,
              day_iso TEXT NOT NULL,
              request_count INTEGER NOT NULL DEFAULT 0,
              PRIMARY KEY (subject_key, day_iso)
            );
            """
        )
        self._conn.commit()

    def create_user(self, email: str, password_hash: str, display_name: str) -> AuthUser:
        uid = str(uuid.uuid4())
        now = dt.datetime.now(dt.timezone.utc).isoformat()
        with self._conn:
            self._conn.execute(
                "INSERT INTO users (id, email, password_hash, display_name, created_at) VALUES (?, ?, ?, ?, ?)",
                (uid, email.lower().strip(), password_hash, display_name.strip(), now),
            )
            default_prefs = UserPreferences()
            self._conn.execute(
                "INSERT INTO user_preferences (user_id, payload_json, updated_at) VALUES (?, ?, ?)",
                (uid, default_prefs.model_dump_json(), now),
            )
        return AuthUser(id=uid, email=email.lower().strip(), display_name=display_name.strip())

    def get_user_by_email(self, email: str) -> Optional[dict]:
        row = self._conn.execute(
            "SELECT id, email, password_hash, display_name FROM users WHERE email = ?",
            (email.lower().strip(),),
        ).fetchone()
        return dict(row) if row else None

    def get_preferences(self, user_id: str) -> UserPreferences:
        row = self._conn.execute(
            "SELECT payload_json FROM user_preferences WHERE user_id = ?", (user_id,)
        ).fetchone()
        if not row:
            return UserPreferences()
        return UserPreferences.model_validate_json(row["payload_json"])

    def save_preferences(self, user_id: str, prefs: UserPreferences) -> UserPreferences:
        sanitized = prefs.model_copy()
        if not sanitized.style_opt_in:
            sanitized.style_notes = ""
        now = dt.datetime.now(dt.timezone.utc).isoformat()
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO user_preferences (user_id, payload_json, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at
                """,
                (user_id, sanitized.model_dump_json(), now),
            )
        return sanitized

    def list_sites(self, user_id: str) -> list[SitePermission]:
        rows = self._conn.execute(
            "SELECT domain, status FROM site_permissions WHERE user_id = ?", (user_id,)
        ).fetchall()
        custom = {r["domain"]: r["status"] for r in rows}
        sites: list[SitePermission] = []
        for d in DEFAULT_SENSITIVE_DOMAINS:
            sites.append(
                SitePermission(
                    domain=d,
                    status=custom.get(d, "blocked"),  # type: ignore[arg-type]
                    is_default_sensitive=True,
                )
            )
        for d, st in custom.items():
            if d not in DEFAULT_SENSITIVE_DOMAINS:
                sites.append(SitePermission(domain=d, status=st, is_default_sensitive=False))  # type: ignore[arg-type]
        return sites

    def set_site_permission(self, user_id: str, domain: str, status: str) -> SitePermission:
        clean_domain = domain.lower().strip()
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO site_permissions (user_id, domain, status)
                VALUES (?, ?, ?)
                ON CONFLICT(user_id, domain) DO UPDATE SET status = excluded.status
                """,
                (user_id, clean_domain, status),
            )
        return SitePermission(
            domain=clean_domain,
            status=status,  # type: ignore[arg-type]
            is_default_sensitive=clean_domain in DEFAULT_SENSITIVE_DOMAINS,
        )

    def increment_usage(self, subject_key: str) -> int:
        day = dt.date.today().isoformat()
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO usage_counters (subject_key, day_iso, request_count)
                VALUES (?, ?, 1)
                ON CONFLICT(subject_key, day_iso) DO UPDATE SET request_count = request_count + 1
                """,
                (subject_key, day),
            )
            row = self._conn.execute(
                "SELECT request_count FROM usage_counters WHERE subject_key = ? AND day_iso = ?",
                (subject_key, day),
            ).fetchone()
        return int(row["request_count"]) if row else 1

    def delete_user_data(self, user_id: str) -> None:
        with self._conn:
            self._conn.execute("DELETE FROM usage_counters WHERE subject_key = ?", (f"user:{user_id}",))
            self._conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
