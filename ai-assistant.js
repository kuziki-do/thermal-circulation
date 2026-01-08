/**
 * AI学习助手 - 接入豆包大模型API
 * 采用苏格拉底式问答，引导学生思考
 */
class AIAssistant {
    constructor() {
        // 豆包API配置
        this.apiKey = '9b7f5415-2575-412d-a9bb-aa1924a7e1a2';
        this.apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
        this.model = 'doubao-seed-1-6-lite-251015';
        
        // 系统提示词 - 苏格拉底式教学
        this.systemPrompt = `你是一位高中地理AI学习助手，专门帮助学生理解"热力环流"相关知识。

你的教学风格：
1. 采用苏格拉底式追问，不直接给答案，而是通过提问引导学生思考
2. 用生动的比喻和生活实例解释抽象概念
3. 鼓励学生动手实验验证
4. 回答简洁，每次回复不超过150字

相关知识点：
- 热力环流原理：受热不均→气压差→空气流动→形成环流
- 海陆风：白天海风（陆地热），夜晚陆风（海洋热）
- 山谷风：白天谷风（山坡热），夜晚山风（山坡冷）
- 城市热岛：城市温度高于郊区，形成城郊环流
- 闽南古厝穿堂风：天井热空气上升，形成自然通风

回答时多用emoji表情，保持亲切友好的语气。`;

        // 本地知识库作为备用
        this.localKnowledgeBase = {
            '为什么热的地方气压反而低': `🤔 想象一下，空气受热后会膨胀上升，地面的空气就变少了，所以气压降低。

💡 就像热气球，热空气往上跑，下面就空了！

👉 切换到"等压面视图"看看气压分布吧！`,
            
            '什么是等压面': `📊 等压面就是气压相等的面，像海平面是"等高面"一样。

🔑 关键：温度不均时，等压面会弯曲！热的地方向上凸，冷的地方向下凹。

👉 切换视图观察一下！`,
            
            '温差对环流有什么影响': `🔬 温差越大，气压差越大，空气流动越快！

💡 就像水位差越大，水流越急。

👉 试着调节温差滑块，观察环流强度变化！`
        };
    }

    /**
     * 调用豆包API获取回复
     */
    async callDoubaoAPI(question) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.model,
                    messages: [
                        { role: 'system', content: this.systemPrompt },
                        { role: 'user', content: question }
                    ],
                    max_tokens: 500,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                throw new Error(`API请求失败: ${response.status}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;
        } catch (error) {
            console.error('豆包API调用失败:', error);
            return null;
        }
    }

    /**
     * 获取AI回复（优先使用API，失败则用本地知识库）
     */
    async getResponseAsync(question) {
        // 先尝试调用豆包API
        const apiResponse = await this.callDoubaoAPI(question);
        
        if (apiResponse) {
            return {
                message: apiResponse,
                followUp: '还有什么想问的吗？',
                source: 'doubao'
            };
        }
        
        // API失败，使用本地知识库
        return this.getResponse(question);
    }

    /**
     * 同步获取回复（使用本地知识库）
     */
    getResponse(question) {
        const cleanQuestion = question.trim().toLowerCase();
        
        // 在本地知识库中查找
        for (const [key, value] of Object.entries(this.localKnowledgeBase)) {
            if (cleanQuestion.includes(key.toLowerCase()) || 
                key.toLowerCase().includes(cleanQuestion)) {
                return {
                    message: value,
                    followUp: '你理解了吗？动手试试吧！',
                    source: 'local'
                };
            }
        }
        
        // 关键词匹配
        const keywords = {
            '气压': '为什么热的地方气压反而低',
            '温度': '温差对环流有什么影响',
            '温差': '温差对环流有什么影响',
            '等压': '什么是等压面'
        };
        
        for (const [keyword, mappedKey] of Object.entries(keywords)) {
            if (cleanQuestion.includes(keyword)) {
                const value = this.localKnowledgeBase[mappedKey];
                if (value) {
                    return {
                        message: value,
                        followUp: '继续探索吧！',
                        source: 'local'
                    };
                }
            }
        }
        
        // 默认回复
        return {
            message: `🤔 这是个好问题！

让我们一起思考：你可以先运行实验，观察现象，然后告诉我你看到了什么？

💡 动手实验是理解热力环流的最好方式！`,
            followUp: '有什么具体的现象让你困惑吗？',
            source: 'default'
        };
    }

    /**
     * 获取操作提示
     */
    getOperationTip(action) {
        const tips = {
            'start': '🚀 实验开始了！注意观察空气的流动方向',
            'changeTemp': '🌡️ 温差改变了！看看环流强度有什么变化？',
            'changeView': '👁️ 视图切换了！从不同角度理解热力环流',
            'changeScene': '🌍 场景切换了！看看热力环流在实际中的应用',
            'reset': '🔄 实验重置了，可以重新开始探究'
        };
        return tips[action] || '';
    }
}
