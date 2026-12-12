# Tixify Documentation Index

This folder contains all project documentation, requirements, architecture workflows, and database diagrams for **Tixify**.

## Current Confirmed Scope
- **User Roles:** `CUSTOMER`, `ADMIN`, `OWNER` (Theatre Owner)
- **Core Booking Flow:** City → Theatre → Screen → Show → Interactive Seat Selection (5-minute temporary lock) → Booking Confirmation → View My Bookings
- **Kept Differentiating Features:**
  - **Friends Discussion & Group Booking** (discuss movies, vote, reach consensus, book as a group)
  - **CrowdSense & Alternative Show Finder** (Low / Medium / High occupancy levels + alternative show suggestions)
- **Tech Stack:** React + JavaScript (Frontend), Java 21 + Spring Boot REST API (Backend), MySQL (Database)

---

## Files in This Folder

### Project Scope, Requirements & Modules
| File | Purpose |
|---|---|
| [Activity2_Project_Scope.md](Activity2_Project_Scope.md) | Academic project overview, features, tech stack, and team info |
| [Requirements.md](Requirements.md) | Functional (`FR-01` to `FR-24`) and non-functional requirements |
| [Module_Specifications.md](Module_Specifications.md) | Detailed scope and acceptance checks for Modules `M1` to `M9` |
| [Architecture_and_Workflow.md](Architecture_and_Workflow.md) | System workflows (Customer, Friends Discussion, Admin, Theatre Owner) and links |
| [VIVA_QA.md](VIVA_QA.md) | MCA Viva Q&A guide explaining architecture, features, and security |

### Diagrams & AI-Readable Diagram Guides
| Diagram Image | AI-Readable Markdown | Description |
|---|---|---|
| [Use Case.png](Use%20Case.png) | [Use_Case_Diagram.md](Use_Case_Diagram.md) | Actors (`Customer`, `Admin`, `Theatre Owner`) and use cases |
| [ER Diagram.png](ER%20Diagram.png) | [ER_Diagram.md](ER_Diagram.md) | 9-table Entity Relationship Diagram and cardinalities |
| [Table Structure.png](Table%20Structure.png) | [Table_Structure.md](Table_Structure.md) | Column-level Table Structure & Data Dictionary |
| — | [Tixify_ERD.mmd](Tixify_ERD.mmd) | Mermaid source code for the 9-table ERD |
| — | [Database_Design.md](Database_Design.md) | Database design overview and validation checklist |
| — | [Table_Structure_Prompt.txt](Table_Structure_Prompt.txt) | Copy-paste prompt to generate a 3-column Table Structure diagram in Miro |
