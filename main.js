async function translate(text, from, to, options) {
    const { config, utils } = options;
    const { tauriFetch: fetch } = utils;
    
    let { apiKey, model = "qwen-plus" } = config;
    
    // ✅ 1. 确保 URL 正确（无多余空格！）
    const requestPath = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";
    
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
    };
    
    // ✅ 2. 严格验证 messages 结构（关键！）
    const messages = [
        {
            "role": "system",
            "content": `你是一个专业翻译引擎，请将以下文本从 ${from === 'auto' ? '自动检测语言' : from} 翻译为 ${to}。
                        翻译要求：
                        1. 保持原文含义准确
                        2. 使用自然流畅的表达
                        3. 符合目标语言习惯
                        4. 不要添加任何解释或额外内容
                        5. 只返回翻译结果`
        },
        {
            "role": "user",
            "content": text
        }
    ];
    
    // ✅ 3. 确保 messages 有效（防止空数组）
    if (messages.length === 0) {
        throw new Error("Messages array cannot be empty");
    }
    
    // ✅ 4. 构建标准 OpenAI 兼容请求体
    const body = {
        model: model,
        messages: messages,  // 必须是复数！
        temperature: 0.1,
        top_p: 0.99,
        max_tokens: 2000,
        enable_search: false
    };
    
    try {
        // ✅ 5. 关键修复：使用纯 fetch 避免 Tauri 包装问题
        const response = await window.fetch(requestPath, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(body)  // ✅ 直接序列化为 JSON
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(
                `Qwen API 错误 ${response.status}: ${JSON.stringify(errorData)}`
            );
        }
        
        const result = await response.json();
        
        // ✅ 6. 严格验证响应结构
        if (result.choices && result.choices.length > 0 && 
            result.choices[0].message && 
            result.choices[0].message.content) {
            
            return result.choices[0].message.content.trim();
        } else {
            throw new Error("Invalid response format from Qwen API");
        }
    } catch (error) {
        console.error('翻译请求出错:', error);
        throw error.message || error.toString();
    }
}