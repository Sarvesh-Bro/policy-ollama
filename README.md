# 🦙 Policy Ollama — Local-First AI Legal Automation Platform

[![Ollama](https://img.shields.io/badge/Ollama-Offline%20AI-orange?style=for-the-badge&logo=ollama)](https://ollama.ai)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-Modern%20API-green?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)](LICENSE)

A local-first, offline AI legal automation platform that combines structured templates, rule-based compliance enforcement, questionnaire-driven data collection, and local LLM-powered generation through **Ollama** to create professional, legally-compliant documents. No cloud, no subscriptions — runs entirely on your local machine.

---

## 💡 What is Policy Ollama?

**Policy Ollama** is a local-first legal policy generator designed to automate the creation and maintenance of legal agreements such as Privacy Policies, Terms & Conditions, and Cookie Policies. By utilizing locally hosted Large Language Models (like `qwen2.5:7b` or `llama3.1:8b`), it provides complete data privacy, offline capabilities, and high-quality structured output tailored to your business needs.

---

## 🚨 The Problem

Modern organizations, startups, SaaS products, e-commerce platforms, and enterprises are legally required to maintain documents like Privacy Policies, Terms & Conditions, and GDPR disclosures. However, doing so presents several challenges:

*   **High Cost of Legal Documentation**: Hiring legal consultants is expensive, SaaS policy generators require recurring subscriptions, and copying policies from competitors is risky and often non-compliant.
*   **Lack of Compliance Awareness**: Founders often do not understand GDPR, CCPA, India's DPDP Act, or cookie consent obligations, leaving their business exposed to regulatory risks.
*   **Generic AI Hallucinations**: General-purpose cloud AI tools often hallucinate legal clauses, repeat content, or miss critical mandatory clauses.
*   **Privacy Concerns**: Sending sensitive company data and operational details to third-party cloud servers raises confidentiality concerns.
*   **Lack of Customization**: Existing generators offer static templates with no version control, audit trails, or customizable structured workflows.

---

## 💡 The Solution

Policy Ollama addresses these issues by offering an offline, guided legal policy assistant:

```
User → Interactive MCQ Questionnaire → Rule-Based Compliance Engine → Local LLM (via Ollama) → Structured Policy Editor → PDF/DOCX Export
```

*   **100% Offline AI Processing**: No data leaves your machine. Your company information is processed locally by your own hardware.
*   **Guided Questionnaire System**: pre-built, compliance-aware questionnaires collect only the details relevant to your business model.
*   **Rule-Based Compliance Engine**: Automatically injects regulatory clauses (e.g., GDPR rights, CCPA opt-outs, DPDP requirements) based on your regional selections.
*   **Section-by-Section Orchestration**: Generates the policy incrementally to ensure deep context retention, zero repetition, and maximum legal accuracy.

---

## 🏗 Core Architecture

```
                               ┌──────────────────────────┐
                               │       React Frontend     │
                               └─────────────┬────────────┘
                                             │ HTTP / SSE
                               ┌─────────────▼────────────┐
                               │      FastAPI Backend     │
                               └─────────────┬────────────┘
                                             │
                       ┌─────────────────────┼─────────────────────┐
                       │                     │                     │
              ┌────────▼────────┐   ┌────────▼────────┐   ┌────────▼────────┐
              │  Rule Engine    │   │  Prompt Engine  │   │  Policy Engine  │
              │ (GDPR/CCPA/DPDP)│   │ (Prompt Builder)│   │ (SSE Streamer)  │
              └─────────────────┘   └─────────────────┘   └────────┬────────┘
                                                                   │
                                                          ┌────────▼────────┐
                                                          │   Ollama API    │
                                                          │  (qwen2.5:7b)   │
                                                          └─────────────────┘
```

---

## 🛠 Features

### 1. Interactive Setup Wizard
A structured 3-step setup (Project Details, Policy Questions, Style & Format) designed to gather exact business details without asking for complex legal jargon.

### 2. Live SSE Streaming Generation
Watch your legal policies being generated section-by-section in real time using Server-Sent Events (SSE) directly from the local LLM.

### 3. Built-In Policy Editor
An interactive workspace that allows you to review, edit, and add custom clauses to each generated section before finalize.

### 4. AI Document Assistant
Upload any existing legal agreement (PDF, DOCX, TXT, HTML) and use the local model to correct grammar, improve clarity, structure headings, or check for compliance gaps.

### 5. Multi-Format Export Engine
Export your completed documents with a single click as print-ready **PDF**, editable **DOCX**, or self-contained, web-embeddable **HTML**.

---

## 📸 Screenshots

| Dashboard | AI Document Assistant | Settings |
| :---: | :---: | :---: |
| ![Dashboard](docs/images/dashboard.png) | ![AI Document Assistant](docs/images/assistant.png) | ![Settings](docs/images/settings.png) |

*(To see these screenshots, place your own images in the `docs/images/` directory)*

---

## 🚀 Quick Start

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18+)
*   [Python](https://www.python.org/) (v3.10+)
*   [Ollama](https://ollama.ai/)

### Step 1: Set Up Ollama
1. Download and install Ollama from [ollama.ai](https://ollama.ai).
2. Pull the default model:
   ```bash
   ollama pull qwen2.5:7b
   ```

### Step 2: Set Up the Backend
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy the environment template and start the API:
   ```bash
   python main.py
   ```
   *The backend will run at `http://localhost:8000` with interactive API docs at `/docs`.*

### Step 3: Set Up the Frontend
1. Navigate to the `frontend` directory:
   ```bash
   cd ../frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   *The frontend UI will run at `http://localhost:5173`.*

---

## 📁 Project Structure

```
policy_ollama/
├── backend/
│   ├── main.py                    # API Entry Point
│   ├── core/                      # Configuration & settings
│   ├── api/                       # REST & SSE Endpoint Routes
│   ├── engines/                   # rule_engine, prompt_engine, policy_engine
│   ├── services/                  # ollama_manager, export_service, storage_service
│   └── mcq/questions/             # Structured JSON question forms (GDPR, CCPA, etc.)
└── frontend/
    ├── src/
    │   ├── pages/                 # Dashboard, NewPolicy, EditorPage, AssistantPage
    │   ├── components/            # Layout wrappers, Navbar, Sidebar
    │   └── services/              # API and Streaming fetch hooks
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **GET** | `/api/health` | Health Check & Ollama Status |
| **GET** | `/api/ollama/status` | List available models & system states |
| **POST** | `/api/ollama/pull` | Pull a new model directly from the UI |
| **GET** | `/api/projects` | List all saved policy projects |
| **POST** | `/api/projects` | Create a new policy project |
| **GET** | `/api/mcq/{type}` | Get the questionnaire form for a policy type |
| **POST** | `/api/policy/generate` | **SSE Streaming endpoint** to generate section-by-section |
| **POST** | `/api/export` | Generate and download PDF, DOCX, or HTML |

---

## 🎯 Expected Impact

*   **For Startups**: Cut down legal onboarding costs to zero and get compliant quickly.
*   **For Enterprises**: Maintain absolute data privacy and host internal governance tools on closed servers.
*   **For Consultants**: Speed up draft preparation using reusable templates and workspace versioning.
*   **For Privacy Advocates**: Run local-first AI and avoid dependencies on cloud-based LLM APIs.

---

## ⚖️ Legal Disclaimer

*Policy Ollama is an AI-powered drafting tool. The generated documents are for informational and general guidance purposes only. They do not constitute formal legal advice. Please consult with a qualified legal professional to review any generated policies before publishing them for commercial use.*
