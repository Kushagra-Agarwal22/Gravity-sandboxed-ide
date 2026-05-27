# ANTIGRAVITY — Cloud-Based Web IDE with Isolated Code Execution

## Project Synopsis

---

### 1. Project Title

**Antigravity: A Cloud-Based Web IDE with Docker-Sandboxed Code Execution and GitHub Integration**

---

### 2. Project Overview

Antigravity is a full-stack cloud-based Integrated Development Environment (IDE) that enables developers to write, compile, and execute code in multiple programming languages directly from the browser. Each code execution runs inside an isolated Docker container with strict resource limits (CPU, memory, timeout), ensuring complete security and preventing interference between users.

The platform also provides workspace management for organizing code files, real-time terminal output streaming via WebSockets, and one-click GitHub repository synchronization — allowing users to push their sandboxed code directly to GitHub without ever leaving the browser.

---

### 3. Problem Statement

Traditional coding environments require local installation of compilers, interpreters, and development tools. This creates barriers for:
- **Students** who need quick access to multi-language environments without setup friction.
- **Teams** who need a standardized, isolated environment for code review and experimentation.
- **Educators** who want to provide safe execution environments for assignments without risk to host systems.

Existing online IDEs either lack true process isolation, have limited language support, or don't integrate with version control systems. **Antigravity addresses all three gaps** by combining Docker-based sandboxing with a modern web IDE and native GitHub integration.

---

### 4. Objectives

1. Build a responsive, browser-based code editor with syntax highlighting for Python, Node.js, C++, Java, and SQL.
2. Implement secure, isolated code execution using Docker containers with enforced CPU, memory, and timeout limits.
3. Provide real-time terminal output streaming from containers to the browser using Socket.io.
4. Support user authentication via email/password, Google OAuth 2.0, and GitHub OAuth.
5. Enable workspace and file management with persistent storage using Prisma ORM and SQLite/MySQL.
6. Integrate GitHub API for creating repositories and pushing workspace files directly from the IDE.
7. Containerize the full application using Docker Compose for single-command deployment.

---

### 5. Technology Stack

| Layer            | Technology                                              |
|------------------|---------------------------------------------------------|
| **Frontend**     | React 18, TypeScript, Vite, Monaco Editor, Xterm.js     |
| **Backend**      | Node.js, Express.js, TypeScript, Socket.io              |
| **Database**     | SQLite (development) / MySQL 8.0 (production via Docker)|
| **ORM**          | Prisma 5.x                                              |
| **Auth**         | JWT, bcrypt.js, Passport.js (Google + GitHub OAuth)     |
| **Sandboxing**   | Docker (Dockerode SDK), per-container resource limits    |
| **VCS**          | GitHub REST API (repo creation + file push via PAT)     |
| **DevOps**       | Docker Compose, multi-service orchestration             |
| **UI Icons**     | Lucide React                                            |

---

### 6. System Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                        │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐   │
│  │  React   │  │ Monaco Editor│  │   Xterm.js Terminal    │   │
│  │  Auth UI │  │ (Code Input) │  │  (Live Output Stream)  │   │
│  └────┬─────┘  └──────┬───────┘  └──────────┬─────────────┘   │
│       │               │                     │                  │
│       │         HTTP/REST API          Socket.io WebSocket     │
└───────┼───────────────┼─────────────────────┼──────────────────┘
        │               │                     │
┌───────▼───────────────▼─────────────────────▼──────────────────┐
│                     BACKEND (Express.js)                        │
│                                                                 │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ Auth     │  │ Execution    │  │ GitHub Integration       │  │
│  │ Router   │  │ Router       │  │ Router                   │  │
│  │ /api/auth│  │ /api/exec    │  │ /api/github              │  │
│  └────┬─────┘  └──────┬───────┘  └──────────┬───────────────┘  │
│       │               │                      │                  │
│  ┌────▼─────┐  ┌──────▼───────┐  ┌──────────▼───────────────┐ │
│  │ JWT +    │  │ Docker       │  │ GitHub REST API          │ │
│  │ Passport │  │ Service      │  │ Service (Octokit-style)  │ │
│  │ bcrypt   │  │ (Dockerode)  │  │ PAT-based auth           │ │
│  └──────────┘  └──────┬───────┘  └───────────────────────────┘ │
│                       │                                         │
│              ┌────────▼────────┐                                │
│              │  Prisma ORM     │                                │
│              │  SQLite / MySQL │                                │
│              └─────────────────┘                                │
└─────────────────────────┬───────────────────────────────────────┘
                          │
              ┌───────────▼──────────────┐
              │   Docker Engine (Host)    │
              │                          │
              │  ┌─────┐ ┌─────┐ ┌─────┐│
              │  │ Py  │ │Node │ │ C++ ││
              │  │ 3.12│ │ 20  │ │GCC13││
              │  └─────┘ └─────┘ └─────┘│
              │  ┌─────┐ ┌──────────┐   │
              │  │Java │ │ SQLite3  │   │
              │  │ 21  │ │ sandbox  │   │
              │  └─────┘ └──────────┘   │
              └──────────────────────────┘
```

---

### 7. Database Schema

```
User (id, email, password, name, googleId, githubId, githubToken, createdAt, updatedAt)
  │
  ├── 1:N ── Workspace (id, name, ownerId, createdAt, updatedAt)
  │              │
  │              └── 1:N ── File (id, name, content, workspaceId, createdAt, updatedAt)
  │                          [UNIQUE: workspaceId + name]
  │
ExecutionLog (id, language, code, output, status, createdAt)
```

---

### 8. Key Features

| #  | Feature                           | Description                                                                                   |
|----|-----------------------------------|-----------------------------------------------------------------------------------------------|
| 1  | **Multi-Language Code Editor**    | Monaco Editor with syntax highlighting for Python, Node.js, C++, Java, SQL                    |
| 2  | **Docker-Sandboxed Execution**    | Each run creates an isolated container with CPU/memory/timeout limits, network disabled        |
| 3  | **Real-Time Terminal Streaming**  | Live stdout/stderr output streamed via Socket.io → Xterm.js terminal                          |
| 4  | **JWT Authentication**            | Secure login with bcrypt password hashing + 7-day JWT tokens                                  |
| 5  | **OAuth 2.0 (Google + GitHub)**   | One-click social login with Passport.js strategies                                            |
| 6  | **Workspace Management**          | Create, switch, and manage multiple workspaces with persistent file storage                   |
| 7  | **File Save & Persistence**       | Upsert files to database; files survive across sessions                                       |
| 8  | **GitHub Repo Sync**              | Create private repos + push all workspace files to GitHub via Personal Access Token            |
| 9  | **Execution Logging**             | All code runs logged to DB with language, code, output, and exit status                       |
| 10 | **Docker Compose Deployment**     | Full-stack (MySQL + Backend + Frontend) deployable with a single `docker-compose up` command   |

---

### 9. Security Measures

- **Container Isolation**: Each execution runs in a fresh, auto-removed Docker container.
- **Network Disabled**: Sandboxed containers have `NetworkDisabled: true` — no internet access from user code.
- **Resource Limits**: CPU shares capped at 0.5 cores, memory at 512MB, timeout at 15 seconds (all configurable).
- **Password Hashing**: bcrypt with 12 salt rounds for stored passwords.
- **JWT Auth**: Stateless Bearer token authentication on all protected routes.
- **Auto-Cleanup**: Host temporary files are deleted after container exits. Containers use `AutoRemove: true`.

---

### 10. Supported Languages & Container Images

| Language    | Docker Image            | Execution Command                              |
|-------------|-------------------------|-------------------------------------------------|
| Python 3    | `python:3.12-slim`      | `python /workspace/main.py`                     |
| Node.js 20  | `node:20-alpine`        | `node /workspace/main.js`                       |
| C++ (GCC)   | `gcc:13.2`              | `g++ -O3 file.cpp -o program && ./program`      |
| Java 21     | `openjdk:21-slim`       | `javac Main.java && java Main`                  |
| SQL         | `keinos/sqlite3:latest` | `sqlite3 :memory: '.read file.sql'`             |

---

### 11. API Endpoints Summary

| Method | Endpoint                     | Auth  | Description                          |
|--------|------------------------------|-------|--------------------------------------|
| POST   | `/api/auth/register`         | No    | Create new account                   |
| POST   | `/api/auth/login`            | No    | Email/password login                 |
| GET    | `/api/auth/me`               | JWT   | Get current user profile             |
| POST   | `/api/auth/github/link`      | JWT   | Link GitHub PAT to account           |
| GET    | `/api/auth/google`           | No    | Initiate Google OAuth flow           |
| GET    | `/api/auth/github`           | No    | Initiate GitHub OAuth flow           |
| POST   | `/api/exec/run`              | JWT   | Execute code in Docker sandbox       |
| GET    | `/api/exec/workspaces`       | JWT   | List user's workspaces + files       |
| POST   | `/api/exec/save`             | JWT   | Save file to workspace               |
| POST   | `/api/exec/workspace/create` | JWT   | Create new workspace                 |
| POST   | `/api/github/repo/create`    | JWT   | Create GitHub repository             |
| POST   | `/api/github/workspace/push` | JWT   | Push workspace files to GitHub repo  |
| GET    | `/health`                    | No    | Server health check                  |

---

### 12. Project Directory Structure

```
Devops Project/
├── docker-compose.yml              # Multi-service orchestration
├── .env                            # Root environment variables
├── package.json                    # Monorepo workspaces config
│
├── backend/
│   ├── Dockerfile                  # Backend container build
│   ├── .env                        # Backend-specific env vars
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma           # Database schema (User, Workspace, File, ExecutionLog)
│   └── src/
│       ├── index.ts                # Express + Socket.io server entry
│       ├── config/
│       │   └── prisma.ts           # Prisma client singleton
│       ├── routes/
│       │   ├── auth.ts             # Auth routes (register, login, OAuth, GitHub link)
│       │   ├── execution.ts        # Code execution + workspace CRUD
│       │   └── github.ts           # GitHub repo creation + file push
│       └── services/
│           ├── dockerService.ts    # Docker container management + sandboxing
│           └── githubService.ts    # GitHub API integration
│
├── frontend/
│   ├── Dockerfile                  # Frontend container build
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx                # React entry point
│       ├── App.tsx                 # Main app (Auth + IDE views)
│       ├── index.css               # Global styles (glassmorphism theme)
│       ├── axiosInstance.ts        # Axios with JWT interceptor
│       ├── hooks/
│       │   └── useAuth.ts          # Authentication hook
│       ├── config/
│       │   └── socket.ts           # Socket.io client config
│       └── components/
│           ├── Header.tsx          # Top bar (user info, GitHub link, logout)
│           ├── Editor.tsx          # Monaco code editor wrapper
│           └── Terminal.tsx        # Xterm.js terminal component
│
└── code-to-presentation/          # Future: Code → Presentation pipeline
    ├── package.json
    └── src/
        └── index.ts               # LLM-based slide generation (WIP)
```

---

## Development Timeline — 1-Month Plan (Solo Developer)

---

### Week 1: Foundation & Backend Core (Days 1–7)

| Day   | Task                                                            | Hours | Deliverable                           |
|-------|-----------------------------------------------------------------|-------|---------------------------------------|
| Day 1 | Project setup: Monorepo, npm workspaces, TypeScript configs     | 6     | Scaffolded project structure          |
| Day 2 | Prisma schema design + SQLite setup + database migrations       | 5     | Working database with all 4 models    |
| Day 3 | Express server setup, CORS config, health endpoint              | 4     | Backend serving on port 4002          |
| Day 4 | Auth system: Register + Login routes, bcrypt, JWT               | 6     | Email/password auth fully working     |
| Day 5 | OAuth integration: Google + GitHub via Passport.js              | 7     | Social login flows operational        |
| Day 6 | Workspace CRUD: Create, list, save files                        | 5     | Workspace & file persistence working  |
| Day 7 | Testing + Bug fixes + Code review on Week 1 deliverables        | 5     | Stable backend foundation             |

**Week 1 Total: ~38 hours**

---

### Week 2: Docker Sandboxing & Real-Time Execution (Days 8–14)

| Day    | Task                                                           | Hours | Deliverable                           |
|--------|----------------------------------------------------------------|-------|---------------------------------------|
| Day 8  | Dockerode integration: Pull base images (Python, Node, GCC, Java, SQLite) | 6 | All 5 sandbox images pulled        |
| Day 9  | Sandbox execution engine: Container creation, bind mounts, entrypoints    | 8 | Code runs in isolated containers   |
| Day 10 | Resource limits: CPU shares, memory cap, execution timeout                | 5 | Containers are resource-constrained|
| Day 11 | Socket.io setup: Server-side rooms, real-time output streaming            | 6 | Live terminal output to client     |
| Day 12 | Execution logging: Log every run to DB with status tracking               | 4 | Execution history persisted        |
| Day 13 | Security hardening: Network isolation, auto-remove, temp cleanup          | 5 | Production-grade sandbox security  |
| Day 14 | Integration testing: All 5 languages end-to-end                           | 5 | All languages compile & execute    |

**Week 2 Total: ~39 hours**

---

### Week 3: Frontend & IDE Interface (Days 15–21)

| Day    | Task                                                           | Hours | Deliverable                           |
|--------|----------------------------------------------------------------|-------|---------------------------------------|
| Day 15 | Vite + React project setup, index.css design system (dark theme, glassmorphism) | 6 | Styled foundation with design tokens |
| Day 16 | Auth UI: Sign In / Sign Up tabs, form validation, error banners              | 5 | Auth screens fully functional        |
| Day 17 | Monaco Editor integration with multi-language syntax highlighting            | 5 | Code editor component working        |
| Day 18 | Xterm.js terminal + Socket.io client for live execution output               | 6 | Terminal streams real-time output     |
| Day 19 | IDE layout: Sidebar (workspace list, language selector, file input) + main panel | 6 | Full IDE layout assembled          |
| Day 20 | Workspace management UI: Create workspace, switch, load files                | 5 | CRUD workspace from frontend         |
| Day 21 | Auth hook (`useAuth`), Axios interceptor, OAuth callback handling            | 5 | Seamless auth state management       |

**Week 3 Total: ~38 hours**

---

### Week 4: GitHub Integration, DevOps & Polish (Days 22–30)

| Day    | Task                                                           | Hours | Deliverable                           |
|--------|----------------------------------------------------------------|-------|---------------------------------------|
| Day 22 | GitHub API service: Create repo + push files via PAT                        | 6 | Backend GitHub integration working   |
| Day 23 | GitHub Link UI: PAT input in Header + Sync modal                            | 5 | Frontend GitHub workflow complete    |
| Day 24 | Docker Compose: MySQL + Backend + Frontend multi-container setup            | 6 | Single-command deployment ready      |
| Day 25 | Dockerfiles for frontend + backend                                          | 4 | Production container builds          |
| Day 26 | Environment variable management: .env files, secrets handling               | 3 | Config management finalized          |
| Day 27 | UI polish: Animations, hover states, responsive layout, loading states      | 5 | Professional-grade UI                |
| Day 28 | Cross-browser testing + edge case handling                                  | 4 | Bug-free across browsers             |
| Day 29 | Documentation: README, API docs, setup guide                                | 4 | Comprehensive documentation          |
| Day 30 | Final demo preparation + deployment verification                            | 4 | Project ready for presentation       |

**Week 4 Total: ~41 hours**

---

### Timeline Summary

| Phase   | Duration | Focus Area                              | Effort   |
|---------|----------|-----------------------------------------|----------|
| Week 1  | Days 1–7 | Backend Foundation & Auth               | ~38 hrs  |
| Week 2  | Days 8–14| Docker Sandboxing & Execution Engine    | ~39 hrs  |
| Week 3  | Days 15–21| Frontend IDE Interface                 | ~38 hrs  |
| Week 4  | Days 22–30| GitHub, DevOps & Polish               | ~41 hrs  |
| **Total** | **30 Days** | **Full-Stack Cloud IDE**            | **~156 hrs** |

> **Average: ~5.2 hours/day** — achievable for a dedicated solo developer working part-time alongside studies or a day job.

---

### 13. Future Enhancements

1. **Code-to-Presentation Pipeline** — Feed code into LLM (GPT/Gemini/Claude) to auto-generate slide decks via NotebookLM.
2. **Collaborative Editing** — Real-time multiplayer editing using CRDTs or Operational Transform.
3. **Container Persistence** — Long-running containers with SSH tunnel access for advanced debugging.
4. **CI/CD Pipeline** — Auto-run tests on GitHub push, deploy preview environments.
5. **Additional Languages** — Rust, Go, Ruby, PHP, Kotlin support.

---

### 14. Conclusion

Antigravity demonstrates a production-grade approach to building a cloud-based IDE with true process isolation. By leveraging Docker containers with strict resource constraints, Socket.io for real-time communication, and native GitHub integration, the platform provides a secure, scalable, and developer-friendly environment for writing and executing code in the browser. The 1-month timeline proves that a single motivated developer can architect, build, and deploy a complex full-stack application following modern DevOps practices.

---

**Developed by:** Kusha  
**Project Duration:** 1 Month (30 Days)  
**Total Development Effort:** ~156 Hours
