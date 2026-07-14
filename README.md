# AI-First CRM HCP Module

This project is an AI-first Customer Relationship Management (CRM) system designed for Healthcare Professionals (HCPs). It enables pharmaceutical field representatives to log, search, and manage interactions with doctors using either a conversational chat interface or a structured form. The system employs Large Language Models (LLMs) to classify user intents and extract structured data fields from natural language messages. LangGraph is used to orchestrate workflow routing, validation, and database operations.

---

## Tech Stack

### Frontend
- React
- TypeScript
- Redux Toolkit

### Backend
- Python
- FastAPI
- SQLAlchemy

### AI Orchestration
- LangGraph
- LangChain
- ChatGroq (utilizing Gemma2-9B-IT)

### Database
- PostgreSQL

---

## Features

- Conversational interaction logging: Representatives can describe visits in natural language.
- Structured interaction form: Form fields represent the current HCP interaction profile and synchronise in real-time.
- AI-powered information extraction: Auto-populates profiles directly from conversational details.
- Intent detection: Identifies representative queries (logging, searching, editing, scheduling, or requests for recommendations).
- LangGraph workflow orchestration: Determines custom node execution paths depending on classified intents.
- CRUD operations: Supports saving, searching, and updating interaction records.
- Search interaction history: Queries and displays past doctor visits in responsive tables.
- Edit interactions: Updates existing records case-by-case without duplicating entries.
- Follow-up scheduling: Modifies doctor follow-up records.
- AI recommendations: Recommends next-visit guidelines based on historical visit contexts.
- PostgreSQL persistence: Stores interactions in a relational database.
- Responsive React UI: Employs a clean layout designed for mobile, tablet, and desktop viewports.

---

## Project Structure

```text
ai_crm/
├── app/
│   ├── agent/
│   │   ├── graph.py               # StateGraph compiler and edge routing
│   │   ├── intent_node.py         # Intent classification logic
│   │   ├── nodes.py               # Structured profile extraction node
│   │   ├── state.py               # CRMState type definitions
│   │   └── tool_executor.py       # CRM tool invocation node
│   ├── ai/
│   │   ├── llm.py                 # ChatGroq client initialization
│   │   └── prompts.py             # System prompt templates
│   ├── api/
│   │   ├── chat.py                # FastAPI HTTP routing endpoint
│   │   └── schemas.py             # Pydantic request/response structures
│   ├── db/
│   │   └── session.py             # SQLAlchemy session lifecycle management
│   ├── models/
│   │   └── interaction.py         # SQLAlchemy schema declarations
│   └── main.py                    # FastAPI entrypoint
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatView.tsx       # Conversational timeline component
│   │   │   └── FormView.tsx       # Structured profile editor component
│   │   ├── redux/
│   │   │   ├── interactionSlice.ts# Redux Toolkit slice logic
│   │   │   └── store.ts           # Redux state store
│   │   ├── App.css                # Enterprise design styling
│   │   ├── App.tsx                # Layout shell component
│   │   └── main.tsx               # Client entrypoint
│   └── package.json
├── .env                           # Local configuration variables
└── README.md                      # Documentation
```

---

## How It Works

The workflow below illustrates the step-by-step processing of request inputs:

```text
Representative
      │
      ▼
Chat / Form Input
      │
      ▼
FastAPI POST /interaction
      │
      ▼
LangGraph Execution
      │
      ├─► Intent Detection (Classifies intent label)
      │
      ├─► Extract Interaction (Only executed on 'log_interaction' intent)
      │
      └─► Execute Tool (Selects and executes matching tool)
            │
            ▼
    Business CRM Tool
            │
      ┌─────┴─────┐
      ▼           ▼
PostgreSQL       LLM
 (CRUD)       (Advice)
      │           │
      └─────┬─────┘
            ▼
Unified JSON Response (success, intent, tool, database_operation, message, data, interaction)
            │
            ▼
React Frontend (Redux update and view rendering)
```

---

## Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL database instance

### Backend Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/ai-first-crm-hcp-module.git
   cd ai-first-crm-hcp-module
   ```

2. Create a Python virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. Install requirements:
   ```bash
   pip install -r requirements.txt
   ```

4. Create and configure your `.env` file in the root directory:
   ```env
   GROQ_API_KEY=your_groq_api_key
   MODEL_NAME=gemma2-9b-it
   DATABASE_URL=postgresql://user:password@localhost:5432/dbname
   ```

5. Run database migrations / seed schemes:
   Ensure your local PostgreSQL database is running, then run backend schema alterations.

6. Launch the FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | API access key for Groq Cloud services. | `gsk_...` |
| `MODEL_NAME` | The Groq LLM model name used for processing. | `gemma2-9b-it` |
| `DATABASE_URL` | SQLAlchemy connection string to PostgreSQL database. | `postgresql://postgres:root@localhost:5432/ai_crm` |

---

## API Endpoints

| Method | Endpoint | Description | Request Payload | Response Schema |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/interaction` | Unified endpoint. Processes chat messages via agent or direct form submissions. | `UnifiedRequest` (optional message, fields, or ID) | `InteractionResponse` |

---

## AI Workflow

1. **User Message**: The representative submits text input.
2. **Intent Detection**: The message passes to `IntentClassifier` using ChatGroq. It maps the message to a structured intent (`log_interaction`, `edit_interaction`, `search_interaction`, `schedule_followup`, or `recommendation`).
3. **LangGraph Edge**: Routing logic determines the next node. If the intent is `log_interaction`, the extraction node runs. Otherwise, the graph skips extraction and goes directly to the tool node.
4. **Tool Selection**: The `execute_tool_node` parses parameters dynamically from the message context.
5. **Execution**: The selected tool completes a database transaction or requests advice from the LLM.
6. **Response**: LangGraph returns the outputs to the FastAPI route to be returned as unified JSON.

---

## Business CRM Tools

- **Log Interaction**: Creates new entries in the database. Performs `INSERT` only.
- **Edit Interaction**: Updates fields on existing database entries by primary key ID. Performs `UPDATE` only.
- **Search Interaction**: Queries previous database entries by doctor name or ID. Performs `SELECT` only.
- **Schedule Follow-up**: Updates doctor follow-up dates in the follow-up table. Performs `UPDATE` only.
- **Recommendation**: Uses ChatGroq to generate visit guidelines from historical logs. Performs no database operations.

---

## Screenshots

### Dashboard
*(Add screenshot)*

### Log Interaction Screen
*(Add screenshot)*

### Interaction History
*(Add screenshot)*

---

## Future Improvements

- Authentication: Add secure authentication using JWT.
- Role-based access: Restrict database writes depending on representative roles.
- Calendar integration: Connect follow-up dates with external email calendars.
- Dashboard analytics: Display trends in medicines discussed and doctor feedback.
- Voice interaction: Convert speech-to-text for logging on-the-go.
- Email reminders: Automate reminders for scheduled follow-ups.

---

## License

This project is licensed under the MIT License.
