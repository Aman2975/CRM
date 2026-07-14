from typing import TypedDict, Optional, Any

class CRMState(TypedDict):
    user_message: str
    interaction: dict | None
    intent: Optional[str]
    response: Optional[str]
    tool_result: Optional[Any]
    error: Optional[str]
