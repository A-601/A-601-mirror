from pydantic import BaseModel

class AudioData(BaseModel):
    filename: str
    content_type: str

class ProcessResult(BaseModel):
    status: str
    message: str
