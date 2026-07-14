from fastapi import APIRouter, HTTPException
from app.api.schemas import UnifiedRequest, InteractionResponse
from app.agent import agent

router = APIRouter()

@router.post("/interaction", response_model=InteractionResponse)
async def interaction_endpoint(payload: UnifiedRequest):
    """
    Exposed unified endpoint for the AI CRM.
    
    Contains NO business or database operations. All requests are routed
    directly through the LangGraph execution flow.
    """
    print("\n--- Received Request ---")
    print(f"Payload: {payload.model_dump()}")
    print("Graph Started")
    
    try:
        # Determine if request is a conversational chat message or a direct form submission
        if payload.message is not None and payload.message.strip() != "":
            # Chat flow: Let intent detection classify intent and extract details from message
            initial_state = {
                "user_message": payload.message,
                "interaction": None,
                "intent": None,
                "response": None,
                "tool_result": None,
                "error": None
            }
        else:
            # Direct save/edit flow: Intent is pre-set based on whether a database ID is present
            interaction_data = payload.model_dump(exclude={'message'})
            
            initial_state = {
                "user_message": "",
                "interaction": interaction_data,
                "intent": "edit_interaction" if payload.id is not None else "log_interaction",
                "response": None,
                "tool_result": None,
                "error": None
            }
            
        # Execute the LangGraph pipeline
        final_state = await agent.ainvoke(initial_state)
        
        print("Graph Finished")
        
        # Parse result status details
        tool_res = final_state.get("tool_result") or {}
        success_status = False
        if not final_state.get("error") and tool_res.get("status") == "success":
            success_status = True
            
        response_payload = InteractionResponse(
            success=success_status,
            intent=final_state.get("intent"),
            tool=tool_res.get("tool"),
            database_operation=tool_res.get("database_operation"),
            message=final_state.get("response") or final_state.get("error") or "Operation completed successfully.",
            data=tool_res.get("data") or {},
            interaction=final_state.get("interaction")
        )
        
        print(f"Response: {response_payload.model_dump()}")
        print("Response Sent\n")
        return response_payload
        
    except Exception as e:
        print(f"Error executing graph pipeline: {str(e)}")
        print("Graph Finished (with errors)\n")
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred while executing the agent workflow: {str(e)}"
        )
