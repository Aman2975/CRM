from pydantic import BaseModel, Field
from typing import Literal
from app.agent.state import CRMState
from app.ai.llm import llm
from app.ai.prompts import intent_prompt_template

class IntentClassifier(BaseModel):
    intent: Literal["log_interaction", "edit_interaction", "search_interaction", "schedule_followup", "recommendation"] = Field(
        ..., 
        description="The classified intent of the user message."
    )

# Create a classification chain using structured output
structured_llm = llm.with_structured_output(IntentClassifier)
intent_chain = intent_prompt_template | structured_llm

async def detect_intent_node(state: CRMState) -> CRMState:
    """Analyzes the user's message using the ChatGroq model to classify the user's intent.
    Checks if intent is already pre-set to avoid duplicate evaluation during direct submissions.
    """
    print("Executing Node: intent_detection")
    intent = state.get("intent")
    if intent:
        print(f"Intent: {intent} (Pre-set)")
        return state
        
    user_message: str = state.get("user_message", "")
    
    try:
        classification = await intent_chain.ainvoke({"message": user_message})
        intent = classification.intent if classification else "log_interaction"
    except Exception:
        intent = "log_interaction"
        
    print(f"Intent: {intent}")
    return {
        **state,
        "intent": intent
    }
