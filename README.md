# Smart Period Tracking & PCOD Risk Prediction System

A phase-wise health insights platform for tracking menstrual cycles, analyzing irregularity patterns, predicting the next cycle, and estimating PCOD risk indicators.

## Phase 1: Project Setup

This workspace is scaffolded into two main parts:

- `backend/` - FastAPI service, SQLite storage, and analysis logic
- `frontend/` - React dashboard for data entry, visualizations, and insights

## Initial Architecture

- Users enter cycle and symptom data in the UI
- The frontend sends data to the FastAPI backend
- The backend stores data in SQLite and computes features
- Prediction and risk scoring live in dedicated service modules
- The dashboard renders summary metrics and charts
- Each user must have at least 12 months of cycle history available before the analysis layer runs
- The backend will treat 12 months of data as the minimum usable dataset for prediction and risk scoring

## Planned Module Layout

### Backend

- `app/main.py` - FastAPI application entry point
- `app/api/` - HTTP routes
- `app/core/` - configuration and shared constants
- `app/db/` - database connection and session helpers
- `app/models/` - SQLite-backed data models
- `app/schemas/` - request and response schemas
- `app/services/` - cycle prediction, feature extraction, and risk logic

### Frontend

- `src/App.tsx` - main application shell
- `src/components/` - reusable UI components
- `src/assets/` - static assets

## Phase 2: Database Design

This project will use **SQLite** for local storage and fast prototyping. The database schema is designed to support one user per dataset with at least 12 months of cycle history, plus linked symptom observations.

### Phase 3: Analysis & ML Integration

The next backend phase adds the intelligence layer: feature extraction, cycle length statistics, weighted next-cycle prediction, and PCOD risk scoring. This uses `numpy` for numeric calculations and is implemented in `backend/app/services/analysis.py`.

The current prediction model is a deterministic weighted formula rather than a learned optimizer. It predicts the next cycle length using the last three cycle gaps:

- `0.5 * last + 0.3 * previous + 0.2 * older`

The backend also performs a simple backtest over historical cycle lengths to report:

- MAE (mean absolute error)
- RMSE (root mean squared error)
- MAPE (mean absolute percentage error)
- backtest sample count

This makes the estimator transparent and allows later upgrade to a trainable model such as an LSTM.

### SQLite schema overview

- `users` — stores user identity and timestamps.
- `cycles` — stores menstrual cycle records with `start_date`, `end_date`, and `flow`.
- `symptoms` — stores date-based symptom events with severity.

### Initial SQL tables

The database schema is also available as `backend/schema.sql` and includes the CREATE TABLE statements needed to initialize the database.

## Health Disclaimer

This project is designed to estimate risk and surface patterns. It does not diagnose PCOD or replace medical advice.

## Next Phase

Phase 2 will add the SQLite schema and table design for users, cycles, and symptoms, including the minimum 12-month dataset rule per user.
