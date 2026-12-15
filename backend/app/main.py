import json
import os
from contextlib import asynccontextmanager

import redis
from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import Note
from .schemas import NoteCreate, NoteOut

from fastapi import Depends, FastAPI, HTTPException, Response, status

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", "30"))
CACHE_KEY = "notes:list"

try:
    cache = redis.Redis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
except Exception:
    cache = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    # For this small demo. For larger production systems, use Alembic migrations.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Notes API", version="1.0.0", lifespan=lifespan)


def clear_notes_cache():
    try:
        cache.delete(CACHE_KEY)
    except (redis.RedisError, AttributeError):
        # Redis is an optimization; PostgreSQL remains the source of truth.
        pass


@app.get("/api/notes", response_model=list[NoteOut])
def list_notes(db: Session = Depends(get_db)):
    try:
        cached = cache.get(CACHE_KEY)
        if cached:
            return json.loads(cached)
    except (redis.RedisError, AttributeError, json.JSONDecodeError):
        pass

    notes = db.scalars(select(Note).order_by(Note.created_at.desc())).all()
    result = [NoteOut.model_validate(note).model_dump(mode="json") for note in notes]

    try:
        cache.setex(CACHE_KEY, CACHE_TTL, json.dumps(result))
    except (redis.RedisError, AttributeError):
        pass

    return result


@app.post("/api/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(payload: NoteCreate, db: Session = Depends(get_db)):
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Title cannot be empty.")

    note = Note(title=title, content=payload.content.strip())
    db.add(note)
    db.commit()
    db.refresh(note)
    clear_notes_cache()
    return note


@app.delete("/api/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.get(Note, note_id)

    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found."
        )

    db.delete(note)
    db.commit()

    # Remove cached notes so the next GET fetches fresh data.
    clear_notes_cache()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
