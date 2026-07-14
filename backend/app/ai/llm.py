import logging
from langchain_groq import ChatGroq
from app.config import settings

logger = logging.getLogger(__name__)

# Validate configuration
if not settings.GROQ_API_KEY:
    logger.error("GROQ_API_KEY is not set in environment settings.")
    raise ValueError(
        "Missing configuration: GROQ_API_KEY must be set to initialize the LLM client."
    )

if not settings.MODEL_NAME:
    logger.error("MODEL_NAME is not set in environment settings.")
    raise ValueError(
        "Missing configuration: MODEL_NAME must be set to initialize the LLM client."
    )

try:
    logger.info("Initializing ChatGroq client with model: %s", settings.MODEL_NAME)
    llm = ChatGroq(
        api_key=settings.GROQ_API_KEY,
        model_name=settings.MODEL_NAME,
    )
except Exception as e:
    logger.error("Error occurred while initializing ChatGroq client: %s", e)
    raise RuntimeError(f"Failed to initialize ChatGroq client: {e}") from e
