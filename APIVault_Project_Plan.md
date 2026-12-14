# APIVault --- Project Plan

> A lightweight, web-based API testing and documentation workspace built
> with Python and FastAPI.

## 1. Project overview 
 
**APIVault** helps developers create, send, organize, and inspect HTTP
API requests from a browser.

The first version will be a practical, publicly deployable product. It
will not require AI, machine learning, deep learning, or RAG.

### Product direction

Build a small Postman-style API client, then expand it based on real
usage and feedback.

## 2. V1 goals

A user should be able to:

1.  Create an HTTP request.
2.  Choose a method: `GET`, `POST`, `PUT`, `PATCH`, or `DELETE`.
3.  Enter a URL, query parameters, headers, and request body.
4.  Send the request and inspect the response.
5.  Save requests into collections.
6.  Reopen and edit saved requests.
7.  Review previous requests.
8.  Use environment variables for reusable values such as base URLs and
    tokens.

## 3. V1 feature scope

  -----------------------------------------------------------------------
  Feature                 Description             Priority
  ----------------------- ----------------------- -----------------------
  HTTP request runner     Send GET, POST, PUT,    Must have
                          PATCH, and DELETE       
                          requests                

  Request builder         Configure URL, method,  Must have
                          query parameters,       
                          headers, and body       

  Response viewer         Display status code,    Must have
                          duration, headers, and  
                          response body           

  JSON formatting         Pretty-print JSON       Must have
                          responses               

  Collections             Group and save requests Must have

  Request history         View recent requests    Should have

  Environments            Store reusable          Should have
                          variables such as API   
                          base URLs               

  User authentication     Register, log in, and   Later V1 milestone
                          keep user data private  

  API documentation       Generate basic          Later milestone
                          documentation from      
                          saved requests          
  -----------------------------------------------------------------------

Keep the first usable release small. Do not build every feature before
testing the request-and-response workflow.

## 4. Recommended technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js                 Browser application

  Styling                 Tailwind CSS            UI styling

  Backend                 Python + FastAPI        REST API and
                                                  application logic

  HTTP client             HTTPX                   Execute outbound HTTP
                                                  requests

  Database                SQLite initially        Store users,
                                                  collections, requests,
                                                  and history

  ORM                     SQLAlchemy              Database models and
                                                  queries

  Validation              Pydantic                Validate request and
                                                  response data

  Authentication          JWT-based               Secure user sessions
                          authentication          

  Deployment              Free-tier hosting where Public release
                          available               
  -----------------------------------------------------------------------

Start with SQLite to keep development simple. Move to PostgreSQL when
deployment requirements or usage make it necessary. Check current
free-tier limits before choosing a hosting provider.

## 5. Suggested repository structure

``` text
apivault/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   ├── services/
│   │   │   └── request_runner.py
│   │   └── database.py
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
├── .gitignore
└── README.md
```

Create modules as they become necessary; avoid adding empty abstractions
just to match the structure.

## 6. Backend API outline

Possible endpoints for the first iterations:

  ----------------------------------------------------------------------------------
  Method                  Endpoint                           Purpose
  ----------------------- ---------------------------------- -----------------------
  `GET`                   `/health`                          Check whether the
                                                             backend is running

  `POST`                  `/api/requests/execute`            Execute an HTTP request

  `GET`                   `/api/history`                     Retrieve recent request
                                                             history

  `POST`                  `/api/collections`                 Create a collection

  `GET`                   `/api/collections`                 List collections

  `GET`                   `/api/collections/{id}`            Get a collection

  `POST`                  `/api/collections/{id}/requests`   Save a request in a
                                                             collection

  `PUT`                   `/api/requests/{id}`               Update a saved request

  `DELETE`                `/api/requests/{id}`               Delete a saved request
  ----------------------------------------------------------------------------------

These are proposed routes, not a requirement to implement them all at
once. Add authentication and ownership checks before exposing saved user
data publicly.

## 7. Build roadmap

### Phase 1 --- Backend foundation

-   [done] Create the repository and Python virtual environment.
-   [done] Install FastAPI, Uvicorn, HTTPX, SQLAlchemy, and Pydantic.
-   [done] Create the FastAPI application.
-   [done] Add a `/health` endpoint.
-   [done] Configure the database connection.
-   [done] Learn and test request and response schemas.

**Milestone:** The backend runs locally and its health endpoint responds
successfully.

### Phase 2 --- HTTP request engine

-   [done] Define a schema for an outgoing HTTP request.
-   [done] Support GET, POST, PUT, PATCH, and DELETE.
-   [done] Pass query parameters and headers.
-   [done] Support JSON request bodies.
-   [done] Execute requests with HTTPX.
-   [done] Return status code, response headers, response body, and elapsed
    time.
-   [done] Handle timeouts, invalid URLs, and connection errors.
-   [ ] Add automated tests for the request runner.

**Milestone:** A request can be submitted to the backend and its
response can be inspected.

### Phase 3 --- Frontend workspace

-   [done] Create the Next.js application.
-   [done] Build the request method selector and URL input.
-   [done] Add tabs or sections for parameters, headers, and body.
-   [done] Add a Send button and loading state.
-   [done] Display response status, duration, headers, and body.
-   [done] Format JSON responses for readability.
-   [done] Show useful error messages.

**Milestone:** A user can test an API through the browser.

### Phase 4 --- Collections and history

-   [done] Create database models for collections and saved requests.
-   [done] Add create, list, update, and delete operations.
-   [done] Save requests into collections.
-   [done] Load saved requests back into the workspace.
-   [done] Store and display recent request history.

**Milestone:** Users can organize and reuse requests.

### Phase 5 --- Environments and accounts

-   [done] Add environment records and key-value variables.
-   [ ] Support variable substitution in URLs, headers, and bodies.
    (URLs, headers, and params work. Bodies do not yet.)
-   [done] Add registration and login.
-   [done] Associate collections, requests, and environments with their
    owner.
-   [done] Enforce authorization on every user-owned resource.

**Milestone:** Users can securely keep their own API workspaces.

### Phase 6 --- Hardening and deployment

-   [ ] Validate and limit outgoing request destinations.
-   [ ] Add request timeouts and response-size limits.
-   [ ] Avoid logging secrets such as authorization headers.
-   [ ] Add tests for authorization and error cases.
-   [ ] Configure production environment variables.
-   [ ] Deploy frontend and backend.
-   [ ] Add a clear README and public demo.

**Milestone:** APIVault is usable as a public V1.

## 8. Important security requirements

APIVault sends requests to URLs supplied by users. This creates a
significant **server-side request forgery (SSRF)** risk.

Before public deployment:

-   Block loopback, private, link-local, and reserved IP ranges.
-   Validate DNS results and re-check destinations after redirects.
-   Disable redirects initially, or validate every redirect destination.
-   Block cloud metadata endpoints and internal network destinations.
-   Set strict connection and read timeouts.
-   Limit response size and request body size.
-   Restrict supported URL schemes to HTTP and HTTPS.
-   Apply rate limits and per-user usage limits.
-   Never expose server-side secrets or environment variables to API
    responses.
-   Do not store authorization tokens or sensitive request bodies in
    history by default.
-   Redact sensitive headers such as `Authorization`, `Cookie`, and
    API-key headers from logs.

A simple URL check alone is not sufficient protection against SSRF.
Treat this as a release blocker for an internet-facing request runner.

## 9. Keep V1 manageable

Do not start with:

-   AI-generated API documentation.
-   AI request explanations.
-   RAG or vector databases.
-   Team collaboration and shared workspaces.
-   Automated test suites and CI integrations.
-   Complex monitoring or scheduled requests.
-   Import/export compatibility with every API client.

These can be considered after the core product is reliable and users
have tested it.

## 10. Definition of a successful V1

The first release is ready when a user can:

1.  Open APIVault in a browser.
2.  Enter an HTTP or HTTPS API URL.
3.  Configure a method, query parameters, headers, and JSON body.
4.  Send the request and inspect the response.
5.  Save the request into a collection.
6.  Reopen the saved request.
7.  Use the product without accessing another user's data.
8.  Do all of this without exposing the server or its internal network
    to unsafe requests.

## 11. First task

Start with **Phase 1 --- Backend foundation**.

Create the backend folder, set up a virtual environment, install the
initial dependencies, and build a FastAPI app with a `/health` endpoint.
Once that works, move on to the HTTP request engine.
