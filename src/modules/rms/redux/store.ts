import { combineReducers, configureStore } from "@reduxjs/toolkit";
import jobPostingReducer from "./slice/jobPostingSlice";
import ediFieldDataReducer from "./slice/editFieldSlice";
import editCandidateDataReducer from "./slice/editCandidateSlice";
import authReducer from "./slice/authSlice";
import {
  type TypedUseSelectorHook,
  useDispatch,
  useSelector,
} from "react-redux";
import { jobApi } from "./services/jobApi";
import { authApi } from "./services/authApi";
import { jobOpeningsApi } from "./services/jobOpeningsApi";
import { templateApi } from "./services/templateApi";
import { candidatesApi } from "./services/candidatesApi";
import { interviewApi } from './services/interviewApi';
import { interviewScheduleApi } from './services/interviewScheduleApi';
import { dashboardApi } from "./services/dashboardApi";
import { feedbackApi } from "./services/feedbackApi";
import { sendEmailApi } from "./services/sendEmailApi";

export const makeStore = () => {
  const rootReducer = combineReducers({
    jobPosting: jobPostingReducer,
    editFieldData: ediFieldDataReducer,
    editCandidateData: editCandidateDataReducer,
    auth: authReducer,
    [jobApi.reducerPath]: jobApi.reducer,
    [authApi.reducerPath]: authApi.reducer,
    [jobOpeningsApi.reducerPath]: jobOpeningsApi.reducer,
    [templateApi.reducerPath]: templateApi.reducer,
    [candidatesApi.reducerPath]: candidatesApi.reducer,
    [interviewApi.reducerPath]: interviewApi.reducer,
    [interviewScheduleApi.reducerPath]: interviewScheduleApi.reducer,
    [dashboardApi.reducerPath]: dashboardApi.reducer,
    [feedbackApi.reducerPath]: feedbackApi.reducer,
    [sendEmailApi.reducerPath]: sendEmailApi.reducer,
  });

  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: [
            jobApi.reducerPath,
            authApi.reducerPath,
            jobOpeningsApi.reducerPath,
            templateApi.reducerPath,
            candidatesApi.reducerPath,
            interviewApi.reducerPath,
            interviewScheduleApi.reducerPath,
            sendEmailApi.reducerPath,
            "persist/PERSIST",
            "persist/REHYDRATE",
          ],
          ignoredActionPaths: [
            "payload.headers",
            "payload.config",
            "payload.request",
            "register",
            "rehydrate",
            // RTK Query (fetchBaseQuery) attaches the native Request/Response
            // objects here; they are not serializable.
            "meta.baseQueryMeta.request",
            "meta.baseQueryMeta.response",
          ],
        },
      }).concat(
        jobApi.middleware,
        authApi.middleware,
        jobOpeningsApi.middleware,
        templateApi.middleware,
        candidatesApi.middleware,
        interviewApi.middleware,
        interviewScheduleApi.middleware,
        dashboardApi.middleware,
        feedbackApi.middleware,
        sendEmailApi.middleware,
      ),
    devTools: process.env.NODE_ENV !== "production",
  });

  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
