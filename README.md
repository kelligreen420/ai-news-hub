# AI News Hub

An AI-powered news aggregation platform that collects, processes, and synthesizes content from multiple sources across the AI ecosystem. Features RAG-powered search, automated daily podcasts, and a community discussion system.

![AI News Hub](https://via.placeholder.com/1200x600/1e40af/ffffff?text=AI+News+Hub)

## Features

- **Multi-Source Ingestion**: Automated collection from 20+ sources including YouTube, Hugging Face, RSS feeds from Google, OpenAI, Anthropic, Meta, and major tech news outlets
- **AI-Powered Processing**: Content summarization, entity extraction, and categorization using Claude
- **RAG Search Engine**: Semantic search with context-aware Q&A powered by Pinecone and Claude
- **Daily Podcasts**: Automated audio digests generated using Google Cloud TTS
- **Community Features**: Comments, voting, and bookmarks
- **Modern UI**: Responsive Next.js 14 frontend with dark mode support

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TailwindCSS |
| Backend | Next.js API Routes, Node.js |
| Database | PostgreSQL (Prisma ORM) |
| Vector Store | Pinecone |
| Cache/Queue | Redis |
| AI | Claude API, OpenAI Embeddings |
| Audio | Google Cloud TTS |
| Auth | NextAuth.js |

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ai-news-hub.git
   cd ai-news-hub
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your API keys
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Start the background worker** (in a separate terminal)
   ```bash
   npm run worker
   ```

### Docker Deployment

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         AI NEWS HUB                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   INGESTION  │───▶│  PROCESSING  │───▶│   STORAGE    │       │
│  │    LAYER     │    │    LAYER     │    │    LAYER     │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                   │                │
│         ▼                   ▼                   ▼                │
│  • YouTube API       • Claude API        • PostgreSQL           │
│  • HuggingFace API   • OpenAI Embed     • Pinecone              │
│  • RSS Feeds         • TTS Generation    • Redis                │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                      RAG ENGINE                           │   │
│  │   Query → Embed → Retrieve → Augment → Generate          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              PRESENTATION LAYER (Next.js 14)              │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Data Sources

### Official Company Blogs
- Google AI Blog
- OpenAI Blog
- Anthropic News
- Meta AI Blog
- Microsoft AI Blog
- NVIDIA AI Blog
- DeepMind Blog

### News Outlets
- MIT Technology Review
- The Verge AI
- VentureBeat AI
- TechCrunch AI
- Ars Technica
- Wired AI

### Research
- arXiv (AI, ML, CL)
- Hugging Face Daily Papers

### YouTube Channels
- Two Minute Papers
- Yannic Kilcher
- Andrej Karpathy
- Machine Learning Street Talk
- And more...

## Scheduled Jobs

| Job | Schedule | Description |
|-----|----------|-------------|
| RSS Ingestion | Every 30 min | Fetch articles from RSS feeds |
| YouTube Ingestion | Every 2 hours | Fetch new videos from AI channels |
| HuggingFace Papers | 6am, 12pm, 6pm | Fetch daily papers |
| HuggingFace Models | Every 4 hours | Fetch trending models |
| Content Processing | Every 5 min | Process queued items |
| Daily Podcast | 6am daily | Generate audio digest |
| Cleanup | Weekly | Remove old low-importance content |

## API Routes

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/articles` | GET | List articles with filtering |
| `/api/articles/[id]` | GET | Get article details |
| `/api/articles/[id]/related` | GET | Get related articles |
| `/api/rag` | POST | Query the RAG engine |
| `/api/comments` | GET/POST | List/create comments |
| `/api/comments/[id]/vote` | POST | Vote on a comment |

## Environment Variables

See `.env.example` for all required environment variables.

### Required API Keys

1. **Anthropic API Key** - For content analysis and RAG
2. **OpenAI API Key** - For embeddings
3. **Pinecone API Key** - For vector storage
4. **YouTube Data API Key** - For video ingestion
5. **Hugging Face Token** - For papers and models
6. **Google Cloud Credentials** - For TTS and storage

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Anthropic](https://anthropic.com) for Claude API
- [OpenAI](https://openai.com) for embeddings
- [Pinecone](https://pinecone.io) for vector storage
- [Vercel](https://vercel.com) for Next.js
