import { Agent } from "../types";

interface Props {
  activeTab: string;
  onTabChange: (tab: "collaborate" | "agents" | "settings") => void;
  agents: Agent[];
}

const TABS = [
  { key: "collaborate" as const, label: "协作面板", icon: "👥" },
  { key: "agents" as const, label: "角色管理", icon: "🤖" },
  { key: "settings" as const, label: "设置", icon: "⚙️" },
];

export default function Sidebar({ activeTab, onTabChange, agents }: Props) {
  return (
    <aside style={styles.sidebar}>
      <div style={styles.logo}>
        <span style={{ fontSize: 20 }}>🛠️</span>
        <strong>Agent Workshop</strong>
      </div>

      <nav style={styles.nav}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            style={{
              ...styles.tab,
              background: activeTab === tab.key ? "var(--accent)" : "transparent",
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      {agents.length > 0 && (
        <div style={styles.agentList}>
          <div style={styles.sectionTitle}>角色</div>
          {agents.map((agent) => (
            <div key={agent.id} style={styles.agentItem}>
              <span>{agent.iconName}</span>
              <span style={styles.agentName}>{agent.name}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: 220,
    background: "var(--bg-secondary)",
    borderRight: "1px solid var(--border)",
    display: "flex",
    flexDirection: "column",
    padding: "12px 8px",
    flexShrink: 0,
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    marginBottom: 16,
  },
  nav: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  tab: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    border: "none",
    borderRadius: "var(--radius)",
    color: "var(--text-primary)",
    cursor: "pointer",
    fontSize: 13,
    textAlign: "left" as const,
    transition: "background 0.15s",
  },
  agentList: {
    marginTop: 16,
    borderTop: "1px solid var(--border)",
    paddingTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    color: "var(--text-muted)",
    padding: "0 12px",
    marginBottom: 4,
    textTransform: "uppercase" as const,
    letterSpacing: 1,
  },
  agentItem: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 12px",
    borderRadius: "var(--radius)",
    fontSize: 13,
  },
  agentName: {
    color: "var(--text-secondary)",
  },
};
