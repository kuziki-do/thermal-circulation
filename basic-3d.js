/**
 * 基础热力环流 3D 场景
 * 包含可拖拽的酒精灯和冰块模型
 */
class Basic3DScene {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.lamp = null;  // 酒精灯
        this.ice = null;   // 冰块
        this.particles = [];
        this.isRunning = false;
        this.animationId = null;
        
        // 温度参数
        this.hotTemp = 20;   // 酒精灯温度（热源）
        this.coldTemp = 0;   // 冰块温度（冷源）
        this.speedMultiplier = 1.0;  // 速度倍率，20度温差=1.0
        
        // 拖拽相关
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.isDragging = false;
        this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        
        this.init();
    }
    
    // 设置温度，根据温差调整速度
    setTemperature(hotTemp, coldTemp) {
        this.hotTemp = hotTemp;
        this.coldTemp = coldTemp;
        const tempDiff = Math.abs(hotTemp - coldTemp);
        // 温差20度=1.0，每增加5度增加0.5
        // 20度=1.0, 25度=1.5, 30度=2.0, 35度=2.5...
        this.speedMultiplier = 1.0 + (tempDiff - 20) * 0.1;
        // 最小倍率0.5
        this.speedMultiplier = Math.max(0.5, this.speedMultiplier);
        console.log(`[Basic3D] setTemperature调用: 热源${hotTemp}°C, 冷源${coldTemp}°C, 温差${tempDiff}°C, 速度倍率${this.speedMultiplier.toFixed(1)}`);
    }
    
    // 设置视图模式
    setView(viewMode) {
        this.currentView = viewMode;
        console.log(`[Basic3D] 切换视图: ${viewMode}`);
        
        if (viewMode === 'pressure') {
            // 等压面视图：显示等压线
            this.showPressureLines();
            // 隐藏粒子
            this.particles.forEach(p => p.visible = false);
        } else {
            // 气流视图：显示粒子
            this.hidePressureLines();
            this.particles.forEach(p => p.visible = true);
        }
    }
    
    // 显示等压线
    showPressureLines() {
        if (this.pressureLines) return; // 已存在
        
        this.pressureLines = new THREE.Group();
        
        const boxWidth = 14;
        const boxBottom = 3;
        const boxTop = 11;
        
        // 创建等压线材质
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0x00ff00, linewidth: 2 });
        const lineMaterialRed = new THREE.LineBasicMaterial({ color: 0xff6666, linewidth: 2 });
        const lineMaterialBlue = new THREE.LineBasicMaterial({ color: 0x6666ff, linewidth: 2 });
        
        // 获取热源和冷源位置
        const hotX = this.lamp ? this.lamp.position.x : -5;
        const coldX = this.ice ? this.ice.position.x : 5;
        
        // 绘制弯曲的等压线（热源上方向上凸，冷源上方向下凹）
        for (let i = 0; i < 4; i++) {
            const baseY = boxBottom + 2 + i * 2;
            const points = [];
            
            for (let x = -boxWidth/2; x <= boxWidth/2; x += 0.5) {
                // 计算弯曲程度
                const distToHot = Math.abs(x - hotX);
                const distToCold = Math.abs(x - coldX);
                
                let yOffset = 0;
                if (distToHot < 4) {
                    yOffset = (4 - distToHot) * 0.15 * (1 - i * 0.2); // 热源上方向上凸
                }
                if (distToCold < 4) {
                    yOffset = -(4 - distToCold) * 0.15 * (1 - i * 0.2); // 冷源上方向下凹
                }
                
                points.push(new THREE.Vector3(x, baseY + yOffset, 0));
            }
            
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const line = new THREE.Line(geometry, i < 2 ? lineMaterialRed : lineMaterialBlue);
            this.pressureLines.add(line);
        }
        
        // 添加高低压标签（使用简单的球体标记）
        const highPressureGeom = new THREE.SphereGeometry(0.3, 16, 16);
        const lowPressureGeom = new THREE.SphereGeometry(0.3, 16, 16);
        const highMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const lowMat = new THREE.MeshBasicMaterial({ color: 0x0000ff });
        
        // 地面：热源低压，冷源高压
        const lowGround = new THREE.Mesh(lowPressureGeom, lowMat);
        lowGround.position.set(hotX, boxBottom + 1, 2);
        this.pressureLines.add(lowGround);
        
        const highGround = new THREE.Mesh(highPressureGeom, highMat);
        highGround.position.set(coldX, boxBottom + 1, 2);
        this.pressureLines.add(highGround);
        
        // 高空：热源高压，冷源低压
        const highHigh = new THREE.Mesh(highPressureGeom.clone(), highMat);
        highHigh.position.set(hotX, boxTop - 1, 2);
        this.pressureLines.add(highHigh);
        
        const lowHigh = new THREE.Mesh(lowPressureGeom.clone(), lowMat);
        lowHigh.position.set(coldX, boxTop - 1, 2);
        this.pressureLines.add(lowHigh);
        
        this.scene.add(this.pressureLines);
    }
    
    // 隐藏等压线
    hidePressureLines() {
        if (this.pressureLines) {
            this.scene.remove(this.pressureLines);
            this.pressureLines = null;
        }
    }
    
    init() {
        // 创建场景
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a2a3a);  // 深蓝灰色背景
        
        // 创建相机
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 6, 18);
        this.camera.lookAt(0, 3, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        // 添加光源
        this.addLights();
        
        // 添加实验台
        this.addTable();
        
        // 加载模型
        this.loadModels();
        
        // 创建气流粒子
        this.createParticles();
        
        // 添加轨道控制器
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.target.set(0, 3, 0);
        }
        
        // 添加拖拽事件
        this.addDragEvents();
        
        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
        
        // 添加提示
        this.addInstructions();
    }
    
    addLights() {
        // 环境光 - 大幅增强
        const ambientLight = new THREE.AmbientLight(0xffffff, 2.0);
        this.scene.add(ambientLight);
        
        // 主光源 - 增强
        const directionalLight = new THREE.DirectionalLight(0xffffff, 2.0);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);
        
        // 补光 - 多方向
        const fillLight1 = new THREE.DirectionalLight(0xffffff, 1.0);
        fillLight1.position.set(-10, 15, -10);
        this.scene.add(fillLight1);
        
        const fillLight2 = new THREE.DirectionalLight(0xffffff, 1.0);
        fillLight2.position.set(0, 10, 15);
        this.scene.add(fillLight2);
        
        const fillLight3 = new THREE.DirectionalLight(0xffffff, 0.8);
        fillLight3.position.set(0, -5, 0);
        this.scene.add(fillLight3);
        
        // 半球光
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.0);
        this.scene.add(hemiLight);
    }
    
    addTable() {
        // 实验台面 - 木质棕色
        const tableGeometry = new THREE.BoxGeometry(20, 0.5, 10);
        const tableMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x5c4033,  // 深木色
            roughness: 0.8
        });
        const table = new THREE.Mesh(tableGeometry, tableMaterial);
        table.position.set(0, -0.25, 0);
        table.receiveShadow = true;
        this.scene.add(table);
        
        // 玻璃箱体 - 使用6个面分别创建，更清晰
        this.createGlassBox();
    }
    
    createGlassBox() {
        const boxWidth = 14;
        const boxHeight = 8;  // 增加高度
        const boxDepth = 7;
        const glassThickness = 0.1;
        const boxBottom = 3;  // 玻璃箱底部高度（在模型上方）
        const boxY = boxBottom + boxHeight / 2; // 玻璃箱中心Y坐标
        
        const glassMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xaaddff,
            transparent: true,
            opacity: 0.2,
            roughness: 0.05,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        
        // 前面板（透明度更高，方便观察）
        const frontGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxWidth, boxHeight),
            new THREE.MeshStandardMaterial({ 
                color: 0xaaddff,
                transparent: true,
                opacity: 0.1,
                roughness: 0.05,
                side: THREE.DoubleSide
            })
        );
        frontGlass.position.set(0, boxY, boxDepth / 2);
        this.scene.add(frontGlass);
        
        // 后面板
        const backGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxWidth, boxHeight),
            glassMaterial.clone()
        );
        backGlass.position.set(0, boxY, -boxDepth / 2);
        this.scene.add(backGlass);
        
        // 左面板
        const leftGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxDepth, boxHeight),
            glassMaterial.clone()
        );
        leftGlass.rotation.y = Math.PI / 2;
        leftGlass.position.set(-boxWidth / 2, boxY, 0);
        this.scene.add(leftGlass);
        
        // 右面板
        const rightGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxDepth, boxHeight),
            glassMaterial.clone()
        );
        rightGlass.rotation.y = Math.PI / 2;
        rightGlass.position.set(boxWidth / 2, boxY, 0);
        this.scene.add(rightGlass);
        
        // 顶面板
        const topGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxWidth, boxDepth),
            glassMaterial.clone()
        );
        topGlass.rotation.x = Math.PI / 2;
        topGlass.position.set(0, boxBottom + boxHeight, 0);
        this.scene.add(topGlass);
        
        // 底面板（可选，让箱体更完整）
        const bottomGlass = new THREE.Mesh(
            new THREE.PlaneGeometry(boxWidth, boxDepth),
            glassMaterial.clone()
        );
        bottomGlass.rotation.x = Math.PI / 2;
        bottomGlass.position.set(0, boxBottom, 0);
        this.scene.add(bottomGlass);
        
        // 玻璃箱边框（金属框架）
        const frameMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x444444,
            roughness: 0.3,
            metalness: 0.8
        });
        const frameRadius = 0.08;
        
        const boxTop = boxBottom + boxHeight;
        
        // 创建12条边框
        const edges = [
            // 底部4条
            { start: [-boxWidth/2, boxBottom, -boxDepth/2], end: [boxWidth/2, boxBottom, -boxDepth/2] },
            { start: [-boxWidth/2, boxBottom, boxDepth/2], end: [boxWidth/2, boxBottom, boxDepth/2] },
            { start: [-boxWidth/2, boxBottom, -boxDepth/2], end: [-boxWidth/2, boxBottom, boxDepth/2] },
            { start: [boxWidth/2, boxBottom, -boxDepth/2], end: [boxWidth/2, boxBottom, boxDepth/2] },
            // 顶部4条
            { start: [-boxWidth/2, boxTop, -boxDepth/2], end: [boxWidth/2, boxTop, -boxDepth/2] },
            { start: [-boxWidth/2, boxTop, boxDepth/2], end: [boxWidth/2, boxTop, boxDepth/2] },
            { start: [-boxWidth/2, boxTop, -boxDepth/2], end: [-boxWidth/2, boxTop, boxDepth/2] },
            { start: [boxWidth/2, boxTop, -boxDepth/2], end: [boxWidth/2, boxTop, boxDepth/2] },
            // 竖直4条
            { start: [-boxWidth/2, boxBottom, -boxDepth/2], end: [-boxWidth/2, boxTop, -boxDepth/2] },
            { start: [boxWidth/2, boxBottom, -boxDepth/2], end: [boxWidth/2, boxTop, -boxDepth/2] },
            { start: [-boxWidth/2, boxBottom, boxDepth/2], end: [-boxWidth/2, boxTop, boxDepth/2] },
            { start: [boxWidth/2, boxBottom, boxDepth/2], end: [boxWidth/2, boxTop, boxDepth/2] },
        ];
        
        edges.forEach(edge => {
            const start = new THREE.Vector3(...edge.start);
            const end = new THREE.Vector3(...edge.end);
            const length = start.distanceTo(end);
            const mid = start.clone().add(end).multiplyScalar(0.5);
            
            const frameGeom = new THREE.CylinderGeometry(frameRadius, frameRadius, length, 8);
            const frame = new THREE.Mesh(frameGeom, frameMaterial);
            frame.position.copy(mid);
            
            // 计算旋转
            const direction = end.clone().sub(start).normalize();
            if (Math.abs(direction.y) < 0.99) {
                const axis = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
                const angle = Math.acos(direction.y);
                frame.setRotationFromAxisAngle(axis, angle);
            }
            
            this.scene.add(frame);
        });
    }
    
    createFlame() {
        // 火焰组
        this.flameGroup = new THREE.Group();
        
        // 内焰（蓝色）
        const innerFlameGeom = new THREE.ConeGeometry(0.15, 0.4, 8);
        const innerFlameMat = new THREE.MeshBasicMaterial({
            color: 0x4444ff,
            transparent: true,
            opacity: 0.9
        });
        this.innerFlame = new THREE.Mesh(innerFlameGeom, innerFlameMat);
        this.innerFlame.position.y = 0.2;
        this.flameGroup.add(this.innerFlame);
        
        // 外焰（橙黄色）
        const outerFlameGeom = new THREE.ConeGeometry(0.25, 0.7, 8);
        const outerFlameMat = new THREE.MeshBasicMaterial({
            color: 0xff6600,
            transparent: true,
            opacity: 0.7
        });
        this.outerFlame = new THREE.Mesh(outerFlameGeom, outerFlameMat);
        this.outerFlame.position.y = 0.35;
        this.flameGroup.add(this.outerFlame);
        
        // 火焰尖端（黄色）
        const tipFlameGeom = new THREE.ConeGeometry(0.1, 0.3, 8);
        const tipFlameMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.8
        });
        this.tipFlame = new THREE.Mesh(tipFlameGeom, tipFlameMat);
        this.tipFlame.position.y = 0.55;
        this.flameGroup.add(this.tipFlame);
        
        // 火焰光源
        this.flameLight = new THREE.PointLight(0xff6600, 1, 5);
        this.flameLight.position.y = 0.3;
        this.flameGroup.add(this.flameLight);
        
        // 将火焰添加到酒精灯上方
        this.flameGroup.position.set(-5, 2.2, 0);
        this.scene.add(this.flameGroup);
    }
    
    updateFlame() {
        if (!this.flameGroup || !this.lamp) return;
        
        const time = Date.now() * 0.005;
        
        // 火焰跟随酒精灯位置
        this.flameGroup.position.x = this.lamp.position.x;
        this.flameGroup.position.z = this.lamp.position.z;
        
        // 火焰摇曳动画
        if (this.outerFlame) {
            this.outerFlame.scale.x = 1 + Math.sin(time * 3) * 0.1;
            this.outerFlame.scale.z = 1 + Math.cos(time * 2.5) * 0.1;
            this.outerFlame.scale.y = 1 + Math.sin(time * 4) * 0.05;
        }
        
        if (this.innerFlame) {
            this.innerFlame.scale.x = 1 + Math.sin(time * 4) * 0.08;
            this.innerFlame.scale.z = 1 + Math.cos(time * 3.5) * 0.08;
        }
        
        if (this.tipFlame) {
            this.tipFlame.scale.y = 1 + Math.sin(time * 5) * 0.15;
            this.tipFlame.position.x = Math.sin(time * 3) * 0.02;
            this.tipFlame.position.z = Math.cos(time * 2.5) * 0.02;
        }
        
        // 光源闪烁
        if (this.flameLight) {
            this.flameLight.intensity = 1 + Math.sin(time * 6) * 0.3;
        }
    }
    
    loadModels() {
        const loader = new THREE.GLTFLoader();
        
        // 加载酒精灯
        loader.load(
            'lamp.glb',
            (gltf) => {
                this.lamp = gltf.scene;
                this.setupModel(this.lamp, -5, 'lamp');
                // 添加火焰
                this.createFlame();
                console.log('酒精灯模型加载成功');
            },
            null,
            (error) => console.error('酒精灯加载失败:', error)
        );
        
        // 加载冰块
        loader.load(
            'ice.glb',
            (gltf) => {
                this.ice = gltf.scene;
                this.setupModel(this.ice, 5, 'ice');
                console.log('冰块模型加载成功');
            },
            null,
            (error) => console.error('冰块加载失败:', error)
        );
    }
    
    setupModel(model, xPos, type) {
        // 计算边界盒
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        
        // 缩放到合适大小
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2 / maxDim;
        model.scale.set(scale, scale, scale);
        
        // 放置位置
        model.position.set(xPos, -box.min.y * scale, 0);
        
        // 标记为可拖拽
        model.userData.draggable = true;
        model.userData.type = type;
        
        // 处理材质 - 提高亮度
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.userData.draggable = true;
                child.userData.type = type;
                child.userData.parentModel = model;
                
                // 调整材质使其更亮
                if (child.material) {
                    if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                        child.material.roughness = Math.min(child.material.roughness, 0.6);
                        child.material.metalness = Math.min(child.material.metalness, 0.2);
                        // 如果颜色太暗，提亮
                        if (child.material.color) {
                            const color = child.material.color;
                            const brightness = (color.r + color.g + color.b) / 3;
                            if (brightness < 0.3) {
                                child.material.color.setRGB(
                                    Math.min(1, color.r + 0.3),
                                    Math.min(1, color.g + 0.3),
                                    Math.min(1, color.b + 0.3)
                                );
                            }
                        }
                    }
                    child.material.needsUpdate = true;
                }
            }
        });
        
        // 添加一个透明的点击区域（包围盒）使拖拽更容易
        const hitBoxSize = new THREE.Vector3();
        new THREE.Box3().setFromObject(model).getSize(hitBoxSize);
        const hitBoxGeom = new THREE.BoxGeometry(
            Math.max(hitBoxSize.x, 1.5),
            Math.max(hitBoxSize.y, 1.5),
            Math.max(hitBoxSize.z, 1.5)
        );
        const hitBoxMat = new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false
        });
        const hitBox = new THREE.Mesh(hitBoxGeom, hitBoxMat);
        hitBox.position.y = hitBoxSize.y / 2;
        hitBox.userData.isHitBox = true;
        hitBox.userData.parentModel = model;
        model.add(hitBox);
        
        this.scene.add(model);
        
        console.log(`${type} 模型设置完成，位置:`, model.position);
    }

    
    addDragEvents() {
        const domElement = this.renderer.domElement;
        
        domElement.addEventListener('pointerdown', (e) => this.onPointerDown(e));
        domElement.addEventListener('pointermove', (e) => this.onPointerMove(e));
        domElement.addEventListener('pointerup', (e) => this.onPointerUp(e));
    }
    
    onPointerDown(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 检测点击的物体 - 包括火焰组和hitBox
        const allMeshes = [];
        if (this.lamp) {
            this.lamp.traverse(child => {
                if (child.isMesh) allMeshes.push(child);
            });
        }
        if (this.ice) {
            this.ice.traverse(child => {
                if (child.isMesh) allMeshes.push(child);
            });
        }
        // 添加火焰组的mesh
        if (this.flameGroup) {
            this.flameGroup.traverse(child => {
                if (child.isMesh) {
                    child.userData.isFlame = true;
                    allMeshes.push(child);
                }
            });
        }
        
        console.log('点击检测 - 可检测物体数量:', allMeshes.length, 'lamp:', !!this.lamp, 'ice:', !!this.ice);
        
        const intersects = this.raycaster.intersectObjects(allMeshes, false);
        console.log('射线检测结果:', intersects.length);
        
        if (intersects.length > 0) {
            const hitObject = intersects[0].object;
            console.log('点击到:', hitObject.name || hitObject.type, hitObject.userData);
            
            // 如果点击的是火焰，选中酒精灯
            if (hitObject.userData.isFlame) {
                this.selectedObject = this.lamp;
            } 
            // 如果点击的是hitBox，获取其父模型
            else if (hitObject.userData.isHitBox && hitObject.userData.parentModel) {
                this.selectedObject = hitObject.userData.parentModel;
            }
            else {
                // 向上查找到lamp或ice
                let obj = hitObject;
                while (obj) {
                    if (obj === this.lamp) {
                        this.selectedObject = this.lamp;
                        break;
                    }
                    if (obj === this.ice) {
                        this.selectedObject = this.ice;
                        break;
                    }
                    obj = obj.parent;
                }
            }
            
            if (this.selectedObject) {
                this.isDragging = true;
                // 禁用轨道控制器
                if (this.controls) this.controls.enabled = false;
                
                // 设置拖拽平面（在物体当前Y位置）
                this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.selectedObject.position.y);
                
                // 高亮
                this.highlightObject(this.selectedObject, true);
                
                console.log('开始拖拽:', this.selectedObject === this.lamp ? '酒精灯' : '冰块');
            }
        }
    }
    
    highlightObject(obj, highlight) {
        if (!obj) return;
        obj.traverse(child => {
            if (child.isMesh && child.material) {
                if (highlight) {
                    if (!child.material.emissive) return;
                    child.material.emissive.setHex(0x333333);
                } else {
                    if (!child.material.emissive) return;
                    child.material.emissive.setHex(0x000000);
                }
            }
        });
    }
    
    onPointerMove(event) {
        if (!this.isDragging || !this.selectedObject) return;
        
        event.preventDefault();
        
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 计算与平面的交点
        const intersectPoint = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.plane, intersectPoint)) {
            // 限制在实验台范围内
            const limitX = 7;
            const limitZ = 3.5;
            
            const newX = Math.max(-limitX, Math.min(limitX, intersectPoint.x));
            const newZ = Math.max(-limitZ, Math.min(limitZ, intersectPoint.z));
            
            this.selectedObject.position.x = newX;
            this.selectedObject.position.z = newZ;
            
            // 如果拖拽的是酒精灯，火焰跟随
            if (this.selectedObject === this.lamp && this.flameGroup) {
                this.flameGroup.position.x = newX;
                this.flameGroup.position.z = newZ;
            }
        }
    }
    
    onPointerUp(event) {
        if (this.selectedObject) {
            this.highlightObject(this.selectedObject, false);
            console.log('结束拖拽');
        }
        this.isDragging = false;
        this.selectedObject = null;
        // 重新启用轨道控制器
        if (this.controls) this.controls.enabled = true;
    }
    
    createParticles() {
        // 玻璃箱尺寸参数
        const boxWidth = 14;
        const boxHeight = 8;
        const boxDepth = 7;
        const boxBottom = 3;
        
        const particleCount = 150;
        const particleGeometry = new THREE.SphereGeometry(0.08, 8, 8);
        const particleMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00FFFF,
            transparent: true,
            opacity: 0.8
        });
        
        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(particleGeometry, particleMaterial.clone());
            
            // 在玻璃箱内均匀分布
            particle.position.set(
                (Math.random() - 0.5) * (boxWidth - 1),  // X: -6.5 到 6.5
                boxBottom + 0.5 + Math.random() * (boxHeight - 1),  // Y: 3.5 到 10.5
                (Math.random() - 0.5) * (boxDepth - 1)   // Z: -3 到 3
            );
            
            particle.userData = {
                speed: 0.01 + Math.random() * 0.005,
                phase: Math.random() * Math.PI * 2
            };
            
            this.particles.push(particle);
            this.scene.add(particle);
        }
    }
    
    updateParticles() {
        if (!this.lamp || !this.ice) return;
        
        const lampPos = this.lamp.position;
        const icePos = this.ice.position;
        const time = Date.now() * 0.001;
        
        // 每秒输出一次调试信息
        if (Math.floor(time) !== this._lastDebugTime) {
            this._lastDebugTime = Math.floor(time);
            console.log('当前速度倍率:', this.speedMultiplier);
        }
        
        // 玻璃箱边界
        const boxBottom = 3.2;
        const boxTop = 10.8;
        const midHeight = (boxBottom + boxTop) / 2;  // 中间高度约7
        
        // 根据酒精灯和冰块的实际位置确定热区和冷区
        const hotX = lampPos.x;  // 热源位置
        const coldX = icePos.x;  // 冷源位置
        
        this.particles.forEach(particle => {
            const data = particle.userData;
            const px = particle.position.x;
            const py = particle.position.y;
            
            // 计算到酒精灯和冰块的水平距离
            const distToLamp = Math.abs(px - hotX);
            const distToIce = Math.abs(px - coldX);
            
            // 热力环流逻辑 - 根据热源和冷源位置动态调整
            // 热源上升 -> 顶部从热到冷 -> 冷源下降 -> 底部从冷到热
            // 应用速度倍率
            const speed = data.speed * this.speedMultiplier;
            
            if (distToLamp < 1) {
                // 靠近酒精灯（热源）：上升
                particle.position.y += speed * 2;
                // 到达顶部后向冷源方向移动
                if (py >= boxTop - 0.5) {
                    particle.position.x += (coldX > hotX ? 1 : -1) * speed;
                }
            } else if (distToIce < 1) {
                // 靠近冰块（冷源）：下降
                particle.position.y -= speed * 2;
                // 到达底部后向热源方向移动
                if (py <= boxBottom + 0.5) {
                    particle.position.x += (hotX > coldX ? 1 : -1) * speed;
                }
            } else if (py > midHeight) {
                // 顶部：从热源向冷源水平移动
                particle.position.x += (coldX > hotX ? 1 : -1) * speed * 1.5;
            } else {
                // 底部：从冷源向热源水平移动
                particle.position.x += (hotX > coldX ? 1 : -1) * speed * 1.5;
            }
            
            // 轻微波动
            particle.position.z += Math.sin(time + data.phase) * 0.003;
            
            // 边界检查（限制在玻璃箱内）
            if (particle.position.y > boxTop) {
                particle.position.y = boxTop;
            }
            if (particle.position.y < boxBottom) {
                particle.position.y = boxBottom;
            }
            if (particle.position.x > 6.5) {
                particle.position.x = 6.5;
            }
            if (particle.position.x < -6.5) {
                particle.position.x = -6.5;
            }
            if (particle.position.z > 3) particle.position.z = 3;
            if (particle.position.z < -3) particle.position.z = -3;
        });
    }

    
    addInstructions() {
        const instructions = document.createElement('div');
        instructions.id = 'dragInstructions';
        instructions.innerHTML = '💡 点击选中酒精灯或冰块，然后按住拖动';
        instructions.style.cssText = `
            position: absolute;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            padding: 10px 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            border-radius: 20px;
            font-size: 14px;
            z-index: 100;
            pointer-events: none;
        `;
        this.container.appendChild(instructions);
        this.instructions = instructions;
    }
    
    start() {
        this.isRunning = true;
        this.animate();
    }
    
    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    animate() {
        if (!this.isRunning) return;
        
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // 更新粒子
        this.updateParticles();
        
        // 更新火焰
        this.updateFlame();
        
        // 更新控制器
        if (this.controls) {
            this.controls.update();
        }
        
        // 渲染
        this.renderer.render(this.scene, this.camera);
    }
    
    onResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }
    
    dispose() {
        this.stop();
        
        // 清理粒子
        this.particles.forEach(p => {
            p.geometry.dispose();
            p.material.dispose();
            this.scene.remove(p);
        });
        
        if (this.lamp) this.scene.remove(this.lamp);
        if (this.ice) this.scene.remove(this.ice);
        
        // 移除提示
        if (this.instructions && this.instructions.parentNode) {
            this.instructions.parentNode.removeChild(this.instructions);
        }
        
        this.renderer.dispose();
        if (this.renderer.domElement.parentNode) {
            this.container.removeChild(this.renderer.domElement);
        }
    }
}
