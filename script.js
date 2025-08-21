class LotterySystem {
    constructor() {
        this.employees = [];
        this.availableEmployees = [];
        this.winners = {
            special: [],
            first: [],
            second: [],
            third: []
        };
        this.currentPrize = 'special';
        this.isDrawing = false;
        this.drawInterval = null;
        this.confettiInterval = null;
        
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.fileInput = document.getElementById('fileInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.uploadArea = document.querySelector('.upload-area');
        this.fileName = document.getElementById('fileName');
        this.employeeCount = document.getElementById('employeeCount');
        this.nameDisplay = document.getElementById('nameDisplay');
        this.wheel = document.getElementById('wheel');
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.resetBtn = document.getElementById('resetBtn');
        
        // 奖项设置
        this.specialPrizeInput = document.getElementById('specialPrize');
        this.firstPrizeInput = document.getElementById('firstPrize');
        this.secondPrizeInput = document.getElementById('secondPrize');
        this.thirdPrizeInput = document.getElementById('thirdPrize');
        
        // 奖项选择按钮
        this.prizeButtons = document.querySelectorAll('.prize-btn');
        
        // 状态显示
        this.currentPrizeName = document.getElementById('currentPrizeName');
        this.remainingSlots = document.getElementById('remainingSlots');
        
        // 结果显示
        this.resultTabs = document.querySelectorAll('.result-tab');
        this.tabButtons = document.querySelectorAll('.tab-btn');
        this.winnerLists = {
            special: document.getElementById('special-winners'),
            first: document.getElementById('first-winners'),
            second: document.getElementById('second-winners'),
            third: document.getElementById('third-winners')
        };
    }

    bindEvents() {
        // 文件上传事件
        this.uploadBtn.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        
        // 拖拽上传
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        
        // 抽奖控制按钮
        this.startBtn.addEventListener('click', () => this.startDrawing());
        this.stopBtn.addEventListener('click', () => this.stopDrawing());
        this.resetBtn.addEventListener('click', () => this.resetLottery());
        
        // 奖项选择
        this.prizeButtons.forEach(btn => {
            btn.addEventListener('click', () => this.selectPrize(btn.dataset.prize));
        });
        
        // 结果标签切换
        this.tabButtons.forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
        
        // 奖项人数变化
        [this.specialPrizeInput, this.firstPrizeInput, this.secondPrizeInput, this.thirdPrizeInput].forEach(input => {
            input.addEventListener('change', () => this.updateAvailableEmployees());
        });
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    handleDragOver(event) {
        event.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(event) {
        event.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(event) {
        event.preventDefault();
        this.uploadArea.classList.remove('dragover');
        
        const files = event.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    processFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            this.parseEmployeeData(content);
            this.fileName.textContent = file.name;
        };
        reader.readAsText(file);
    }

    parseEmployeeData(content) {
        // 支持多种格式：每行一个名字，或CSV格式
        const lines = content.split('\n').filter(line => line.trim());
        
        this.employees = lines.map(line => {
            // 如果是CSV格式，取第一列
            const csvData = line.split(',');
            return csvData[0].trim();
        }).filter(name => name.length > 0);
        
        this.availableEmployees = [...this.employees];
        this.employeeCount.textContent = `员工数量: ${this.employees.length}`;
        
        // 重置抽奖状态
        this.resetLottery();
        
        // 显示成功消息
        this.showNotification('员工数据加载成功！', 'success');
    }

    selectPrize(prizeType) {
        this.currentPrize = prizeType;
        
        // 更新按钮状态
        this.prizeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.prize === prizeType);
        });
        
        // 更新状态显示
        this.updatePrizeStatus();
        
        // 更新开始按钮状态
        this.updateStartButton();
    }

    updateStartButton() {
        const maxWinners = this.getMaxWinners(this.currentPrize);
        const currentWinners = this.winners[this.currentPrize].length;
        
        this.startBtn.disabled = this.isDrawing || 
                                 this.availableEmployees.length === 0 || 
                                 currentWinners >= maxWinners;
        
        this.updatePrizeStatus();
    }
    
    updatePrizeStatus() {
        const prizeName = this.getPrizeName(this.currentPrize);
        const maxWinners = this.getMaxWinners(this.currentPrize);
        const currentWinners = this.winners[this.currentPrize].length;
        const remaining = Math.max(0, maxWinners - currentWinners);
        
        this.currentPrizeName.textContent = prizeName;
        this.remainingSlots.textContent = remaining;
        
        // 根据剩余名额改变颜色
        if (remaining === 0) {
            this.remainingSlots.style.color = '#f44336';
        } else if (remaining <= 2) {
            this.remainingSlots.style.color = '#ff9800';
        } else {
            this.remainingSlots.style.color = '#4CAF50';
        }
    }

    getMaxWinners(prizeType) {
        switch(prizeType) {
            case 'special': return parseInt(this.specialPrizeInput.value);
            case 'first': return parseInt(this.firstPrizeInput.value);
            case 'second': return parseInt(this.secondPrizeInput.value);
            case 'third': return parseInt(this.thirdPrizeInput.value);
            default: return 0;
        }
    }

    startDrawing() {
        if (this.availableEmployees.length === 0) {
            this.showNotification('没有可抽取的员工！', 'error');
            return;
        }
        
        const maxWinners = this.getMaxWinners(this.currentPrize);
        const currentWinners = this.winners[this.currentPrize].length;
        const remainingWinners = maxWinners - currentWinners;
        
        if (remainingWinners <= 0) {
            this.showNotification('该奖项已抽取完毕！', 'warning');
            return;
        }
        
        this.isDrawing = true;
        this.startBtn.disabled = true;
        this.stopBtn.disabled = false;
        this.wheel.classList.add('spinning');
        
        // 开始随机显示名字（显示多个名字）
        this.drawInterval = setInterval(() => {
            const displayNames = [];
            const displayCount = Math.min(remainingWinners, 6); // 最多显示6个名字
            
            for (let i = 0; i < displayCount; i++) {
                const randomIndex = Math.floor(Math.random() * this.availableEmployees.length);
                displayNames.push(this.availableEmployees[randomIndex]);
            }
            
            this.nameDisplay.innerHTML = displayNames.map((name, index) => 
                `<div class="drawing-name" style="animation-delay: ${index * 0.1}s">${name}</div>`
            ).join('');
        }, 100);
    }

    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        clearInterval(this.drawInterval);
        this.wheel.classList.remove('spinning');
        
        const maxWinners = this.getMaxWinners(this.currentPrize);
        const currentWinners = this.winners[this.currentPrize].length;
        const remainingWinners = maxWinners - currentWinners;
        
        if (remainingWinners <= 0) {
            this.showNotification('该奖项已抽取完毕！', 'warning');
            return;
        }
        
        // 批量抽取获奖者
        const newWinners = [];
        const actualWinners = Math.min(remainingWinners, this.availableEmployees.length);
        
        for (let i = 0; i < actualWinners; i++) {
            const randomIndex = Math.floor(Math.random() * this.availableEmployees.length);
            const winner = this.availableEmployees[randomIndex];
            newWinners.push(winner);
            this.availableEmployees.splice(randomIndex, 1);
        }
        
        // 添加到获奖名单
        this.winners[this.currentPrize].push(...newWinners);
        
        // 显示获奖者（逐个显示动画）
        this.displayWinnersWithAnimation(newWinners);
        
        // 更新显示
        this.updateWinnerDisplay(this.currentPrize);
        
        // 创建庆祝效果
        this.createConfetti();
        
        // 更新按钮状态
        this.stopBtn.disabled = true;
        this.updateStartButton();
        this.updatePrizeStatus();
        
        // 播放获奖音效
        this.playWinnerSound();
        
        // 显示获奖消息
        const prizeName = this.getPrizeName(this.currentPrize);
        this.showNotification(`恭喜以下员工获得${prizeName}：${newWinners.join('、')}！`, 'success');
    }

    displayWinnersWithAnimation(winners) {
        this.nameDisplay.innerHTML = '';
        
        winners.forEach((winner, index) => {
            setTimeout(() => {
                const winnerElement = document.createElement('div');
                winnerElement.className = 'winner-reveal';
                winnerElement.textContent = winner;
                winnerElement.style.animationDelay = `${index * 0.3}s`;
                this.nameDisplay.appendChild(winnerElement);
                
                // 为每个获奖者播放音效
                setTimeout(() => {
                    this.playWinnerSound();
                }, index * 300);
            }, index * 500);
        });
    }

    getPrizeName(prizeType) {
        const names = {
            special: '特等奖',
            first: '一等奖',
            second: '二等奖',
            third: '三等奖'
        };
        return names[prizeType];
    }

    updateWinnerDisplay(prizeType) {
        const winnerList = this.winnerLists[prizeType];
        winnerList.innerHTML = '';
        
        this.winners[prizeType].forEach((winner, index) => {
            const winnerItem = document.createElement('div');
            winnerItem.className = 'winner-item';
            winnerItem.textContent = `${index + 1}. ${winner}`;
            winnerList.appendChild(winnerItem);
        });
    }

    switchTab(tabName) {
        // 更新标签按钮状态
        this.tabButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        // 更新内容显示
        this.resultTabs.forEach(tab => {
            tab.classList.toggle('active', tab.id === `${tabName}-result`);
        });
    }

    resetLottery() {
        // 停止抽奖
        if (this.isDrawing) {
            this.stopDrawing();
        }
        
        // 重置数据
        this.availableEmployees = [...this.employees];
        this.winners = {
            special: [],
            first: [],
            second: [],
            third: []
        };
        
        // 重置显示
        this.nameDisplay.textContent = '准备抽奖';
        this.nameDisplay.innerHTML = '准备抽奖';
        this.startBtn.disabled = this.employees.length === 0;
        this.stopBtn.disabled = true;
        
        // 重置状态显示
        this.updatePrizeStatus();
        
        // 清空获奖名单显示
        Object.keys(this.winnerLists).forEach(prize => {
            this.winnerLists[prize].innerHTML = '';
        });
        
        // 清除庆祝效果
        this.clearConfetti();
        
        this.showNotification('抽奖已重置！', 'info');
    }

    updateAvailableEmployees() {
        // 重新计算可用员工
        this.availableEmployees = [...this.employees];
        
        // 移除已经获奖的员工
        Object.keys(this.winners).forEach(prize => {
            this.winners[prize].forEach(winner => {
                const index = this.availableEmployees.indexOf(winner);
                if (index > -1) {
                    this.availableEmployees.splice(index, 1);
                }
            });
        });
        
        this.updateStartButton();
    }

    createConfetti() {
        const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe'];
        
        this.confettiInterval = setInterval(() => {
            for (let i = 0; i < 5; i++) {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.animationDelay = Math.random() * 3 + 's';
                confetti.style.animationDuration = (Math.random() * 3 + 2) + 's';
                document.body.appendChild(confetti);
                
                // 3秒后移除
                setTimeout(() => {
                    if (confetti.parentNode) {
                        confetti.parentNode.removeChild(confetti);
                    }
                }, 5000);
            }
        }, 200);
        
        // 5秒后停止创建新的五彩纸屑
        setTimeout(() => {
            this.clearConfetti();
        }, 5000);
    }

    clearConfetti() {
        if (this.confettiInterval) {
            clearInterval(this.confettiInterval);
            this.confettiInterval = null;
        }
        
        // 移除现有的五彩纸屑
        const confettiElements = document.querySelectorAll('.confetti');
        confettiElements.forEach(confetti => {
            if (confetti.parentNode) {
                confetti.parentNode.removeChild(confetti);
            }
        });
    }

    playWinnerSound() {
        // 创建简单的音效
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
        oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // 设置样式
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
            max-width: 300px;
        `;
        
        // 根据类型设置颜色
        const colors = {
            success: '#4CAF50',
            error: '#f44336',
            info: '#2196F3',
            warning: '#ff9800'
        };
        notification.style.backgroundColor = colors[type] || colors.info;
        
        // 添加到页面
        document.body.appendChild(notification);
        
        // 3秒后移除
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-out';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }
        }, 3000);
    }
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 初始化抽奖系统
document.addEventListener('DOMContentLoaded', () => {
    new LotterySystem();
});