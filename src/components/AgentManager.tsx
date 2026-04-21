import { useState } from "react";
import { Agent, PROVIDER_INFO, LLMProvider, PROVIDER_CATEGORIES } from "../types";

interface Props {
  agents: Agent[];
  editingAgent: Agent | null;
  onEdit: (agent: Agent | null) => void;
  onSave: (agent: Agent) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

export default function AgentManager({ agents, editingAgent, onEdit, onSave, onDelete, onAdd }: Props) {
  if (editingAgent) {
    return <AgentForm agent={editingAgent} onSave={onSave} onCancel={() => onEdit(null)} />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2>角色管理</h2>
        <button onClick={onAdd} style={styles.addBtn}>+ 添加角色</button>
      </div>

      {agents.length === 0 ? (
        <div style={styles.empty}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
          <p>点击右上角添加第一个 AI 角色</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {agents.map((agent) => (
            <div key={agent.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={{ fontSize: 28 }}>{agent.iconName}</span>
                <span style={{ ...styles.providerBadge, background: getBadgeColor(agent.provider) }}>
                  {PROVIDER_INFO[agent.provider as LLMProvider]?.name.split(" ")[0] || agent.provider}
                </span>
              </div>
              <h3 style={{ margin: "8px 0 4px" }}>{agent.name}</h3>
              <p style={styles.desc}>{agent.roleDescription}</p>
              <p style={styles.model}>{agent.model}</p>
              <div style={styles.cardActions}>
                <button onClick={() => onEdit(agent)} style={styles.editBtn}>编辑</button>
                <button onClick={() => onDelete(agent.id)} style={styles.deleteBtn}>删除</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getBadgeColor(provider: string): string {
  const colors: Record<string, string> = {
    anthropic: "#d97706", openai: "#16a34a", google: "#2563eb",
    deepseek: "#0ea5e9", zhipu: "#8b5cf6", moonshot: "#ec4899",
    qwen: "#f97316", baichuan: "#14b8a6", siliconflow: "#6366f1",
    ollama: "#64748b",
  };
  return colors[provider] || "#6366f1";
}

function AgentForm({ agent, onSave, onCancel }: { agent: Agent; onSave: (a: Agent) => void; onCancel: () => void }) {
  const [form, setForm] = useState<Agent>({ ...agent });

  const updateProvider = (p: LLMProvider) => {
    const info = PROVIDER_INFO[p];
    setForm((prev: Agent) => ({
      ...prev,
      provider: p,
      model: info.models[0],
      baseUrl: info.defaultBase,
    }));
  };

  return (
    <div style={styles.container}>
      <h2>{agent.name ? "编辑角色" : "添加角色"}</h2>
      <div style={styles.form}>
        <div style={styles.row}>
          <label style={{ ...styles.label, flex: 2 }}>
            角色名称
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={styles.input} placeholder="例如：产品经理" />
          </label>
          <label style={{ ...styles.label, width: 80 }}>
            图标
            <input value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} style={{ ...styles.input, textAlign: "center" }} />
          </label>
        </div>

        <label style={styles.label}>
          角色描述 (System Prompt)
          <textarea
            value={form.roleDescription}
            onChange={(e) => setForm({ ...form, roleDescription: e.target.value })}
            style={{ ...styles.input, minHeight: 80, resize: "vertical" }}
            rows={4}
            placeholder="描述这个角色的职责和能力..."
          />
        </label>

        <label style={styles.label}>
          模型提供商
          <select value={form.provider} onChange={(e) => updateProvider(e.target.value as LLMProvider)} style={styles.input}>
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
          <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} style={styles.input}>
            {PROVIDER_INFO[form.provider as LLMProvider]?.models.map((m: string) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>

        {PROVIDER_INFO[form.provider as LLMProvider]?.needsApiKey && (
          <label style={styles.label}>
            API Key
            <input type="password" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} style={styles.input} placeholder="sk-..." />
          </label>
        )}

        <label style={styles.label}>
          Base URL
          <input value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} style={styles.input} />
        </label>

        <div style={styles.row}>
          <label style={{ ...styles.label, flex: 1 }}>
            Temperature: {form.temperature}
            <input type="range" min="0" max="2" step="0.1" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })} style={{ width: "100%" }} />
          </label>
          <label style={{ ...styles.label, flex: 1 }}>
            Max Tokens
            <select value={form.maxTokens} onChange={(e) => setForm({ ...form, maxTokens: parseInt(e.target.value) })} style={styles.input}>
              <option value={2048}>2048</option>
              <option value={4096}>4096</option>
              <option value={8192}>8192</option>
              <option value={16384}>16384</option>
              <option value={32768}>32768</option>
            </select>
          </label>
        </div>

        <div style={styles.formActions}>
          <button onClick={onCancel} style={styles.cancelBtn}>取消</button>
          <button onClick={() => onSave(form)} disabled={!form.name || !form.roleDescription} style={styles.saveBtn}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { padding: 24, overflow: "auto", height: "100%" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  addBtn: { padding: "8px 16px", background: "var(--accent)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 13 },
  empty: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60%", color: "var(--text-secondary)" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  card: { background: "var(--bg-card)", borderRadius: "var(--radius)", padding: 16, border: "1px solid var(--border)" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  providerBadge: { fontSize: 11, padding: "2px 8px", borderRadius: 10, color: "white" },
  desc: { fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.4, maxHeight: 60, overflow: "hidden" },
  model: { fontSize: 11, color: "var(--text-muted)", marginTop: 8 },
  cardActions: { display: "flex", gap: 8, marginTop: 12 },
  editBtn: { padding: "4px 12px", background: "transparent", color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12 },
  deleteBtn: { padding: "4px 12px", background: "transparent", color: "var(--error)", border: "1px solid var(--error)", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12 },
  form: { maxWidth: 600, display: "flex", flexDirection: "column", gap: 16, marginTop: 16 },
  label: { display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "var(--text-secondary)" },
  input: { padding: 8, background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: "var(--radius)", color: "var(--text-primary)", fontSize: 14, outline: "none" },
  row: { display: "flex", gap: 16 },
  formActions: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 },
  cancelBtn: { padding: "8px 20px", background: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border)", borderRadius: "var(--radius)", cursor: "pointer" },
  saveBtn: { padding: "8px 20px", background: "var(--accent)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer" },
};
