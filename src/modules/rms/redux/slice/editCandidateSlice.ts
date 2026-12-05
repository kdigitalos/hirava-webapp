import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface JobPostingState {
  candidateData: any[];
}

const initialState: JobPostingState = {
  candidateData: [],
};

const editCandidateSlice = createSlice({
  name: 'editCandidateData',
  initialState,
  reducers: {
    setEditCandidateData: (state, action: PayloadAction<any[]>) => {
      state.candidateData = action.payload;
    },
  },
});

export const { setEditCandidateData } = editCandidateSlice.actions;
export default editCandidateSlice.reducer;
