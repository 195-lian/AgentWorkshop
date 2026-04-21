use crate::llm::provider::{LlmProvider, Message};
use crate::{AgentConfig, CollaborationResult, SubTaskResult};
use uuid::Uuid;

pub async fn run(
    task: &str,
    agents: &[AgentConfig],
    orchestrator_provider: &str,
    orchestrator_model: &str,
    orchestrator_api_key: &str,
    orchestrator_base_url: &str,
) -> Result<CollaborationResult, String> {
    let llm = LlmProvider::new();

    if agents.is_empty() {
        return Err("没有可用的角色".to_string());
    }

    // Phase 1: Plan
    let agent_descriptions: String = agents.iter().enumerate().map(|(i, a)| {
        format!("{}. {}: {}", i + 1, a.name, a.role_description)
    }).collect::<Vec<_>>().join("\n");

    let plan_prompt = format!(
        "你是一个任务协调者。用户提出了以下任务：\n\n\"{}\"\n\n你可以使用以下团队成员：\n{}\n\n\
        请分析这个任务，为每个成员分配具体的子任务。明确每个成员需要做什么，成员之间如何传递信息，以及最终期望的输出格式。",
        task, agent_descriptions
    );

    let plan_messages = vec![
        Message { role: "system".into(), content: "你是一个高效的任务协调者，擅长分解复杂任务并合理分配给团队成员。".into() },
        Message { role: "user".into(), content: plan_prompt },
    ];

    let plan = llm.send(
        orchestrator_provider,
        orchestrator_model,
        orchestrator_api_key,
        orchestrator_base_url,
        &plan_messages,
        4096,
        0.7,
    ).await?;

    // Phase 2: Execute agents sequentially
    let mut subtasks = Vec::new();
    let mut context_history = String::new();

    for (index, agent) in agents.iter().enumerate() {
        let step = index + 1;
        let agent_prompt = format!(
            "## 原始任务\n{}\n\n## 协调者的计划\n{}\n\n## 你的任务\n作为 \"{}\"，请根据以上计划完成你负责的部分。你是第 {} 步执行者。请直接输出你的工作成果。",
            task, plan, agent.name, step
        );

        let mut messages = vec![
            Message { role: "system".into(), content: agent.role_description.clone() },
        ];

        if !context_history.is_empty() {
            messages.push(Message {
                role: "user".into(),
                content: format!("以下是其他成员的输出，供你参考：\n\n{}", context_history),
            });
        }

        messages.push(Message { role: "user".into(), content: agent_prompt.clone() });

        let output = llm.send(
            &agent.provider,
            &agent.model,
            &agent.api_key,
            &agent.base_url,
            &messages,
            agent.max_tokens,
            agent.temperature,
        ).await.unwrap_or_else(|e| format!("执行失败: {}", e));

        context_history.push_str(&format!("## {} 的输出\n{}\n\n---\n\n", agent.name, output));

        subtasks.push(SubTaskResult {
            id: Uuid::new_v4().to_string(),
            agent_name: agent.name.clone(),
            description: format!("第 {} 步", step),
            status: "completed".into(),
            input: agent_prompt.clone(),
            output,
        });
    }

    // Phase 3: Synthesize
    let synth_prompt = format!(
        "用户提出了以下任务：\n\"{}\"\n\n以下是各团队成员的工作成果：\n{}\n\n请整合以上所有成果，给出最终完整的输出。整合所有成员的贡献，确保结果完整一致。",
        task, context_history
    );

    let synth_messages = vec![
        Message { role: "system".into(), content: "你是一个结果整合者，擅长将多个团队成员的工作成果整合为高质量的最终交付物。".into() },
        Message { role: "user".into(), content: synth_prompt },
    ];

    let final_result = llm.send(
        orchestrator_provider,
        orchestrator_model,
        orchestrator_api_key,
        orchestrator_base_url,
        &synth_messages,
        8192,
        0.7,
    ).await?;

    Ok(CollaborationResult {
        status: "completed".into(),
        plan,
        subtasks,
        final_result,
    })
}
