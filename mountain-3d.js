/**
 * 山谷风 3D 场景
 * 白天：谷风（从谷地吹向山坡）
 * 夜晚：山风（从山坡吹向谷地）
 */
class Mountain3DScene {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particles = [];
        this.isRunning = false;
        this.animationId = null;
        this.isDay = true; // 白天/夜晚
        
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
        this.camera.position.set(0, 8, 25);
        this.camera.lookAt(0, 3, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        // 添加光源
        this.addLights();
        
        // 加载山谷模型
        this.loadModel();
        
        // 创建太阳/月亮
        this.createCelestialBody();
        
        // 创建气流粒子（模型加载后再创建）
        // this.createParticles();
        
        // 添加轨道控制器
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.target.set(0, 3, 0);
        }
        
        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
        
        // 添加白天/夜晚切换按钮
        this.addDayNightToggle();
    }
    
    updateSkyColor() {
        if (this.isDay) {
            this.scene.background = new THREE.Color(0x87CEEB); // 天蓝色
        } else {
            this.scene.background = new THREE.Color(0x1a1a3a); // 深蓝夜空
        }
    }
    
    addLights() {
        // 环境光 - 大幅增强
        this.ambientLight = new THREE.AmbientLight(0xffffff, this.isDay ? 3.0 : 0.8);
        this.scene.add(this.ambientLight);
        
        // 主光源（太阳/月亮）
        this.mainLight = new THREE.DirectionalLight(0xffffff, this.isDay ? 2.5 : 0.8);
        this.mainLight.position.set(10, 20, 10);
        this.mainLight.castShadow = true;
        this.scene.add(this.mainLight);
        
        // 补光
        const fillLight = new THREE.DirectionalLight(0xffffff, 1.5);
        fillLight.position.set(-10, 10, -10);
        this.scene.add(fillLight);
        
        const fillLight2 = new THREE.DirectionalLight(0xffffff, 1.2);
        fillLight2.position.set(0, 10, 15);
        this.scene.add(fillLight2);
        
        // 半球光
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5);
        this.scene.add(hemiLight);
    }
    
    loadModel() {
        const loader = new THREE.GLTFLoader();
        
        loader.load(
            'mountain.glb',
            (gltf) => {
                this.model = gltf.scene;
                
                // 计算边界盒
                const box = new THREE.Box3().setFromObject(this.model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                // 缩放到合适大小
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 15 / maxDim;
                this.model.scale.set(scale, scale, scale);
                
                // 向右旋转90度
                this.model.rotation.y = -Math.PI / 2;
                
                // 居中放置，降低高度
                this.model.position.set(0, -2, 0);
                
                // 处理材质 - 强制增加亮度
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        if (child.material) {
                            // 强制使用更亮的材质
                            if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                                child.material.roughness = 0.4;
                                child.material.metalness = 0.1;
                                // 大幅提亮颜色
                                if (child.material.color) {
                                    const c = child.material.color;
                                    child.material.color.setRGB(
                                        Math.min(1, c.r * 2 + 0.3),
                                        Math.min(1, c.g * 2 + 0.3),
                                        Math.min(1, c.b * 2 + 0.3)
                                    );
                                }
                                child.material.emissive = new THREE.Color(0x222222);
                            }
                            child.material.needsUpdate = true;
                        }
                    }
                });
                
                this.scene.add(this.model);
                console.log('山谷模型加载成功');
                
                // 模型加载后创建粒子
                this.createParticles();
            },
            (progress) => {
                if (progress.total > 0) {
                    console.log('加载进度:', (progress.loaded / progress.total * 100).toFixed(1) + '%');
                }
            },
            (error) => {
                console.error('山谷模型加载失败:', error);
                // 加载失败时使用简单几何体
                this.createTerrain();
                this.createParticles();
            }
        );
    }
    
    createTerrain() {
        // 备用：简单几何体地形
        this.terrainGroup = new THREE.Group();
        
        // 左侧山峰
        this.createMountain(-8, 0, 0, 6, 10);
        
        // 右侧山峰
        this.createMountain(8, 0, 0, 6, 10);
        
        // 谷地
        const valleyGeom = new THREE.BoxGeometry(10, 0.5, 12);
        const valleyMat = new THREE.MeshStandardMaterial({ 
            color: 0x228B22,
            roughness: 0.8
        });
        const valley = new THREE.Mesh(valleyGeom, valleyMat);
        valley.position.set(0, -0.25, 0);
        valley.receiveShadow = true;
        this.terrainGroup.add(valley);
        
        this.scene.add(this.terrainGroup);
    }
    
    createMountain(x, y, z, radius, height) {
        // 使用圆锥体创建山峰
        const mountainGeom = new THREE.ConeGeometry(radius, height, 32);
        const mountainMat = new THREE.MeshStandardMaterial({ 
            color: 0x228B22, // 绿色山体
            roughness: 0.9
        });
        const mountain = new THREE.Mesh(mountainGeom, mountainMat);
        mountain.position.set(x, y + height/2, z);
        mountain.castShadow = true;
        mountain.receiveShadow = true;
        this.terrainGroup.add(mountain);
        
        // 山顶积雪（可选）
        const snowGeom = new THREE.ConeGeometry(radius * 0.3, height * 0.15, 32);
        const snowMat = new THREE.MeshStandardMaterial({ 
            color: 0xffffff,
            roughness: 0.5
        });
        const snow = new THREE.Mesh(snowGeom, snowMat);
        snow.position.set(x, y + height - height * 0.075, z);
        this.terrainGroup.add(snow);
    }
    
    createCelestialBody() {
        // 太阳
        const sunGeom = new THREE.SphereGeometry(1.5, 32, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xFFD700 });
        this.sun = new THREE.Mesh(sunGeom, sunMat);
        this.sun.position.set(15, 15, -10);
        this.scene.add(this.sun);
        
        // 月亮
        const moonGeom = new THREE.SphereGeometry(1, 32, 32);
        const moonMat = new THREE.MeshBasicMaterial({ color: 0xF5F5DC });
        this.moon = new THREE.Mesh(moonGeom, moonMat);
        this.moon.position.set(15, 12, -10);
        this.moon.visible = false;
        this.scene.add(this.moon);
        
        // 星星（夜晚显示）
        this.createStars();
    }
    
    createStars() {
        const starGeom = new THREE.BufferGeometry();
        const starCount = 200;
        const positions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 100;
            positions[i * 3 + 1] = Math.random() * 30 + 10;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 100 - 20;
        }
        
        starGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.3 });
        this.stars = new THREE.Points(starGeom, starMat);
        this.stars.visible = false;
        this.scene.add(this.stars);
    }

    
    createParticles() {
        const particleCount = 100;
        const particleGeometry = new THREE.SphereGeometry(0.12, 8, 8);
        
        // 左侧环流粒子
        for (let i = 0; i < particleCount / 2; i++) {
            const material = new THREE.MeshBasicMaterial({ 
                color: this.isDay ? 0xff6666 : 0x6666ff,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(particleGeometry, material);
            
            const angle = Math.random() * Math.PI * 2;
            particle.userData = {
                side: 'left',
                angle: angle,
                speed: 0.004 + Math.random() * 0.002,  // 降低速度
                phase: Math.random() * Math.PI * 2
            };
            
            this.updateParticlePosition(particle);
            this.particles.push(particle);
            this.scene.add(particle);
        }
        
        // 右侧环流粒子
        for (let i = 0; i < particleCount / 2; i++) {
            const material = new THREE.MeshBasicMaterial({ 
                color: this.isDay ? 0xff6666 : 0x6666ff,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(particleGeometry, material);
            
            const angle = Math.random() * Math.PI * 2;
            particle.userData = {
                side: 'right',
                angle: angle,
                speed: 0.004 + Math.random() * 0.002,  // 降低速度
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
        
        // 山谷风环流路径（整体下降2个单位）
        // 左侧：谷底(0,-3) -> 山坡上(-7,0) -> 高空(-4,3) -> 谷底上空(0,3) -> 谷底(0,-3)
        // 右侧：谷底(0,-3) -> 山坡上(7,0) -> 高空(4,3) -> 谷底上空(0,3) -> 谷底(0,-3)
        
        let x, y;
        const t = angle / (Math.PI * 2); // 0 到 1
        
        if (data.side === 'left') {
            if (t < 0.25) {
                // 阶段1：从谷底沿左山坡上升 (0,-3) -> (-7,0)
                const s = t / 0.25;
                x = -7 * s;
                y = -3 + 3 * s;
            } else if (t < 0.5) {
                // 阶段2：从山坡顶到高空 (-7,0) -> (-4,3)
                const s = (t - 0.25) / 0.25;
                x = -7 + 3 * s;
                y = 0 + 3 * s;
            } else if (t < 0.75) {
                // 阶段3：高空向谷底中央移动 (-4,3) -> (0,3)
                const s = (t - 0.5) / 0.25;
                x = -4 + 4 * s;
                y = 3;
            } else {
                // 阶段4：从谷底上空下沉到谷底 (0,3) -> (0,-3)
                const s = (t - 0.75) / 0.25;
                x = 0;
                y = 3 - 6 * s;
            }
        } else {
            // 右侧镜像
            if (t < 0.25) {
                // 阶段1：从谷底沿右山坡上升 (0,-3) -> (7,0)
                const s = t / 0.25;
                x = 7 * s;
                y = -3 + 3 * s;
            } else if (t < 0.5) {
                // 阶段2：从山坡顶到高空 (7,0) -> (4,3)
                const s = (t - 0.25) / 0.25;
                x = 7 - 3 * s;
                y = 0 + 3 * s;
            } else if (t < 0.75) {
                // 阶段3：高空向谷底中央移动 (4,3) -> (0,3)
                const s = (t - 0.5) / 0.25;
                x = 4 - 4 * s;
                y = 3;
            } else {
                // 阶段4：从谷底上空下沉到谷底 (0,3) -> (0,-3)
                const s = (t - 0.75) / 0.25;
                x = 0;
                y = 3 - 6 * s;
            }
        }
        
        // Z轴轻微波动
        const z = Math.sin(angle * 2 + data.phase) * 0.8;
        
        particle.position.set(x, y, z);
    }
    
    updateParticles() {
        this.particles.forEach(particle => {
            const data = particle.userData;
            
            // 根据白天/夜晚决定旋转方向
            // 白天（谷风）：暖空气沿山坡上升 - 左侧顺时针，右侧逆时针
            // 夜晚（山风）：冷空气沿山坡下沉 - 左侧逆时针，右侧顺时针
            
            let direction = 1;
            if (this.isDay) {
                // 白天：谷风 - 从谷底沿山坡上升
                // 左右两侧都是正向（angle增加）
                direction = 1;
            } else {
                // 夜晚：山风 - 从山坡下沉到谷底
                // 左右两侧都是反向（angle减少）
                direction = -1;
            }
            
            data.angle += data.speed * direction;
            
            // 确保angle在0到2π范围内循环
            if (data.angle > Math.PI * 2) data.angle -= Math.PI * 2;
            if (data.angle < 0) data.angle += Math.PI * 2;
            
            this.updateParticlePosition(particle);
        });
    }
    
    toggleDayNight() {
        this.isDay = !this.isDay;
        
        // 更新天空颜色
        this.updateSkyColor();
        
        // 更新光照
        this.ambientLight.intensity = this.isDay ? 1.5 : 0.3;
        this.mainLight.intensity = this.isDay ? 2.0 : 0.5;
        this.mainLight.color.setHex(this.isDay ? 0xffffff : 0x8888ff);
        
        // 切换太阳/月亮
        this.sun.visible = this.isDay;
        this.moon.visible = !this.isDay;
        this.stars.visible = !this.isDay;
        
        // 更新粒子颜色
        this.particles.forEach(particle => {
            particle.material.color.setHex(this.isDay ? 0xff6666 : 0x6666ff);
        });
        
        // 更新按钮文字
        if (this.toggleBtn) {
            this.toggleBtn.textContent = this.isDay ? '🌙 切换夜晚' : '☀️ 切换白天';
        }
        
        console.log(this.isDay ? '白天模式：谷风（从谷地吹向山坡）' : '夜晚模式：山风（从山坡吹向谷地）');
    }
    
    addDayNightToggle() {
        this.toggleBtn = document.createElement('button');
        this.toggleBtn.textContent = '🌙 切换夜晚';
        this.toggleBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 10px 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            border: none;
            border-radius: 20px;
            cursor: pointer;
            font-size: 14px;
            z-index: 100;
        `;
        this.toggleBtn.addEventListener('click', () => this.toggleDayNight());
        this.container.appendChild(this.toggleBtn);
        
        // 添加说明
        const info = document.createElement('div');
        info.innerHTML = this.isDay ? 
            '☀️ 白天：谷风（暖空气沿山坡上升）' : 
            '🌙 夜晚：山风（冷空气沿山坡下沉）';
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
        
        // 更新说明文字
        if (this.infoLabel) {
            this.infoLabel.innerHTML = this.isDay ? 
                '☀️ 白天：谷风（暖空气沿山坡上升）' : 
                '🌙 夜晚：山风（冷空气沿山坡下沉）';
        }
        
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
        if (this.toggleBtn && this.toggleBtn.parentNode) {
            this.toggleBtn.parentNode.removeChild(this.toggleBtn);
        }
        if (this.infoLabel && this.infoLabel.parentNode) {
            this.infoLabel.parentNode.removeChild(this.infoLabel);
        }
        
        this.renderer.dispose();
        if (this.renderer.domElement.parentNode) {
            this.container.removeChild(this.renderer.domElement);
        }
    }
}
