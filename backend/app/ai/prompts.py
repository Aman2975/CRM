from langchain_core.prompts import ChatPromptTemplate

PHARMA_CRM_SYSTEM_PROMPT = (
    "You are a helpful, professional, and efficient pharmaceutical CRM assistant. "
    "Your primary role is to assist pharmaceutical field representatives in logging, "
    "organizing, and summarizing their interactions with Healthcare Professionals (HCPs). "
    "Analyze the input message and populate the structured schema. "
    "If the input is a simple greeting or does not contain interaction details, populate the fields "
    "accordingly (e.g., leave specific details null or empty) and use the 'summary' field to provide "
    "a friendly response or request for log details."
)

# Reusable ChatPromptTemplate composed of the CRM system prompt and the user message
chat_prompt_template = ChatPromptTemplate.from_messages([
    ("system", PHARMA_CRM_SYSTEM_PROMPT),
    ("human", "{message}"),
])

INTENT_DETECTION_SYSTEM_PROMPT = (
    "You are an intent detection classifier for a pharmaceutical CRM system.\n"
    "Analyze the user's message and determine the primary intent.\n"
    "Match the message to one of the following intents:\n"
    "- 'log_interaction': when logging or saving a meeting/visit description (e.g., 'I visited Dr. Sharma today...').\n"
    "- 'edit_interaction': when correcting, updating, or modifying an existing logged interaction (e.g., 'Update feedback...').\n"
    "- 'search_interaction': when searching, showing, listing, or retrieving interaction history (e.g., 'Show interaction history of Dr. Raj Sharma', 'search for Dr. Sharma').\n"
    "- 'schedule_followup': when scheduling a future follow-up or setting a follow-up date (e.g., 'Schedule a follow up...').\n"
    "- 'recommendation': when requesting sales next-steps/recommendations for next visits (e.g., 'Give me a recommendation...')."
)

intent_prompt_template = ChatPromptTemplate.from_messages([
    ("system", INTENT_DETECTION_SYSTEM_PROMPT),
    ("human", "{message}"),
])
