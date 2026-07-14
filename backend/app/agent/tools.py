from langchain_core.tools import tool
from typing import List, Optional, Any, Dict
from app.ai.llm import llm
from app.db.session import db_session
from app.models.interaction import InteractionModel, FollowUpModel

@tool
def log_interaction_tool(
    doctor_name: str,
    hospital_name: Optional[str] = None,
    medicines_discussed: List[str] = None,
    doctor_feedback: Optional[str] = None,
    interaction_date: Optional[str] = None,
    samples_given: Optional[List[str]] = None,
    follow_up_date: Optional[str] = None,
    summary: Optional[str] = None
) -> Dict[str, Any]:
    """Log a new interaction with a Healthcare Professional (HCP) into the CRM PostgreSQL database.
    Performs database INSERT only.
    """
    try:
        with db_session() as db:
            interaction = InteractionModel(
                doctor_name=doctor_name,
                hospital_name=hospital_name,
                medicines_discussed=medicines_discussed or [],
                doctor_feedback=doctor_feedback,
                interaction_date=interaction_date,
                samples_given=samples_given or [],
                follow_up_date=follow_up_date,
                summary=summary or "Interaction logged successfully."
            )
            db.add(interaction)
            db.flush()
            db.refresh(interaction)
            return {
                "intent": "log_interaction",
                "tool": "log_interaction_tool",
                "database_operation": "INSERT",
                "status": "success",
                "message": f"Successfully logged interaction with Dr. {doctor_name} in PostgreSQL (ID: {interaction.id}).",
                "data": {
                    "id": interaction.id,
                    "doctor_name": interaction.doctor_name,
                    "hospital_name": interaction.hospital_name,
                    "medicines_discussed": interaction.medicines_discussed,
                    "doctor_feedback": interaction.doctor_feedback,
                    "interaction_date": interaction.interaction_date,
                    "samples_given": interaction.samples_given,
                    "follow_up_date": interaction.follow_up_date,
                    "summary": interaction.summary
                }
            }
    except Exception as e:
        return {
            "intent": "log_interaction",
            "tool": "log_interaction_tool",
            "database_operation": "INSERT",
            "status": "error",
            "message": f"Failed to log interaction in database: {str(e)}",
            "data": {}
        }

@tool
def edit_interaction_tool(
    interaction_id: int,
    updates: dict
) -> Dict[str, Any]:
    """Update details of an existing interaction in the CRM database.
    Performs database UPDATE only. Never inserts.
    """
    try:
        with db_session() as db:
            interaction = db.query(InteractionModel).filter(InteractionModel.id == interaction_id).first()
            if not interaction:
                return {
                    "intent": "edit_interaction",
                    "tool": "edit_interaction_tool",
                    "database_operation": "UPDATE",
                    "status": "error",
                    "message": f"Interaction with ID {interaction_id} not found.",
                    "data": {}
                }
            
            for key, value in updates.items():
                if hasattr(interaction, key):
                    setattr(interaction, key, value)
            db.flush()
            return {
                "intent": "edit_interaction",
                "tool": "edit_interaction_tool",
                "database_operation": "UPDATE",
                "status": "success",
                "message": f"Successfully updated interaction record (ID: {interaction_id}) in PostgreSQL.",
                "data": {"id": interaction_id}
            }
    except Exception as e:
        return {
            "intent": "edit_interaction",
            "tool": "edit_interaction_tool",
            "database_operation": "UPDATE",
            "status": "error",
            "message": f"Failed to update interaction: {str(e)}",
            "data": {}
        }

@tool
def search_interaction_tool(
    doctor_name: Optional[str] = None,
    interaction_id: Optional[int] = None
) -> Dict[str, Any]:
    """Search for previous interactions in the database by doctor name or interaction ID.
    Performs database SELECT only. Never inserts.
    """
    try:
        with db_session() as db:
            query = db.query(InteractionModel)
            if interaction_id is not None:
                query = query.filter(InteractionModel.id == interaction_id)
            elif doctor_name is not None:
                query = query.filter(InteractionModel.doctor_name.ilike(f"%{doctor_name}%"))
            else:
                return {
                    "intent": "search_interaction",
                    "tool": "search_interaction_tool",
                    "database_operation": "SELECT",
                    "status": "error",
                    "message": "Please provide either a doctor_name or interaction_id to search.",
                    "data": {}
                }
                
            results = query.all()
            if not results:
                return {
                    "intent": "search_interaction",
                    "tool": "search_interaction_tool",
                    "database_operation": "SELECT",
                    "status": "success",
                    "message": "No matching interactions found in the database.",
                    "data": {"results": []}
                }
                
            serialized_results = []
            for r in results:
                serialized_results.append({
                    "id": r.id,
                    "doctor_name": r.doctor_name,
                    "hospital_name": r.hospital_name,
                    "medicines_discussed": r.medicines_discussed,
                    "doctor_feedback": r.doctor_feedback,
                    "interaction_date": r.interaction_date,
                    "samples_given": r.samples_given,
                    "follow_up_date": r.follow_up_date,
                    "summary": r.summary
                })
            
            output_msg = "\n".join([
                f"ID: {r['id']} | Doctor: {r['doctor_name']} | Hospital: {r['hospital_name']} | "
                f"Medicines: {', '.join(r['medicines_discussed'] or [])} | Feedback: {r['doctor_feedback']} | "
                f"Follow-up: {r['follow_up_date']} | Summary: {r['summary']}"
                for r in serialized_results
            ])
            
            return {
                "intent": "search_interaction",
                "tool": "search_interaction_tool",
                "database_operation": "SELECT",
                "status": "success",
                "message": output_msg,
                "data": {"results": serialized_results}
            }
    except Exception as e:
        return {
            "intent": "search_interaction",
            "tool": "search_interaction_tool",
            "database_operation": "SELECT",
            "status": "error",
            "message": f"Failed to search interactions: {str(e)}",
            "data": {}
        }

@tool
def schedule_followup_tool(
    doctor_name: str,
    follow_up_date: str,
    hospital_name: Optional[str] = None,
    purpose: Optional[str] = None
) -> Dict[str, Any]:
    """Update follow-up date for a Healthcare Professional (HCP) in PostgreSQL.
    Performs database UPDATE only. Never inserts new rows.
    """
    try:
        with db_session() as db:
            # Query for an existing follow-up with this doctor case-insensitively
            existing_followup = db.query(FollowUpModel).filter(
                FollowUpModel.doctor_name.ilike(doctor_name)
            ).first()

            if existing_followup:
                # Update existing record
                existing_followup.follow_up_date = follow_up_date
                if purpose:
                    existing_followup.purpose = purpose
                if hospital_name:
                    existing_followup.hospital_name = hospital_name
                db.flush()
                return {
                    "intent": "schedule_followup",
                    "tool": "schedule_followup_tool",
                    "database_operation": "UPDATE",
                    "status": "success",
                    "message": f"Successfully updated follow-up date to {follow_up_date} for Dr. {doctor_name}.",
                    "data": {
                        "id": existing_followup.id,
                        "doctor_name": existing_followup.doctor_name,
                        "follow_up_date": existing_followup.follow_up_date
                    }
                }
            else:
                return {
                    "intent": "schedule_followup",
                    "tool": "schedule_followup_tool",
                    "database_operation": "UPDATE",
                    "status": "error",
                    "message": f"HCP follow-up record for Dr. {doctor_name} was not found. Cannot update follow-up date.",
                    "data": {}
                }
    except Exception as e:
        return {
            "intent": "schedule_followup",
            "tool": "schedule_followup_tool",
            "database_operation": "UPDATE",
            "status": "error",
            "message": f"Failed to update follow-up: {str(e)}",
            "data": {}
        }

@tool
def recommendation_tool(
    doctor_name: str,
    medicines_discussed: List[str],
    doctor_feedback: Optional[str] = None,
    previous_interaction: Optional[str] = None
) -> Dict[str, Any]:
    """Generate pharmaceutical visit recommendations using ChatGroq based on discussion details and history.
    LLM only. Performs no database operations.
    """
    prompt = (
        f"You are an expert CRM advisor for pharmaceutical representatives.\n"
        f"Based on a recent discussion with Dr. {doctor_name} regarding the medicines: {', '.join(medicines_discussed)}.\n"
        f"Doctor's feedback: '{doctor_feedback or 'No feedback provided'}'\n"
        f"Previous interaction details: '{previous_interaction or 'No previous logs available'}'\n\n"
        f"Generate 2 brief, tailored recommendations or next steps for the pharmaceutical sales representative's next visit. Return only the recommendations."
    )
    try:
        response = llm.invoke(prompt)
        recommendation_text = response.content
        return {
            "intent": "recommendation",
            "tool": "recommendation_tool",
            "database_operation": "LLM",
            "status": "success",
            "message": recommendation_text,
            "data": {"recommendation": recommendation_text}
        }
    except Exception as e:
        return {
            "intent": "recommendation",
            "tool": "recommendation_tool",
            "database_operation": "LLM",
            "status": "error",
            "message": f"Failed to generate recommendations: {str(e)}",
            "data": {}
        }
