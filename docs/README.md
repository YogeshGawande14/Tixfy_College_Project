# Tixify Documentation Index

This folder contains all project documentation, requirements, architecture workflows, planning trackers, and database diagrams for **Tixify**.

## Current Confirmed Scope
- **User Roles:** `CUSTOMER`, `ADMIN`, `OWNER` (Theatre Owner)
- **Core Booking Flow:** City → Theatre → Screen → Show → Interactive Seat Selection (5-minute temporary lock) → Booking Confirmation → View My Bookings
- **Kept Differentiating Features:**
  - **Friends Discussion & Group Booking** (discuss movies, vote, reach consensus, book as a group)
  - **CrowdSense & Alternative Show Finder** (Low / Medium / High occupancy levels + alternative show suggestions)
- **Tech Stack:** React + JavaScript + Vite (Frontend), Java 21 + Spring Boot REST API (Backend), MySQL 8.0 (Database)

---

## Files in `docs/`

### Core Project Docs
| File | Purpose |
|---|---|
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Master project handover, rules, and complete scope |
| [PRODUCTION_ROADMAP.md](PRODUCTION_ROADMAP.md) | Market-ready production phases using 100% free-tier services |
| [Activity2_Project_Scope.md](Activity2_Project_Scope.md) | Academic project overview, features, tech stack, and team info |
| [Requirements.md](Requirements.md) | Functional (`FR-01` to `FR-24`) and non-functional requirements |
| [Module_Specifications.md](Module_Specifications.md) | Detailed scope and acceptance checks for Modules `M1` to `M9` |
| [Architecture_and_Workflow.md](Architecture_and_Workflow.md) | System workflows (Customer, Friends Discussion, Admin, Theatre Owner) |
| [Database_Design.md](Database_Design.md) | Database design overview and validation checklist |
| [VIVA_QA.md](VIVA_QA.md) | MCA Viva Q&A guide explaining architecture, features, and security |

### Planning (`docs/planning/`)
| File | Purpose |
|---|---|
| [planning/TASKS.md](planning/TASKS.md) | Task tracker (`Task001`–`Task020`) |
| [planning/BACKEND_STATUS.md](planning/BACKEND_STATUS.md) | Summary of all implemented backend layers |

### Diagrams & AI-Readable Guides (`docs/diagrams/`)
| Diagram Image | AI-Readable Markdown | Description |
|---|---|---|
| [diagrams/Use Case.png](diagrams/Use%20Case.png) | [diagrams/Use_Case_Diagram.md](diagrams/Use_Case_Diagram.md) | Actors (`Customer`, `Admin`, `Theatre Owner`) and use cases |
| [diagrams/ER Diagram.png](diagrams/ER%20Diagram.png) | [diagrams/ER_Diagram.md](diagrams/ER_Diagram.md) | 9-table Entity Relationship Diagram and cardinalities |
| [diagrams/Table Structure.png](diagrams/Table%20Structure.png) | [diagrams/Table_Structure.md](diagrams/Table_Structure.md) | Column-level Table Structure & Data Dictionary |
| — | [diagrams/Tixify_ERD.mmd](diagrams/Tixify_ERD.mmd) | Mermaid source code for the 9-table ERD |
| — | [diagrams/Table_Structure_Prompt.txt](diagrams/Table_Structure_Prompt.txt) | Copy-paste prompt for generating a 3-column Table Structure diagram in Miro |
