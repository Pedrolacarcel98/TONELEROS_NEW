import os
import sqlite3
import tempfile
from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from app.core.config import settings

router = APIRouter(prefix="/api/system", tags=["system"])


def _cleanup_temp_file(path: str):
    try:
        if os.path.exists(path):
            os.remove(path)
    except OSError:
        pass


@router.get("/backup")
def download_backup(background_tasks: BackgroundTasks):
    """Descargar una copia de seguridad consistente y atómica de la base de datos (SQLite WAL-safe)"""
    db_url = settings.DATABASE_URL

    if not db_url.startswith("sqlite:///"):
        raise HTTPException(status_code=400, detail="Only SQLite database backups are supported.")

    file_path = db_url[len("sqlite:///"):]
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Database file not found.")

    tmp = tempfile.NamedTemporaryFile(prefix="toneleros_backup_", suffix=".db", delete=False)
    tmp_path = tmp.name
    tmp.close()

    try:
        src_conn = sqlite3.connect(file_path)
        dst_conn = sqlite3.connect(tmp_path)
        try:
            src_conn.backup(dst_conn)
        finally:
            dst_conn.close()
            src_conn.close()
    except Exception as e:
        _cleanup_temp_file(tmp_path)
        raise HTTPException(status_code=500, detail=f"Error generando backup consistente: {e}")

    background_tasks.add_task(_cleanup_temp_file, tmp_path)
    return FileResponse(
        path=tmp_path,
        filename="toneleros_backup.db",
        media_type="application/octet-stream",
        background=background_tasks,
    )
