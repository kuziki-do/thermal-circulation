/**
 * 主应用程序 - 整合仿真引擎和AI助手
 */

// 全局3D场景变量
let gutuo3D = null;
let seabreeze3D = null;
let basic3D = null;
let mountain3D = null;
let city3D = null;

document.addEventListener('DOMContentLoaded', () => {
    // 初始化仿真引擎
    const canvas = document.getElementById('simulationCanvas');
    const simulation = new ThermalCirculationSimulation(canvas);

    // 3D容器
    const threeDContainer = document.getElementById('threeDContainer');
    const simulationLabels = document.getElementById('simulationLabels');

    // 初始化AI助手
    const aiAssistant = new AIAssistant();

    // 实验日志
    const experimentLog = [];

    // 当前场景模式
    let currentSceneMode = '2d'; // '2d' or '3d'

    // DOM元素
    const elements = {
        tempA: document.getElementById('tempA'),
        tempB: document.getElementById('tempB'),
        tempAValue: document.getElementById('tempAValue'),
        tempBValue: document.getElementById('tempBValue'),
        tempDiff: document.getElementById('tempDiff'),
        startBtn: document.getElementById('startBtn'),
        resetBtn: document.getElementById('resetBtn'),
        sceneSelect: document.getElementById('sceneSelect'),
        viewBtns: document.querySelectorAll('.view-btn'),
        flowStrength: document.getElementById('flowStrength'),
        flowStrengthText: document.getElementById('flowStrengthText'),
        pressureA: document.getElementById('pressureA'),
        pressureB: document.getElementById('pressureB'),
        chatContainer: document.getElementById('chatContainer'),
        chatInput: document.getElementById('chatInput'),
        sendBtn: document.getElementById('sendBtn'),
        quickBtns: document.querySelectorAll('.quick-btn'),
        experimentLogEl: document.getElementById('experimentLog'),
        statusText: document.getElementById('statusText'),
        pressureOverlay: document.getElementById('pressureOverlay'),
        reportBtn: document.getElementById('reportBtn'),
        reportModal: document.getElementById('reportModal'),
        closeBtn: document.querySelector('.close-btn'),
        fullscreenBtn: document.getElementById('fullscreenBtn'),
        simulationArea: document.querySelector('.simulation-area')
    };

    // 全屏功能
    let isFullscreen = false;
    elements.fullscreenBtn.addEventListener('click', () => {
        isFullscreen = !isFullscreen;
        if (isFullscreen) {
            elements.simulationArea.classList.add('fullscreen');
            elements.fullscreenBtn.textContent = '✕';
            elements.fullscreenBtn.title = '退出全屏';
        } else {
            elements.simulationArea.classList.remove('fullscreen');
            elements.fullscreenBtn.textContent = '⛶';
            elements.fullscreenBtn.title = '全屏';
        }
        // 触发resize以调整画布大小
        window.dispatchEvent(new Event('resize'));
    });

    // ESC键退出全屏
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isFullscreen) {
            isFullscreen = false;
            elements.simulationArea.classList.remove('fullscreen');
            elements.fullscreenBtn.textContent = '⛶';
            elements.fullscreenBtn.title = '全屏';
            window.dispatchEvent(new Event('resize'));
        }
    });

    // 更新温度显示
    function updateTemperature() {
        const tempA = parseInt(elements.tempA.value);
        const tempB = parseInt(elements.tempB.value);
        const diff = tempA - tempB;

        elements.tempAValue.textContent = `${tempA}°C`;
        elements.tempBValue.textContent = `${tempB}°C`;
        elements.tempDiff.textContent = `${diff}°C`;

        simulation.setTemperature(tempA, tempB);
        
        // 同步更新3D场景的温度
        console.log('[App] updateTemperature调用, basic3D存在:', !!basic3D);
        if (basic3D) {
            basic3D.setTemperature(tempA, tempB);
        }
        
        // 记录学情数据
        if (typeof learningTracker !== 'undefined') {
            learningTracker.recordTempAdjust();
        }
        
        updateDataDisplay();

        // 记录日志
        addLog(`调节温度：A区${tempA}°C，B区${tempB}°C，温差${diff}°C`);
    }

    // 更新数据显示
    function updateDataDisplay() {
        const strength = simulation.getFlowStrength();
        elements.flowStrength.style.width = `${strength}%`;

        if (strength < 30) {
            elements.flowStrengthText.textContent = '弱';
        } else if (strength < 60) {
            elements.flowStrengthText.textContent = '中等';
        } else {
            elements.flowStrengthText.textContent = '强';
        }

        const pressureA = simulation.getPressure('A').toFixed(1);
        const pressureB = simulation.getPressure('B').toFixed(1);
        elements.pressureA.textContent = `${pressureA} hPa`;
        elements.pressureB.textContent = `${pressureB} hPa`;
    }

    // 添加实验日志
    function addLog(message) {
        const time = new Date().toLocaleTimeString();
        experimentLog.push({ time, message });

        // 更新显示
        if (experimentLog.length === 1) {
            elements.experimentLogEl.innerHTML = '';
        }

        const logEntry = document.createElement('p');
        logEntry.textContent = `[${time}] ${message}`;
        elements.experimentLogEl.appendChild(logEntry);
        elements.experimentLogEl.scrollTop = elements.experimentLogEl.scrollHeight;
    }

    // 添加聊天消息
    function addChatMessage(content, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${isUser ? 'user' : 'ai'}`;

        messageDiv.innerHTML = `
            <div class="avatar">${isUser ? '👤' : '🤖'}</div>
            <div class="message">${content.replace(/\n/g, '<br>')}</div>
        `;

        elements.chatContainer.appendChild(messageDiv);
        elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
    }

    // 处理用户提问（异步，支持豆包API）
    async function handleQuestion(question) {
        if (!question.trim()) return;

        // 显示用户消息
        addChatMessage(question, true);

        // 记录日志
        addLog(`提问：${question}`);
        
        // 记录AI互动
        if (typeof learningTracker !== 'undefined') {
            learningTracker.recordAIInteraction();
        }

        // 清空输入框
        elements.chatInput.value = '';

        // 显示加载提示
        const loadingMsg = document.createElement('div');
        loadingMsg.className = 'chat-message ai loading';
        loadingMsg.innerHTML = `
            <div class="avatar">🤖</div>
            <div class="message">思考中...</div>
        `;
        elements.chatContainer.appendChild(loadingMsg);
        elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;

        try {
            // 调用豆包API获取回复
            const response = await aiAssistant.getResponseAsync(question);
            
            // 移除加载提示
            loadingMsg.remove();
            
            // 显示AI回复
            addChatMessage(response.message);
            
            // 如果是API回复，显示来源标识
            if (response.source === 'doubao') {
                console.log('✅ 豆包API回复成功');
            }

            // 如果有后续问题，延迟显示
            if (response.followUp) {
                setTimeout(() => {
                    addChatMessage(`💬 ${response.followUp}`);
                }, 1500);
            }
        } catch (error) {
            // 移除加载提示
            loadingMsg.remove();
            
            // 显示错误信息
            addChatMessage('抱歉，AI助手暂时无法回复，请稍后再试。');
            console.error('AI回复错误:', error);
        }
    }

    // 事件监听：温度滑块
    elements.tempA.addEventListener('input', updateTemperature);
    elements.tempB.addEventListener('input', updateTemperature);

    // 事件监听：开始/暂停按钮
    let isRunning = false;
    elements.startBtn.addEventListener('click', () => {
        if (isRunning) {
            // 暂停
            if (currentSceneMode === '3d') {
                if (gutuo3D) gutuo3D.stop();
                if (seabreeze3D) seabreeze3D.stop();
                if (basic3D) basic3D.stop();
                if (mountain3D) mountain3D.stop();
                if (city3D) city3D.stop();
            } else {
                simulation.stop();
            }
            elements.startBtn.textContent = '▶ 开始模拟';
            elements.statusText.textContent = '已暂停';
            addLog('暂停实验');
        } else {
            // 开始
            if (currentSceneMode === '3d') {
                if (gutuo3D) gutuo3D.start();
                if (seabreeze3D) seabreeze3D.start();
                if (basic3D) basic3D.start();
                if (mountain3D) mountain3D.start();
                if (city3D) city3D.start();
            } else {
                simulation.start();
            }
            elements.startBtn.textContent = '⏸ 暂停';
            elements.statusText.textContent = '模拟运行中...';
            addLog('开始实验');

            // AI提示
            const tip = aiAssistant.getOperationTip('start');
            if (tip) addChatMessage(tip);
        }
        isRunning = !isRunning;
    });

    // 事件监听：重置按钮
    elements.resetBtn.addEventListener('click', () => {
        simulation.reset();
        isRunning = false;
        elements.startBtn.textContent = '▶ 开始模拟';
        elements.statusText.textContent = '已重置';
        elements.tempA.value = 20;
        elements.tempB.value = 0;
        updateTemperature();
        addLog('重置实验');
    });

    // 事件监听：视图切换
    elements.viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.viewBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const view = btn.dataset.view;
            
            // 等压面视图切换到2D模式
            if (view === 'pressure') {
                // 切换到2D模式显示等压面
                if (currentSceneMode === '3d') {
                    // 暂时隐藏3D，显示2D
                    threeDContainer.classList.add('hidden');
                    canvas.classList.remove('hidden');
                    simulationLabels.classList.remove('hidden');
                    // 停止3D动画
                    if (basic3D) basic3D.stop();
                }
                simulation.setView(view);
                // 启动2D模拟以显示等压线
                simulation.start();
                elements.pressureOverlay.classList.remove('hidden');
            } else {
                // 气流视图
                if (currentSceneMode === '3d') {
                    // 恢复3D显示
                    threeDContainer.classList.remove('hidden');
                    canvas.classList.add('hidden');
                    simulationLabels.classList.add('hidden');
                    elements.pressureOverlay.classList.add('hidden');
                    // 停止2D，启动3D
                    simulation.stop();
                    if (basic3D) {
                        basic3D.setView(view);
                        if (isRunning) basic3D.start();
                    }
                } else {
                    simulation.setView(view);
                    elements.pressureOverlay.classList.add('hidden');
                }
            }

            addLog(`切换视图：${btn.textContent}`);

            // 记录学情数据
            if (typeof learningTracker !== 'undefined') {
                learningTracker.recordViewSwitch();
            }

            // AI提示
            const tip = aiAssistant.getOperationTip('changeView');
            if (tip) addChatMessage(tip);
        });
    });

    // 事件监听：场景切换
    elements.sceneSelect.addEventListener('change', () => {
        const scene = elements.sceneSelect.value;

        const sceneNames = {
            'basic': '基础热力环流',
            'seabreeze': '海陆风',
            'mountain': '山谷风',
            'city': '城市热岛',
            'gutuo': '闽南古厝穿堂风'
        };

        // 场景对应的提示信息
        const sceneTips = {
            'basic': '💡 提示：拖拽酒精灯和冰块改变位置，调节温差观察环流强度变化',
            'seabreeze': '💡 提示：点击右上角按钮切换白天/夜晚，观察海陆风方向的变化',
            'mountain': '💡 提示：点击右上角按钮切换白天/夜晚，观察山风和谷风的区别',
            'city': '💡 提示：观察城市中心与郊区之间的空气环流方向',
            'gutuo': '💡 提示：观察传统建筑如何利用热力环流实现自然通风'
        };

        // 更新顶部提示条
        const tipsElement = document.getElementById('tipsBar');
        if (tipsElement && sceneTips[scene]) {
            tipsElement.textContent = sceneTips[scene];
        }

        // 记录学情数据
        if (typeof learningTracker !== 'undefined') {
            learningTracker.recordSceneSwitch(scene);
        }

        // 判断是否切换到3D场景
        if (scene === 'gutuo') {
            switchTo3DMode('gutuo');
            addChatMessage(`🏠 已切换到"闽南古厝穿堂风"3D场景！\n\n这是闽南传统建筑的智慧结晶。古厝利用天井和对流门窗的设计，形成自然的穿堂风，实现室内降温。\n\n点击「开始测试」检验你的理解~`);
        } else if (scene === 'seabreeze') {
            switchTo3DMode('seabreeze');
            addChatMessage(`🌊 已切换到"海陆风"3D场景！\n\n白天陆地升温快，形成低压，海风从海洋吹向陆地。\n夜晚陆地降温快，形成高压，陆风从陆地吹向海洋。\n\n点击「开始测试」检验你的理解~`);
        } else if (scene === 'basic') {
            switchTo3DMode('basic');
            addChatMessage(`🔬 已切换到"基础热力环流"3D实验场景！\n\n🔥 左侧是酒精灯（热源），❄️ 右侧是冰块（冷源）\n\n💡 你可以拖拽酒精灯和冰块改变位置！\n\n点击「开始测试」检验你的理解~`);
        } else if (scene === 'mountain') {
            switchTo3DMode('mountain');
            addChatMessage(`🏔️ 已切换到"山谷风"3D场景！\n\n☀️ 白天：山坡升温快，暖空气沿山坡上升，形成谷风\n🌙 夜晚：山坡降温快，冷空气沿山坡下沉，形成山风\n\n点击「开始测试」检验你的理解~`);
        } else if (scene === 'city') {
            switchTo3DMode('city');
            addChatMessage(`🏙️ 已切换到"城市热岛"3D场景！\n\n城市中心由于建筑密集、人工热源多，温度比郊区高。\n热空气在城市中心上升，郊区空气向城市补充。\n\n点击「开始测试」检验你的理解~`);
        } else {
            switchTo2DMode();
            simulation.setScene(scene);
            addChatMessage(`🌍 已切换到"${sceneNames[scene]}"场景！观察一下这个场景中热力环流是如何应用的？`);
        }

        addLog(`切换场景：${sceneNames[scene]}`);
    });

    // 切换到3D模式
    function switchTo3DMode(sceneType) {
        currentSceneMode = '3d';
        
        // 隐藏2D画布
        canvas.classList.add('hidden');
        simulationLabels.classList.add('hidden');
        elements.pressureOverlay.classList.add('hidden');
        
        // 显示3D容器
        threeDContainer.classList.remove('hidden');
        
        // 停止2D模拟
        simulation.stop();
        
        // 清理之前的3D场景
        if (gutuo3D) {
            gutuo3D.dispose();
            gutuo3D = null;
        }
        if (seabreeze3D) {
            seabreeze3D.dispose();
            seabreeze3D = null;
        }
        if (basic3D) {
            basic3D.dispose();
            basic3D = null;
        }
        if (mountain3D) {
            mountain3D.dispose();
            mountain3D = null;
        }
        if (city3D) {
            city3D.dispose();
            city3D = null;
        }
        
        // 根据场景类型初始化对应的3D场景
        if (sceneType === 'gutuo') {
            gutuo3D = new Gutuo3DScene(threeDContainer);
            if (isRunning) gutuo3D.start();
        } else if (sceneType === 'seabreeze') {
            seabreeze3D = new Seabreeze3DScene(threeDContainer);
            if (isRunning) seabreeze3D.start();
        } else if (sceneType === 'basic') {
            basic3D = new Basic3DScene(threeDContainer);
            // 同步当前温度设置
            const tempA = parseInt(elements.tempA.value);
            const tempB = parseInt(elements.tempB.value);
            basic3D.setTemperature(tempA, tempB);
            if (isRunning) basic3D.start();
        } else if (sceneType === 'mountain') {
            mountain3D = new Mountain3DScene(threeDContainer);
            if (isRunning) mountain3D.start();
        } else if (sceneType === 'city') {
            city3D = new City3DScene(threeDContainer);
            if (isRunning) city3D.start();
        }
        
        // 3D场景也支持视图切换，不再禁用
        // elements.viewBtns.forEach(btn => btn.disabled = true);
    }

    // 切换回2D模式
    function switchTo2DMode() {
        currentSceneMode = '2d';
        
        // 显示2D画布
        canvas.classList.remove('hidden');
        simulationLabels.classList.remove('hidden');
        
        // 隐藏3D容器
        threeDContainer.classList.add('hidden');
        
        // 清理3D场景
        if (gutuo3D) {
            gutuo3D.dispose();
            gutuo3D = null;
        }
        if (seabreeze3D) {
            seabreeze3D.dispose();
            seabreeze3D = null;
        }
        if (basic3D) {
            basic3D.dispose();
            basic3D = null;
        }
        if (mountain3D) {
            mountain3D.dispose();
            mountain3D = null;
        }
        if (city3D) {
            city3D.dispose();
            city3D = null;
        }
        
        // 如果正在运行，启动2D模拟
        if (isRunning) {
            simulation.start();
        }
        
        // 启用视图切换按钮
        elements.viewBtns.forEach(btn => btn.disabled = false);
    }

    // 事件监听：发送消息
    elements.sendBtn.addEventListener('click', () => {
        handleQuestion(elements.chatInput.value);
    });

    elements.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleQuestion(elements.chatInput.value);
        }
    });

    // 事件监听：快捷问题
    elements.quickBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const question = btn.dataset.q;
            handleQuestion(question);
        });
    });

    // 显示场景对应的选择题
    function showQuizForScene(scene) {
        if (typeof learningTracker === 'undefined') return;
        
        const question = learningTracker.getNextQuestion(scene);
        if (!question) {
            // 该场景题目已答完
            setTimeout(() => {
                addChatMessage(`✅ 你已完成该场景的所有测试题！继续探索其他场景吧~`);
            }, 2000);
            return;
        }
        
        // 延迟显示题目，让学生先观察场景
        setTimeout(() => {
            showQuizInChat(scene, question);
        }, 3000);
    }
    
    // 在聊天窗口显示选择题
    function showQuizInChat(scene, question) {
        const quizId = `quiz_${Date.now()}`;
        const quizHtml = `
            <div class="quiz-container" id="${quizId}" data-scene="${scene}" data-qid="${question.id}" data-answer="${question.answer}">
                <div class="quiz-question">📝 ${question.question}</div>
                <div class="quiz-options">
                    ${question.options.map((opt, i) => `
                        <div class="quiz-option" data-option="${String.fromCharCode(65 + i)}">${opt}</div>
                    `).join('')}
                </div>
            </div>
        `;
        
        addChatMessageHTML('🤖 来测试一下你对这个场景的理解吧！', quizHtml);
        
        // 绑定选项点击事件 - 使用唯一ID选择
        setTimeout(() => {
            const container = document.getElementById(quizId);
            if (container) {
                const options = container.querySelectorAll('.quiz-option');
                options.forEach(opt => {
                    opt.addEventListener('click', function handleClick() {
                        handleQuizAnswer(container, opt, question);
                        // 移除事件监听，防止重复点击
                        opt.removeEventListener('click', handleClick);
                    });
                });
            }
        }, 100);
    }
    
    // 处理答题
    function handleQuizAnswer(container, selectedOption, question) {
        const scene = container.dataset.scene;
        const correctAnswer = container.dataset.answer;
        const userAnswer = selectedOption.dataset.option;
        const isCorrect = userAnswer === correctAnswer;
        
        // 禁用所有选项
        const options = container.querySelectorAll('.quiz-option');
        options.forEach(opt => {
            opt.style.pointerEvents = 'none';
            if (opt.dataset.option === correctAnswer) {
                opt.classList.add('correct');
            } else if (opt === selectedOption && !isCorrect) {
                opt.classList.add('wrong');
            }
        });
        
        // 记录答题结果
        if (typeof learningTracker !== 'undefined') {
            learningTracker.recordAnswer(scene, question.id, isCorrect);
        }
        
        // 显示解析
        const explanationDiv = document.createElement('div');
        explanationDiv.className = 'quiz-explanation';
        explanationDiv.innerHTML = `${isCorrect ? '✅ 回答正确！' : '❌ 回答错误。'}<br>${question.explanation}`;
        container.appendChild(explanationDiv);
        
        // 滚动到底部
        elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
        
        // 延迟显示下一题
        setTimeout(() => {
            const nextQuestion = learningTracker.getNextQuestion(scene);
            if (nextQuestion) {
                showQuizInChat(scene, nextQuestion);
            } else {
                addChatMessage(`🎉 太棒了！你已完成该场景的所有测试题！`);
            }
        }, 2000);
    }
    
    // 添加带HTML的聊天消息
    function addChatMessageHTML(text, html) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message ai';
        messageDiv.innerHTML = `
            <div class="avatar">🤖</div>
            <div class="message">${text}${html}</div>
        `;
        elements.chatContainer.appendChild(messageDiv);
        elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
    }

    // 事件监听：学情报告
    elements.reportBtn.addEventListener('click', () => {
        generateAndShowReport();
        elements.reportModal.classList.remove('hidden');
        addLog('生成AI学情诊断报告');
    });
    
    // 生成并显示学情报告
    function generateAndShowReport() {
        if (typeof learningTracker === 'undefined') return;
        
        const report = learningTracker.generateReport();
        
        // 更新统计数据
        document.getElementById('statTime').textContent = report.totalTime;
        document.getElementById('statScenes').textContent = `${report.scenesVisited}/${report.totalScenes}`;
        document.getElementById('statOps').textContent = report.tempAdjustCount + report.viewSwitchCount;
        document.getElementById('statAI').textContent = report.aiInteractions;
        
        // 更新学习轨迹
        const trajectoryChart = document.getElementById('trajectoryChart');
        trajectoryChart.innerHTML = report.trajectory.map((step, i) => `
            <div class="step ${step.completed ? 'completed' : ''}">
                <span class="step-icon">${step.icon}</span>
                <span class="step-text">${step.name}</span>
                <span class="step-time">${step.time}</span>
            </div>
            ${i < report.trajectory.length - 1 ? '<div class="step-line"></div>' : ''}
        `).join('');
        
        // 更新知识点掌握度
        const skillsGrid = document.getElementById('skillsGrid');
        skillsGrid.innerHTML = report.skills.map(skill => `
            <div class="skill-item">
                <span class="skill-name">${skill.name}</span>
                <div class="skill-bar">
                    <div class="skill-fill ${skill.score < 60 ? 'warning' : ''}" style="width: ${skill.score}%"></div>
                </div>
                <span class="skill-score">${skill.score}%</span>
            </div>
        `).join('');
        
        // 更新AI建议
        const aiSuggestion = document.getElementById('aiSuggestion');
        aiSuggestion.innerHTML = report.suggestions.map(s => `<p>${s}</p>`).join('');
    }

    elements.closeBtn.addEventListener('click', () => {
        elements.reportModal.classList.add('hidden');
    });

    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === elements.reportModal) {
            elements.reportModal.classList.add('hidden');
        }
    });

    // 初始化 - 默认显示3D基础热力环流场景
    updateTemperature();
    
    // 直接启动3D基础场景
    switchTo3DMode('basic');
    
    // 开始测试按钮
    const startQuizBtn = document.getElementById('startQuizBtn');
    startQuizBtn.addEventListener('click', () => {
        const currentScene = elements.sceneSelect.value;
        showQuizForScene(currentScene);
        addChatMessage(`📝 开始「${getSceneName(currentScene)}」场景测试！`);
    });
    
    // 获取场景名称
    function getSceneName(scene) {
        const names = {
            'basic': '基础热力环流',
            'seabreeze': '海陆风',
            'mountain': '山谷风',
            'city': '城市热岛',
            'gutuo': '闽南古厝穿堂风'
        };
        return names[scene] || scene;
    }
    
    // 定时更新数据显示
    setInterval(() => {
        if (isRunning) {
            updateDataDisplay();
        }
    }, 500);

    console.log('🌡️ 热力环流仿真平台已加载');
});
