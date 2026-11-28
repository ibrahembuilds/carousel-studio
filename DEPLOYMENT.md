# Deployment and AI connections

## Laptop

Node.js 24 LTS or later is required. After extracting the ZIP, start `Start Studio.cmd` on Windows or `bash scripts/start-local.sh` on macOS and Linux. Run `npm run start:local` from an existing checkout. The launcher uses loopback and saves to `.studio-data/workspace.sqlite`. Back up the entire `.studio-data` folder after stopping Studio. API keys saved in Settings are encrypted using a file in that same folder.

## Vercel

1. Publish the app source in a public GitHub or GitLab repository. Open `/deploy?repo=YOUR_REPO_URL` in the locally running app and copy the README buttons.
2. Click **Deploy with Vercel**. Choose where to clone the repository and install Neon from Vercel Marketplace. Use a separate database for each private workspace.
3. Set `STUDIO_PASSWORD` to a generated password of at least 24 characters. Set `STUDIO_SECRET` to a different random value of at least 32 characters. A terminal with Node can generate each value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
4. Deploy and open `/setup`. Vercel normally supplies `VERCEL=1` automatically and the build then selects Postgres. If system variables are disabled, set `NEXT_PUBLIC_STUDIO_STORAGE=postgres` before building. Use the Neon integration's `DATABASE_URL` or `POSTGRES_URL`. Studio creates its tables on the first connection.
5. Open `/login` with the workspace password, then add provider keys in Settings or set them as server environment variables.

[Vercel Deploy Button](https://vercel.com/docs/deploy-button) · [Neon integration example](https://vercel.com/templates/next.js/vercel-with-neon-postgres)

## Cloudflare Workers

1. Create a Neon Postgres database and get its connection string.
2. Open `/deploy` in Studio to generate a **Deploy to Cloudflare** link for your public repository. Enter `DATABASE_URL`, `STUDIO_PASSWORD`, and `STUDIO_SECRET` in the deployment flow. The Worker runs in Postgres mode with OpenNext.
3. The Git build uses `npm run build` and the deploy command uses `npm run deploy`, which creates the Worker bundle and deploys it. Set Node.js to 24 in Workers Builds if required. For CLI deployment, use a clean checkout because OpenNext bundles values from `.env` files. Authenticate Wrangler locally, set the three secrets in the Worker, then use `npm run deploy`.
4. Open the HTTPS Worker URL at `/setup`, sign in at `/login`, and add your provider keys. `npm run preview:cloudflare` runs a local Workers preview with settings in `.dev.vars`.

[Deploy to Cloudflare](https://developers.cloudflare.com/workers/platform/deploy-buttons/) · [OpenNext for Workers](https://opennext.js.org/cloudflare/get-started)

## Configuration reference

| Setting | Use |
| --- | --- |
| `STUDIO_PASSWORD` | One generated password for the hosted workspace |
| `STUDIO_SECRET` | A separate, stable secret used to encrypt saved API keys and sign sessions. Rotating it requires re-entering keys. |
| `DATABASE_URL` | Neon Postgres connection string for the hosted workspace |
| `STUDIO_REPOSITORY_URL` | Optional public repo to prefill the deployment page |
| `OPENROUTER_API_KEY` | Optional server key for writing, editing, and image-capable models |
| `ANTHROPIC_API_KEY`, `DEEPSEEK_API_KEY` | Optional server keys for writing and editing |
| `TAVILY_API_KEY` | Optional current-source research |
| `STUDIO_MCP_TOKEN` | Optional separate generated bearer token of at least 24 characters for private MCP saving from a supported CLI |

The hosted workspace holds one private Studio instance. Keep keys in the provider dashboard or in Settings. The two paths use PostgreSQL and initialize the same schema. The SQLite laptop workspace has its own data folder. The earlier multi-user Supabase mode is still available with `NEXT_PUBLIC_STUDIO_STORAGE=cloud`, Supabase public configuration, and both SQL migrations in `supabase/migrations/`.

## Connect an AI assistant

Open `/connect` for setup and the copyable MCP address. Local examples assume port 3000.

```sh
claude mcp add --transport http carousel-studio http://127.0.0.1:3000/api/mcp
codex mcp add carousel-studio --url http://127.0.0.1:3000/api/mcp
```

Use the remote `https://YOUR-STUDIO/api/mcp` address in compatible Claude and ChatGPT MCP settings. The public connection can format a draft supplied by the assistant into an editor link. Anyone with that link can read its draft copy. After opening it, sign in to save to your Studio workspace. Local clients and remote CLI clients with a matching bearer token can call `save_carousel` directly. The assistant supplies the words using its own plan or provider. To include ChatGPT-generated images, generate them in ChatGPT and upload the files in Studio. For in-app image generation, choose an OpenRouter image model in Settings.

OpenAI plan sharing requires an approved Sign in with ChatGPT integration. Anthropic Claude subscriptions authenticate with Anthropic's first-party clients. The MCP setup uses the connection the assistant supports.

[ChatGPT custom MCP](https://developers.openai.com/api/docs/guides/custom-mcp-server) · [OpenAI partner access](https://developers.openai.com/siwc/request-client-id) · [Claude Code MCP](https://code.claude.com/docs/en/mcp) · [Claude subscription rules](https://code.claude.com/docs/en/legal-and-compliance)

## Direct LinkedIn publishing

Enable **Sign In with LinkedIn using OpenID Connect** and **Share on LinkedIn** on your LinkedIn developer app. Register the deployment origin followed by `/api/publish/linkedin/callback` as an authorized redirect URL. Set `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` in the server environment. Set `LINKEDIN_REDIRECT_ORIGIN` to the deployment origin if the app uses a reverse proxy. The optional `LINKEDIN_API_VERSION` sets the Marketing API version in `YYYYMM` format.

In **Publishing**, select a carousel and then **LinkedIn → Connect LinkedIn**. LinkedIn must grant document upload and profile publishing permissions. The app keeps the connection in an encrypted browser cookie. Confirm your preview before posting, or download the PDF for manual posting.
