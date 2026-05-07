import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Tenant } from '@/lib/tenant/context';

interface TenantState {
  current: Tenant | null;
  switching: boolean;
}

const initialState: TenantState = {
  current: null,
  switching: false,
};

const tenantSlice = createSlice({
  name: 'tenant',
  initialState,
  reducers: {
    tenantSet(state, action: PayloadAction<Tenant>) {
      state.current = action.payload;
      state.switching = false;
    },
    tenantSwitching(state) {
      state.switching = true;
    },
  },
});

export const { tenantSet, tenantSwitching } = tenantSlice.actions;
export default tenantSlice.reducer;
