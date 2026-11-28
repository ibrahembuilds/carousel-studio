import Link from "next/link";
import { headers } from "next/headers";
import { StudioWordmark } from "@/components/StudioWordmark";
import { CopyEndpoint } from "@/components/CopyEndpoint";
import { isLocalWorkspace } from "@/lib/workspace/mode";
import styles from "../self-host.module.css";

export default async function ConnectPage() {
  const host = (await headers()).get("host");
  const endpoint = isLocalWorkspace(host) ? `http://${host}/api/mcp` : "http://127.0.0.1:3000/api/mcp";
  return <main className={styles.page}>
    <nav className={styles.nav} aria-label="Setup navigation"><StudioWordmark /><Link href="/deploy">Deployment options</Link></nav>
    <header className={styles.intro}><h1>Connect your AI assistant</h1><p>Give Claude, ChatGPT, or Codex a way to turn a conversation into an editable carousel. Your assistant writes the hook, develops the slides, and closes with a call to action. Studio handles the layout.</p></header>
    <div className="mt-7 grid gap-4">
      <section className={styles.linkBuilder}><h2>ChatGPT and Claude on the web</h2>
        <ol><li>Open your hosted copy of Studio over public HTTPS and copy its MCP address.</li><li>Add it as a custom MCP integration in your assistant, if your plan and workspace allow it. For this endpoint, choose no authentication.</li><li>Ask for a carousel and open the editor link the assistant returns. Sign in to Studio to save it to your projects.</li></ol>
        <CopyEndpoint />
        <p>Generate images in ChatGPT if your plan includes it, then upload them in the Studio editor. Treat the returned draft link like the draft itself because the slide copy is embedded in the link.</p>
        <p><a href="https://developers.openai.com/api/docs/guides/custom-mcp-server" target="_blank" rel="noreferrer">ChatGPT MCP setup</a> · <a href="https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp" target="_blank" rel="noreferrer">Claude custom connectors</a></p>
      </section>
      <section className={styles.linkBuilder}><h2>Claude Code and Codex on your laptop</h2>
        <p>Start Studio, then run the command for your assistant. Use the port shown in your local Studio address.</p>
        <pre><code>{`claude mcp add --transport http carousel-studio ${endpoint}\ncodex mcp add carousel-studio --url ${endpoint}`}</code></pre>
        <p>Local assistants can save with your permission. For a hosted workspace, private CLI saving requires a separate <code>STUDIO_MCP_TOKEN</code> configured as a bearer token on both sides.</p>
      </section>
      <section className={styles.linkBuilder}><h2>Generate directly in Studio</h2>
        <p>Add your OpenRouter, Anthropic, or DeepSeek API key in Settings. Choose the writing model there. For images and icons, choose an image-capable OpenRouter model or leave image generation off when creating a carousel.</p>
        <div className={styles.actions}><Link className={styles.primary} href="/settings">Open AI settings</Link></div>
        <p>Sharing a ChatGPT plan through Sign in with ChatGPT requires an approved OpenAI partner integration. Anthropic restricts Claude subscription sign-in to its own clients. The MCP connection starts from your assistant.</p>
        <p><a href="https://developers.openai.com/siwc/request-client-id" target="_blank" rel="noreferrer">OpenAI partner access</a> · <a href="https://code.claude.com/docs/en/legal-and-compliance" target="_blank" rel="noreferrer">Anthropic subscription rules</a></p>
      </section>
    </div>
  </main>;
}
