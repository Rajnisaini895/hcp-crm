import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/client';

// ── Thunks ───────────────────────────────────────────────────────────────────

export const sendAgentMessage = createAsyncThunk(
  'agent/sendMessage',
  async ({ message, conversationHistory, hcpId, repName }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/agent/chat', {
        message,
        conversation_history: conversationHistory,
        hcp_id: hcpId || null,
        rep_name: repName || 'Field Rep',
      });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Agent is unavailable. Please try again.');
    }
  }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

const agentSlice = createSlice({
  name: 'agent',
  initialState: {
    messages: [],       // { role: 'user'|'assistant', content, toolCalls?, timestamp }
    loading: false,
    error: null,
    lastInteractionLogged: null,
    suggestedActions: [],
  },
  reducers: {
    addUserMessage(state, action) {
      state.messages.push({
        role: 'user',
        content: action.payload,
        timestamp: new Date().toISOString(),
      });
    },
    clearConversation(state) {
      state.messages = [];
      state.error = null;
      state.lastInteractionLogged = null;
      state.suggestedActions = [];
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendAgentMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendAgentMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({
          role: 'assistant',
          content: action.payload.response,
          toolCalls: action.payload.tool_calls || [],
          suggestedActions: action.payload.suggested_actions || [],
          timestamp: new Date().toISOString(),
        });
        if (action.payload.interaction_logged) {
          state.lastInteractionLogged = action.payload.interaction_logged;
        }
        state.suggestedActions = action.payload.suggested_actions || [];
      })
      .addCase(sendAgentMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.messages.push({
          role: 'assistant',
          content: `Sorry, I encountered an error: ${action.payload}`,
          isError: true,
          timestamp: new Date().toISOString(),
        });
      });
  },
});

export const { addUserMessage, clearConversation, clearError } = agentSlice.actions;
export default agentSlice.reducer;

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectAgentMessages = (state) => state.agent.messages;
export const selectAgentLoading = (state) => state.agent.loading;
export const selectAgentError = (state) => state.agent.error;
export const selectSuggestedActions = (state) => state.agent.suggestedActions;
