/**
 * 闽南古厝穿堂风 3D 场景
 * 使用 Three.js 加载 GLB 模型
 */
class Gutuo3DScene {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.model = null;
        this.particles = [];
        this.isRunning = false;
        this.animationId = null;
        
        this.init();
    }
    
    init() {
        // 创建场景
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // 天空蓝
        
        // 创建相机
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 5, 15);
        this.camera.lookAt(0, 2, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        // 添加光源
        this.addLights();
        
        // 添加地面
        this.addGround();
        
        // 加载模型
        this.loadModel();
        
        // 创建气流粒子
        this.createParticles();
        
        // 添加轨道控制器（如果可用）
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.target.set(0, 2, 0);
        }
        
        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
    }
    
    addLights() {
        // 环境光 - 增强亮度
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
        this.scene.add(ambientLight);
        
        // 主光源（太阳光）- 增强亮度
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
        directionalLight.position.set(10, 30, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
        
        // 补光 - 从多个方向
        const fillLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        fillLight1.position.set(-10, 20, -10);
        this.scene.add(fillLight1);
        
        const fillLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
        fillLight2.position.set(0, 10, 20);
        this.scene.add(fillLight2);
        
        // 半球光 - 模拟天空和地面反射
        const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x8B7355, 0.8);
        this.scene.add(hemiLight);
    }
    
    addGround() {
        const groundGeometry = new THREE.PlaneGeometry(50, 50);
        const groundMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x8B7355,
            roughness: 0.8
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        // 添加水池（天井水池）
        this.addPool();
    }
    
    addPool() {
        // 水池边框（石材）
        const poolBorderGeometry = new THREE.BoxGeometry(3, 0.3, 4);
        const poolBorderMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x808080,
            roughness: 0.6
        });
        const poolBorder = new THREE.Mesh(poolBorderGeometry, poolBorderMaterial);
        poolBorder.position.set(-6, 0.15, 0);  // 往左90度位置
        poolBorder.receiveShadow = true;
        poolBorder.castShadow = true;
        this.scene.add(poolBorder);
        
        // 水面
        const waterGeometry = new THREE.PlaneGeometry(2.6, 3.6);
        const waterMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x4A90D9,
            transparent: true,
            opacity: 0.7,
            roughness: 0.1,
            metalness: 0.3
        });
        const water = new THREE.Mesh(waterGeometry, waterMaterial);
        water.rotation.x = -Math.PI / 2;
        water.position.set(-6, 0.31, 0);
        this.scene.add(water);
        
        // 保存水面引用用于动画
        this.water = water;
    }
    
    loadModel() {
        // 使用 GLTFLoader 加载模型
        const loader = new THREE.GLTFLoader();
        
        loader.load(
            'gutuo.glb',
            (gltf) => {
                this.model = gltf.scene;
                
                // 计算模型边界盒，自动调整大小
                const box = new THREE.Box3().setFromObject(this.model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                // 根据模型大小自动缩放，目标大小约10个单位
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 10 / maxDim;
                this.model.scale.set(scale, scale, scale);
                
                // 将模型放置在地面上
                this.model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
                
                // 模型向右旋转90度（绕Y轴）
                this.model.rotation.y = -Math.PI / 2;
                
                // 处理材质，确保正确显示
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        
                        // 如果材质太暗，调整材质属性
                        if (child.material) {
                            // 确保材质响应光照
                            if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                                child.material.roughness = Math.min(child.material.roughness, 0.8);
                                child.material.metalness = Math.min(child.material.metalness, 0.3);
                            }
                            child.material.needsUpdate = true;
                        }
                    }
                });
                
                this.scene.add(this.model);
                
                // 调整相机位置以适应模型
                this.camera.position.set(15, 10, 15);
                this.camera.lookAt(0, 3, 0);
                if (this.controls) {
                    this.controls.target.set(0, 3, 0);
                }
                
                console.log('古厝模型加载成功，尺寸:', size, '缩放:', scale);
            },
            (progress) => {
                console.log('加载进度:', (progress.loaded / progress.total * 100).toFixed(1) + '%');
            },
            (error) => {
                console.error('模型加载失败:', error);
                // 加载失败时显示简单的替代几何体
                this.createFallbackBuilding();
            }
        );
    }
    
    createFallbackBuilding() {
        // 如果模型加载失败，创建简单的建筑替代
        const buildingGroup = new THREE.Group();
        
        // 主体
        const bodyGeometry = new THREE.BoxGeometry(8, 4, 6);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xD2691E });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 2;
        body.castShadow = true;
        buildingGroup.add(body);
        
        // 屋顶
        const roofGeometry = new THREE.ConeGeometry(6, 2, 4);
        const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x8B0000 });
        const roof = new THREE.Mesh(roofGeometry, roofMaterial);
        roof.position.y = 5;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        buildingGroup.add(roof);
        
        this.scene.add(buildingGroup);
    }
    
    createParticles() {
        // 创建气流粒子 - 环流效果
        const particleCount = 120;
        const particleGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const particleMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00FFFF,
            transparent: true,
            opacity: 0.8
        });
        
        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(particleGeometry, particleMaterial.clone());
            
            // 随机分配到不同的环流路径
            const pathType = Math.floor(Math.random() * 4); // 0-3 四个方向
            particle.userData = {
                speed: 0.015 + Math.random() * 0.01,
                phase: Math.random(), // 0-1 表示在环流路径上的位置
                pathType: pathType,   // 环流方向：0=前, 1=后, 2=左, 3=右
                offset: (Math.random() - 0.5) * 2 // 随机偏移
            };
            
            this.updateParticlePosition(particle);
            this.particles.push(particle);
            this.scene.add(particle);
        }
        
        // 添加天井中心上升气流指示箭头
        this.addRisingArrow();
    }
    
    addRisingArrow() {
        // 在天井中心添加红色上升箭头
        const arrowGroup = new THREE.Group();
        
        // 箭头杆
        const shaftGeometry = new THREE.CylinderGeometry(0.1, 0.1, 4, 8);
        const shaftMaterial = new THREE.MeshBasicMaterial({ color: 0xFF0000 });
        const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
        shaft.position.y = 2;
        arrowGroup.add(shaft);
        
        // 箭头头部
        const headGeometry = new THREE.ConeGeometry(0.3, 0.8, 8);
        const headMaterial = new THREE.MeshBasicMaterial({ color: 0xFF0000 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 4.4;
        arrowGroup.add(head);
        
        // 放置在天井中心位置
        arrowGroup.position.set(0, 2, 0);
        this.scene.add(arrowGroup);
        this.risingArrow = arrowGroup;
    }
    
    updateParticlePosition(particle) {
        const data = particle.userData;
        const phase = data.phase;
        const offset = data.offset;
        
        // 天井中心位置
        const centerX = 0;
        const centerZ = 0;
        const radius = 6; // 环流半径
        const maxHeight = 8; // 最高点
        const minHeight = 0.5; // 最低点（地面附近）
        
        // 环流路径：底部进入 → 天井上升 → 高空扩散 → 下降回到底部
        if (phase < 0.3) {
            // 阶段1：从四周底部向天井中心流动
            const t = phase / 0.3;
            const angle = data.pathType * Math.PI / 2 + Math.PI; // 从四个方向进入
            const r = radius * (1 - t);
            particle.position.x = centerX + Math.cos(angle) * r + offset * 0.3;
            particle.position.z = centerZ + Math.sin(angle) * r + offset * 0.3;
            particle.position.y = minHeight + t * 0.5;
        } else if (phase < 0.5) {
            // 阶段2：在天井中心上升
            const t = (phase - 0.3) / 0.2;
            particle.position.x = centerX + offset * 0.2;
            particle.position.z = centerZ + offset * 0.2;
            particle.position.y = minHeight + 0.5 + t * (maxHeight - minHeight - 0.5);
        } else if (phase < 0.8) {
            // 阶段3：在高空向四周扩散
            const t = (phase - 0.5) / 0.3;
            const angle = data.pathType * Math.PI / 2;
            const r = t * radius;
            particle.position.x = centerX + Math.cos(angle) * r + offset * 0.3;
            particle.position.z = centerZ + Math.sin(angle) * r + offset * 0.3;
            particle.position.y = maxHeight - t * 1;
        } else {
            // 阶段4：在四周下降
            const t = (phase - 0.8) / 0.2;
            const angle = data.pathType * Math.PI / 2;
            particle.position.x = centerX + Math.cos(angle) * radius + offset * 0.3;
            particle.position.z = centerZ + Math.sin(angle) * radius + offset * 0.3;
            particle.position.y = maxHeight - 1 - t * (maxHeight - minHeight - 1);
        }
    }
    
    updateParticles() {
        this.particles.forEach(particle => {
            const data = particle.userData;
            
            // 更新相位（沿环流路径前进）
            data.phase += data.speed * 0.02;
            if (data.phase >= 1) {
                data.phase = 0;
            }
            
            // 更新位置
            this.updateParticlePosition(particle);
        });
        
        // 箭头轻微动画
        if (this.risingArrow) {
            this.risingArrow.position.y = 2 + Math.sin(Date.now() * 0.003) * 0.2;
        }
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
        
        // 清理资源
        this.particles.forEach(p => {
            p.geometry.dispose();
            p.material.dispose();
            this.scene.remove(p);
        });
        
        if (this.model) {
            this.scene.remove(this.model);
        }
        
        this.renderer.dispose();
        this.container.removeChild(this.renderer.domElement);
    }
}
