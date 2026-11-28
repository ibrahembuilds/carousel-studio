"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import styles from "@/app/self-host.module.css";

export function CopyEndpoint() {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL("/api/mcp", window.location.origin).href);
      setStatus("MCP address copied.");
    } catch {
      setStatus("Copy the address of this site and add /api/mcp.");
    }
  }
  return <div className={styles.actions}><button className={styles.primary} onClick={copy}><Copy size={15} /> Copy MCP address</button><span className={styles.status} role="status">{status}</span></div>;
}
