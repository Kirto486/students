// ==================== IndexedDB 数据库管理 ====================
class Database {
    constructor() {
        this.dbName = 'AttendanceSystemDB';
        this.dbVersion = 1;
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // 学生名单存储
                if (!db.objectStoreNames.contains('students')) {
                    const studentStore = db.createObjectStore('students', { keyPath: 'id', autoIncrement: true });
                    studentStore.createIndex('name', 'name', { unique: false });
                }

                // 签到记录存储
                if (!db.objectStoreNames.contains('attendance')) {
                    const attendanceStore = db.createObjectStore('attendance', { keyPath: 'id', autoIncrement: true });
                    attendanceStore.createIndex('studentId', 'studentId', { unique: false });
                    attendanceStore.createIndex('date', 'date', { unique: false });
                }
            };
        });
    }

    async addStudent(name) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['students'], 'readwrite');
            const store = transaction.objectStore('students');
            const request = store.add({ name, lateCount: 0, absentCount: 0 });

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllStudents() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['students'], 'readonly');
            const store = transaction.objectStore('students');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async updateStudent(id, updates) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['students'], 'readwrite');
            const store = transaction.objectStore('students');
            const getRequest = store.get(id);

            getRequest.onsuccess = () => {
                const student = getRequest.result;
                Object.assign(student, updates);
                const putRequest = store.put(student);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    async clearStudents() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['students'], 'readwrite');
            const store = transaction.objectStore('students');
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async addAttendance(studentId, studentName, status) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['attendance'], 'readwrite');
            const store = transaction.objectStore('attendance');
            const now = new Date();
            const record = {
                studentId,
                studentName,
                status,
                timestamp: now.toISOString(),
                date: now.toISOString().split('T')[0]
            };
            const request = store.add(record);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAttendanceByDate(date) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['attendance'], 'readonly');
            const store = transaction.objectStore('attendance');
            const index = store.index('date');
            const request = index.getAll(date);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllAttendance() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['attendance'], 'readonly');
            const store = transaction.objectStore('attendance');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async clearAttendance() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['attendance'], 'readwrite');
            const store = transaction.objectStore('attendance');
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

// ==================== 3D地球渲染 ====================
class EarthRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.earth = null;
        this.animationSpeed = 0.002;
        this.isSpinning = false;
    }

    init() {
        // 创建场景
        this.scene = new THREE.Scene();

        // 创建相机
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.z = 2;

        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);

        // 创建地球
        this.createEarth();

        // 添加光源
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 3, 5);
        this.scene.add(directionalLight);

        // 添加星星背景
        this.createStars();

        // 开始动画
        this.animate();

        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onWindowResize());
    }

    createEarth() {
        // 地球几何体
        const geometry = new THREE.SphereGeometry(0.8, 64, 64);

        // 地球材质（使用渐变色模拟地球）
        const material = new THREE.MeshPhongMaterial({
            color: 0x3498db,
            emissive: 0x112244,
            specular: 0x555555,
            shininess: 10,
            wireframe: false
        });

        this.earth = new THREE.Mesh(geometry, material);
        this.scene.add(this.earth);

        // 添加地球大气层效果
        const atmosphereGeometry = new THREE.SphereGeometry(0.85, 64, 64);
        const atmosphereMaterial = new THREE.MeshPhongMaterial({
            color: 0x00aaff,
            transparent: true,
            opacity: 0.1,
            side: THREE.BackSide
        });
        const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
        this.scene.add(atmosphere);

        // 添加大陆轮廓（使用线框）
        const wireframeMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff88,
            wireframe: true,
            transparent: true,
            opacity: 0.15
        });
        const wireframeEarth = new THREE.Mesh(geometry, wireframeMaterial);
        this.scene.add(wireframeEarth);
    }

    createStars() {
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.02,
            transparent: true,
            opacity: 0.8
        });

        const starsVertices = [];
        for (let i = 0; i < 10000; i++) {
            const x = (Math.random() - 0.5) * 200;
            const y = (Math.random() - 0.5) * 200;
            const z = (Math.random() - 0.5) * 200;
            starsVertices.push(x, y, z);
        }

        starsGeometry.setAttribute('position',
            new THREE.Float32BufferAttribute(starsVertices, 3)
        );

        const stars = new THREE.Points(starsGeometry, starsMaterial);
        this.scene.add(stars);
    }

    setSpinning(isSpinning) {
        this.isSpinning = isSpinning;
        this.animationSpeed = isSpinning ? 0.05 : 0.002;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.earth) {
            this.earth.rotation.y += this.animationSpeed;
            this.earth.rotation.x += this.animationSpeed * 0.3;
        }

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// ==================== 点名系统主类 ====================
class AttendanceSystem {
    constructor() {
        this.db = new Database();
        this.earthRenderer = new EarthRenderer('earth-container');
        this.students = [];
        this.isRollCalling = false;
        this.rollCallInterval = null;
        this.currentStudent = null;
    }

    async init() {
        // 初始化数据库
        await this.db.init();

        // 初始化3D地球
        this.earthRenderer.init();

        // 加载学生数据
        await this.loadStudents();

        // 加载签到记录
        await this.loadAttendanceRecords();

        // 设置日期过滤器为今天
        document.getElementById('filterDate').valueAsDate = new Date();

        // 绑定事件
        this.bindEvents();
    }

    bindEvents() {
        // 开始点名按钮
        document.getElementById('startBtn').addEventListener('click', () => this.startRollCall());

        // 停止点名按钮
        document.getElementById('stopBtn').addEventListener('click', () => this.stopRollCall());

        // 导入CSV按钮
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('csvInput').click();
        });

        // CSV文件选择
        document.getElementById('csvInput').addEventListener('change', (e) => this.importCSV(e));

        // 清空学生名单
        document.getElementById('clearStudentsBtn').addEventListener('click', () => this.clearStudents());

        // 签到状态按钮
        document.querySelectorAll('[data-status]').forEach(btn => {
            btn.addEventListener('click', (e) => this.recordAttendance(e.target.dataset.status));
        });

        // 导出CSV
        document.getElementById('exportBtn').addEventListener('click', () => this.exportCSV());

        // 清空签到记录
        document.getElementById('clearRecordsBtn').addEventListener('click', () => this.clearAttendanceRecords());

        // 日期过滤
        document.getElementById('filterDate').addEventListener('change', () => this.loadAttendanceRecords());
    }

    async loadStudents() {
        this.students = await this.db.getAllStudents();
        this.updateStudentList();
        this.updateStats();
    }

    updateStudentList() {
        const listElement = document.getElementById('studentList');
        listElement.innerHTML = '';

        if (this.students.length === 0) {
            listElement.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无学生数据</div>';
            return;
        }

        this.students.forEach(student => {
            const item = document.createElement('div');
            item.className = 'student-item';
            item.innerHTML = `
                <span class="student-name-text">${student.name}</span>
                <span class="student-stats">迟到: ${student.lateCount || 0} | 缺席: ${student.absentCount || 0}</span>
            `;
            listElement.appendChild(item);
        });
    }

    updateStats() {
        document.getElementById('totalStudents').textContent = this.students.length;
    }

    async importCSV(event) {
        const file = event.target.files[0];
        if (!file) return;

        const text = await file.text();
        const lines = text.split('\n').filter(line => line.trim());

        let importedCount = 0;
        for (const line of lines) {
            const name = line.trim();
            if (name) {
                try {
                    await this.db.addStudent(name);
                    importedCount++;
                } catch (e) {
                    // 学生可能已存在，跳过
                }
            }
        }

        await this.loadStudents();
        alert(`成功导入 ${importedCount} 名学生！`);

        // 重置文件输入
        event.target.value = '';
    }

    async clearStudents() {
        if (confirm('确定要清空所有学生名单吗？')) {
            await this.db.clearStudents();
            await this.loadStudents();
        }
    }

    startRollCall() {
        if (this.students.length === 0) {
            alert('请先导入学生名单！');
            return;
        }

        this.isRollCalling = true;
        this.earthRenderer.setSpinning(true);

        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('stopBtn').style.display = 'inline-block';
        document.getElementById('attendancePanel').style.display = 'none';

        this.rollCallInterval = setInterval(() => {
            this.selectRandomStudent();
        }, 100);
    }

    stopRollCall() {
        this.isRollCalling = false;
        this.earthRenderer.setSpinning(false);

        clearInterval(this.rollCallInterval);

        document.getElementById('startBtn').style.display = 'inline-block';
        document.getElementById('stopBtn').style.display = 'none';
        document.getElementById('attendancePanel').style.display = 'block';

        // 显示当前学生信息
        if (this.currentStudent) {
            const student = this.students.find(s => s.id === this.currentStudent.id);
            document.getElementById('studentInfo').innerHTML = `
                迟到次数: ${student.lateCount || 0} | 缺席次数: ${student.absentCount || 0}
            `;
        }
    }

    selectRandomStudent() {
        // 使用加权随机选择
        const weightedStudents = this.getWeightedStudents();
        const randomIndex = Math.floor(Math.random() * weightedStudents.length);
        const selected = weightedStudents[randomIndex];

        this.currentStudent = selected;

        // 更新显示
        document.getElementById('studentName').textContent = selected.name;
        document.getElementById('studentInfo').textContent = '';

        // 添加动画效果
        const display = document.getElementById('studentDisplay');
        display.classList.remove('pulse');
        void display.offsetWidth; // 触发重排
        display.classList.add('pulse');
    }

    getWeightedStudents() {
        // 为每个学生计算权重
        // 基础权重为1，每次迟到加2，每次缺席加3
        const weights = this.students.map(student => {
            const baseWeight = 1;
            const lateWeight = (student.lateCount || 0) * 2;
            const absentWeight = (student.absentCount || 0) * 3;
            const totalWeight = baseWeight + lateWeight + absentWeight;

            return {
                ...student,
                weight: totalWeight
            };
        });

        // 根据权重扩展数组
        const weightedStudents = [];
        weights.forEach(student => {
            for (let i = 0; i < student.weight; i++) {
                weightedStudents.push(student);
            }
        });

        return weightedStudents;
    }

    async recordAttendance(status) {
        if (!this.currentStudent) return;

        // 添加签到记录
        await this.db.addAttendance(
            this.currentStudent.id,
            this.currentStudent.name,
            status
        );

        // 更新学生统计
        const updates = {};
        if (status === 'late') {
            updates.lateCount = (this.currentStudent.lateCount || 0) + 1;
        } else if (status === 'absent') {
            updates.absentCount = (this.currentStudent.absentCount || 0) + 1;
        }

        if (Object.keys(updates).length > 0) {
            await this.db.updateStudent(this.currentStudent.id, updates);
        }

        // 隐藏签到面板
        document.getElementById('attendancePanel').style.display = 'none';
        document.getElementById('studentName').textContent = '准备点名...';
        document.getElementById('studentInfo').textContent = '';

        // 重新加载数据
        await this.loadStudents();
        await this.loadAttendanceRecords();

        // 提示
        const statusText = { present: '出席', late: '迟到', absent: '缺席' };
        alert(`已记录：${this.currentStudent.name} - ${statusText[status]}`);

        this.currentStudent = null;
    }

    async loadAttendanceRecords() {
        const filterDate = document.getElementById('filterDate').value;
        let records;

        if (filterDate) {
            records = await this.db.getAttendanceByDate(filterDate);
        } else {
            records = await this.db.getAllAttendance();
        }

        this.updateRecordList(records);
        this.updateAttendanceStats(records);
    }

    updateRecordList(records) {
        const listElement = document.getElementById('recordList');
        listElement.innerHTML = '';

        if (records.length === 0) {
            listElement.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无签到记录</div>';
            return;
        }

        // 按时间倒序排列
        records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        records.forEach(record => {
            const item = document.createElement('div');
            item.className = 'record-item';

            const statusText = { present: '出席', late: '迟到', absent: '缺席' };
            const statusClass = `status-${record.status}`;

            const time = new Date(record.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });

            item.innerHTML = `
                <div>
                    <div class="student-name-text">${record.studentName}</div>
                    <div class="record-date">${time}</div>
                </div>
                <span class="record-status ${statusClass}">${statusText[record.status]}</span>
            `;
            listElement.appendChild(item);
        });
    }

    updateAttendanceStats(records) {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = records.filter(r => r.date === today);

        const presentCount = todayRecords.filter(r => r.status === 'present').length;
        const lateCount = todayRecords.filter(r => r.status === 'late').length;
        const absentCount = todayRecords.filter(r => r.status === 'absent').length;

        document.getElementById('todayPresent').textContent = presentCount;
        document.getElementById('todayLate').textContent = lateCount;
        document.getElementById('todayAbsent').textContent = absentCount;
    }

    async exportCSV() {
        const records = await this.db.getAllAttendance();

        if (records.length === 0) {
            alert('暂无签到记录可导出！');
            return;
        }

        // 生成CSV内容
        const headers = ['姓名', '状态', '时间', '日期'];
        const rows = records.map(record => {
            const statusText = { present: '出席', late: '迟到', absent: '缺席' };
            return [
                record.studentName,
                statusText[record.status],
                new Date(record.timestamp).toLocaleString('zh-CN'),
                record.date
            ].join(',');
        });

        const csv = [headers.join(','), ...rows].join('\n');

        // 下载文件
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `签到记录_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    }

    async clearAttendanceRecords() {
        if (confirm('确定要清空所有签到记录吗？')) {
            await this.db.clearAttendance();
            await this.loadAttendanceRecords();
        }
    }
}

// ==================== 初始化应用 ====================
let app;

document.addEventListener('DOMContentLoaded', async () => {
    app = new AttendanceSystem();
    await app.init();
});
