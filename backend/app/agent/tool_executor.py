import logging
import json
import re
from app.agent.state import CRMState
from app.db.session import db_session
from app.models.interaction import InteractionModel
from app.ai.llm import llm
from app.agent.tools import (
    log_interaction_tool,
    edit_interaction_tool,
    search_interaction_tool,
    schedule_followup_tool,
    recommendation_tool
)

logger = logging.getLogger("crm_agent")

def parse_json_from_llm(content: str) -> dict:
    """Helper to clean and parse JSON strings returned by the LLM."""
    content = content.strip()
    # Remove markdown code formatting blocks if present
    content = re.sub(r"^```(?:json)?\s*", "", content)
    content = re.sub(r"\s*```$", "", content)
    content = content.strip()
    try:
        return json.loads(content)
    except Exception:
        return {}

async def execute_tool_node(state: CRMState) -> CRMState:
    """Reads the intent and interaction details from state and invokes the matching CRM tool.
    Handles dynamic extraction of tool parameters from user message if extraction node was skipped.
    """
    print("Executing Node: execute_tool")
    intent = state.get("intent")
    interaction = state.get("interaction") or {}
    user_message = state.get("user_message", "")
    
    response_data = {}
    error_msg = None
    
    try:
        if intent == "log_interaction":
            # If user message is empty (direct submit), parameters are already in state.interaction
            if not user_message or user_message.strip() == "":
                kwargs = interaction
            else:
                kwargs = {
                    "doctor_name": interaction.get("doctor_name", ""),
                    "hospital_name": interaction.get("hospital_name"),
                    "medicines_discussed": interaction.get("medicines_discussed", []),
                    "doctor_feedback": interaction.get("doctor_feedback"),
                    "interaction_date": interaction.get("interaction_date"),
                    "samples_given": interaction.get("samples_given", []),
                    "follow_up_date": interaction.get("follow_up_date"),
                    "summary": interaction.get("summary")
                }
            kwargs = {k: v for k, v in kwargs.items() if v is not None}
            response_data = log_interaction_tool.invoke(kwargs)
            
            # Save returned primary key ID to state
            if response_data.get("status") == "success":
                new_id = response_data["data"].get("id")
                if new_id:
                    interaction["id"] = new_id
            
        elif intent == "edit_interaction":
            # If direct submit (user message empty), we get ID and updates from interaction state directly
            if not user_message or user_message.strip() == "":
                interaction_id = interaction.get("id")
                updates = {k: v for k, v in interaction.items() if v is not None and v != "" and v != [] and k != 'id'}
            else:
                # Dynamic LLM parameter extraction on skipped extraction path
                prompt = (
                    f"Identify updates the user wants to apply to an interaction record from this message: '{user_message}'.\n"
                    f"Return ONLY a raw JSON dictionary of updates matching these supported keys:\n"
                    f"'doctor_name', 'hospital_name', 'medicines_discussed', 'doctor_feedback', 'samples_given', 'follow_up_date', 'summary'.\n"
                    f"Do not include keys if they are not updated. Do not return code blocks or comments."
                )
                res = llm.invoke(prompt)
                updates = parse_json_from_llm(res.content)
                interaction_id = interaction.get("id")
            
            # Lookup latest record ID if ID is missing
            if not interaction_id:
                doctor_name = updates.get("doctor_name") or interaction.get("doctor_name")
                with db_session() as db:
                    query = db.query(InteractionModel)
                    if doctor_name:
                        last_int = query.filter(InteractionModel.doctor_name.ilike(doctor_name)).order_by(InteractionModel.id.desc()).first()
                        if last_int:
                            interaction_id = last_int.id
                    else:
                        last_int = query.order_by(InteractionModel.id.desc()).first()
                        if last_int:
                            interaction_id = last_int.id
            
            if not interaction_id:
                interaction_id = 1
                
            kwargs = {
                "interaction_id": interaction_id,
                "updates": updates
            }
            response_data = edit_interaction_tool.invoke(kwargs)
            
        elif intent == "search_interaction":
            doctor_name = interaction.get("doctor_name")
            interaction_id = interaction.get("id")
            
            if not user_message or user_message.strip() == "":
                kwargs = {
                    "doctor_name": doctor_name,
                    "interaction_id": interaction_id
                }
            else:
                # Dynamic extraction on skipped path
                prompt = (
                    f"Extract search parameters from this message: '{user_message}'.\n"
                    f"Return ONLY a raw JSON dictionary matching these keys:\n"
                    f"- 'doctor_name' (str, if mentioned)\n"
                    f"- 'interaction_id' (int, if a specific ID is mentioned to retrieve)\n"
                    f"Return only JSON, no markdown blocks."
                )
                res = llm.invoke(prompt)
                extracted_search = parse_json_from_llm(res.content)
                kwargs = {
                    "doctor_name": extracted_search.get("doctor_name"),
                    "interaction_id": extracted_search.get("interaction_id")
                }
                
            kwargs = {k: v for k, v in kwargs.items() if v is not None}
            response_data = search_interaction_tool.invoke(kwargs)
            
        elif intent == "schedule_followup":
            if not user_message or user_message.strip() == "":
                kwargs = {
                    "doctor_name": interaction.get("doctor_name", ""),
                    "follow_up_date": interaction.get("follow_up_date", ""),
                    "hospital_name": interaction.get("hospital_name"),
                    "purpose": interaction.get("summary")
                }
            else:
                # Dynamic extraction on skipped path
                prompt = (
                    f"Extract follow-up scheduling parameters from this message: '{user_message}'.\n"
                    f"Return ONLY a raw JSON dictionary matching these keys:\n"
                    f"- 'doctor_name' (str, required)\n"
                    f"- 'follow_up_date' (str, required)\n"
                    f"- 'hospital_name' (str, optional)\n"
                    f"- 'purpose' (str, optional)\n"
                    f"Return only JSON, no markdown blocks."
                )
                res = llm.invoke(prompt)
                extracted_followup = parse_json_from_llm(res.content)
                kwargs = {
                    "doctor_name": extracted_followup.get("doctor_name", ""),
                    "follow_up_date": extracted_followup.get("follow_up_date", ""),
                    "hospital_name": extracted_followup.get("hospital_name"),
                    "purpose": extracted_followup.get("purpose")
                }
                
            kwargs = {k: v for k, v in kwargs.items() if v is not None}
            response_data = schedule_followup_tool.invoke(kwargs)
            
        elif intent == "recommendation":
            doctor_name = interaction.get("doctor_name")
            medicines = interaction.get("medicines_discussed", [])
            feedback = interaction.get("doctor_feedback")
            
            if user_message and user_message.strip() != "":
                # Dynamic extraction on skipped path
                prompt = (
                    f"Extract recommendation variables from this message: '{user_message}'.\n"
                    f"Return ONLY a raw JSON dictionary matching these keys:\n"
                    f"- 'doctor_name' (str, required)\n"
                    f"- 'medicines_discussed' (list of str, required)\n"
                    f"- 'doctor_feedback' (str, optional)\n"
                    f"Return only JSON, no markdown blocks."
                )
                res = llm.invoke(prompt)
                extracted_rec = parse_json_from_llm(res.content)
                doctor_name = extracted_rec.get("doctor_name") or doctor_name
                medicines = extracted_rec.get("medicines_discussed") or medicines
                feedback = extracted_rec.get("doctor_feedback") or feedback
            
            previous_interaction = None
            if doctor_name:
                with db_session() as db:
                    last_int = db.query(InteractionModel).filter(
                        InteractionModel.doctor_name.ilike(doctor_name)
                    ).order_by(InteractionModel.id.desc()).first()
                    if last_int:
                        previous_interaction = last_int.summary
            
            kwargs = {
                "doctor_name": doctor_name or "Unknown Doctor",
                "medicines_discussed": medicines or [],
                "doctor_feedback": feedback,
                "previous_interaction": previous_interaction
            }
            kwargs = {k: v for k, v in kwargs.items() if v is not None}
            response_data = recommendation_tool.invoke(kwargs)
            
        else:
            response_data = {
                "intent": intent,
                "tool": "none",
                "database_operation": "none",
                "status": "error",
                "message": f"Unknown or unhandled intent: {intent}",
                "data": {}
            }
            
    except Exception as e:
        error_msg = str(e)
        response_data = {
            "intent": intent,
            "tool": "none",
            "database_operation": "none",
            "status": "error",
            "message": f"Error executing tool for intent '{intent}': {error_msg}",
            "data": {}
        }

    # Part 13 & 8 Structured Trace Log Outputs
    print(f"Executing Tool: {response_data.get('tool')}")
    print(f"Database Operation: {response_data.get('database_operation')}")
    if response_data.get("status") == "success" and response_data.get("database_operation") in ["INSERT", "UPDATE"]:
        print("Commit")
        
    return {
        **state,
        "tool_result": response_data,
        "error": error_msg,
        "response": response_data.get("message")
    }
