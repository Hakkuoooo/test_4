import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Session } from '@/lib/auth/session';

interface AuthState {
  session: Session | null;
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
}

const initialState: AuthState = {
  session: null,
  status: 'idle',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionLoaded(state, action: PayloadAction<Session>) {
      state.session = action.payload;
      state.status = 'authenticated';
    },
    sessionCleared(state) {
      state.session = null;
      state.status = 'unauthenticated';
    },
    sessionLoading(state) {
      state.status = 'loading';
    },
  },
});

export const { sessionLoaded, sessionCleared, sessionLoading } = authSlice.actions;
export default authSlice.reducer;
