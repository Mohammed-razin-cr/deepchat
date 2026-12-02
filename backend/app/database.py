from sqlalchemy import create_engine, event, func, inspect, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker
from .config import settings


def build_engine(db_url: str):
    if db_url.startswith("sqlite"):
        eng = create_engine(
            db_url,
            connect_args={"check_same_thread": False},
            future=True,
        )

        @event.listens_for(eng, "connect")
        def set_sqlite_pragma(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=5000")
            cursor.close()

        return eng

    return create_engine(
        db_url,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        future=True,
    )


engine = build_engine(settings.database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _column_names(conn, table_name: str) -> set[str]:
    return {col["name"] for col in inspect(conn).get_columns(table_name)}


def init_db():
    from . import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    dialect = engine.dialect.name
    ts_type = "TIMESTAMP" if dialect == "postgresql" else "DATETIME"
    json_type = "JSONB" if dialect == "postgresql" else "JSON"

    with engine.begin() as conn:
        cols = _column_names(conn, "messages")
        if "reply_to_id" not in cols:
            conn.execute(text("ALTER TABLE messages ADD COLUMN reply_to_id INTEGER REFERENCES messages(id) ON DELETE SET NULL"))
        if "is_pinned" not in cols:
            conn.execute(text("ALTER TABLE messages ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0"))
        if "poll_json" not in cols:
            conn.execute(text(f"ALTER TABLE messages ADD COLUMN poll_json {json_type}"))
        if "expires_at" not in cols:
            conn.execute(text(f"ALTER TABLE messages ADD COLUMN expires_at {ts_type}"))

        room_cols = _column_names(conn, "rooms")
        if "passcode_hash" not in room_cols:
            conn.execute(text("ALTER TABLE rooms ADD COLUMN passcode_hash VARCHAR(255)"))
        if "disappear_seconds" not in room_cols:
            conn.execute(text("ALTER TABLE rooms ADD COLUMN disappear_seconds INTEGER"))
        if "topic" not in room_cols:
            conn.execute(text("ALTER TABLE rooms ADD COLUMN topic VARCHAR(280)"))

        mem_cols = _column_names(conn, "memberships")
        if "is_starred" not in mem_cols:
            conn.execute(text("ALTER TABLE memberships ADD COLUMN is_starred INTEGER NOT NULL DEFAULT 0"))

        user_cols = _column_names(conn, "users")
        if "status_emoji" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN status_emoji VARCHAR(16)"))
        if "status_text" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN status_text VARCHAR(80)"))

        if dialect == "sqlite":
            conn.execute(
                text(
                    """
                    CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
                        message_id UNINDEXED,
                        room_id UNINDEXED,
                        body
                    )
                    """
                )
            )
        elif dialect == "postgresql":
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_messages_body_fts "
                    "ON messages USING gin (to_tsvector('english', coalesce(body, '')))"
                )
            )


def index_message_fts(db: Session, message_id: int, room_id: int, body: str):
    if db.get_bind().dialect.name != "sqlite":
        return
    db.execute(text("DELETE FROM messages_fts WHERE message_id = :mid"), {"mid": message_id})
    db.execute(
        text("INSERT INTO messages_fts (message_id, room_id, body) VALUES (:mid, :rid, :body)"),
        {"mid": message_id, "rid": room_id, "body": body or ""},
    )


def delete_message_fts(db: Session, message_id: int):
    if db.get_bind().dialect.name != "sqlite":
        return
    db.execute(text("DELETE FROM messages_fts WHERE message_id = :mid"), {"mid": message_id})


def search_message_ids_fts(db: Session, query_str: str, allowed_room_ids: set[int], limit: int = 50) -> list[int]:
    if not allowed_room_ids or not query_str:
        return []
    dialect = db.get_bind().dialect.name
    if dialect == "sqlite":
        safe_q = '"' + query_str.replace('"', '""') + '"'
        rows = db.execute(
            text("SELECT message_id FROM messages_fts WHERE messages_fts MATCH :q LIMIT :lim"),
            {"q": safe_q, "lim": limit},
        ).fetchall()
        return [r[0] for r in rows]
    if dialect == "postgresql":
        from .models import Message
        rows = (
            db.query(Message.id)
            .filter(
                Message.room_id.in_(allowed_room_ids),
                func.to_tsvector("english", func.coalesce(Message.body, "")).op("@@")(
                    func.plainto_tsquery("english", query_str)
                ),
            )
            .order_by(Message.created_at.desc())
            .limit(limit)
            .all()
        )
        return [r[0] for r in rows]
    return []
