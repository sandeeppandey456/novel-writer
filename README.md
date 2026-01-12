# Novel Writer - AI-Powered Book Writing Platform

A comprehensive book writing platform powered by an AI agentic team. Research, outline, write, and refine your novels with intelligent assistance.

## Features

- **AI Agent Team**: Powered by Agno framework with specialized agents:
  - **Research Agent**: Web search for topics and citation collection
  - **Outline Agent**: Creates book structure and table of contents
  - **Writer Agent**: Writes chapters following the outline
  - **Editor Agent**: Refines chapters based on your feedback

- **BYOK (Bring Your Own Key)**: Support for multiple LLM providers:
  - OpenAI (GPT-4o, GPT-4, GPT-3.5)
  - Google (Gemini Pro, Gemini Flash)
  - Anthropic (Claude 3.5, Claude 3)
  - xAI (Grok 2)
  - Groq (Llama 3, Mixtral)

- **Full Book Workflow**:
  1. Create project with theme, genre, and settings
  2. Generate and customize book outline
  3. Write chapters with AI assistance
  4. Add feedback and refine iteratively
  5. Export to LaTeX (.tex) or Word (.docx)

## Project Structure

```
novel_writer/
├── backend/                 # FastAPI backend
│   ├── main.py             # Application entry point
│   ├── requirements.txt    # Python dependencies
│   └── app/
│       ├── api/            # REST API routes
│       ├── agents/         # Agno AI agents
│       ├── core/           # Config and database
│       ├── models/         # SQLAlchemy models
│       └── export/         # Document generators
│
└── frontend/               # React frontend
    ├── package.json        # Node dependencies
    ├── vite.config.ts      # Vite configuration
    └── src/
        ├── pages/          # Page components
        ├── components/     # UI components
        ├── api/            # API client
        └── stores/         # State management
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Run the server
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Usage

1. **Configure API Keys**: Go to Settings and add your API key for your preferred LLM provider

2. **Create a Project**: Click "New Project" and enter:
   - Book theme/concept
   - Genre and target audience
   - Writing style and tone
   - Number of chapters
   - Select AI model

3. **Generate Outline**: Click "Generate Outline" to create your book structure
   - Review and edit chapter names
   - Modify chapter abstracts
   - Approve when satisfied

4. **Write Chapters**: 
   - Write individual chapters or all at once
   - AI uses your outline and previous chapters for context

5. **Review & Refine**:
   - Read each chapter
   - Add feedback for improvements
   - Click "Process Feedback" to refine
   - Mark chapters as "Published" when satisfied

6. **Export**: Download your book as:
   - `.docx` (Microsoft Word)
   - `.tex` (LaTeX)

## API Endpoints

### Projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{id}` - Get project
- `DELETE /api/v1/projects/{id}` - Delete project

### Outline
- `POST /api/v1/projects/{id}/generate-outline` - Generate outline
- `GET /api/v1/projects/{id}/outline` - Get outline
- `PUT /api/v1/projects/{id}/outline` - Update outline
- `POST /api/v1/projects/{id}/outline/approve` - Approve outline

### Chapters
- `GET /api/v1/projects/{id}/chapters` - List chapters
- `POST /api/v1/projects/{id}/chapters/{num}/generate` - Write chapter
- `POST /api/v1/projects/{id}/chapters/{num}/feedback` - Add feedback
- `POST /api/v1/projects/{id}/chapters/{num}/refine` - Refine with feedback
- `POST /api/v1/projects/{id}/chapters/{num}/publish` - Publish chapter

### Export
- `POST /api/v1/projects/{id}/export` - Generate export file
- `GET /api/v1/projects/{id}/export/download/{filename}` - Download file

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, Agno, Python-docx, PyLaTeX
- **Frontend**: React, TypeScript, Vite, TailwindCSS, React Query, Zustand
- **AI**: Agno framework with multi-agent support

## License

MIT
