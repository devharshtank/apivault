# APIVault — Frontend Design & Engineering Brief

## 1. Product Vision

Build a premium API testing workspace called **APIVault**.

APIVault helps developers send API requests, inspect responses, organize collections, manage environments, and understand their APIs.

The interface should feel like a carefully crafted developer instrument rather than another generic SaaS dashboard.

**Product positioning:**

> Test APIs. Understand them. Document them.

### Design direction

- Editorial engineering
- Warm minimalism
- Modern developer tooling
- Archive-inspired information architecture
- Premium typography and precise spacing
- Subtle interactions and thoughtful micro-details

Avoid generic dashboard aesthetics.

---

## 2. Visual Identity

### Design philosophy

The interface should combine:

- The warmth of editorial websites.
- The precision of professional developer tools.
- The simplicity of modern productivity applications.
- The information architecture of a technical archive.

The result should feel sophisticated, calm, functional, and memorable.

### Color system

Use a warm neutral palette with muted organic green accents.

```css
:root {
  color-scheme: light;

  --background: #F5F2EA;
  --surface: #FFFEFA;
  --surface-muted: #EEECE4;

  --foreground: #24231F;
  --secondary: #68665F;
  --muted: #85837B;

  --primary: #71866B;
  --primary-hover: #61765B;
  --primary-soft: #E8EDE4;
  --primary-foreground: #FFFEFA;

  --highlight: #C77D55;

  --border: #DEDAD0;
  --border-strong: #CFCABE;

  --band-bg: #24231F;
  --band-surface: #2F2E29;
  --band-foreground: #F5F2EA;
  --band-secondary: #B8B5AC;
  --band-border: #3E3D36;

  --success: #71866B;
  --warning: #A88B57;
  --danger: #B85C50;
  --info: #667F91;
}
```

### Color usage

- Warm background for the application shell.
- White/off-white surfaces for working areas.
- Deep charcoal for code editors and response inspection.
- Muted green for primary actions and selected states.
- Terracotta for occasional highlights.
- Borders should be subtle, not heavy.

Avoid excessive gradients, neon colors, glassmorphism, and oversaturated accents.

---

## 3. Typography

Typography should contribute significantly to the product identity.

Suggested fonts:

- **Display / headings:** Instrument Serif
- **UI / body:** Geist
- **Code / technical information:** Geist Mono

Use serif typography selectively for editorial moments, not for every interface element.

Use monospace for:
- HTTP methods
- URLs
- Status codes
- JSON
- Environment variables
- Technical metadata

Maintain a clear typographic hierarchy.

---

## 4. Application Layout

Build a desktop-first interface optimized for developers.

The main application should have three distinct structural regions:

```text
┌────────────────────────────────────────────────────────────┐
│ APIVault     Workspace       Environment       Profile     │
├──────────────┬─────────────────────────────┬───────────────┤
│              │                             │               │
│  Navigation  │      Request Workspace      │  Inspector    │
│              │                             │               │
│  Collections │  Method + URL + Send        │  Response     │
│  Requests    │                             │  Metadata     │
│  History     │  Params / Headers / Body    │               │
│  Environments│                             │  JSON Preview │
│              │                             │               │
│              │                             │               │
└──────────────┴─────────────────────────────┴───────────────┘
```

The layout must be resizable where appropriate.

Do not make every panel a separate floating card. Use carefully defined surfaces, dividers, and spacing to establish hierarchy.

---

## 5. Main Dashboard

Create a workspace that feels like an actual working environment.

### Header

Include:

- APIVault wordmark.
- Workspace selector.
- Active environment selector.
- Keyboard shortcut hint.
- User profile menu.

Keep the header compact.

### Sidebar

Include:

- Overview
- Collections
- Request History
- Environments
- API Documentation
- Settings

Collections should have expandable folders.

Each saved request should display its HTTP method using a small, restrained method indicator.

Allow users to:
- Create collections.
- Create requests.
- Rename collections.
- Delete collections.
- Expand and collapse folders.

### Dashboard overview

Do not create a generic dashboard full of meaningless analytics cards.

Instead, make it a useful workspace landing page.

Include:

- Recent requests.
- Recently accessed collections.
- Active environment.
- Quick-start request action.
- Small activity timeline.

Use editorial section labels and subtle metadata.

---

## 6. API Request Builder

This is the most important feature in APIVault.

It deserves a carefully designed interface.

### Request toolbar

Include:

- HTTP method selector.
- URL input.
- Send button.
- Save request action.

The URL input should be visually prominent.

Example:

```text
[ GET ▼ ] [ https://api.example.com/users ] [ Send ]
```

Use distinct but restrained colors for HTTP methods.

### Request configuration

Use tabs:

1. Params
2. Headers
3. Body
4. Auth

Each tab should have a clear count indicator when appropriate.

#### Params

Editable key-value table.

Columns:
- Enable checkbox
- Key
- Value
- Description

#### Headers

Editable key-value table with support for adding and removing rows.

#### Body

Support:
- JSON
- Raw text

Use a proper code editor rather than a normal textarea for the polished final experience.

#### Auth

Design the interface for future authentication support.

Do not implement the authentication backend in this phase.

---

## 7. Response Inspector

The response viewer should feel like a professional debugging instrument.

### Response overview

Display:

- Status code
- Response time
- Response size

Example:

```text
200 OK     124 ms     2.4 KB
```

### Response tabs

- Body
- Headers
- Cookies

### JSON viewer

This is an important design opportunity.

Include:
- Syntax highlighting.
- Indentation.
- Collapsible objects and arrays.
- Copy JSON.
- Pretty / Raw toggle.
- Search within response.

Use a dark charcoal editor surface with warm text colors.

Avoid a generic black code editor.

### Empty state

Before a request is sent, display a thoughtful empty state.

Example:

> Your response will appear here.
>
> Send a request to inspect its output.

Avoid oversized illustrations.

---

## 8. Environment Manager

Environment variables are an important APIVault feature.

Create a dedicated environment management interface.

Include:
- Environment list.
- Create environment.
- Rename environment.
- Delete environment.
- Variable key-value editor.

Example:

| Variable | Value |
|---|---|
| base_url | https://api.example.com |
| api_key | ••••••••• |
| version | v1 |

Show variables in a clear table.

Provide a way to reveal and hide sensitive values.

Support the existing variable syntax:

```text
{{base_url}}
{{api_key}}
{{version}}
```

---

## 9. Request History

Create an activity-oriented history interface.

Each entry should show:

- HTTP method
- Request URL
- Status code
- Response time
- Timestamp

Useful interactions:

- Search history.
- Filter by method.
- Filter by status.
- Re-run a previous request.
- Clear history.

Use a compact timeline or table instead of oversized cards.

---

## 10. Micro-interactions

Premium design comes from details.

Implement:

- Smooth sidebar expansion.
- Subtle hover transitions.
- Resizable panels.
- Animated request loading indicator.
- Copy-to-clipboard feedback.
- Toast notifications.
- Keyboard shortcut hints.
- Focus states.
- Skeleton loading states.
- Thoughtful empty states.

Animations should be quick and restrained.

Avoid excessive motion and unnecessary bouncing effects.

---

## 11. Responsive Design

Prioritize desktop because APIVault is a developer workspace.

Support:
- Desktop: complete three-panel experience.
- Tablet: collapsible sidebar and adaptive inspector.
- Mobile: stacked request and response interface.

Do not simply shrink the desktop layout.

---

# 12. Technical Architecture

## Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui where useful
- Lucide icons
- TanStack Query for server state
- Zustand only if shared client state becomes necessary

Use the App Router.

Use reusable components and strict TypeScript types.

Do not put the entire application inside one giant component.

## Suggested folder structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   └── workspace/
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── request-builder/
│   │   ├── response-viewer/
│   │   ├── collections/
│   │   ├── environments/
│   │   ├── history/
│   │   └── ui/
│   │
│   ├── features/
│   │   ├── requests/
│   │   ├── collections/
│   │   ├── environments/
│   │   └── history/
│   │
│   ├── hooks/
│   ├── lib/
│   │   ├── api-client.ts
│   │   └── utils.ts
│   │
│   ├── types/
│   └── styles/
│
└── public/
```

Keep business logic out of presentation components.

Use feature-based organization where it improves maintainability.

---

## 13. Backend Integration

The existing backend is built using FastAPI, SQLite, SQLAlchemy, Pydantic, and HTTPX.

Do not invent new API endpoints.

Use the existing endpoints:

### Requests

```text
POST   /api/v1/requests/send
```

### Saved Requests

```text
POST   /api/v1/saved-requests/
GET    /api/v1/saved-requests/
GET    /api/v1/saved-requests/{id}
PUT    /api/v1/saved-requests/{id}
DELETE /api/v1/saved-requests/{id}
```

### Collections

```text
POST   /api/v1/collections/
GET    /api/v1/collections/
GET    /api/v1/collections/{id}
GET    /api/v1/collections/{id}/requests
DELETE /api/v1/collections/{id}
```

### Environments

```text
POST   /api/v1/environments/
GET    /api/v1/environments/
GET    /api/v1/environments/{id}
PUT    /api/v1/environments/{id}
DELETE /api/v1/environments/{id}
```

### History

```text
GET    /api/v1/history/
DELETE /api/v1/history/
```

Use a centralized API client.

Configure the backend URL through:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Handle:
- Loading states.
- API errors.
- Empty responses.
- Network failures.
- Type-safe response data.

Configure CORS on the FastAPI backend for the frontend development origin.

---

## 14. Code Quality Rules

These rules are mandatory.

1. Use strict TypeScript.
2. Avoid `any` wherever possible.
3. Create reusable components.
4. Keep components small and focused.
5. Separate API calls from UI components.
6. Use centralized types.
7. Avoid unnecessary dependencies.
8. Avoid duplicated logic.
9. Use semantic HTML.
10. Ensure keyboard accessibility.
11. Implement proper loading, error, and empty states.
12. Keep styling consistent through design tokens.
13. Avoid hardcoded API URLs.
14. Do not introduce mock data as if it were real backend data.
15. Do not implement fake functionality just to make the UI look complete.

Use clean naming conventions and maintainable abstractions.

---

## 15. Development Order

Build the application incrementally.

### Phase 1 — Foundation
- Next.js setup.
- Tailwind setup.
- Fonts and design tokens.
- Application shell.
- Sidebar and header.

### Phase 2 — Request Workspace
- Request builder.
- HTTP method selector.
- URL input.
- Params editor.
- Headers editor.
- Body editor.
- Send request integration.

### Phase 3 — Response Inspector
- Status metadata.
- Response body.
- JSON formatting.
- Headers viewer.
- Error handling.

### Phase 4 — Collections
- Collection sidebar.
- Create and delete collections.
- Save requests.
- Load saved requests.
- Update saved requests.

### Phase 5 — Environments
- Environment selector.
- Environment manager.
- Variable editor.
- Integration with existing backend.

### Phase 6 — History
- History list.
- Filters.
- Re-run requests.
- Clear history.

### Phase 7 — Polish
- Responsive behavior.
- Accessibility.
- Keyboard shortcuts.
- Loading states.
- Micro-interactions.
- Performance optimization.

---

# 16. Final Design Quality Standard

The final product should feel:

- Premium, not flashy.
- Modern, not trendy.
- Minimal, not empty.
- Technical, not intimidating.
- Editorial, not corporate.
- Functional, not decorative.

Avoid:
- Generic SaaS dashboard templates.
- Excessive rounded cards.
- Huge gradient backgrounds.
- Random floating shapes.
- Neon accents.
- Excessive shadows.
- Unnecessary illustrations.
- Decorative charts without meaningful data.

**Most important:** The API request builder and response inspector must feel exceptionally well-designed. They are the heart of APIVault.

Build a product developers would genuinely enjoy spending hours inside.

Do not sacrifice usability for visual novelty.
