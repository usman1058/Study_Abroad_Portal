# CheckMyUni Study Abroad Portal

**Private Project — Not Authorized for External Use**

This repository contains the source code for the CheckMyUni study abroad portal and public website, built with Next.js 16, React 19, Prisma ORM, and PostgreSQL.

---

## 📋 Overview

CheckMyUni helps manage study programs, scholarships, student records, applications, documents, payments, and communications. It includes a role-based portal, public program website, and student dashboard.

**Important:** This repository contains private project code. Do not share or redistribute it without authorization.

---

## Current architecture and release audit

See [the system architecture and audit](SYSTEM-AUDIT.md) for the public website, portal, roles, design system, data flows, checks run, and release gates. [PROJECT_BRIEF.md](PROJECT_BRIEF.md) records the original build requirements.

## Stack

- Next.js App Router and React with TypeScript
- Tailwind CSS and repository-owned UI components
- PostgreSQL with Prisma and Auth.js JWT sessions
- SVG and native HTML for dashboard metrics and charts
- @react-pdf/renderer for PDFs and Zod for input validation

See [package.json](package.json), [apps/website/package.json](apps/website/package.json), and [pnpm-lock.yaml](pnpm-lock.yaml) for dependency versions.

---
*CheckMyUni — study guidance and application management.*
