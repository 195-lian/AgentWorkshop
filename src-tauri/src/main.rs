mod llm;
mod engine;

use engine::orchestrator;
use serde::{Deserialize, Serialize};
use tauri::State;
use tokio::sync::Mutex;

#[derive(Debug, Serialize, Deserialize, Clone)]
struct AgentConfig {
    name: String,
    role_description: String,
    provider: String,
    model: String,
    api_key: String,
    base_url: String,
    max_tokens: u32,
    temperature: f32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct CollaborationResult {
    status: String,
    plan: String,
    subtasks: Vec<SubTaskResult>,
    final_result: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct SubTaskResult {
    id: String,
    agent_name: String,
    description: String,
    status: String,
    input: String,
    output: String,
}

struct AppState {
    running: Mutex<bool>,
}

#[tauri::command]
async fn run_collaboration(
    task: String,
    agents: Vec<AgentConfig>,
    orchestrator_provider: String,
    orchestrator_model: String,
    orchestrator_api_key: String,
    orchestrator_base_url: String,
    state: State<'_, AppState>,
) -> Result<CollaborationResult, String> {
    let mut running = state.running.lock().await;
    if *running {
        return Err("已有任务在执行中".to_string());
    }
    *running = true;
    drop(running);

    let result = orchestrator::run(
        &task,
        &agents,
        &orchestrator_provider,
        &orchestrator_model,
        &orchestrator_api_key,
        &orchestrator_base_url,
    )
    .await;

    let mut running = state.running.lock().await;
    *running = false;

    result
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            running: Mutex::new(false),
        })
        .invoke_handler(tauri::generate_handler![run_collaboration])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn main() {
    run();
}
