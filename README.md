
# Eventually Consistent Form Assignment

This is a simple React application demonstrating eventually consistent form submission with offline resilience mechanisms.

## Features

- **Idempotency**: Prevents duplicate submissions using a unique UUID generated for each specific submission attempt.
- **Resilient Retry Logic**: Automatically retries failed requests (up to 5 times) with exponential backoff on temporary failures (503).
- **State Management**: Clear visual feedback for pending, success, and error states.
- **Mock API**: Simulates network latency, random failures, and delayed successes.

## How It Works

### 1. State Transitions

The application manages the following states:
- **Idle**: Initial state.
- **Pending**: Submission is in progress. User inputs are disabled. shows a spinner.
- **Retrying**: A sub-state of Pending where the application automatically retries after a failure.
- **Success**: Transaction confirmed by the Mock API. Form resets.
- **Error**: Permanent failure after max retries or non-retryable error.

### 2. Retry Logic (Exponential Backoff)

If the Mock API returns a `503 Service Unavailable` error:
1. The app catches the error.
2. Checks if `retryCount < maxRetries` (5).
3. If true, waits for a calculated delay: `min(1000 * 2^(attempt-1), 10000)` ms.
   - Attempt 1: 1s
   - Attempt 2: 2s
   - Attempt 3: 4s
   - ...
4. Retries the request with the **same** idempotency key.

### 3. Preventing Duplicate Submissions

- **UI Level**: The submit button is disabled immediately upon click, preventing accidental double-clicks.
- **API Level**: Each submission includes a unique `idempotencyKey`. The Mock API checks this key against its in-memory database.
  - If a request with the same key is received (e.g., during a retry), the API recognizes it as a duplicate and returns the original success response without processing the transaction again.

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser at the URL shown (usually `http://localhost:5173`).

## Technologies Used

- React (Vite)
- CSS (Vanilla/Modules)
- Native `crypto.randomUUID` for key generation
