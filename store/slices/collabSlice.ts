import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface Presence {
  userId: string;
  displayName: string;
  resourceId: string;
  cursor?: { line: number; col: number };
  lastSeen: number;
}

interface CollabState {
  /** map of resourceId -> userId -> presence */
  presence: Record<string, Record<string, Presence>>;
  documentVersions: Record<string, number>;
  connected: boolean;
}

const initialState: CollabState = {
  presence: {},
  documentVersions: {},
  connected: false,
};

const collabSlice = createSlice({
  name: 'collab',
  initialState,
  reducers: {
    socketConnected(state) {
      state.connected = true;
    },
    socketDisconnected(state) {
      state.connected = false;
    },
    presenceUpdated(state, action: PayloadAction<Presence>) {
      const { resourceId, userId } = action.payload;
      state.presence[resourceId] ??= {};
      state.presence[resourceId][userId] = action.payload;
    },
    presenceLeft(
      state,
      action: PayloadAction<{ resourceId: string; userId: string }>,
    ) {
      const room = state.presence[action.payload.resourceId];
      if (room) delete room[action.payload.userId];
    },
    documentVersionAdvanced(
      state,
      action: PayloadAction<{ resourceId: string; version: number }>,
    ) {
      state.documentVersions[action.payload.resourceId] = action.payload.version;
    },
  },
});

export const {
  socketConnected,
  socketDisconnected,
  presenceUpdated,
  presenceLeft,
  documentVersionAdvanced,
} = collabSlice.actions;
export default collabSlice.reducer;
