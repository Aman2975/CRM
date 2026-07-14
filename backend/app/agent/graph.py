from langgraph.graph import StateGraph, START, END
from app.agent.state import CRMState
from app.agent.intent_node import detect_intent_node
from app.agent.nodes import extract_interaction_node
from app.agent.tool_executor import execute_tool_node

# Define a StateGraph using our CRMState
workflow = StateGraph(CRMState)

# Add the nodes for intent detection, extraction, and tool execution
workflow.add_node("intent_detection", detect_intent_node)
workflow.add_node("extract_interaction", extract_interaction_node)
workflow.add_node("execute_tool", execute_tool_node)

def route_intent(state: CRMState) -> str:
    """Router function to determine whether to skip structured field extraction.
    
    Part 4 Constraint: Extraction node should execute ONLY for log_interaction.
    It should NEVER execute for search, edit, recommendation, or followup.
    """
    intent = state.get("intent")
    if intent == "log_interaction":
        return "extract_interaction"
    return "execute_tool"

# Define the workflow routing edges
workflow.add_edge(START, "intent_detection")

# Apply conditional edges after intent classification
workflow.add_conditional_edges(
    "intent_detection",
    route_intent,
    {
        "extract_interaction": "extract_interaction",
        "execute_tool": "execute_tool"
    }
)

# Extract interaction links directly to the tool executor
workflow.add_edge("extract_interaction", "execute_tool")
workflow.add_edge("execute_tool", END)

# Compile and export the compiled workflow graph
graph = workflow.compile()
agent = graph
