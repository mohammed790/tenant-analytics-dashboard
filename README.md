<div align="center">

# 📊 Multi-Tenant Analytics Dashboard

**High-density SaaS analytics interface built with React, TypeScript, TanStack Query & Virtual, RBAC, URL-synced state, and live WebSocket updates.**

![React](https://img.shields.io/badge/React-19-0B1120?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-6-0B1120?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-8-0B1120?style=flat-square&logo=vite&logoColor=A855F7)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-v5-0B1120?style=flat-square&logo=reactquery&logoColor=FF4154)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-0B1120?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Vitest](https://img.shields.io/badge/Vitest-4-0B1120?style=flat-square&logo=vitest&logoColor=6E9F18)

</div>

---

## ✨ Key Features

- **⚡ Virtualized Data Tables:** Smooth rendering of large multi-tenant datasets powered by `@tanstack/react-virtual`.
- **🔀 Multi-Column Sorting:** Flexible multi-column sort controls synchronized seamlessly with table state.
- **📡 Live WebSocket Updates:** Real-time metrics streaming integrated with `@tanstack/react-query` cache management.
- **🔐 Role-Based Access Control (RBAC):** Permission-aware views and actions scoped by user role.
- **🔗 Shareable URL State:** Filter, sort, and view parameters persisted cleanly in the URL via React Router v7.
- **🧪 Automated Testing & Fast Linting:** Tested with Vitest + React Testing Library and linted with Oxlint.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI & Language** | React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Server State & Virtualization** | TanStack Query v5, TanStack Virtual v3 |
| **Routing & URL State** | React Router v7 |
| **Build & Tooling** | Vite 8, Oxlint |
| **Testing** | Vitest, React Testing Library, jsdom |

---

## 📁 Project Structure

```text
src/
├── app/
│   └── providers/        # Query client, router & global providers
├── features/
│   └── analytics/        # Analytics dashboard, tables, RBAC & live updates
├── mocks/                # Mock datasets & simulated real-time streams
├── App.tsx
└── main.tsx
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run test suite
npm run test

# Lint codebase
npm run lint

# Build for production
npm run build
```
