import { useState, useEffect } from "react";
import { PROVIDER_INFO, LLMProvider, PROVIDER_CATEGORIES } from "../types";

export default function Settings() {
  const [provider, setProvider] = useState<LLMProvider>(
    (localStorage.getItem("orchestratorProvider") as LLMProvider) || "deepseek"
  );
  const [model, setModel] = useState(localStorage.getItem("orchestratorModel") || "deepseek-chat");
  const [apiKey, setApiKey] = useState(localStorage.getItem("orchestratorApiKey") || "");
  const [baseUrl, setBaseUrl] = useState(
    localStorage.getItem("orchestratorBaseUrl") || "https://api.deepseek.com"
  );

  useEffect(() => {
    localStorage.setItem("orchestratorProvider", provider);
    localStorage.setItem("orchestratorModel", model);
    localStorage.setItem("orchestratorApiKey", apiKey);
    localStorage.setItem("orchestratorBaseUrl", baseUrl);
  }, [provider, model, apiKey, baseUrl]);

  const handleProviderChange = (p: LLMProvider) => {
    setProvider(p);
    setModel(PROVIDER_INFO[p].models[0]);
    setBaseUrl(PROVIDER_INFO[p].defaultBase);
  };

  return (
    <div style={styles.container}>
      <h2>偏好设置</h2>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>主智能体 (Orchestrator)</h3>
        <p style={styles.desc}>主智能体负责任务规划和结果汇总，建议使用推理能力较强的模型。</p>

        <div style={styles.form}>
          <label style={styles.label}>
            模型提供商
            <select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as LLMProvider)}
              style={styles.input}
            >
              {PROVIDER_CATEGORIES.map((cat) => (
                <optgroup key={cat.key} label={cat.label}>
                  {(Object.entries(PROVIDER_INFO) as [LLMProvider, typeof PROVIDER_INFO[LLMProvider]][])
                    .filter(([, info]) => info.category === cat.key)
                    .map(([key, info]) => (
                      <option key={key} value={key}>{info.name}</option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label style={styles.label}>
            模型
            <select value={model} onChange={(e) => setModel(e.target.value)} style={styles.input}>
              {PROVIDER_INFO[provider].models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>

          {PROVIDER_INFO[provider].needsApiKey && (
            <label style={styles.label}>
              API Key
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                style={styles.input}
                placeholder="输入你的 API Key..."
              />
            </label>
          )}

          <label style={styles.label}>
            Base URL
            <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} style={styles.input} />
          </label>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>支持的模型供应商</h3>
        <div style={styles.providerGrid}>
          {(Object.entries(PROVIDER_INFO) as [LLMProvider, typeof PROVIDER_INFO[LLMProvider]][]).map(
            ([key, info]) => (
              <div key={key} style={styles.providerCard}>
                <strong style={{ fontSize: 13 }}>{info.name}</strong>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {info.openaiCompatible ? "OpenAI 兼容" : "独立协议"} · {info.category === "domestic" ? "国内" : info.category === "local" ? "本地" : "国际"}
                </span>
              </div>
            )
          )}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>关于</h3>
        <p style={styles.desc}>Agent Workshop v0.1.0 — 多智能体协同工作台</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { padding: 24, overflow: "auto", height: "100%", maxWidth: 700 },
  section: { marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border)" },
  sectionTitle: { fontSize: 15, marginBottom: 4 },
  desc: { fontSize: 13, color: "var(--text-muted)", marginBottom: 16 },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  label: { display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "var(--text-secondary)" },
  input: {
    padding: 8,
    background: "var(--bg-input)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius)",
    color: "var(--text-primary)",
    fontSize: 14,
    outline: "none",
  },
  providerGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: 8,
  },
  providerCard: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    padding: 10,
    background: "var(--bg-card)",
    borderRadius: "var(--radius)",
    border: "1px solid var(--border)",
  },
};
