import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/client';

// ── Thunks ───────────────────────────────────────────────────────────────────

export const fetchInteractions = createAsyncThunk(
  'interactions/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/api/interactions/', { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to fetch interactions');
    }
  }
);

export const createInteraction = createAsyncThunk(
  'interactions/create',
  async (interactionData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/interactions/', interactionData);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to log interaction');
    }
  }
);

export const updateInteraction = createAsyncThunk(
  'interactions/update',
  async ({ id, data: updateData, regenerateSummary = false }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(
        `/api/interactions/${id}?regenerate_summary=${regenerateSummary}`,
        updateData
      );
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to update interaction');
    }
  }
);

export const deleteInteraction = createAsyncThunk(
  'interactions/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/api/interactions/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to delete');
    }
  }
);

export const previewSummary = createAsyncThunk(
  'interactions/previewSummary',
  async ({ raw_notes, hcp_name, products }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/interactions/summarize', {
        raw_notes,
        hcp_name,
        products,
      });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to generate summary');
    }
  }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

const interactionSlice = createSlice({
  name: 'interactions',
  initialState: {
    list: [],
    loading: false,
    submitting: false,
    error: null,
    lastCreated: null,
    summaryPreview: null,
    summaryLoading: false,
  },
  reducers: {
    clearLastCreated(state) {
      state.lastCreated = null;
    },
    clearSummaryPreview(state) {
      state.summaryPreview = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchInteractions
      .addCase(fetchInteractions.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // createInteraction
      .addCase(createInteraction.pending, (state) => { state.submitting = true; state.error = null; })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.submitting = false;
        state.lastCreated = action.payload;
        state.list.unshift(action.payload);
      })
      .addCase(createInteraction.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      // updateInteraction
      .addCase(updateInteraction.fulfilled, (state, action) => {
        const idx = state.list.findIndex((i) => i.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      })
      // deleteInteraction
      .addCase(deleteInteraction.fulfilled, (state, action) => {
        state.list = state.list.filter((i) => i.id !== action.payload);
      })
      // previewSummary
      .addCase(previewSummary.pending, (state) => { state.summaryLoading = true; })
      .addCase(previewSummary.fulfilled, (state, action) => {
        state.summaryLoading = false;
        state.summaryPreview = action.payload;
      })
      .addCase(previewSummary.rejected, (state) => { state.summaryLoading = false; });
  },
});

export const { clearLastCreated, clearSummaryPreview, clearError } = interactionSlice.actions;
export default interactionSlice.reducer;

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectInteractions = (state) => state.interactions.list;
export const selectInteractionsLoading = (state) => state.interactions.loading;
export const selectInteractionSubmitting = (state) => state.interactions.submitting;
export const selectLastCreated = (state) => state.interactions.lastCreated;
export const selectSummaryPreview = (state) => state.interactions.summaryPreview;
export const selectSummaryLoading = (state) => state.interactions.summaryLoading;
