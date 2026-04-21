import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Agent, CollaborationResult, PROVIDER_INFO, LLMProvider } from "../types";

interface Props {
  agents: Agent[];
}

export default function CollaborationPanel({ agents }: Props) {
  const [userTask, setUserTask] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<CollaborationResult | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"result" | "process">("result");

  const startCollaboration = async () => {
    if (!userTask.trim() || agents.length === 0) return;

    const orchestratorApiKey = localStorage.getItem("orchestratorApiKey") || "";
    if (!orchestratorApiKey && localStorage.getItem("orchestratorProvider") !== "ollama") {
      setError("请先在「设置」中配置主智能体的 API Key");
      return;
    }

    setIsRunning(true);
    setError("");
    setResult(null);

    try {
      const res = await invoke<CollaborationResult>("run_collaboration", {
        task: userTask,
        agents: agents.map((a) => ({
          name: a.name,
          role_description: a.roleDescription,
          provider: a.provider,
          model: a.model,
          api_key: a.apiKey,
          base_url: a.baseUrl,
          max_tokens: a.maxTokens,
          temperature: a.temperature,
        })),
        orchestratorProvider: localStorage.getItem("orchestratorProvider") || "deepseek",
        orchestratorModel: localStorage.getItem("orchestratorModel") || "deepseek-chat",
        orchestratorApiKey,
        orchestratorBaseUrl: localStorage.getItem("orchestratorBaseUrl") || "https://api.deepseek.com",
      });
      setResult(res);
      setActiveTab("result");
    } catch (e) {
      setError(String(e));
    }
    setIsRunning(false);
  };

  if (agents.length === 0) {
    return (
      <div style={styles.empty}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>👥</div>
        <h2>请先添加角色</h2>
        <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>
          在「角色管理」中添加至少一个 AI 角色，然后回到这里开始协作
        </p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* 顶部 Agent 预览 */}
      <div style={styles.agentBar}>
        <span style={{ fontSize: 12, color: "var(--text-muted)", marginRight: 4 }}>协作流程：</span>
        {agents.map((agent, i) => (
          <span key={agent.id} style={styles.agentChip}>
            {agent.iconName} {agent.name}
            <span style={{ fontSize: 10, color: "var(--text-muted)" }}>
              ({PROVIDER_INFO[agent.provider as LLMProvider]?.name.split(" ")[0]})
            </span>
            {i < agents.length - 1 && <span style={{ color: "var(--text-muted)", margin: "0 2px" }}>→</span>}
          </span>
        ))}
      </div>

      {/* 内容区 */}
      <div style={styles.content}>
        {isRunning ? (
          <div style={styles.running}>
            <div style={styles.spinner} />
            <p style={{ marginTop: 16, fontSize: 16 }}>智能体协作中...</p>
            <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4 }}>
              主智能体正在规划任务并分配给各角色执行
            </p>
            <div style={{ marginTop: 24, width: "100%", maxWidth: 500 }}>
              {agents.map((agent) => (
                <div key={agent.id} style={styles.runningAgent}>
                  <span style={styles.runningDot}>⏳</span>
                  <span style={{ flex: 1 }}>{agent.iconName} {agent.name}</span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{agent.model}</span>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div style={styles.errorBox}>
            <p style={{ color: "var(--error)", fontWeight: 600 }}>执行失败</p>
            <pre style={{ ...styles.pre, color: "var(--error)", opacity: 0.8, fontSize: 12, marginTop: 8 }}>{error}</pre>
            <button onClick={() => setError("")} style={styles.dismissBtn}>关闭</button>
          </div>
        ) : result ? (
          <div style={styles.resultArea}>
            <div style={styles.tabs}>
              <button
                onClick={() => setActiveTab("result")}
                style={{ ...styles.tabBtn, ...(activeTab === "result" ? styles.tabActive : {}) }}
              >
                最终结果
              </button>
              <button
                onClick={() => setActiveTab("process")}
                style={{ ...styles.tabBtn, ...(activeTab === "process" ? styles.tabActive : {}) }}
              >
                执行过程 ({result.subtasks.length} 步)
              </button>
            </div>

            {activeTab === "result" ? (
              <div style={styles.resultBox}>
                <pre style={styles.pre}>{result.finalResult}</pre>
              </div>
            ) : (
              <div style={styles.processList}>
                {result.plan && (
                  <div style={styles.processCard}>
                    <h4>📋 任务规划（主智能体）</h4>
                    <pre style={{ ...styles.pre, fontSize: 12 }}>{result.plan}</pre>
                  </div>
                )}
                {result.subtasks.map((st) => (
                  <div key={st.id} style={styles.processCard}>
                    <h4>
                      {st.status === "completed" ? "✅" : st.status === "failed" ? "❌" : "⏳"}{" "}
                      {st.agentName}
                    </h4>
                    <pre style={{ ...styles.pre, fontSize: 12 }}>{st.output || st.description}</pre>
                  </div>
                ))}
              </div>
            )}

            <button onClick={() => { setResult(null); setUserTask(""); }} style={styles.newTaskBtn}>
              开始新任务
            </button>
          </div>
        ) : (
          <div style={styles.hint}>
            <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              在下方输入任务描述，多个智能体将协作完成。
            </p>
            <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" as const }}>
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => setUserTask(s)} style={styles.suggestionBtn}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 底部输入框 */}
      <div style={styles.inputArea}>
        <textarea
          value={userTask}
          onChange={(e) => setUserTask(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) startCollaboration();
          }}
          placeholder="描述你的任务... (Ctrl+Enter 发送)"
          style={styles.textarea}
          rows={3}
        />
        <button
          onClick={startCollaboration}
          disabled={!userTask.trim() || isRunning}
          style={{
            ...styles.sendBtn,
            opacity: userTask.trim() && !isRunning ? 1 : 0.4,
          }}
        >
          ▶
        </button>
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  "帮我写一个贪吃蛇游戏",
  "分析这段代码的性能问题",
  "设计一个用户注册系统",
  "写一篇技术博客",
];

const styles: Record<string, React.CSSProperties> = {
  empty: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-secondary)" },
  container: { display: "flex", flexDirection: "column", height: "100%" },
  agentBar: { display: "flex", alignItems: "center", gap: 4, padding: "12px 16px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" as const },
  agentChip: { display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", background: "var(--bg-card)", borderRadius: 20, fontSize: 12 },
  content: { flex: 1, overflow: "auto", padding: 16 },
  running: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%" },
  spinner: { width: 40, height: 40, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 1s linear infinite" },
  runningAgent: { display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "var(--bg-card)", borderRadius: "var(--radius)", marginBottom: 6, fontSize: 13 },
  runningDot: { fontSize: 14 },
  errorBox: { padding: 20, background: "var(--bg-card)", borderRadius: "var(--radius)", border: "1px solid var(--error)", maxWidth: 600, margin: "0 auto" },
  dismissBtn: { marginTop: 12, padding: "6px 16px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", borderRadius: "var(--radius)", cursor: "pointer" },
  resultArea: { display: "flex", flexDirection: "column", height: "100%" },
  tabs: { display: "flex", gap: 4, marginBottom: 16 },
  tabBtn: { padding: "6px 16px", border: "1px solid var(--border)", background: "transparent", color: "var(--text-secondary)", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 13 },
  tabActive: { background: "var(--accent)", borderColor: "var(--accent)", color: "white" },
  resultBox: { flex: 1, background: "var(--bg-card)", borderRadius: "var(--radius)", padding: 16, overflow: "auto" },
  pre: { whiteSpace: "pre-wrap" as const, wordBreak: "break-word" as const, fontFamily: "inherit", margin: 0, lineHeight: 1.6 },
  processList: { display: "flex", flexDirection: "column", gap: 12 },
  processCard: { background: "var(--bg-card)", borderRadius: "var(--radius)", padding: 12 },
  newTaskBtn: { marginTop: 12, padding: "8px 20px", border: "1px solid var(--border)", background: "transparent", color: "var(--text-primary)", borderRadius: "var(--radius)", cursor: "pointer", alignSelf: "flex-start" },
  hint: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center" as const },
  suggestionBtn: { padding: "6px 14px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, color: "var(--text-secondary)", fontSize: 12, cursor: "pointer" },
  inputArea: { display: "flex", gap: 8, padding: 16, borderTop: "1px solid var(--border)", background: "var(--bg-secondary)" },
  textarea: { flex: 1, background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: "var(--radius)", color: "var(--text-primary)", padding: 10, fontSize: 14, resize: "none", outline: "none" },
  sendBtn: { width: 44, border: "none", background: "var(--accent)", color: "white", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 18, transition: "background 0.15s" },
};
