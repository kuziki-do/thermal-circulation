/**
 * 热力环流仿真引擎
 */
class ThermalCirculationSimulation {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.isRunning = false;
        this.currentView = 'flow';
        this.tempA = 30;
        this.tempB = 10;
        this.scene = 'basic';

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.initParticles();
    }

    initParticles() {
        this.particles = [];
        const particleCount = 120;

        // 定义环流路径的边界（对应红色箭头的矩形）
        const pathLeft = this.width * 0.25;
        const pathRight = this.width * 0.75;
        const pathTop = this.height * 0.15;
        const pathBottom = this.height * 0.75;
        const bandWidth = 80; // 通道宽度 (与getVelocity中channelWidth保持一致)

        for (let i = 0; i < particleCount; i++) {
            // 将粒子均匀分布在环流路径的四条边上，有一定宽度
            const segment = i % 4; // 0:左边上升, 1:顶部右移, 2:右边下沉, 3:底部左移
            let x, y;

            // 在带宽内随机偏移（-0.5到0.5之间）
            const offsetRatio = Math.random() - 0.5;

            switch (segment) {
                case 0: // 左边上升带
                    x = pathLeft + offsetRatio * bandWidth;
                    y = pathTop + Math.random() * (pathBottom - pathTop);
                    break;
                case 1: // 顶部右移带
                    x = pathLeft + Math.random() * (pathRight - pathLeft);
                    y = pathTop + offsetRatio * bandWidth;
                    break;
                case 2: // 右边下沉带
                    x = pathRight + offsetRatio * bandWidth;
                    y = pathTop + Math.random() * (pathBottom - pathTop);
                    break;
                case 3: // 底部左移带
                    x = pathLeft + Math.random() * (pathRight - pathLeft);
                    y = pathBottom + offsetRatio * bandWidth;
                    break;
            }

            this.particles.push({
                x: x,
                y: y,
                vx: 0,
                vy: 0,
                size: 3 + Math.random() * 2,
                alpha: 0.6 + Math.random() * 0.3,
                trail: [],
                offsetRatio: offsetRatio // 记住偏移比例，用于保持在带内的相对位置
            });
        }
    }

    setTemperature(tempA, tempB) {
        this.tempA = tempA;
        this.tempB = tempB;
    }

    setView(view) {
        this.currentView = view;
        // 分子视图需要持续动画
        if (view === 'molecule' && !this.isRunning) {
            this.startMoleculeAnimation();
        }
    }

    setScene(scene) {
        this.scene = scene;
        this.initParticles();
    }

    start() {
        this.isRunning = true;
        this.stopMoleculeAnimation(); // 停止分子独立动画，由主动画接管
        this.animate();
    }

    stop() {
        this.isRunning = false;
        // 如果在分子视图，启动分子动画
        if (this.currentView === 'molecule') {
            this.startMoleculeAnimation();
        }
    }
    
    // 分子视图专用动画循环
    startMoleculeAnimation() {
        this.moleculeAnimating = true;
        this.animateMolecules();
    }
    
    animateMolecules() {
        if (!this.moleculeAnimating || this.currentView !== 'molecule') {
            this.moleculeAnimating = false;
            return;
        }
        this.draw();
        requestAnimationFrame(() => this.animateMolecules());
    }
    
    stopMoleculeAnimation() {
        this.moleculeAnimating = false;
    }

    reset() {
        this.stop();
        this.initParticles();
        this.draw();
    }

    // 计算某点的速度场，offsetRatio用于保持粒子在带内的相对位置
    getVelocity(x, y, offsetRatio = 0) {
        let tempDiff = this.tempA - this.tempB;
        if (Math.abs(tempDiff) < 5) tempDiff = tempDiff > 0 ? 5 : -5;

        const speed = Math.abs(tempDiff / 20) * 1.5;

        if (this.scene === 'gutuo') {
            return this.getGutuoVelocity(x, y, speed);
        }

        // ========== 定义矩形通道 ==========
        // 通道中心线位置
        const centerLeft = this.width * 0.25;   // 左边线 x 位置
        const centerRight = this.width * 0.75;  // 右边线 x 位置
        const centerTop = this.height * 0.15;   // 顶边线 y 位置
        const centerBottom = this.height * 0.75; // 底边线 y 位置

        // 通道宽度（粒子在此范围内流动）
        const channelWidth = 80;

        // 计算粒子到四条边的距离
        const distToLeftLine = Math.abs(x - centerLeft);
        const distToRightLine = Math.abs(x - centerRight);
        const distToTopLine = Math.abs(y - centerTop);
        const distToBottomLine = Math.abs(y - centerBottom);

        let vx = 0, vy = 0;

        // 判断粒子在哪条通道中（基于最近的边）
        // 同时考虑位置范围，确保在正确的段内

        // 左侧通道：x接近centerLeft，且y在top和bottom之间
        const inLeftChannel = distToLeftLine < channelWidth && y > centerTop - channelWidth && y < centerBottom + channelWidth;
        // 右侧通道
        const inRightChannel = distToRightLine < channelWidth && y > centerTop - channelWidth && y < centerBottom + channelWidth;
        // 顶部通道
        const inTopChannel = distToTopLine < channelWidth && x > centerLeft - channelWidth && x < centerRight + channelWidth;
        // 底部通道
        const inBottomChannel = distToBottomLine < channelWidth && x > centerLeft - channelWidth && x < centerRight + channelWidth;

        // ========== 车道系统：每个粒子保持其固定偏移 ==========
        const laneOffset = offsetRatio * channelWidth;
        const targetLeftX = centerLeft + laneOffset;
        const targetRightX = centerRight + laneOffset;
        const targetTopY = centerTop + laneOffset;
        const targetBottomY = centerBottom + laneOffset;
        const laneCorrection = 0.08;

        // 确定主要方向 - 同时修正到车道位置
        if (inLeftChannel && !inTopChannel && !inBottomChannel) {
            // 左侧通道：向上流动，保持在左车道x位置
            vy = -speed;
            vx = (targetLeftX - x) * laneCorrection;
        } else if (inTopChannel && !inLeftChannel && !inRightChannel) {
            // 顶部通道：向右流动，保持在顶车道y位置
            vx = speed;
            vy = (targetTopY - y) * laneCorrection;
        } else if (inRightChannel && !inTopChannel && !inBottomChannel) {
            // 右侧通道：向下流动，保持在右车道x位置
            vy = speed;
            vx = (targetRightX - x) * laneCorrection;
        } else if (inBottomChannel && !inLeftChannel && !inRightChannel) {
            // 底部通道：向左流动，保持在底车道y位置
            vx = -speed;
            vy = (targetBottomY - y) * laneCorrection;
        }
        // 左上角 - 从左通道转到顶通道（减速转弯到40%）
        else if (inLeftChannel && inTopChannel) {
            vx = speed * 0.4;
            vy = (targetTopY - y) * laneCorrection * 2;
        }
        // 右上角
        else if (inRightChannel && inTopChannel) {
            vx = (targetRightX - x) * laneCorrection * 2;
            vy = speed * 0.4;
        }
        // 右下角
        else if (inRightChannel && inBottomChannel) {
            vx = -speed * 0.4;
            vy = (targetBottomY - y) * laneCorrection * 2;
        }
        // 左下角
        else if (inLeftChannel && inBottomChannel) {
            vx = (targetLeftX - x) * laneCorrection * 2;
            vy = -speed * 0.4;
        }
        // 不在任何通道中 - 拉回最近的通道
        else {
            const minDist = Math.min(distToLeftLine, distToRightLine, distToTopLine, distToBottomLine);
            const pullForce = 0.15;

            if (minDist === distToLeftLine) {
                vx = (targetLeftX - x) * pullForce;
                vy = -speed;
            } else if (minDist === distToRightLine) {
                vx = (targetRightX - x) * pullForce;
                vy = speed;
            } else if (minDist === distToTopLine) {
                vx = speed;
                vy = (targetTopY - y) * pullForce;
            } else {
                vx = -speed;
                vy = (targetBottomY - y) * pullForce;
            }
        }

        return { vx, vy };
    }

    // 闽南古厝穿堂风速度场
    getGutuoVelocity(x, y, strength) {
        const centerY = this.height / 2;
        const doorY = this.height * 0.7;

        // 主要是水平穿堂风
        let vx = strength * 2;
        let vy = 0;

        // 在门口位置加速
        if (y > doorY - 50 && y < doorY + 50) {
            vx *= 1.5;
        }

        // 轻微的上升气流（室内热空气上升）
        if (x > this.width * 0.3 && x < this.width * 0.7) {
            vy = -strength * 0.5;
        }

        return { vx, vy };
    }

    animate() {
        if (!this.isRunning) return;

        this.update();
        this.draw();

        requestAnimationFrame(() => this.animate());
    }

    update() {
        // 定义环流路径边界
        const pathLeft = this.width * 0.25;
        const pathRight = this.width * 0.75;
        const pathTop = this.height * 0.15;
        const pathBottom = this.height * 0.75;
        const bandWidth = 80;

        this.particles.forEach(p => {
            // 传入粒子的偏移比例
            const vel = this.getVelocity(p.x, p.y, p.offsetRatio || 0);

            // 添加轻微随机扰动，让气流更自然
            p.vx = vel.vx + (Math.random() - 0.5) * 0.2;
            p.vy = vel.vy + (Math.random() - 0.5) * 0.2;

            // 保存轨迹
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 20) {
                p.trail.shift();
            }

            // 更新位置
            p.x += p.vx;
            p.y += p.vy;

            // 边界处理：使用硬边界约束，粒子严格限制在红色矩形框内
            // 定义框的边界（比通道中心线向外扩展 channelWidth）
            const boundLeft = pathLeft - bandWidth;
            const boundRight = pathRight + bandWidth;
            const boundTop = pathTop - bandWidth;
            const boundBottom = pathBottom + bandWidth;

            // 硬边界约束：如果超出边界，反弹回来
            if (p.x < boundLeft) {
                p.x = boundLeft;
                p.vx = Math.abs(p.vx); // 反弹
                p.trail = [];
            }
            if (p.x > boundRight) {
                p.x = boundRight;
                p.vx = -Math.abs(p.vx);
                p.trail = [];
            }
            if (p.y < boundTop) {
                p.y = boundTop;
                p.vy = Math.abs(p.vy);
                p.trail = [];
            }
            if (p.y > boundBottom) {
                p.y = boundBottom;
                p.vy = -Math.abs(p.vy);
                p.trail = [];
            }
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 绘制背景
        this.drawBackground();

        // 根据视图模式绘制
        switch (this.currentView) {
            case 'flow':
                this.drawFlowView();
                break;
            case 'pressure':
                this.drawPressureView();
                break;
            case 'molecule':
                this.drawMoleculeView();
                break;
        }
    }

    drawBackground() {
        // 绘制通用背景（天空）
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#87CEEB'); // 天空蓝
        gradient.addColorStop(1, '#E0F7FA'); // 浅蓝

        // 如果是夜间模式（如山谷风夜晚）可以调整
        // 这里保持通用明亮背景，具体根据场景微调

        if (this.scene === 'gutuo') {
            this.drawGutuoBackground();
            return;
        }

        // 默认背景处理
        const bgGradient = this.ctx.createLinearGradient(0, 0, this.width, 0);
        // 左侧暖色（受热区）
        bgGradient.addColorStop(0, 'rgba(255, 100, 100, 0.1)');
        bgGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
        // 右侧冷色（冷却区）
        bgGradient.addColorStop(1, 'rgba(100, 150, 255, 0.1)');

        this.ctx.fillStyle = bgGradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // 绘制地面
        const groundGradient = this.ctx.createLinearGradient(0, this.height * 0.85, 0, this.height);
        groundGradient.addColorStop(0, '#8D6E63');
        groundGradient.addColorStop(1, '#5D4037');
        this.ctx.fillStyle = groundGradient;
        this.ctx.fillRect(0, this.height * 0.85, this.width, this.height * 0.15);

        // 绘制场景特定的装饰
        if (this.scene === 'city') {
            this.drawCityBackground();
        } else if (this.scene === 'seabreeze') {
            this.drawSeaBackground();
        } else if (this.scene === 'mountain') {
            this.drawMountainBackground();
        } else {
            // 基础场景：简单的A/B区标识
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.moveTo(this.width / 2, 0);
            this.ctx.lineTo(this.width / 2, this.height);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
    }

    drawCityBackground() {
        // 绘制城市轮廓（左侧）
        this.ctx.fillStyle = '#546E7A';
        const buildingWidth = this.width * 0.05;
        for (let i = 0; i < 8; i++) {
            const h = 50 + Math.random() * 100;
            this.ctx.fillRect(this.width * 0.1 + i * buildingWidth, this.height * 0.85 - h, buildingWidth - 2, h);

            // 窗户
            this.ctx.fillStyle = 'rgba(255, 255, 0, 0.3)';
            for (let j = 0; j < 5; j++) {
                if (Math.random() > 0.5) {
                    this.ctx.fillRect(this.width * 0.1 + i * buildingWidth + 5, this.height * 0.85 - h + j * 15 + 5, 10, 10);
                }
            }
            this.ctx.fillStyle = '#546E7A';
        }

        // 绘制郊区树木（右侧）
        this.ctx.fillStyle = '#66BB6A';
        for (let i = 0; i < 5; i++) {
            this.ctx.beginPath();
            this.ctx.arc(this.width * 0.7 + i * 40, this.height * 0.85 - 20, 20, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.fillRect(this.width * 0.7 + i * 40 - 5, this.height * 0.85 - 20, 10, 20);
        }
    }

    drawSeaBackground() {
        // 右侧海洋
        this.ctx.fillStyle = 'rgba(33, 150, 243, 0.3)';
        this.ctx.fillRect(this.width * 0.5, this.height * 0.85, this.width * 0.5, this.height * 0.15);
    }

    drawMountainBackground() {
        // 绘制山脉
        this.ctx.fillStyle = '#795548';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height * 0.85);
        this.ctx.lineTo(this.width * 0.2, this.height * 0.4); // 山顶
        this.ctx.lineTo(this.width * 0.4, this.height * 0.85);
        this.ctx.fill();
    }

    drawGutuoBackground() {
        // 绘制闽南古厝（燕尾脊）
        const roofColor = '#D84315'; // 砖红色屋顶
        const wallColor = '#BCAAA4'; // 墙壁颜色
        const pillarColor = '#5D4037'; // 柱子颜色

        // 地面
        this.ctx.fillStyle = '#8D6E63';
        this.ctx.fillRect(0, this.height * 0.85, this.width, this.height * 0.15);

        // 左侧建筑
        this.drawBuilding(this.width * 0.1, this.width * 0.35, roofColor, wallColor);

        // 右侧建筑
        this.drawBuilding(this.width * 0.65, this.width * 0.9, roofColor, wallColor);

        // 天井区域（中间）
        this.ctx.fillStyle = 'rgba(135, 206, 235, 0.1)';
        this.ctx.fillRect(this.width * 0.35, this.height * 0.2, this.width * 0.3, this.height * 0.65);

        // 绘制"穿堂风"文字提示
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.font = 'bold 20px "Microsoft YaHei"';
        this.ctx.fillText("天井（受热）", this.width * 0.45, this.height * 0.75);
    }

    drawBuilding(startX, endX, roofColor, wallColor) {
        const width = endX - startX;
        const wallHeight = this.height * 0.5;
        const roofHeight = this.height * 0.2;
        const baseY = this.height * 0.85;

        // 墙体
        this.ctx.fillStyle = wallColor;
        this.ctx.fillRect(startX, baseY - wallHeight, width, wallHeight);

        // 屋顶（燕尾脊效果）
        this.ctx.fillStyle = roofColor;
        this.ctx.beginPath();
        this.ctx.moveTo(startX - 20, baseY - wallHeight); // 屋檐左
        // 燕尾曲线
        this.ctx.bezierCurveTo(
            startX, baseY - wallHeight - roofHeight * 1.5, // 控制点1
            endX, baseY - wallHeight - roofHeight * 0.5,   // 控制点2
            endX + 20, baseY - wallHeight - roofHeight     // 屋檐右（翘起）
        );
        this.ctx.lineTo(endX + 10, baseY - wallHeight);
        this.ctx.closePath();
        this.ctx.fill();

        // 门窗装饰
        this.ctx.fillStyle = '#5D4037';
        this.ctx.fillRect(startX + width * 0.3, baseY - wallHeight * 0.6, width * 0.4, wallHeight * 0.4);
    }

    drawFlowView() {
        // 启用叠加混合模式实现发光效果
        this.ctx.globalCompositeOperation = 'lighter';

        // 绘制粒子和轨迹
        this.particles.forEach(p => {
            // 绘制轨迹（激光束效果）
            if (p.trail.length > 1) {
                this.ctx.beginPath();
                this.ctx.moveTo(p.trail[0].x, p.trail[0].y);

                // 使用二次贝塞尔曲线使轨迹更平滑
                for (let i = 1; i < p.trail.length - 1; i++) {
                    const xc = (p.trail[i].x + p.trail[i + 1].x) / 2;
                    const yc = (p.trail[i].y + p.trail[i + 1].y) / 2;
                    this.ctx.quadraticCurveTo(p.trail[i].x, p.trail[i].y, xc, yc);
                }
                this.ctx.lineTo(p.x, p.y);

                // 激光渐变
                const gradient = this.ctx.createLinearGradient(
                    p.trail[0].x, p.trail[0].y,
                    p.x, p.y
                );
                // 尾部透明
                gradient.addColorStop(0, 'rgba(0, 255, 255, 0)');
                // 头部高亮（青色/电光蓝）
                gradient.addColorStop(1, `rgba(0, 255, 255, ${p.alpha})`);

                this.ctx.strokeStyle = gradient;
                this.ctx.lineWidth = p.size * 0.8; // 稍微变细一点，更像激光
                this.ctx.lineCap = 'round';
                this.ctx.stroke();

                // 核心亮线（增加层次感）
                this.ctx.strokeStyle = `rgba(255, 255, 255, ${p.alpha * 0.5})`;
                this.ctx.lineWidth = p.size * 0.3;
                this.ctx.stroke();
            }

            // 绘制粒子头部（光点）
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * 1.2, 0, Math.PI * 2);
            // 核心白光
            const glow = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2);
            glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
            glow.addColorStop(0.4, 'rgba(0, 255, 255, 0.8)');
            glow.addColorStop(1, 'rgba(0, 255, 255, 0)');

            this.ctx.fillStyle = glow;
            this.ctx.fill();
        });

        // 恢复默认混合模式绘制箭头
        this.ctx.globalCompositeOperation = 'source-over';
        this.drawArrows();
    }

    drawArrows() {
        // 定义环流路径边界（与粒子路径一致）
        const pathLeft = this.width * 0.25;
        const pathRight = this.width * 0.75;
        const pathTop = this.height * 0.15;
        const pathBottom = this.height * 0.75;

        const arrowPositions = [
            // 左侧上升
            { x: pathLeft, y: (pathTop + pathBottom) / 2, angle: -Math.PI / 2 },
            // 右侧下沉
            { x: pathRight, y: (pathTop + pathBottom) / 2, angle: Math.PI / 2 },
            // 高空向右
            { x: (pathLeft + pathRight) / 2, y: pathTop, angle: 0 },
            // 地面向左
            { x: (pathLeft + pathRight) / 2, y: pathBottom, angle: Math.PI }
        ];

        const tempDiff = this.tempA - this.tempB;
        const arrowSize = 25 + tempDiff * 0.3;

        // 红色箭头，带发光效果
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = '#FF4444';

        arrowPositions.forEach(pos => {
            this.drawArrow(pos.x, pos.y, pos.angle, arrowSize);
        });

        // 去掉红色线框，只保留箭头
        this.ctx.shadowBlur = 0;
    }

    drawArrow(x, y, angle, size) {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(angle);

        this.ctx.beginPath();
        this.ctx.moveTo(size, 0);
        this.ctx.lineTo(-size * 0.5, -size * 0.5);
        this.ctx.lineTo(-size * 0.2, 0);
        this.ctx.lineTo(-size * 0.5, size * 0.5);
        this.ctx.closePath();

        // 红色填充
        this.ctx.fillStyle = 'rgba(255, 80, 80, 0.9)';
        this.ctx.fill();

        // 白色边框
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        this.ctx.restore();
    }

    drawPressureView() {
        // 绘制等压面
        const tempDiff = this.tempA - this.tempB;
        // 基础弯曲度
        const baseBend = tempDiff * 2;

        // 绘制区域标注
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.font = 'bold 16px "Microsoft YaHei"';
        this.ctx.fillText("高空 (High Altitude)", 20, this.height * 0.1);
        this.ctx.fillText("近地面 (Near Ground)", 20, this.height * 0.9);

        // 绘制多条等压线 (从高空到地面)
        // i=0: 高空 (~3000m), i=4: 近地面 (~0m)
        for (let i = 0; i < 5; i++) {
            const baseY = this.height * (0.2 + i * 0.15);

            // 计算弯曲方向和程度
            // 热力环流原理：
            // 地面：热(A) -> 低压(下凹)，冷(B) -> 高压(上凸)
            // 高空：热(A) -> 高压(上凸)，冷(B) -> 低压(下凹)
            // 所以弯曲系数需要随高度反转

            // 归一化高度因子：0(高空) -> 1(地面)
            // 我们需要：高空反向，地面正向
            // 因子：高空 -1， 地面 1
            const altitudeFactor = (i - 2) / 2; // -1, -0.5, 0, 0.5, 1

            const currentBend = baseBend * altitudeFactor;

            this.ctx.beginPath();
            this.ctx.moveTo(0, baseY);

            // 使用三次贝塞尔曲线绘制平滑的等压面
            this.ctx.bezierCurveTo(
                this.width * 0.25, baseY + currentBend, // A区控制点
                this.width * 0.75, baseY - currentBend, // B区控制点
                this.width, baseY
            );

            this.ctx.strokeStyle = `rgba(255, 255, 0, ${0.3 + i * 0.1})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // 气压数值标注
            // 海拔越高，气压越低
            // 假设地面 1000hPa，每层递减 100hPa
            const pressureVal = 600 + i * 100;

            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            this.ctx.font = '14px Arial';
            this.ctx.fillText(`${pressureVal} hPa`, 10, baseY - 5);

            // 在弯曲处添加高低压标识 (H/L)
            if (Math.abs(tempDiff) > 5) {
                this.ctx.font = 'bold 12px Arial';
                const isHotA = tempDiff > 0;

                // A区标识
                let labelA = '';
                if (altitudeFactor > 0.3) labelA = isHotA ? 'L' : 'H'; // 地面
                if (altitudeFactor < -0.3) labelA = isHotA ? 'H' : 'L'; // 高空

                if (labelA) {
                    this.ctx.fillStyle = labelA === 'H' ? '#ff6b6b' : '#4facfe';
                    this.ctx.fillText(labelA, this.width * 0.25, baseY + currentBend - 10);
                }

                // B区标识
                let labelB = '';
                if (altitudeFactor > 0.3) labelB = isHotA ? 'H' : 'L'; // 地面
                if (altitudeFactor < -0.3) labelB = isHotA ? 'L' : 'H'; // 高空

                if (labelB) {
                    this.ctx.fillStyle = labelB === 'H' ? '#ff6b6b' : '#4facfe';
                    this.ctx.fillText(labelB, this.width * 0.75, baseY - currentBend - 10);
                }
            }
        }

        // 仍然显示粒子，增加可见度以显示气流运动
        this.particles.forEach(p => {
            this.ctx.beginPath();
            // 增加粒子大小和透明度
            this.ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(0, 255, 200, ${p.alpha * 0.6})`;
            this.ctx.fill();
        });
    }

    drawMoleculeView() {
        // 分子视图 - 显示密度差异
        // 使用固定种子生成稳定的分子位置
        
        const leftDensity = Math.max(0.3, 1 - (this.tempA - 20) / 60); // 温度高，密度低
        const rightDensity = Math.max(0.3, 1 - (this.tempB - 20) / 60);
        
        // 初始化分子位置（只在第一次或温度变化时）
        if (!this.moleculesInitialized || 
            this.lastTempA !== this.tempA || 
            this.lastTempB !== this.tempB) {
            this.initMolecules();
            this.lastTempA = this.tempA;
            this.lastTempB = this.tempB;
        }
        
        // 绘制左侧分子（暖色，稀疏）
        const leftCount = Math.floor(this.leftMolecules.length * leftDensity);
        for (let i = 0; i < leftCount; i++) {
            const mol = this.leftMolecules[i];
            // 添加轻微热运动（温度越高运动越剧烈）
            const jitter = (this.tempA - 10) * 0.1;
            const jx = mol.x + (Math.sin(Date.now() * 0.005 + mol.phase) * jitter);
            const jy = mol.y + (Math.cos(Date.now() * 0.004 + mol.phase) * jitter);
            
            this.ctx.beginPath();
            this.ctx.arc(jx, jy, 10, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(255, 120, 120, 0.7)';
            this.ctx.fill();
            this.ctx.strokeStyle = 'rgba(255, 80, 80, 0.9)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
        
        // 绘制右侧分子（冷色，密集）
        const rightCount = Math.floor(this.rightMolecules.length * rightDensity);
        for (let i = 0; i < rightCount; i++) {
            const mol = this.rightMolecules[i];
            // 冷区分子运动较慢
            const jitter = (this.tempB - 10) * 0.05;
            const jx = mol.x + (Math.sin(Date.now() * 0.003 + mol.phase) * jitter);
            const jy = mol.y + (Math.cos(Date.now() * 0.002 + mol.phase) * jitter);
            
            this.ctx.beginPath();
            this.ctx.arc(jx, jy, 10, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(120, 150, 255, 0.7)';
            this.ctx.fill();
            this.ctx.strokeStyle = 'rgba(80, 100, 255, 0.9)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
        
        // 区域标签
        this.ctx.fillStyle = 'rgba(255, 100, 100, 0.8)';
        this.ctx.font = 'bold 16px Microsoft YaHei';
        this.ctx.fillText(`A区（${this.tempA}°C）`, this.width * 0.15, 40);
        this.ctx.fillText(`密度: ${leftDensity.toFixed(2)}`, this.width * 0.15, 65);
        
        this.ctx.fillStyle = 'rgba(100, 150, 255, 0.8)';
        this.ctx.fillText(`B区（${this.tempB}°C）`, this.width * 0.65, 40);
        this.ctx.fillText(`密度: ${rightDensity.toFixed(2)}`, this.width * 0.65, 65);
        
        // 说明文字
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        this.ctx.font = '14px Microsoft YaHei';
        this.ctx.fillText('温度高 → 分子运动快 → 密度低', this.width * 0.1, this.height - 30);
        this.ctx.fillText('温度低 → 分子运动慢 → 密度高', this.width * 0.55, this.height - 30);
    }
    
    // 初始化分子位置
    initMolecules() {
        this.leftMolecules = [];
        this.rightMolecules = [];
        
        // 左侧区域分子
        for (let i = 0; i < 40; i++) {
            this.leftMolecules.push({
                x: this.width * 0.05 + Math.random() * this.width * 0.4,
                y: this.height * 0.15 + Math.random() * this.height * 0.6,
                phase: Math.random() * Math.PI * 2
            });
        }
        
        // 右侧区域分子
        for (let i = 0; i < 40; i++) {
            this.rightMolecules.push({
                x: this.width * 0.55 + Math.random() * this.width * 0.4,
                y: this.height * 0.15 + Math.random() * this.height * 0.6,
                phase: Math.random() * Math.PI * 2
            });
        }
        
        this.moleculesInitialized = true;
    }

    // 获取环流强度（用于UI显示）
    getFlowStrength() {
        const tempDiff = this.tempA - this.tempB;
        return Math.min(100, Math.max(0, tempDiff * 2.5));
    }

    // 获取气压值（模拟）
    getPressure(zone) {
        const basePressure = 1013;
        const tempDiff = this.tempA - this.tempB;

        if (zone === 'A') {
            return basePressure - tempDiff * 0.5;
        } else {
            return basePressure + tempDiff * 0.3;
        }
    }
}
