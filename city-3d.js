/**
 * 城市热岛效应 3D 场景
 * 城市中心温度高，形成低压，郊区空气向城市流动
 */
class City3DScene {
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
        this.scene.background = new THREE.Color(0x87CEEB); // 天蓝色
        
        // 创建相机
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 12, 20);
        this.camera.lookAt(0, 0, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        // 添加光源
        this.addLights();
        
        // 加载城市模型
        this.loadModel();
        
        // 添加轨道控制器
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.target.set(0, 0, 0);
        }
        
        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
        
        // 添加说明
        this.addInfo();
    }
    
    addLights() {
        // 环境光 - 适中
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
        this.scene.add(ambientLight);
        
        // 主光源
        const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
        mainLight.position.set(10, 20, 10);
        mainLight.castShadow = true;
        this.scene.add(mainLight);
        
        // 补光
        const fillLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        fillLight1.position.set(-10, 15, -10);
        this.scene.add(fillLight1);
        
        const fillLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
        fillLight2.position.set(0, 10, 15);
        this.scene.add(fillLight2);
        
        // 半球光
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
        this.scene.add(hemiLight);
        
        // 太阳
        const sunGeom = new THREE.SphereGeometry(1.5, 32, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xFFD700 });
        const sun = new THREE.Mesh(sunGeom, sunMat);
        sun.position.set(15, 15, -10);
        this.scene.add(sun);
        
        // 添加绿色平台（郊区）
        this.createGreenPlatform();
    }
    
    createGreenPlatform() {
        // 大的绿色平台代表郊区
        const platformGeom = new THREE.BoxGeometry(30, 0.5, 30);
        const platformMat = new THREE.MeshStandardMaterial({ 
            color: 0x228B22, // 森林绿
            roughness: 0.8
        });
        const platform = new THREE.Mesh(platformGeom, platformMat);
        platform.position.set(0, -0.25, 0);
        platform.receiveShadow = true;
        this.scene.add(platform);
        
        // 在郊区添加树木
        this.createTrees();
    }
    
    createTrees() {
        const loader = new THREE.GLTFLoader();
        
        // 树木位置
        const treePositions = [
            // 左侧郊区
            [-10, 0, -5], [-12, 0, 0], [-10, 0, 5], [-11, 0, -8], [-13, 0, 3],
            [-9, 0, -2], [-11, 0, 7], [-12, 0, -3],
            // 右侧郊区
            [10, 0, -5], [12, 0, 0], [10, 0, 5], [11, 0, -8], [13, 0, 3],
            [9, 0, -2], [11, 0, 7], [12, 0, -3],
            // 前后郊区
            [-5, 0, 10], [0, 0, 12], [5, 0, 10], [-3, 0, 11],
            [-5, 0, -10], [0, 0, -12], [5, 0, -10], [3, 0, -11]
        ];
        
        // 加载树模型
        loader.load(
            'tree.glb',
            (gltf) => {
                const treeModel = gltf.scene;
                
                // 计算树模型大小
                const box = new THREE.Box3().setFromObject(treeModel);
                const size = box.getSize(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 1.5 / maxDim; // 缩放到合适大小
                
                treePositions.forEach(pos => {
                    const tree = treeModel.clone();
                    tree.scale.set(scale, scale, scale);
                    
                    // 计算树模型底部偏移，放置在平台上
                    const treeBox = new THREE.Box3().setFromObject(tree);
                    tree.position.set(pos[0], -treeBox.min.y, pos[2]);
                    
                    // 处理材质 - 提高亮度
                    tree.traverse((child) => {
                        if (child.isMesh && child.material) {
                            child.castShadow = true;
                            if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                                child.material.roughness = 0.5;
                                // 提亮颜色
                                if (child.material.color) {
                                    const c = child.material.color;
                                    child.material.color.setRGB(
                                        Math.min(1, c.r * 1.8 + 0.2),
                                        Math.min(1, c.g * 1.8 + 0.2),
                                        Math.min(1, c.b * 1.8 + 0.2)
                                    );
                                }
                            }
                            child.material.needsUpdate = true;
                        }
                    });
                    
                    this.scene.add(tree);
                });
                
                console.log('树木模型加载成功');
            },
            null,
            (error) => {
                console.error('树木模型加载失败:', error);
                // 加载失败时使用简单几何体
                this.createSimpleTrees(treePositions);
            }
        );
    }
    
    createSimpleTrees(treePositions) {
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228B22 });
        
        treePositions.forEach(pos => {
            const trunkGeom = new THREE.CylinderGeometry(0.15, 0.2, 1, 8);
            const trunk = new THREE.Mesh(trunkGeom, trunkMat);
            trunk.position.set(pos[0], 0.5, pos[2]);
            trunk.castShadow = true;
            this.scene.add(trunk);
            
            const leavesGeom = new THREE.ConeGeometry(0.8, 1.5, 8);
            const leaves = new THREE.Mesh(leavesGeom, leavesMat);
            leaves.position.set(pos[0], 1.5, pos[2]);
            leaves.castShadow = true;
            this.scene.add(leaves);
        });
    }
    
    loadModel() {
        const loader = new THREE.GLTFLoader();
        
        loader.load(
            'city.glb',
            (gltf) => {
                this.model = gltf.scene;
                
                // 计算边界盒
                const box = new THREE.Box3().setFromObject(this.model);
                const size = box.getSize(new THREE.Vector3());
                
                // 缩放到合适大小
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 10 / maxDim;
                this.model.scale.set(scale, scale, scale);
                
                // 重新计算缩放后的边界盒
                const scaledBox = new THREE.Box3().setFromObject(this.model);
                
                // 放置在平台上方，底部对齐平台顶部
                this.model.position.set(0, -scaledBox.min.y, 0);
                
                // 处理材质 - 提高亮度
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        if (child.material) {
                            if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                                child.material.roughness = 0.5;
                                child.material.metalness = 0.1;
                                // 提亮颜色
                                if (child.material.color) {
                                    const c = child.material.color;
                                    child.material.color.setRGB(
                                        Math.min(1, c.r * 1.5 + 0.2),
                                        Math.min(1, c.g * 1.5 + 0.2),
                                        Math.min(1, c.b * 1.5 + 0.2)
                                    );
                                }
                            }
                            child.material.needsUpdate = true;
                        }
                    }
                });
                
                this.scene.add(this.model);
                console.log('城市模型加载成功');
                
                // 模型加载后创建粒子
                this.createParticles();
            },
            (progress) => {
                if (progress.total > 0) {
                    console.log('加载进度:', (progress.loaded / progress.total * 100).toFixed(1) + '%');
                }
            },
            (error) => {
                console.error('城市模型加载失败:', error);
                this.createParticles();
            }
        );
    }

    
    createParticles() {
        const particleCount = 120;
        const particleGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        
        // 城市热岛环流：
        // 1. 城市中心上升
        // 2. 高空向两侧郊区流动
        // 3. 郊区下沉
        // 4. 近地面从郊区流向城市
        
        // 左侧环流
        for (let i = 0; i < particleCount / 2; i++) {
            const material = new THREE.MeshBasicMaterial({ 
                color: 0xff6666,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(particleGeometry, material);
            
            const angle = Math.random() * Math.PI * 2;
            particle.userData = {
                side: 'left',
                angle: angle,
                speed: 0.006 + Math.random() * 0.003,
                phase: Math.random() * Math.PI * 2
            };
            
            this.updateParticlePosition(particle);
            this.particles.push(particle);
            this.scene.add(particle);
        }
        
        // 右侧环流
        for (let i = 0; i < particleCount / 2; i++) {
            const material = new THREE.MeshBasicMaterial({ 
                color: 0xff6666,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(particleGeometry, material);
            
            const angle = Math.random() * Math.PI * 2;
            particle.userData = {
                side: 'right',
                angle: angle,
                speed: 0.006 + Math.random() * 0.003,
                phase: Math.random() * Math.PI * 2
            };
            
            this.updateParticlePosition(particle);
            this.particles.push(particle);
            this.scene.add(particle);
        }
    }
    
    updateParticlePosition(particle) {
        const data = particle.userData;
        const angle = data.angle;
        
        // 椭圆环流参数 - 扩大到树的位置
        const radiusX = 6;   // 水平半径（半边）
        const radiusY = 5;   // 垂直半径
        const centerY = 5;   // 环流中心高度
        
        let x, y, z;
        
        // 使用标准椭圆公式，左右两侧对称
        // 左侧中心在 x=-6，右侧中心在 x=6
        if (data.side === 'left') {
            // 左侧环流中心
            x = -radiusX + Math.cos(angle) * radiusX;
            y = centerY + Math.sin(angle) * radiusY;
        } else {
            // 右侧环流中心
            x = radiusX + Math.cos(angle) * radiusX;
            y = centerY + Math.sin(angle) * radiusY;
        }
        
        z = Math.sin(angle * 2 + data.phase) * 0.5;
        
        particle.position.set(x, y, z);
    }
    
    updateParticles() {
        this.particles.forEach((particle, index) => {
            const data = particle.userData;
            
            // 参考山谷风：通过direction控制旋转方向
            // 左侧逆时针(direction=1)：城市上升->高空向左->郊区下沉->地面向右
            // 右侧顺时针(direction=-1)：城市上升->高空向右->郊区下沉->地面向左
            const direction = data.side === 'left' ? 1 : -1;
            
            data.angle += data.speed * direction;
            
            if (data.angle > Math.PI * 2) data.angle -= Math.PI * 2;
            if (data.angle < 0) data.angle += Math.PI * 2;
            
            this.updateParticlePosition(particle);
            
            // 调试：每秒输出一次右侧第一个粒子的位置
            if (data.side === 'right' && index === 60 && Math.floor(Date.now() / 1000) !== this._lastDebugTime) {
                this._lastDebugTime = Math.floor(Date.now() / 1000);
                console.log(`右侧粒子 angle=${data.angle.toFixed(2)}, x=${particle.position.x.toFixed(2)}, y=${particle.position.y.toFixed(2)}`);
            }
        });
    }
    
    addInfo() {
        const info = document.createElement('div');
        info.innerHTML = '🏙️ 城市热岛效应：城市中心温度高，热空气上升，郊区空气补充';
        info.style.cssText = `
            position: absolute;
            bottom: 60px;
            left: 50%;
            transform: translateX(-50%);
            padding: 10px 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            border-radius: 20px;
            font-size: 14px;
            z-index: 100;
        `;
        this.container.appendChild(info);
        this.infoLabel = info;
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
        
        // 清理粒子
        this.particles.forEach(p => {
            p.geometry.dispose();
            p.material.dispose();
            this.scene.remove(p);
        });
        
        // 移除UI元素
        if (this.infoLabel && this.infoLabel.parentNode) {
            this.infoLabel.parentNode.removeChild(this.infoLabel);
        }
        
        this.renderer.dispose();
        if (this.renderer.domElement.parentNode) {
            this.container.removeChild(this.renderer.domElement);
        }
    }
}
