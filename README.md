# 🌌 Gravity IDE

> **A secure, full-stack cloud-based Integrated Development Environment (IDE) featuring Docker-sandboxed isolated code execution and native GitHub repository synchronization.**

[![Vite](https://img.shields.io/badge/Frontend-Vite%20%2B%20React%2018-blueviolet?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-green?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/Sandbox-Docker-blue?style=for-the-badge&logo=docker)](https://www.docker.com/)
[![Prisma](https://img.shields.io/badge/Database-Prisma%20%2B%20MySQL%20%2F%20SQLite-black?style=for-the-badge&logo=prisma)](https://www.prisma.io/)

---

## 📖 Project Overview

**Gravity** is a cloud-based web IDE designed to let developers write, compile, and execute code in multiple programming languages directly in their browser—without needing any local setup. 

To guarantee security and host protection, each execution runs inside a highly restricted, isolated Docker container. The platform also offers dynamic workspace file management, real-time terminal streaming via WebSockets, and a one-click GitHub sync feature to push your workspaces straight into your GitHub repositories.

---

## ⚡ Key Features

* 💻 **Multi-Language Web Editor:** Features a fully integrated Monaco Editor with rich syntax highlighting for Python, Node.js, C++, Java, and SQL.
* 🐳 **Docker-Sandboxed Execution:** Securely executes user code in runtime-isolated, ephemeral containers. Each container is configured with:
  * Network disabled (`NetworkDisabled: true`) to prevent malicious script outbound calls.
  * Rigorous resource limits (capped CPU shares, memory caps, and a 15-second execution timeout).
* 🔌 **Real-Time Terminal Streaming:** Streams container standard output and error feeds live to an xterm.js terminal using **Socket.io** WebSockets.
* 📁 **Workspace & File Persistence:** Manage multiple projects, files, and directories seamlessly with database persistence managed via **Prisma ORM**.
* 🔑 **Stateless JWT Authentication:** Secure login using stateless JSON Web Tokens (JWT) and encrypted bcrypt password hashing.
* 🐙 **GitHub Sync Gateway:** Create repositories and push your workspace files directly to GitHub using Personal Access Tokens (PAT).
* 🚢 **Single-Command DevOps Deployment:** Orchestrated using multi-container **Docker Compose** for instant, turnkey setup of MySQL, Backend, and Frontend.

---

## 🛠️ Technology Stack

| Layer | Technology | Key Usage |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Monaco Editor, Xterm.js | IDE Layout, Code Editing, Live Terminal Streaming |
| **Backend** | Node.js, Express, Socket.io, Dockerode SDK | WebSocket Gateway, REST API, Docker Sandbox Management |
| **Database & ORM** | MySQL 8.0, SQLite, Prisma ORM | Persistent user profiles, workspaces, files, and execution logs |
| **Authentication**| JWT, bcrypt.js | Secure stateless session authentication |
| **DevOps** | Docker, Docker Compose, Alpine OS base-images | isolated runtime orchestration |

---

## 📐 System Architecture

A clean, high-level overview of how the Gravity IDE system components communicate and connect via ports:

```mermaid
graph TD
    subgraph Host [User's Computer]
        UI[Browser UI <br> Port 5173 / 5175]
        API[Express API Server <br> Port 4001 / 4002]
        DB[(MySQL / SQLite <br> Database)]
        
        UI -->|HTTP & WebSockets| API
        API -->|Prisma Client| DB
        
        subgraph Isolation [Isolated Environment]
            Containers[Docker Containers <br> Python / Node / C++]
        end
        
        API -->|Dockerode SDK| Containers
    end
    
    API -->|REST API| Git[GitHub API]
```

---

## 🚀 Getting Started

You can run this project either fully containerized via **Docker Compose** or locally via **npm workspaces**.

### Prerequisites
* [Node.js](https://nodejs.org/) (v20+ recommended)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (must be running on your host system)

---

### Option A: Running with Docker Compose (Recommended)
This starts the full production-like environment with a MySQL database.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Kushagra-Agarwal22/Gravity-sandboxed-ide.git
   cd Gravity-sandboxed-ide
   ```

2. **Spin up the stack:**
   ```bash
   docker-compose up -d --build
   ```

3. **Access the applications:**
   * **Frontend Web IDE:** [http://localhost:5173](http://localhost:5173)
   * **Backend API Health Check:** [http://localhost:4001/health](http://localhost:4001/health)

---

### Option B: Running Locally (Local Host Dev)
This runs the application using a lightweight, zero-configuration local **SQLite** database.

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Initialize and Seed the database:**
   ```bash
   npx prisma db push --schema=./backend/prisma/schema.prisma
   node backend/create_user.js
   ```

3. **Start the development servers:**
   ```bash
   # In one terminal tab: start the backend API
   npm run dev:backend

   # In a second terminal tab: start the frontend server
   npm run dev:frontend
   ```

4. **Access the applications:**
   * **Frontend Web IDE:** [http://localhost:5174](http://localhost:5174) (or check terminal output)
   * **Backend API Health Check:** [http://localhost:4002/health](http://localhost:4002/health)

---

## 🔑 Default Login Credentials

Use the following seeded credentials to instantly log into the platform in either setup:

* **Email Address:** `demo@example.com`
* **Password:** `password123`

---

## 👤 Developer
* **Developed by:** Kusha
* **Project Duration:** 1 Month
* **Total Development Effort:** ~156 Hours
