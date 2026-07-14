import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface InteractionState {
  id?: number; // Optional database ID
  doctor_name: string;
  hospital_name: string;
  medicines_discussed: string[];
  doctor_feedback: string;
  interaction_date: string;
  samples_given: string[];
  follow_up_date: string;
  summary: string;
}

export interface Message {
  sender: 'user' | 'assistant';
  text: string;
  intent?: string | null;
  tool_result?: any | null;
}

export interface ChatState {
  interaction: InteractionState;
  conversation_messages: Message[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  loadingStates: {
    aiProcessing: boolean;
    savingInteraction: boolean;
    updatingInteraction: boolean;
  };
  fieldErrors: Partial<Record<keyof InteractionState, string>>;
  apiError: string | null;
  extractedFields: Array<keyof InteractionState>; // Tracks fields populated by AI
  intent: string | null;       // Current classified CRM intent
  tool_result: any | null;     // Output message/structure of tool execution
  response: string | null;     // General response text
}

const initialInteraction: InteractionState = {
  doctor_name: '',
  hospital_name: '',
  medicines_discussed: [],
  doctor_feedback: '',
  interaction_date: '',
  samples_given: [],
  follow_up_date: '',
  summary: '',
};

const initialState: ChatState = {
  interaction: initialInteraction,
  conversation_messages: [],
  status: 'idle',
  loadingStates: {
    aiProcessing: false,
    savingInteraction: false,
    updatingInteraction: false,
  },
  fieldErrors: {},
  apiError: null,
  extractedFields: [],
  intent: null,
  tool_result: null,
  response: null,
};

// Get API base URL dynamically
const getApiUrl = (): string => {
  let apiUrl = import.meta.env.VITE_API_URL || '';
  if (!apiUrl || apiUrl.includes("localhost")) {
    const backendHost = window.location.hostname || "localhost";
    apiUrl = `http://${backendHost}:8000`;
  }
  return apiUrl.replace(/\/$/, "");
};

// Async thunk to submit conversational chat message to POST /interaction
export const submitChatMessage = createAsyncThunk(
  'interaction/submitChatMessage',
  async (message: string, { rejectWithValue }) => {
    try {
      const response = await fetch(`${getApiUrl()}/interaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${response.status}`);
      }

      return await response.json(); // Returns { intent, response, interaction, tool_result, error }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to communicate with CRM AI.');
    }
  }
);

// Async thunk to save the entire Redux interaction object directly to POST /interaction (direct save/update)
export const saveInteraction = createAsyncThunk(
  'interaction/saveInteraction',
  async (interaction: InteractionState, { rejectWithValue }) => {
    try {
      const response = await fetch(`${getApiUrl()}/interaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(interaction),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${response.status}`);
      }

      return await response.json(); // Returns { intent, response, interaction, tool_result, error }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to save interaction.');
    }
  }
);

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    setInteraction: (state, action: PayloadAction<InteractionState>) => {
      state.interaction = action.payload;
      state.fieldErrors = {};
      state.extractedFields = [];
    },
    mergeInteraction: (state, action: PayloadAction<Partial<InteractionState>>) => {
      const incoming = action.payload;
      if (!incoming) return;
      
      // Explicitly merge id if present
      if (incoming.id !== undefined && incoming.id !== null) {
        state.interaction.id = incoming.id;
      }
      
      Object.keys(state.interaction).forEach((key) => {
        const fieldKey = key as keyof InteractionState;
        if (fieldKey === 'id') return; // Skip standard merge check for id
        const val = incoming[fieldKey];
        if (val !== undefined && val !== null && val !== '') {
          if (Array.isArray(val)) {
            if (val.length > 0) {
              // @ts-ignore
              state.interaction[fieldKey] = val;
              if (!state.extractedFields.includes(fieldKey)) {
                state.extractedFields.push(fieldKey);
              }
            }
          } else {
            // @ts-ignore
            state.interaction[fieldKey] = val;
            if (!state.extractedFields.includes(fieldKey)) {
              state.extractedFields.push(fieldKey);
            }
          }
        }
      });
      state.fieldErrors = {};
    },
    updateField: (state, action: PayloadAction<{ field: keyof InteractionState; value: any }>) => {
      const { field, value } = action.payload;
      // @ts-ignore
      state.interaction[field] = value;
      delete state.fieldErrors[field];
      
      // If manually edited, remove the "AI Extracted" status
      state.extractedFields = state.extractedFields.filter(f => f !== field);
    },
    resetInteraction: (state) => {
      state.interaction = { ...initialInteraction };
      state.fieldErrors = {};
      state.apiError = null;
      state.extractedFields = [];
      state.intent = null;
      state.tool_result = null;
      state.response = null;
      state.status = 'idle';
    },
    addConversationMessage: (state, action: PayloadAction<Message>) => {
      state.conversation_messages.push(action.payload);
    },
    setFieldError: (state, action: PayloadAction<{ field: keyof InteractionState; error: string }>) => {
      state.fieldErrors[action.payload.field] = action.payload.error;
    },
    clearErrors: (state) => {
      state.fieldErrors = {};
      state.apiError = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Chat message thunk states
      .addCase(submitChatMessage.pending, (state) => {
        state.loadingStates.aiProcessing = true;
        state.apiError = null;
        state.intent = null;
        state.tool_result = null;
      })
      .addCase(submitChatMessage.fulfilled, (state, action) => {
        state.loadingStates.aiProcessing = false;
        
        state.intent = action.payload.intent;
        state.tool_result = {
          tool: action.payload.tool,
          database_operation: action.payload.database_operation,
          status: action.payload.success ? 'success' : 'error',
          message: action.payload.message,
          data: action.payload.data
        };
        state.response = action.payload.message;
        
        // Add assistant text response to conversation history
        const assistantText = action.payload.message || 'Interaction processed successfully.';
        state.conversation_messages.push({ 
          sender: 'assistant', 
          text: assistantText,
          intent: action.payload.intent,
          tool_result: state.tool_result
        });
        
        // Extract interaction data and merge it into global interaction state
        if (action.payload.interaction) {
          const incoming: Partial<InteractionState> = action.payload.interaction;
          
          // Merge ID explicitly
          if (incoming.id !== undefined && incoming.id !== null) {
            state.interaction.id = incoming.id;
          }
          
          Object.keys(state.interaction).forEach((key) => {
            const fieldKey = key as keyof InteractionState;
            if (fieldKey === 'id') return; // Skip standard check for ID
            const val = incoming[fieldKey];
            if (val !== undefined && val !== null && val !== '') {
              if (Array.isArray(val)) {
                if (val.length > 0) {
                  // @ts-ignore
                  state.interaction[fieldKey] = val;
                  if (!state.extractedFields.includes(fieldKey)) {
                    state.extractedFields.push(fieldKey);
                  }
                }
              } else {
                // @ts-ignore
                state.interaction[fieldKey] = val;
                if (!state.extractedFields.includes(fieldKey)) {
                  state.extractedFields.push(fieldKey);
                }
              }
            }
          });
        }
      })
      .addCase(submitChatMessage.rejected, (state, action) => {
        state.loadingStates.aiProcessing = false;
        state.apiError = action.payload as string;
        state.conversation_messages.push({ 
          sender: 'assistant', 
          text: `⚠️ Error: ${action.payload || 'Failed to process request.'}` 
        });
      })
      // Save interaction thunk states
      .addCase(saveInteraction.pending, (state) => {
        state.loadingStates.savingInteraction = true;
        state.apiError = null;
        state.status = 'loading';
      })
      .addCase(saveInteraction.fulfilled, (state, action) => {
        state.loadingStates.savingInteraction = false;
        state.apiError = null;
        state.status = 'succeeded';
        state.tool_result = {
          tool: action.payload.tool,
          database_operation: action.payload.database_operation,
          status: action.payload.success ? 'success' : 'error',
          message: action.payload.message,
          data: action.payload.data
        };
        
        // Save the returned ID on direct saves too
        if (action.payload.interaction) {
          const incoming = action.payload.interaction;
          if (incoming.id !== undefined && incoming.id !== null) {
            state.interaction.id = incoming.id;
          }
        }

        // Add confirmation message to chat history
        state.conversation_messages.push({
          sender: 'assistant',
          text: action.payload.message || 'Interaction saved successfully.',
          intent: 'log_interaction',
          tool_result: state.tool_result
        });
      })
      .addCase(saveInteraction.rejected, (state, action) => {
        state.loadingStates.savingInteraction = false;
        state.apiError = action.payload as string;
        state.status = 'failed';
      });
  },
});

export const {
  setInteraction,
  mergeInteraction,
  updateField,
  resetInteraction,
  addConversationMessage,
  setFieldError,
  clearErrors,
} = interactionSlice.actions;

// Selectors
export const selectInteraction = (state: { interaction: ChatState }) => state.interaction.interaction;
export const selectConversation = (state: { interaction: ChatState }) => state.interaction.conversation_messages;

export default interactionSlice.reducer;
