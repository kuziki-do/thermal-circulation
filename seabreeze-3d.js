/**
 * 海陆风 3D 场景
 * 白天：海风（海洋→陆地）
 * 夜晚：陆风（陆地→海洋）
 */
class Seabreeze3DScene {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.model = null;
        this.particles = [];
        this.isRunning = false;
        this.animationId = null;
        this.isDay = true; // 默认白天
        
        this.init();
    }
    
    init() {
        // 创建场景
        this.scene = new THREE.Scene();
        this.updateSkyColor();
        
        // 创建相机
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 8, 20);
        this.camera.lookAt(0, 2, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        // 添加光源
        this.addLights();
        
        // 加载模型
        this.loadModel();
        
        // 创建气流粒子
        this.createParticles();
        
        // 添加轨道控制器
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.target.set(0, 2, 0);
        }
        
        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
        
        // 添加日夜切换按钮
        this.createDayNightToggle();
    }
    
    updateSkyColor() {
        if (this.isDay) {
            this.scene.background = new THREE.Color(0x87CEEB); // 白天天空蓝
        } else {
            this.scene.background = new THREE.Color(0x1a1a2e); // 夜晚深蓝
        }
    }
    
    addLights() {
        // 环境光 - 增强亮度
        this.ambientLight = new THREE.AmbientLight(0xffffff, this.isDay ? 1.5 : 0.4);
        this.scene.add(this.ambientLight);
        
        // 主光源（太阳/月亮）- 增强亮度
        this.mainLight = new THREE.DirectionalLight(0xffffff, this.isDay ? 1.8 : 0.6);
        this.mainLight.position.set(10, 30, 10);
        this.mainLight.castShadow = true;
        this.scene.add(this.mainLight);
        
        // 补光 - 多方向
        const fillLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        fillLight1.position.set(-10, 20, -10);
        this.scene.add(fillLight1);
        
        const fillLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
        fillLight2.position.set(0, 15, 20);
        this.scene.add(fillLight2);
        
        // 半球光
        this.hemiLight = new THREE.HemisphereLight(
            this.isDay ? 0x87CEEB : 0x1a1a2e, 
            0x8B7355, 
            0.8
        );
        this.scene.add(this.hemiLight);
    }
    
    updateLights() {
        if (this.ambientLight) {
            this.ambientLight.intensity = this.isDay ? 1.5 : 0.4;
        }
        if (this.mainLight) {
            this.mainLight.intensity = this.isDay ? 1.8 : 0.6;
            this.mainLight.color.setHex(this.isDay ? 0xffffff : 0x8888ff);
        }
        if (this.hemiLight) {
            this.hemiLight.color.setHex(this.isDay ? 0x87CEEB : 0x1a1a2e);
        }
    }
    
    loadModel() {
        const loader = new THREE.GLTFLoader();
        
        loader.load(
            'seabreeze.glb',
            (gltf) => {
                this.model = gltf.scene;
                
                // 计算模型边界盒
                const box = new THREE.Box3().setFromObject(this.model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                // 自动缩放
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 15 / maxDim;
                this.model.scale.set(scale, scale, scale);
                
                // 放置在地面上
                this.model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
                
                // 模型不旋转（原始方向）
                this.model.rotation.y = 0;
                
                // 处理材质，提高亮度
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        if (child.material) {
                            // 调整材质属性提高亮度
                            if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                                child.material.roughness = Math.min(child.material.roughness, 0.7);
                                child.material.metalness = Math.min(child.material.metalness, 0.2);
                            }
                            child.material.needsUpdate = true;
                        }
                    }
                });
                
                this.scene.add(this.model);
                console.log('海陆模型加载成功');
            },
            (progress) => {
                console.log('加载进度:', (progress.loaded / progress.total * 100).toFixed(1) + '%');
            },
            (error) => {
                console.error('模型加载失败:', error);
            }
        );
    }

    
    createParticles() {
        const particleCount = 80;
        const particleGeometry = new THREE.SphereGeometry(0.12, 8, 8);
        
        for (let i = 0; i < particleCount; i++) {
            const particleMaterial = new THREE.MeshBasicMaterial({ 
                color: 0x00FFFF,
                transparent: true,
                opacity: 0.7
            });
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            
            // 初始位置
            this.resetParticlePosition(particle);
            
            particle.userData = {
                speed: 0.03 + Math.random() * 0.02,
                phase: Math.random() * Math.PI * 2
            };
            
            this.particles.push(particle);
            this.scene.add(particle);
        }
    }
    
    resetParticlePosition(particle) {
        if (this.isDay) {
            // 白天海风：从海洋吹向陆地（从左向右）
            particle.position.set(
                -12 - Math.random() * 3,
                0.5 + Math.random() * 2,
                (Math.random() - 0.5) * 8
            );
        } else {
            // 夜晚陆风：从陆地吹向海洋（从右向左）
            particle.position.set(
                12 + Math.random() * 3,
                0.5 + Math.random() * 2,
                (Math.random() - 0.5) * 8
            );
        }
    }
    
    updateParticles() {
        const time = Date.now() * 0.001;
        
        this.particles.forEach(particle => {
            const data = particle.userData;
            
            if (this.isDay) {
                // 白天海风：从左向右
                particle.position.x += data.speed;
                
                // 重置位置
                if (particle.position.x > 12) {
                    this.resetParticlePosition(particle);
                }
            } else {
                // 夜晚陆风：从右向左
                particle.position.x -= data.speed;
                
                // 重置位置
                if (particle.position.x < -12) {
                    this.resetParticlePosition(particle);
                }
            }
            
            // 轻微上下波动
            particle.position.y += Math.sin(time + data.phase) * 0.005;
            
            // 轻微前后波动
            particle.position.z += Math.cos(time * 0.5 + data.phase) * 0.003;
        });
    }
    
    createDayNightToggle() {
        // 创建日夜切换按钮
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'dayNightToggle';
        toggleBtn.innerHTML = '🌙 切换到夜晚';
        toggleBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 10px 20px;
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
            border: none;
            border-radius: 20px;
            color: white;
            font-size: 14px;
            cursor: pointer;
            z-index: 100;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        `;
        
        toggleBtn.addEventListener('click', () => {
            this.toggleDayNight();
        });
        
        this.container.appendChild(toggleBtn);
        this.toggleBtn = toggleBtn;
    }
    
    toggleDayNight() {
        this.isDay = !this.isDay;
        
        // 更新按钮文字
        if (this.toggleBtn) {
            this.toggleBtn.innerHTML = this.isDay ? '🌙 切换到夜晚' : '☀️ 切换到白天';
        }
        
        // 更新天空颜色
        this.updateSkyColor();
        
        // 更新光照
        this.updateLights();
        
        // 重置所有粒子位置
        this.particles.forEach(particle => {
            this.resetParticlePosition(particle);
        });
        
        console.log(this.isDay ? '切换到白天模式：海风' : '切换到夜晚模式：陆风');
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
        
        if (this.model) {
            this.scene.remove(this.model);
        }
        
        // 移除按钮
        if (this.toggleBtn && this.toggleBtn.parentNode) {
            this.toggleBtn.parentNode.removeChild(this.toggleBtn);
        }
        
        this.renderer.dispose();
        if (this.renderer.domElement.parentNode) {
            this.container.removeChild(this.renderer.domElement);
        }
    }
}
