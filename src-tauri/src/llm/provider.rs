use reqwest::Client;
use serde_json::Value;

pub struct LlmProvider {
    client: Client,
}

#[derive(Debug, Clone)]
pub struct Message {
    pub role: String,
    pub content: String,
}

impl LlmProvider {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
        }
    }

    pub async fn send(
        &self,
        provider: &str,
        model: &str,
        api_key: &str,
        base_url: &str,
        messages: &[Message],
        max_tokens: u32,
        temperature: f32,
    ) -> Result<String, String> {
        match provider {
            "anthropic" => self.send_anthropic(api_key, base_url, model, messages, max_tokens, temperature).await,
            "google" => self.send_gemini(api_key, base_url, model, messages, max_tokens, temperature).await,
            "ollama" => self.send_ollama(base_url, model, messages, max_tokens, temperature).await,
            _ => {
                // deepseek, zhipu, moonshot, qwen, baichuan, siliconflow, openai
                // 全部兼容 OpenAI Chat Completions API
                self.send_openai_compatible(api_key, base_url, model, messages, max_tokens, temperature).await
            }
        }
    }

    async fn send_openai_compatible(
        &self,
        api_key: &str,
        base_url: &str,
        model: &str,
        messages: &[Message],
        max_tokens: u32,
        temperature: f32,
    ) -> Result<String, String> {
        let msg_values: Vec<Value> = messages
            .iter()
            .map(|m| serde_json::json!({"role": m.role, "content": m.content}))
            .collect();

        let body = serde_json::json!({
            "model": model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": msg_values,
        });

        let url = format!(
            "{}/chat/completions",
            base_url.trim_end_matches('/')
        );

        let resp = self.client
            .post(&url)
            .header("Authorization", format!("Bearer {}", api_key))
            .header("content-type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("API 错误 ({}): {}", status, text));
        }

        let json: Value = resp.json().await.map_err(|e| e.to_string())?;
        let content = json["choices"][0]["message"]["content"]
            .as_str()
            .unwrap_or("")
            .to_string();

        Ok(content)
    }

    async fn send_anthropic(
        &self,
        api_key: &str,
        base_url: &str,
        model: &str,
        messages: &[Message],
        max_tokens: u32,
        temperature: f32,
    ) -> Result<String, String> {
        let system = messages
            .iter()
            .find(|m| m.role == "system")
            .map(|m| m.content.clone())
            .unwrap_or_default();
        let chat: Vec<Value> = messages
            .iter()
            .filter(|m| m.role != "system")
            .map(|m| serde_json::json!({"role": m.role, "content": m.content}))
            .collect();

        let body = serde_json::json!({
            "model": model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "system": system,
            "messages": chat,
        });

        let resp = self.client
            .post(format!("{}/v1/messages", base_url.trim_end_matches('/')))
            .header("x-api-key", api_key)
            .header("anthropic-version", "2023-06-01")
            .header("content-type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("Anthropic API 错误 ({}): {}", status, text));
        }

        let json: Value = resp.json().await.map_err(|e| e.to_string())?;
        let content = json["content"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .filter_map(|c| c["text"].as_str())
                    .collect::<Vec<_>>()
                    .join("")
            })
            .unwrap_or_default();

        Ok(content)
    }

    async fn send_gemini(
        &self,
        api_key: &str,
        base_url: &str,
        model: &str,
        messages: &[Message],
        max_tokens: u32,
        temperature: f32,
    ) -> Result<String, String> {
        let mut body = serde_json::json!({
            "contents": messages.iter().filter(|m| m.role != "system").map(|m| {
                let role = if m.role == "assistant" { "model" } else { "user" };
                serde_json::json!({"role": role, "parts": [{"text": m.content}]})
            }).collect::<Vec<_>>(),
            "generationConfig": {"maxOutputTokens": max_tokens, "temperature": temperature},
        });

        if let Some(sys) = messages.iter().find(|m| m.role == "system") {
            body["systemInstruction"] = serde_json::json!({"parts": [{"text": sys.content}]});
        }

        let resp = self.client
            .post(format!(
                "{}/v1beta/models/{}:generateContent?key={}",
                base_url.trim_end_matches('/'),
                model,
                api_key
            ))
            .header("content-type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("Gemini API 错误 ({}): {}", status, text));
        }

        let json: Value = resp.json().await.map_err(|e| e.to_string())?;
        let content = json["candidates"][0]["content"]["parts"]
            .as_array()
            .map(|parts| {
                parts
                    .iter()
                    .filter_map(|p| p["text"].as_str())
                    .collect::<Vec<_>>()
                    .join("")
            })
            .unwrap_or_default();

        Ok(content)
    }

    async fn send_ollama(
        &self,
        base_url: &str,
        model: &str,
        messages: &[Message],
        max_tokens: u32,
        temperature: f32,
    ) -> Result<String, String> {
        let msg_values: Vec<Value> = messages
            .iter()
            .map(|m| serde_json::json!({"role": m.role, "content": m.content}))
            .collect();

        let body = serde_json::json!({
            "model": model,
            "stream": false,
            "options": {"num_predict": max_tokens, "temperature": temperature},
            "messages": msg_values,
        });

        let resp = self.client
            .post(format!("{}/api/chat", base_url.trim_end_matches('/')))
            .header("content-type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("Ollama 错误 ({}): {}", status, text));
        }

        let json: Value = resp.json().await.map_err(|e| e.to_string())?;
        let content = json["message"]["content"]
            .as_str()
            .or_else(|| json["response"].as_str())
            .unwrap_or("")
            .to_string();

        Ok(content)
    }
}
