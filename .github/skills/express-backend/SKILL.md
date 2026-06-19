---
name: express-backend
description: Guidelines for building REST APIs, routing, and middlewares using Express.js.
user-invocable: true
---

# Express.js REST API Best Practices

## 1. Code & Folder Structure

- Enforce the separation of concerns: Separate routing (`routes/`), business logic (`controllers/`), and data schemas.
- Use `express.Router()` modules instead of binding everything directly to the main `app` instance.

## 2. Async/Await & Error Handling

- Every asynchronous middleware or controller route must be wrapped safely inside a `try/catch` block.
- Pass errors down to the global Express error handler via the `next(error)` callback. Do not let the server crash.

## 3. Standard Server Security

- Ensure all input parameters (`req.params`, `req.body`, `req.query`) are strictly validated or sanitized before querying database systems.
- Always implement common security headers (e.g., CORS configurations, json parsing payload limits).
- Never expose stack traces or sensitive error information in production environments.
- Use environment variables for sensitive configurations (e.g., database credentials, API keys) and never hardcode them in the source code.
