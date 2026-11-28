import abc
import uuid
from pathlib import Path
from app.core.config import get_settings


class StorageProvider(abc.ABC):
    @abc.abstractmethod
    def save_bytes(self, category: str, extension: str, data: bytes) -> str:
        """Save binary payload and return a safe storage key."""

    @abc.abstractmethod
    def resolve_path(self, storage_key: str) -> Path:
        """Resolve a safe local path for reading."""

    @abc.abstractmethod
    def delete(self, storage_key: str) -> None:
        """Delete object by storage key."""


class LocalStorageProvider(StorageProvider):
    def __init__(self, root_dir: str) -> None:
        self.root = Path(root_dir).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def save_bytes(self, category: str, extension: str, data: bytes) -> str:
        safe_category = category.strip("/").replace("..", "")
        safe_ext = extension.lstrip(".").lower()
        key = f"{safe_category}/{uuid.uuid4().hex}.{safe_ext}"
        target = (self.root / key).resolve()
        if not str(target).startswith(str(self.root)):
            raise ValueError("Invalid storage key path.")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return key

    def resolve_path(self, storage_key: str) -> Path:
        target = (self.root / storage_key).resolve()
        if not str(target).startswith(str(self.root)):
            raise ValueError("Attempted path traversal outside storage root.")
        return target

    def delete(self, storage_key: str) -> None:
        try:
            target = self.resolve_path(storage_key)
            if target.exists() and target.is_file():
                target.unlink()
        except ValueError:
            pass


def get_storage_service() -> StorageProvider:
    settings = get_settings()
    return LocalStorageProvider(settings.storage_root)
