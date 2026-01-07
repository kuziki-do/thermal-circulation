/**
 * 学情追踪与分析系统
 */
class LearningTracker {
    constructor() {
        this.startTime = Date.now();
        this.data = {
            // 操作记录
            tempAdjustCount: 0,
            viewSwitchCount: 0,
            scenesVisited: new Set(['basic']),
            sceneTime: { basic: 0, seabreeze: 0, mountain: 0, city: 0, gutuo: 0 },
            currentScene: 'basic',
            lastSceneSwitch: Date.now(),
            
            // 答题记录
            questions: {
                basic: { answered: [], correct: 0, total: 0 },
                seabreeze: { answered: [], correct: 0, total: 0 },
                mountain: { answered: [], correct: 0, total: 0 },
                city: { answered: [], correct: 0, total: 0 },
                gutuo: { answered: [], correct: 0, total: 0 }
            },
            
            // AI互动
            aiInteractions: 0
        };
        
        // 题库
        this.questionBank = this.initQuestionBank();
    }
    
    initQuestionBank() {
        return {
            basic: [
                {
                    id: 'basic_1',
                    question: '在热力环流中，受热区域近地面的气压变化是？',
                    options: ['A. 气压升高', 'B. 气压降低', 'C. 气压不变', 'D. 先升后降'],
                    answer: 'B',
                    explanation: '受热区域空气膨胀上升，近地面空气减少，所以气压降低，形成低压区。',
                    knowledge: '热力环流原理'
                },
                {
                    id: 'basic_2',
                    question: '热力环流中，高空的气流方向是？',
                    options: ['A. 从冷区流向热区', 'B. 从热区流向冷区', 'C. 垂直向上', 'D. 没有水平流动'],
                    answer: 'B',
                    explanation: '热区空气上升后在高空堆积，气压升高，所以高空气流从热区（高压）流向冷区（低压）。',
                    knowledge: '气压变化规律'
                },
                {
                    id: 'basic_3',
                    question: '温差越大，热力环流的强度会？',
                    options: ['A. 越强', 'B. 越弱', 'C. 不变', 'D. 先强后弱'],
                    answer: 'A',
                    explanation: '温差越大，气压差越大，空气流动的动力越强，环流强度越大。',
                    knowledge: '热力环流原理'
                }
            ],
            seabreeze: [
                {
                    id: 'sea_1',
                    question: '白天，海陆风的风向是？',
                    options: ['A. 从陆地吹向海洋', 'B. 从海洋吹向陆地', 'C. 沿海岸线平行', 'D. 垂直向上'],
                    answer: 'B',
                    explanation: '白天陆地升温快，形成低压；海洋升温慢，形成高压。风从高压（海洋）吹向低压（陆地），形成海风。',
                    knowledge: '海陆风原理'
                },
                {
                    id: 'sea_2',
                    question: '夜晚陆地降温快的原因是？',
                    options: ['A. 陆地比热容小', 'B. 陆地比热容大', 'C. 海洋反射阳光', 'D. 陆地面积小'],
                    answer: 'A',
                    explanation: '陆地比热容小，吸收和释放热量快，所以白天升温快，夜晚降温也快。',
                    knowledge: '海陆热力差异'
                },
                {
                    id: 'sea_3',
                    question: '海陆风对沿海地区气候的影响是？',
                    options: ['A. 加大昼夜温差', 'B. 减小昼夜温差', 'C. 增加降水', 'D. 减少降水'],
                    answer: 'B',
                    explanation: '海陆风使沿海地区白天有凉爽的海风，夜晚有温暖的陆风，起到调节温度的作用，减小昼夜温差。',
                    knowledge: '海陆风应用'
                }
            ],
            mountain: [
                {
                    id: 'mtn_1',
                    question: '白天山谷风中，风从哪里吹向哪里？',
                    options: ['A. 从山顶吹向谷底', 'B. 从谷底吹向山坡', 'C. 沿山脊水平吹', 'D. 从南坡吹向北坡'],
                    answer: 'B',
                    explanation: '白天山坡接受太阳辐射多，升温快，空气沿山坡上升，谷底空气补充，形成谷风（从谷底吹向山坡）。',
                    knowledge: '山谷风原理'
                },
                {
                    id: 'mtn_2',
                    question: '夜晚山风形成的原因是？',
                    options: ['A. 山坡升温快', 'B. 山坡降温快', 'C. 谷底升温快', 'D. 谷底降温快'],
                    answer: 'B',
                    explanation: '夜晚山坡散热快，降温快，冷空气沿山坡下沉流向谷底，形成山风。',
                    knowledge: '山谷风原理'
                },
                {
                    id: 'mtn_3',
                    question: '山谷风对山区农业的影响是？',
                    options: ['A. 加剧霜冻', 'B. 有利于果树开花', 'C. 夜间冷空气聚集谷底易形成霜冻', 'D. 减少病虫害'],
                    answer: 'C',
                    explanation: '夜晚山风使冷空气沿山坡下沉聚集在谷底，容易形成霜冻，对谷底农作物不利。',
                    knowledge: '山谷风应用'
                }
            ],
            city: [
                {
                    id: 'city_1',
                    question: '城市热岛效应中，城市中心的气流方向是？',
                    options: ['A. 下沉', 'B. 上升', 'C. 水平向外', 'D. 没有明显气流'],
                    answer: 'B',
                    explanation: '城市中心温度高，空气受热膨胀上升，形成上升气流。',
                    knowledge: '城市热岛原理'
                },
                {
                    id: 'city_2',
                    question: '城市热岛效应形成的主要原因不包括？',
                    options: ['A. 建筑物密集', 'B. 人工热源多', 'C. 绿地面积大', 'D. 地面硬化'],
                    answer: 'C',
                    explanation: '绿地可以通过蒸腾作用降温，减弱热岛效应。建筑密集、人工热源、地面硬化都会加剧热岛效应。',
                    knowledge: '城市热岛成因'
                },
                {
                    id: 'city_3',
                    question: '根据城市热岛环流，工业区应布局在？',
                    options: ['A. 城市中心', 'B. 城市热岛环流之外', 'C. 城市下风向', 'D. 任意位置'],
                    answer: 'B',
                    explanation: '工业区应布局在城市热岛环流范围之外，避免污染物随环流进入城区。',
                    knowledge: '城市热岛应用'
                }
            ],
            gutuo: [
                {
                    id: 'gutuo_1',
                    question: '闽南古厝穿堂风形成的原理是？',
                    options: ['A. 电风扇', 'B. 室内外温差形成的热力环流', 'C. 海风', 'D. 地形风'],
                    answer: 'B',
                    explanation: '古厝利用天井和对流门窗设计，室内外形成温差，产生自然的空气对流，形成穿堂风。',
                    knowledge: '穿堂风原理'
                },
                {
                    id: 'gutuo_2',
                    question: '古厝天井的主要作用是？',
                    options: ['A. 仅用于采光', 'B. 仅用于排水', 'C. 促进空气对流和采光', 'D. 装饰美观'],
                    answer: 'C',
                    explanation: '天井不仅采光，更重要的是促进空气对流。阳光照射天井使空气上升，带动室内空气流动。',
                    knowledge: '传统建筑智慧'
                },
                {
                    id: 'gutuo_3',
                    question: '穿堂风体现了哪种地理原理的应用？',
                    options: ['A. 水循环', 'B. 热力环流', 'C. 大气环流', 'D. 洋流'],
                    answer: 'B',
                    explanation: '穿堂风本质上是小尺度的热力环流，利用温差产生的气压差驱动空气流动。',
                    knowledge: '热力环流应用'
                }
            ]
        };
    }

    
    // 记录温度调节
    recordTempAdjust() {
        this.data.tempAdjustCount++;
    }
    
    // 记录视图切换
    recordViewSwitch() {
        this.data.viewSwitchCount++;
    }
    
    // 记录场景切换
    recordSceneSwitch(newScene) {
        // 记录上一个场景的停留时间
        const now = Date.now();
        const duration = (now - this.data.lastSceneSwitch) / 1000; // 秒
        this.data.sceneTime[this.data.currentScene] += duration;
        
        // 更新当前场景
        this.data.currentScene = newScene;
        this.data.lastSceneSwitch = now;
        this.data.scenesVisited.add(newScene);
    }
    
    // 记录AI互动
    recordAIInteraction() {
        this.data.aiInteractions++;
    }
    
    // 记录答题结果
    recordAnswer(scene, questionId, isCorrect) {
        if (!this.data.questions[scene]) return;
        
        this.data.questions[scene].answered.push(questionId);
        this.data.questions[scene].total++;
        if (isCorrect) {
            this.data.questions[scene].correct++;
        }
    }
    
    // 获取场景的未答题目
    getUnansweredQuestions(scene) {
        const questions = this.questionBank[scene] || [];
        const answered = this.data.questions[scene]?.answered || [];
        return questions.filter(q => !answered.includes(q.id));
    }
    
    // 获取下一道题
    getNextQuestion(scene) {
        const unanswered = this.getUnansweredQuestions(scene);
        return unanswered.length > 0 ? unanswered[0] : null;
    }
    
    // 生成学情报告
    generateReport() {
        // 更新当前场景时间
        const now = Date.now();
        const duration = (now - this.data.lastSceneSwitch) / 1000;
        this.data.sceneTime[this.data.currentScene] += duration;
        this.data.lastSceneSwitch = now;
        
        const totalTime = (now - this.startTime) / 1000 / 60; // 分钟
        
        // 计算各知识点掌握度
        const skills = this.calculateSkills();
        
        // 生成学习轨迹
        const trajectory = this.generateTrajectory();
        
        // 生成个性化建议
        const suggestions = this.generateSuggestions(skills);
        
        return {
            totalTime: totalTime.toFixed(1),
            scenesVisited: this.data.scenesVisited.size,
            totalScenes: 5,
            tempAdjustCount: this.data.tempAdjustCount,
            viewSwitchCount: this.data.viewSwitchCount,
            aiInteractions: this.data.aiInteractions,
            skills,
            trajectory,
            suggestions
        };
    }
    
    calculateSkills() {
        const skills = [];
        
        // 1. 热力环流原理 - 基于basic场景答题和操作
        const basicCorrect = this.data.questions.basic.correct;
        const basicTotal = this.data.questions.basic.total;
        const basicScore = basicTotal > 0 ? (basicCorrect / basicTotal) * 70 : 0;
        const operationBonus = Math.min(30, this.data.tempAdjustCount * 5 + this.data.viewSwitchCount * 5);
        skills.push({
            name: '热力环流原理',
            score: Math.min(100, Math.round(basicScore + operationBonus)),
            details: `答题${basicCorrect}/${basicTotal}，操作${this.data.tempAdjustCount}次调温`
        });
        
        // 2. 海陆风原理
        const seaCorrect = this.data.questions.seabreeze.correct;
        const seaTotal = this.data.questions.seabreeze.total;
        const seaScore = seaTotal > 0 ? (seaCorrect / seaTotal) * 80 : 0;
        const seaTimeBonus = Math.min(20, this.data.sceneTime.seabreeze / 30 * 20);
        skills.push({
            name: '海陆风原理',
            score: Math.min(100, Math.round(seaScore + seaTimeBonus)),
            details: `答题${seaCorrect}/${seaTotal}，探索${Math.round(this.data.sceneTime.seabreeze)}秒`
        });
        
        // 3. 山谷风原理
        const mtnCorrect = this.data.questions.mountain.correct;
        const mtnTotal = this.data.questions.mountain.total;
        const mtnScore = mtnTotal > 0 ? (mtnCorrect / mtnTotal) * 80 : 0;
        const mtnTimeBonus = Math.min(20, this.data.sceneTime.mountain / 30 * 20);
        skills.push({
            name: '山谷风原理',
            score: Math.min(100, Math.round(mtnScore + mtnTimeBonus)),
            details: `答题${mtnCorrect}/${mtnTotal}，探索${Math.round(this.data.sceneTime.mountain)}秒`
        });
        
        // 4. 城市热岛效应
        const cityCorrect = this.data.questions.city.correct;
        const cityTotal = this.data.questions.city.total;
        const cityScore = cityTotal > 0 ? (cityCorrect / cityTotal) * 80 : 0;
        const cityTimeBonus = Math.min(20, this.data.sceneTime.city / 30 * 20);
        skills.push({
            name: '城市热岛效应',
            score: Math.min(100, Math.round(cityScore + cityTimeBonus)),
            details: `答题${cityCorrect}/${cityTotal}，探索${Math.round(this.data.sceneTime.city)}秒`
        });
        
        // 5. 知识迁移应用
        const gutuoCorrect = this.data.questions.gutuo.correct;
        const gutuoTotal = this.data.questions.gutuo.total;
        const gutuoScore = gutuoTotal > 0 ? (gutuoCorrect / gutuoTotal) * 60 : 0;
        const migrationBonus = Math.min(40, this.data.scenesVisited.size * 8);
        skills.push({
            name: '知识迁移应用',
            score: Math.min(100, Math.round(gutuoScore + migrationBonus)),
            details: `探索${this.data.scenesVisited.size}/5个场景`
        });
        
        return skills;
    }
    
    generateTrajectory() {
        const steps = [];
        
        // 基础实验
        const basicTime = Math.round(this.data.sceneTime.basic / 60);
        steps.push({
            name: '基础实验',
            icon: '🔬',
            time: basicTime > 0 ? `${basicTime}min` : '未开始',
            completed: this.data.sceneTime.basic > 30
        });
        
        // 参数探究
        steps.push({
            name: '参数探究',
            icon: '🌡️',
            time: this.data.tempAdjustCount > 0 ? `调节${this.data.tempAdjustCount}次` : '未开始',
            completed: this.data.tempAdjustCount >= 3
        });
        
        // 场景迁移
        steps.push({
            name: '场景迁移',
            icon: '🌍',
            time: `${this.data.scenesVisited.size}/5场景`,
            completed: this.data.scenesVisited.size >= 3
        });
        
        // 知识检测
        let totalAnswered = 0;
        let totalCorrect = 0;
        Object.values(this.data.questions).forEach(q => {
            totalAnswered += q.total;
            totalCorrect += q.correct;
        });
        steps.push({
            name: '知识检测',
            icon: '📝',
            time: totalAnswered > 0 ? `${totalCorrect}/${totalAnswered}题` : '未开始',
            completed: totalAnswered >= 5
        });
        
        return steps;
    }
    
    generateSuggestions(skills) {
        const suggestions = [];
        
        // 找出薄弱项
        const weakSkills = skills.filter(s => s.score < 60);
        const strongSkills = skills.filter(s => s.score >= 80);
        
        if (strongSkills.length > 0) {
            suggestions.push(`👍 你在「${strongSkills[0].name}」方面掌握得很好！`);
        }
        
        if (weakSkills.length > 0) {
            const weak = weakSkills[0];
            suggestions.push(`📚 建议加强「${weak.name}」的学习：`);
            
            if (weak.name === '热力环流原理') {
                suggestions.push('• 多调节温差参数，观察环流强度变化');
                suggestions.push('• 切换等压面视图，理解气压分布');
            } else if (weak.name === '海陆风原理') {
                suggestions.push('• 切换到海陆风场景，观察白天和夜晚的风向变化');
                suggestions.push('• 思考：为什么陆地比热容小？');
            } else if (weak.name === '山谷风原理') {
                suggestions.push('• 切换到山谷风场景，对比白天谷风和夜晚山风');
                suggestions.push('• 思考：山谷风对农业有什么影响？');
            } else if (weak.name === '城市热岛效应') {
                suggestions.push('• 切换到城市热岛场景，观察城郊环流');
                suggestions.push('• 思考：如何减缓城市热岛效应？');
            } else if (weak.name === '知识迁移应用') {
                suggestions.push('• 尝试探索更多场景，理解热力环流的实际应用');
                suggestions.push('• 思考：这些场景有什么共同点？');
            }
        }
        
        // 未探索场景建议
        const allScenes = ['basic', 'seabreeze', 'mountain', 'city', 'gutuo'];
        const unvisited = allScenes.filter(s => !this.data.scenesVisited.has(s));
        if (unvisited.length > 0) {
            const sceneNames = {
                basic: '基础热力环流',
                seabreeze: '海陆风',
                mountain: '山谷风',
                city: '城市热岛',
                gutuo: '闽南古厝穿堂风'
            };
            suggestions.push(`🔍 还有${unvisited.length}个场景未探索：${unvisited.map(s => sceneNames[s]).join('、')}`);
        }
        
        return suggestions;
    }
}

// 全局实例
const learningTracker = new LearningTracker();
