import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface JobPostingState {
  jobData: any[];
}

const initialState: JobPostingState = {
  jobData: [],
};

const editFieldSlice = createSlice({
  name: 'editFieldData',
  initialState,
  reducers: {
    setEditFieldData: (state, action: PayloadAction<any[]>) => {
      state.jobData = action.payload;
    },
  },
});

export const { setEditFieldData } = editFieldSlice.actions;
export default editFieldSlice.reducer;
