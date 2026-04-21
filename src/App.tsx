import { useState } from "react";
import Sidebar from "./components/Sidebar";
import CollaborationPanel from "./components/CollaborationPanel";
import AgentManager from "./components/AgentManager";
import Settings from "./components/Settings";
import { Agent } from "./types";

type Tab = "collaborate" | "agents" | "settings";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("collaborate");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);

  const saveAgent = (agent: Agent) => {
    setAgents((prev) => {
      const exists = prev.find((a) => a.id === agent.id);
      if (exists) return prev.map((a) => (a.id === agent.id ? agent : a));
      return [...prev, agent];
    });
    setEditingAgent(null);
  };

  const deleteAgent = (id: string) => {
    setAgents((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw" }}>
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} agents={agents} />
      <main style={{ flex: 1, overflow: "hidden" }}>
        {activeTab === "collaborate" && (
          <CollaborationPanel agents={agents} />
        )}
        {activeTab === "agents" && (
          <AgentManager
            agents={agents}
            editingAgent={editingAgent}
            onEdit={setEditingAgent}
            onSave={saveAgent}
            onDelete={deleteAgent}
            onAdd={() => setEditingAgent({ id: crypto.randomUUID(), name: "", roleDescription: "", iconName: "🤖", provider: "anthropic", model: "claude-sonnet-4-6", apiKey: "", baseUrl: "https://api.anthropic.com", maxTokens: 4096, temperature: 0.7 })}
          />
        )}
        {activeTab === "settings" && <Settings />}
      </main>
    </div>
  );
}
