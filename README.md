# Personal Finance Tracker (React + Node/Express + MongoDB)

A full-stack web app for tracking income, expenses, budgets, savings goals and bills, with reports, charts and spending insights. Accounts and data are stored in MongoDB, so you can sign in from any device.

## What you need

- **Node.js 18 or newer** (check with `node -v`)
- **A MongoDB database**, either of these:
  - **MongoDB Atlas** (free cloud database, no install), or
  - **MongoDB Community Server** installed on your computer

## Setup

### 1. Install the packages

```bash
npm run install:all
```

This installs the React app and the server (`server/`).

### 2. Create the server settings file

Copy `server/.env.example` to `server/.env`. On Windows:

```
copy server\.env.example server\.env
```

Open `server/.env` and set:

- `MONGODB_URI`: where your database is (see below)
- `JWT_SECRET`: any long random string. It signs login tokens, so keep it private.

### 3. Get a database

**Option A: MongoDB Atlas (easiest)**

1. Create a free account at mongodb.com/atlas and create a free cluster.
2. Under **Database Access**, add a database user with a password.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for a quick test).
4. Click **Connect > Drivers**, copy the connection string, and put it in `MONGODB_URI`. Replace `<password>` with your user's password and add the database name before the `?`, for example `.../finance-tracker?retryWrites=true...`.

**Option B: MongoDB on your computer**

1. Install MongoDB Community Server from mongodb.com/try/download/community. On Windows, keep "Install MongoDB as a Service" ticked.
2. Leave `MONGODB_URI=mongodb://127.0.0.1:27017/finance-tracker` as it is.

### 4. Run it

```bash
npm run dev:all
```

This starts the API on port 5000 and the React app on port 5173. Open http://localhost:5173.

You can also run them in two terminals: `npm run server` and `npm run dev`.

Click **Explore with example data** on the sign-in screen to see the app filled in, or create your own account.

## How it works

```
Browser (React)  --/api requests + JWT-->  Express API  --Mongoose-->  MongoDB
```

- The React app calls the API with `fetch` (`src/api.js`). In development Vite forwards `/api` to the server (see `vite.config.js`).
- Sign in returns a **JWT** that the app stores and sends with every request. Passwords are hashed with **bcrypt** on the server.
- Every database query is filtered by the signed-in user's id, so users can only see their own data.

### Server (`server/src`)

```
index.js, app.js          start-up, middleware, route mounting
config.js                 environment settings
models/                   User, Transaction, Budget, Goal, Bill (Mongoose schemas)
routes/                   auth, transactions, budget, goals, bills
middleware/               JWT check (auth.js), error handler
utils/                    validation, dates, error helpers
seed/demoData.js         example data for the demo account
```

### API

All routes except register, login and demo need the header `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Sign in |
| POST | /api/auth/demo | Sign in to the example account |
| GET | /api/auth/me | Current user |
| PATCH | /api/auth/profile | Change name, currency or password |
| GET | /api/data | All of the user's records in one request |
| GET, POST | /api/transactions | List or add income and expenses |
| PUT, DELETE | /api/transactions/:id | Edit or delete one |
| GET, PUT | /api/budget | Monthly budget and category limits |
| GET, POST | /api/goals | List or add savings goals |
| PUT, DELETE | /api/goals/:id | Edit or delete a goal |
| POST | /api/goals/:id/fund | Add money to a goal |
| GET, POST | /api/bills | List or add bills |
| PUT, DELETE | /api/bills/:id | Edit or delete a bill |
| POST | /api/bills/:id/pay | Mark paid. Adds an expense and moves a recurring bill to its next date |

### React app (`src`)

```
main.jsx, App.jsx          providers and routes
api.js                     fetch wrapper that adds the token
context/                   Auth, Finance (reducer, API-backed), Theme, Toast
components/                Layout, Dialogs (all forms), Charts, TransactionTable, ui bits
pages/                     Dashboard, Income/Expenses, Transactions, Budgets, Goals,
                           Bills, Reports, Insights, Profile, sign-in
utils/                     dates, money, CSV, budget calculations, constants
```

## Run as one server (production style)

```bash
npm run build          # builds the React app into dist/
```

Set `NODE_ENV=production` and a real `JWT_SECRET` in `server/.env`, then run `npm run server:start`. The API also serves the built app at http://localhost:5000.

## Notes

- The example account is shared by everyone who clicks "Explore with example data" on the same database. Use a real account for your own data.
- Login attempts are rate limited (30 per 15 minutes per IP).
- Never commit `server/.env`. It is listed in `.gitignore`.

## Troubleshooting

- **"Cannot reach the server"** in the app: the API is not running. Start it with `npm run server` and check the terminal for errors.
- **"Could not connect to MongoDB"** in the terminal: MongoDB is not running, or `MONGODB_URI` is wrong. For Atlas, check the password and that your IP is allowed under Network Access.
- **Port already in use**: change `PORT` in `server/.env` and update the proxy address in `vite.config.js`.
