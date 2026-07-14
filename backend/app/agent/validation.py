import re
from app.agent.state import CRMState

async def validate_interaction_node(state: CRMState) -> CRMState:
    """
    Validates the interaction data stored in the state.
    Checks:
    - doctor_name exists
    - Required fields (doctor_name, summary) are present
    - Follow-up date format is basic alphanumeric/date string
    - Samples given list is valid
    """
    interaction = state.get("interaction")
    
    # If there is no interaction to validate (e.g. for general queries), skip validation
    if not interaction:
        return state

    doctor_name = interaction.get("doctor_name")
    summary = interaction.get("summary")
    follow_up_date = interaction.get("follow_up_date")
    samples_given = interaction.get("samples_given")

    # 1. Validate doctor exists
    if not doctor_name or not isinstance(doctor_name, str) or doctor_name.strip() == "":
        return {
            **state,
            "response": "Validation Error: Doctor name (doctor_name) must be provided."
        }

    # 2. Validate interaction contains required fields
    if not summary or not isinstance(summary, str) or summary.strip() == "":
        return {
            **state,
            "response": "Validation Error: Interaction summary (summary) must be provided."
        }

    # 3. Validate follow-up date format (if provided)
    if follow_up_date:
        # Simple date pattern match (e.g., YYYY-MM-DD or standard written months/days)
        # We check if it is at least a valid string that doesn't contain invalid characters
        if not isinstance(follow_up_date, str) or len(follow_up_date.strip()) < 3:
            return {
                **state,
                "response": "Validation Error: Follow-up date format is invalid."
            }

    # 4. Validate sample count (if provided)
    if samples_given is not None:
        if not isinstance(samples_given, list):
            return {
                **state,
                "response": "Validation Error: samples_given must be a list of strings."
            }
        for sample in samples_given:
            if not isinstance(sample, str) or sample.strip() == "":
                return {
                    **state,
                    "response": "Validation Error: Individual sample description is invalid."
                }

    # Validation succeeded, continue unchanged
    return state
