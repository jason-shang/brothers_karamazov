# An AI Journey into The Brothers Karamazov 📚

**⚠️ Spoiler Alert:** If you haven't read *The Brothers Karamazov*, please turn back now!

This website allows you to step into the world of Dostoevsky and interact with characters from "The Brothers Karamazov" within pivotal scenes. Ever wondered what you would say to Smerdyakov moments before his suicide, or to Father Zossima on his deathbed? Now you can find out.

**👉 Check out the live experience [here](https://brothers-karamazov.vercel.app)!**

I also wrote a [blog post](https://bloggerskaramazov.com/2024/08/07/an-ai-powered-journey-into-the-world-of-the-brothers-karamazov/) that dives deeper into the project's inspiration and my reflections on AI and humanity. A huge thank you to [the North American Dostoevsky Society](https://dostoevsky.org) for graciously featuring this work! 

---

## 👨‍💻 For the Programmers Out There

This project is powered by a Retrieval-Augmented Generation (RAG) pipeline designed to provide a Large Language Model with relevant context from the novel. Here's a look at the tech stack and architecture:

### Ingestion Pipeline 📤

1.  **Text Chunking**: The source texts (`/public/texts/summary.txt` and `/public/texts/the_brothers_karamazov.txt`) are split into manageable chunks—500 characters for the summary and 2000 for the original text.
2.  **Embedding Generation**: Each chunk is embedded with Voyage AI's `voyage-4` model (1024 dimensions) through [Vercel AI Gateway](https://vercel.com/ai-gateway), and queries are embedded the same way at retrieval time.
3.  **Vector Storage**: The embeddings and their corresponding text are stored in the `documents_v2` table of a Supabase PostgreSQL database with the `pgvector` extension enabled.

### Retrieval & Serving Pipeline 📥

1.  **Similarity Search**: When a user interacts with a character, the application queries the vector store, retrieving the top 20 most similar chunks from both the summary and the original text based on the conversation's context.
2.  **Reranking for Precision**: Voyage AI's `rerank-3-lite` model (also through AI Gateway) is then used to sift through the initial results and distill them down to the 4 most relevant summaries and 3 most relevant passages from the original text.
3.  **Building Context**: This refined context, along with custom system prompts, is then fed to Llama 3.3 70B Instruct, also through Vercel AI Gateway.

All model calls go through [Vercel AI Gateway](https://vercel.com/ai-gateway). On Vercel the gateway is authenticated with the deployment's OIDC token, so there are no model provider API keys to manage. The model IDs live in `lib/gateway.ts`.

Note: in my opinion the biggest innovations (literary, not technical) here are the system prompts (check them out at `/public/characterPrompts.json`). These are my personal interpretations of the characters at various points in the novel. So perhaps, the characters you end up talking to on the website are half Dostoevsky and half me...

### Development Notes 📝

For local development, get started by installing the dependencies and linking your local repository with Vercel to sync your environment variables.

1.  **Install Dependencies:**
    ```bash
    npm i
    ```

2.  **Link Vercel & Sync Environment Variables:**
    ```bash
    vercel link
    vercel env pull .env.local
    ```

3.  **Run the Development Server:**
    ```bash
    npm run dev
    ```

Navigate to [http://localhost:3000](http://localhost:3000) to see the application in action.
### Maintenance 🔧

A monthly Claude Code run keeps the site healthy by following [`.claude/skills/monthly-maintenance/SKILL.md`](.claude/skills/monthly-maintenance/SKILL.md). It merges PRs that pass the build and the preview smoke test, and reverts anything that breaks production.

- `scripts/smoke-test.mjs` tests a deployed copy of the site end to end (`BASE_URL=... node scripts/smoke-test.mjs`).
- `.github/workflows/smoke-test.yml` runs it on every Vercel deployment and daily against production, and opens a `production-health` issue when production fails.
- `/api/health` checks Supabase, embeddings, rerank and the chat model one by one. It needs `Authorization: Bearer $CRON_SECRET`.
