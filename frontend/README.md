# Smart Cold Chain Frontend

React/Vite frontend for the Smart Cold Chain Monitoring backend.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the backend on `http://localhost:5000`.

3. Start the frontend:

   ```bash
   npm run dev
   ```

4. Open the Vite URL shown in the terminal and sign in with an existing
   ADMIN or USER account.

The Axios instance connects to `http://localhost:5000/api` and attaches the
JWT stored in `sessionStorage`.
