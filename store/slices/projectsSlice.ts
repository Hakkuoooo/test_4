import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface Project {
  id: string;
  tenantId: string;
  ownerId: string;
  title: string;
  status: 'draft' | 'active' | 'done' | 'archived';
  updatedAt: number;
  pendingChange?: { title?: string; status?: Project['status'] };
}

interface ProjectsState {
  byId: Record<string, Project>;
  ids: string[];
  loading: boolean;
}

const initialState: ProjectsState = {
  byId: {},
  ids: [],
  loading: false,
};

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    projectsLoaded(state, action: PayloadAction<Project[]>) {
      state.byId = {};
      state.ids = [];
      for (const p of action.payload) {
        state.byId[p.id] = p;
        state.ids.push(p.id);
      }
      state.loading = false;
    },
    /**
     * Optimistic update: stash the change in `pendingChange` so the UI shows
     * it immediately, but the canonical fields stay until the server confirms.
     */
    projectUpdateOptimistic(
      state,
      action: PayloadAction<{ id: string; change: Project['pendingChange'] }>,
    ) {
      const p = state.byId[action.payload.id];
      if (p) p.pendingChange = action.payload.change;
    },
    projectUpdateConfirmed(
      state,
      action: PayloadAction<{ id: string; updates: Partial<Project> }>,
    ) {
      const p = state.byId[action.payload.id];
      if (p) {
        Object.assign(p, action.payload.updates);
        p.pendingChange = undefined;
        p.updatedAt = Date.now();
      }
    },
    projectUpdateRolledBack(state, action: PayloadAction<{ id: string }>) {
      const p = state.byId[action.payload.id];
      if (p) p.pendingChange = undefined;
    },
  },
});

export const {
  projectsLoaded,
  projectUpdateOptimistic,
  projectUpdateConfirmed,
  projectUpdateRolledBack,
} = projectsSlice.actions;
export default projectsSlice.reducer;
