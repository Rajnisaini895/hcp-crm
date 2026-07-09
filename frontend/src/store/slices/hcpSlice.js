import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/client';

// ── Thunks ───────────────────────────────────────────────────────────────────

export const fetchHCPs = createAsyncThunk(
  'hcps/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/api/hcps/', { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to fetch HCPs');
    }
  }
);

export const fetchHCPById = createAsyncThunk(
  'hcps/fetchById',
  async (hcpId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/api/hcps/${hcpId}`);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'HCP not found');
    }
  }
);

export const createHCP = createAsyncThunk(
  'hcps/create',
  async (hcpData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/hcps/', hcpData);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to create HCP');
    }
  }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

const hcpSlice = createSlice({
  name: 'hcps',
  initialState: {
    list: [],
    selected: null,       // currently active HCP for log interaction
    loading: false,
    error: null,
  },
  reducers: {
    selectHCP(state, action) {
      state.selected = action.payload;
    },
    clearSelectedHCP(state) {
      state.selected = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchHCPs
      .addCase(fetchHCPs.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchHCPs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // fetchHCPById
      .addCase(fetchHCPById.fulfilled, (state, action) => {
        state.selected = action.payload;
      })
      // createHCP
      .addCase(createHCP.fulfilled, (state, action) => {
        state.list.unshift(action.payload);
      });
  },
});

export const { selectHCP, clearSelectedHCP, clearError } = hcpSlice.actions;
export default hcpSlice.reducer;

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectAllHCPs = (state) => state.hcps.list;
export const selectSelectedHCP = (state) => state.hcps.selected;
export const selectHCPsLoading = (state) => state.hcps.loading;
