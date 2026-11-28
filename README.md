# Carousel Studio

[Download for your laptop](https://github.com/ibrahembuilds/carousel-studio/releases/latest/download/carousel-studio.zip) · [View deployment instructions](DEPLOYMENT.md)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fibrahembuilds%2Fcarousel-studio&project-name=carousel-studio&repository-name=carousel-studio&env=STUDIO_PASSWORD%2CSTUDIO_SECRET&envDescription=Choose+a+random+workspace+password+of+at+least+24+characters+and+a+separate+random+32-character+key+for+encrypting+API+keys.&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%2C%22protocol%22%3A%22storage%22%7D%5D)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fibrahembuilds%2Fcarousel-studio)

Create editable social carousels from a brief, a template, or a conversation with your AI assistant. Studio supports Instagram, LinkedIn, X, TikTok, and Pinterest formats. Draft a hook, develop a single idea across the slides, and finish with a call to action. Edit on the canvas and export to PNG, JPG, PDF, or editable PowerPoint.

## Run on your laptop

Install [Node.js 24 LTS](https://nodejs.org/) or later and extract the release ZIP. Open `Start Studio.cmd` on Windows. On macOS or Linux, run `bash scripts/start-local.sh` in the extracted folder. The launcher installs dependencies once and prints the local address. An optional first argument selects a different port.

Open [your workspace](http://127.0.0.1:3000/dashboard). The app keeps projects, images, brand kits, model settings, and the publishing calendar in `.studio-data`. Stop Studio before copying the entire directory as a backup. Set `STUDIO_DATA_DIR` to save to another local folder.

From a source checkout, `npm ci` and `npm run start:local` launch the same workspace. `npm run package:local` prepares a source ZIP in `public/downloads/`.

## Deploy to your own account

Open `/deploy` in Studio and paste a public GitHub or GitLab repository URL. Copy the two buttons into the public repository README or follow the links yourself.

- **Vercel** copies the repository into the user's Git account and offers a Neon Postgres database through Vercel Marketplace.
- **Cloudflare** deploys a Worker with OpenNext. Supply a Neon Postgres connection string and the workspace secrets in the deployment flow.

Each deployment is one private workspace with its own data and password. See [deployment and connection setup](DEPLOYMENT.md).

## Choose your AI

In **Settings → AI providers and models**, save a key from OpenRouter, Anthropic, or DeepSeek. Choose a writing model and a separate model for quick edits. Select an image-capable OpenRouter model for pictures and icons. Turn off **Generate images and icons** in the carousel creator to skip image requests. Provider calls use the API account attached to the selected key and may incur charges.

Claude Code and Codex can connect to Studio's local MCP address. ChatGPT and Claude web can connect to a hosted copy when their MCP integration is available. Ask your assistant to write a draft and give you a Studio editor link. ChatGPT images created in your conversation can be uploaded to the slide editor. Open `/connect` for client-specific instructions.

## What you can do

- Browse finished template examples, then open any design with editable layers.
- Write carousel scripts, captions, hooks, and calls to action. Use brand colors, fonts, and voice from your brand kit.
- Generate new visuals or upload your own. Reorder slides, edit individual layers, and autosave changes.
- Plan social posts on a calendar, download export packages, or connect a LinkedIn app for direct document posting.
