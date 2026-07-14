from app.agent.state import CRMState
from app.ai.llm import llm
from app.ai.prompts import chat_prompt_template
from app.api.schemas import Interaction

# Bind the Pydantic schema for structured output
structured_llm = llm.with_structured_output(Interaction)
chat_chain = chat_prompt_template | structured_llm

async def extract_interaction_node(state: CRMState) -> CRMState:
    """Reads the user message from state and invokes ChatGroq to extract structured interaction details.
    Only executes extraction if the intent is log_interaction and user_message is provided.
    """
    print("Executing Node: extract_interaction")
    user_message: str = state.get("user_message", "")
    
    # If this is a direct submit, bypass LLM extraction as fields are already populated in state
    if not user_message or user_message.strip() == "":
        return state
        
    # Invoke structured LLM to extract fields
    extracted = await chat_chain.ainvoke({"message": user_message})
    interaction_dict: dict | None = extracted.model_dump() if extracted else None
    
    return {
        **state,
        "interaction": interaction_dict,
        "response": interaction_dict.get("summary") if interaction_dict else state.get("response")
    }
