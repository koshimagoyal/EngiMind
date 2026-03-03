from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str
    agent_mode: bool = True
    rag_enabled: bool = True
    show_tool_logs: bool = False


class ToolCall(BaseModel):
    name: str
    parameters: Dict[str, Any] = {}


class ToolResult(BaseModel):
    name: str
    output: Any
    success: bool = True


class ChatResponse(BaseModel):
    answer: str
    intent: str
    confidence: float
    tool_logs: List[ToolResult] = []
