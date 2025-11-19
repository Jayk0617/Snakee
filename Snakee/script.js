document.addEventListener('DOMContentLoaded', () => {
    // 获取DOM元素
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const highScoreElement = document.getElementById('highScore');
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const upBtn = document.getElementById('upBtn');
    const leftBtn = document.getElementById('leftBtn');
    const downBtn = document.getElementById('downBtn');
    const rightBtn = document.getElementById('rightBtn');
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');
    const colorBtns = document.querySelectorAll('.color-btn');
    const customColorPicker = document.getElementById('customColorPicker');
    const singlePlayerBtn = document.getElementById('singlePlayerBtn');
    const battleModeBtn = document.getElementById('battleModeBtn');
    const aiSnakeInfo = document.getElementById('aiSnakeInfo');
    const aiScoreElement = document.getElementById('aiScore');
    const battleInstruction = document.getElementById('battleInstruction');

    // 游戏设置
    const gridSize = 20;
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    let snakeColor = '#4CAF50'; // 改为变量，允许动态修改
    let headColor = '#2E7D32';   // 改为变量，允许动态修改
    const foodColor = '#FF5722';
    const gridColor = '#f0f0f0';
    // AI蛇的颜色
    const aiSnakeColor = '#FF5722';
    const aiHeadColor = '#C62828';
    // 速度设置
    const speedLevels = {
        slow: 300,
        mediumSlow: 200,
        medium: 150,
        mediumFast: 100,
        fast: 70,
        veryFast: 50
    };
    // 预定义的颜色选项
    const colorOptions = {
        '#4CAF50': '#2E7D32', // 绿色系
        '#2196F3': '#0D47A1', // 蓝色系
        '#FF9800': '#E65100', // 橙色系
        '#F44336': '#B71C1C', // 红色系
        '#9C27B0': '#4A148C'  // 紫色系
    };

    // 游戏状态
    let snake = [];
    let food = {};
    let direction = '';
    let nextDirection = '';
    let score = 0;
    let highScore = localStorage.getItem('snakeHighScore') || 0;
    let gameSpeed = speedLevels.medium;
    let baseGameSpeed = speedLevels.medium; // 保存基础速度，用于分数增加时的计算
    let gameInterval;
    let isGameRunning = false;
    let isGameOver = false;
    
    // 游戏模式
    let gameMode = 'single'; // 'single' 或 'battle'
    
    // AI蛇相关状态
    let aiSnake = [];
    let aiDirection = '';
    let aiScore = 0;

    // 更新最高分显示
    highScoreElement.textContent = highScore;

    // 初始化游戏
    function initGame() {
        // 重置游戏状态
        snake = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        direction = 'right';
        nextDirection = 'right';
        score = 0;
        
        // 安全检查元素是否存在
        if (scoreElement) {
            scoreElement.textContent = score;
        }
        
        isGameOver = false;
        
        // 初始化AI蛇（如果是大作战模式）
        if (gameMode === 'battle') {
            initAISnake();
            aiScore = 0;
            if (aiScoreElement) {
                aiScoreElement.textContent = aiScore;
            }
        }
        
        // 生成第一个食物
        generateFood();
        
        // 绘制初始游戏画面
        draw();
    }
    
    // 初始化AI蛇
    function initAISnake() {
        // 安全检查确保必要的变量存在
        if (!canvasWidth || !canvasHeight || !gridSize) {
            console.error('Canvas dimensions or grid size not properly initialized');
            return;
        }
        
        // 在画布的另一侧初始化AI蛇
        aiSnake = [
            { x: Math.max(0, Math.floor(canvasWidth / gridSize - 10)), y: Math.max(0, Math.floor(canvasHeight / gridSize - 10)) },
            { x: Math.max(0, Math.floor(canvasWidth / gridSize - 11)), y: Math.max(0, Math.floor(canvasHeight / gridSize - 10)) },
            { x: Math.max(0, Math.floor(canvasWidth / gridSize - 12)), y: Math.max(0, Math.floor(canvasHeight / gridSize - 10)) }
        ];
        aiDirection = 'left';
    }
    
    // AI蛇的移动决策
    function aiMoveDecision() {
        if (!aiSnake || !aiSnake[0]) return; // 安全检查
        
        const aiHead = aiSnake[0];
        
        // 简单的AI逻辑：优先向食物移动，如果太靠近墙壁或自己则转向
        let possibleDirections = ['up', 'down', 'left', 'right'];
        
        // 移除相反方向（防止180度转向）
        possibleDirections = possibleDirections.filter(dir => {
            if (aiDirection === 'up' && dir === 'down') return false;
            if (aiDirection === 'down' && dir === 'up') return false;
            if (aiDirection === 'left' && dir === 'right') return false;
            if (aiDirection === 'right' && dir === 'left') return false;
            return true;
        });
        
        // 计算每个方向的评分
        let directionScores = {};
        possibleDirections.forEach(dir => {
            // 确保aiHead存在
            if (!aiHead) return;
            
            let testX = aiHead.x;
            let testY = aiHead.y;
            
            switch(dir) {
                case 'up': testY--; break;
                case 'down': testY++; break;
                case 'left': testX--; break;
                case 'right': testX++; break;
            }
            
            let score = 0;
            
            // 检查是否会撞到墙壁
            if (testX < 0 || testX >= canvasWidth / gridSize || 
                testY < 0 || testY >= canvasHeight / gridSize) {
                score -= 1000; // 撞到墙壁严重扣分
            }
            
            // 检查是否会撞到自己
            if (aiSnake.some(segment => segment && segment.x === testX && segment.y === testY)) {
                score -= 1000; // 撞到自己严重扣分
            }
            
            // 在大作战模式中，检查是否会撞到玩家蛇
            if (gameMode === 'battle') {
                if (snake.some(segment => segment && segment.x === testX && segment.y === testY)) {
                    score += 500; // 尝试攻击玩家
                }
            }
            
            // 计算与食物的距离（曼哈顿距离）
            if (food && food.x !== undefined && food.y !== undefined) {
                const foodDist = Math.abs(testX - food.x) + Math.abs(testY - food.y);
                score += (200 - foodDist); // 离食物越近分数越高
            } else {
                score += 100; // 如果没有食物，给一个基本分数
            }
            
            // 稍微远离墙壁
            const wallDistX = Math.min(testX, canvasWidth / gridSize - testX - 1);
            const wallDistY = Math.min(testY, canvasHeight / gridSize - testY - 1);
            score += wallDistX + wallDistY;
            
            directionScores[dir] = score;
        });
        
        // 选择评分最高的方向
        let bestDirection = possibleDirections[0];
        let bestScore = directionScores[bestDirection];
        
        possibleDirections.forEach(dir => {
            if (directionScores[dir] > bestScore) {
                bestScore = directionScores[dir];
                bestDirection = dir;
            }
        });
        
        aiDirection = bestDirection;
    }

    // 生成食物
    function generateFood() {
        // 安全检查：确保snake数组有效
        if (!snake || !Array.isArray(snake)) {
            food = {
                x: Math.floor(Math.random() * (canvasWidth / gridSize)),
                y: Math.floor(Math.random() * (canvasHeight / gridSize))
            };
            return;
        }
        
        // 确保食物不会出现在蛇身上
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * (canvasWidth / gridSize)),
                y: Math.floor(Math.random() * (canvasHeight / gridSize))
            };
        } while (snake.some(segment => segment && segment.x === newFood.x && segment.y === newFood.y));
        
        food = newFood;
    }

    // 绘制游戏画面
    function draw() {
        // 安全检查：确保ctx存在
        if (!ctx) return;
        
        // 清空画布
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        
        // 绘制网格（可选）
        drawGrid();
        
        // 绘制食物 - 增强安全检查
        if (food && food.x !== undefined && food.y !== undefined) {
            ctx.fillStyle = foodColor;
            ctx.beginPath();
            ctx.roundRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2, 5);
            ctx.fill();
        }
        
        // 在大作战模式中绘制AI蛇 - 增强安全检查
        if (gameMode === 'battle' && aiSnake && Array.isArray(aiSnake) && aiSnake.length > 0) {
            aiSnake.forEach((segment, index) => {
                // 安全检查：确保segment有效
                if (!segment || segment.x === undefined || segment.y === undefined) return;
                // AI蛇头使用不同颜色
                ctx.fillStyle = index === 0 ? aiHeadColor : aiSnakeColor;
                
                // 为AI蛇头添加眼睛
                if (index === 0) {
                    ctx.beginPath();
                    ctx.roundRect(segment.x * gridSize, segment.y * gridSize, gridSize - 2, gridSize - 2, 5);
                    ctx.fill();
                    
                    // 绘制眼睛 - 确保aiDirection存在
                    if (aiDirection) {
                        ctx.fillStyle = 'white';
                        // 根据方向调整眼睛位置
                        if (aiDirection === 'right') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + 6, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (aiDirection === 'left') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 8, segment.y * gridSize + 6, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (aiDirection === 'up') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 6, segment.y * gridSize + 8, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (aiDirection === 'down') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 6, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                } else {
                    // 绘制AI蛇身体
                    ctx.beginPath();
                    ctx.roundRect(segment.x * gridSize, segment.y * gridSize, gridSize - 2, gridSize - 2, 3);
                    ctx.fill();
                }
            });
        }
        
        // 绘制玩家蛇（确保玩家蛇始终在最上层） - 增强安全检查
        if (snake && Array.isArray(snake) && snake.length > 0) {
            snake.forEach((segment, index) => {
                // 安全检查：确保segment有效
                if (!segment || segment.x === undefined || segment.y === undefined) return;
                // 蛇头使用不同颜色
                ctx.fillStyle = index === 0 ? headColor : snakeColor;
                
                // 为蛇头添加眼睛
                if (index === 0) {
                    ctx.beginPath();
                    ctx.roundRect(segment.x * gridSize, segment.y * gridSize, gridSize - 2, gridSize - 2, 5);
                    ctx.fill();
                    
                    // 绘制眼睛 - 确保direction存在
                    if (direction) {
                        ctx.fillStyle = 'white';
                        // 根据方向调整眼睛位置
                        if (direction === 'right') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + 6, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (direction === 'left') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 8, segment.y * gridSize + 6, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (direction === 'up') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 6, segment.y * gridSize + 8, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        } else if (direction === 'down') {
                            ctx.beginPath();
                            ctx.arc(segment.x * gridSize + 6, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.arc(segment.x * gridSize + gridSize - 8, segment.y * gridSize + gridSize - 8, 2, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                } else {
                    // 绘制蛇身体
                    ctx.beginPath();
                    ctx.roundRect(segment.x * gridSize, segment.y * gridSize, gridSize - 2, gridSize - 2, 3);
                    ctx.fill();
                }
            });
        }
        
        // 如果游戏结束，显示游戏结束信息 - 确保score有效
        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
            
            ctx.fillStyle = 'white';
            ctx.font = '30px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('游戏结束', canvasWidth / 2, canvasHeight / 2 - 20);
            ctx.font = '20px Arial';
            ctx.fillText(`最终分数: ${score !== undefined ? score : 0}`, canvasWidth / 2, canvasHeight / 2 + 10);
            ctx.font = '16px Arial';
            ctx.fillText('按开始按钮重新开始', canvasWidth / 2, canvasHeight / 2 + 40);
        }
    }

    // 绘制网格背景
    function drawGrid() {
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 0.5;
        
        // 绘制垂直线
        for (let x = 0; x <= canvasWidth; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvasHeight);
            ctx.stroke();
        }
        
        // 绘制水平线
        for (let y = 0; y <= canvasHeight; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvasWidth, y);
            ctx.stroke();
        }
    }

    // 更新游戏状态
    function update() {
        // 关键安全检查：确保snake数组存在且有元素
        if (!snake || snake.length === 0 || !snake[0]) {
            console.warn('Snake数组无效，重新初始化游戏');
            initGame();
            return;
        }
        
        // 更新方向
        direction = nextDirection;
        
        // 获取蛇头位置
        const head = { x: snake[0].x, y: snake[0].y };
        
        // 根据方向移动蛇头
        switch (direction) {
            case 'up':
                head.y -= 1;
                break;
            case 'down':
                head.y += 1;
                break;
            case 'left':
                head.x -= 1;
                break;
            case 'right':
                head.x += 1;
                break;
        }
        
        // 检查碰撞 - 墙壁碰撞
        if (head.x < 0 || head.x >= canvasWidth / gridSize || 
            head.y < 0 || head.y >= canvasHeight / gridSize) {
            gameOver();
            return;
        }
        
        // 自身碰撞
        if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            gameOver();
            return;
        }
        
        // 添加新的头部
        snake.unshift(head);
        
        // 在大作战模式中，处理AI蛇的移动和碰撞检测
        if (gameMode === 'battle' && aiSnake && aiSnake[0]) {
            // AI移动决策
            aiMoveDecision();
            
            // 移动AI蛇
            const aiHead = { x: aiSnake[0].x, y: aiSnake[0].y };
            
            switch (aiDirection) {
                case 'up': aiHead.y -= 1; break;
                case 'down': aiHead.y += 1; break;
                case 'left': aiHead.x -= 1; break;
                case 'right': aiHead.x += 1; break;
            }
            
            // 检查AI蛇是否吃到食物
            if (aiHead && food && aiHead.x === food.x && aiHead.y === food.y) {
                // AI蛇吃到食物，增长并加分
                aiScore += 10;
                aiScoreElement.textContent = aiScore;
                
                // 添加AI蛇头部
                aiSnake.unshift(aiHead);
                
                // 生成新食物
                generateFood();
            } else {
                // 添加AI蛇头部
                aiSnake.unshift(aiHead);
                // 移除尾部
                aiSnake.pop();
            }
            
            // 检查玩家蛇是否吃到了AI蛇的尾巴
            const aiTail = aiSnake[aiSnake.length - 1];
            if (aiTail && aiTail.x === head.x && aiTail.y === head.y && aiSnake.length > 3) {
                // 玩家吃到AI蛇的尾巴，获得高分并截断AI蛇
                score += 50;
                scoreElement.textContent = score;
                
                // 更新最高分
                if (score > highScore) {
                    highScore = score;
                    highScoreElement.textContent = highScore;
                    localStorage.setItem('snakeHighScore', highScore);
                }
                
                // 截断AI蛇（保留头部和前面几个身体段）
                aiSnake = aiSnake.slice(0, Math.max(3, aiSnake.length - 3));
                
                // 生成新食物
                generateFood();
            }
            
            // 检查AI蛇是否吃到了玩家蛇的尾巴
            const playerTail = snake[snake.length - 1];
            if (aiHead && playerTail && aiHead.x === playerTail.x && aiHead.y === playerTail.y && snake.length > 3) {
                // AI吃到玩家蛇的尾巴，AI获得高分并截断玩家蛇
                aiScore += 50;
                aiScoreElement.textContent = aiScore;
                
                // 截断玩家蛇（保留头部和前面几个身体段）
                snake = snake.slice(0, Math.max(3, snake.length - 3));
                
                // 生成新食物
                generateFood();
            }
            
            // 检查AI蛇是否撞到墙壁
            if (aiHead.x < 0 || aiHead.x >= canvasWidth / gridSize || 
                aiHead.y < 0 || aiHead.y >= canvasHeight / gridSize) {
                // AI蛇撞到墙壁，重置AI蛇
                initAISnake();
                aiScore = Math.max(0, aiScore - 20);
                aiScoreElement.textContent = aiScore;
            }
            
            // 检查AI蛇是否撞到自己
            if (aiSnake.slice(1).some(segment => segment.x === aiHead.x && segment.y === aiHead.y)) {
                // AI蛇撞到自己，重置AI蛇
                initAISnake();
                aiScore = Math.max(0, aiScore - 20);
                aiScoreElement.textContent = aiScore;
            }
            
            // 检查AI蛇是否撞到玩家蛇（除了玩家蛇的头部）
            if (snake.slice(1).some(segment => segment.x === aiHead.x && segment.y === aiHead.y)) {
                // AI蛇撞到玩家蛇，AI蛇重置
                initAISnake();
                aiScore = Math.max(0, aiScore - 20);
                aiScoreElement.textContent = aiScore;
            }
            
            // 检查玩家蛇是否被AI蛇的头部撞到
            if (aiHead.x === head.x && aiHead.y === head.y) {
                // 玩家蛇被AI蛇撞到，游戏结束
                gameOver();
                return;
            }
        }
        
        // 检查玩家是否吃到食物 - 添加安全检查
        if (head && food && food.x !== undefined && food.y !== undefined && 
            head.x !== undefined && head.y !== undefined &&
            head.x === food.x && head.y === food.y) {
            // 增加分数
            score += 10;
            scoreElement.textContent = score;
            
            // 更新最高分
            if (score > highScore) {
                highScore = score;
                highScoreElement.textContent = highScore;
                localStorage.setItem('snakeHighScore', highScore);
            }
            
            // 生成新食物
            generateFood();
            
            // 随着分数增加，游戏速度加快
            if (score % 50 === 0 && gameSpeed > 30) {
                // 计算新速度，确保不会低于最小值
                let newSpeed = baseGameSpeed - Math.floor(score / 50) * 5;
                if (newSpeed < 30) newSpeed = 30;
                
                gameSpeed = newSpeed;
                clearInterval(gameInterval);
                gameInterval = setInterval(gameLoop, gameSpeed);
            }
        } else {
            // 如果没吃到食物，移除尾部
            snake.pop();
        }
        
        // 绘制更新后的画面
        draw();
    }

    // 游戏主循环
    function gameLoop() {
        // 确保游戏处于运行状态且未结束
        if (!isGameRunning || isGameOver) return;
        
        update();
    }

    // 游戏结束
    function gameOver() {
        clearInterval(gameInterval);
        isGameRunning = false;
        isGameOver = true;
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.textContent = '暂停';
        
        // 如果是大作战模式，在结束画面显示对战结果
        if (gameMode === 'battle') {
            // 这里可以在draw函数中添加特殊的结束显示
        }
        
        draw(); // 绘制游戏结束画面
    }
    
    // 切换游戏模式
    function switchGameMode(mode) {
        gameMode = mode;
        
        // 更新按钮状态
        if (mode === 'single') {
            singlePlayerBtn.classList.add('active');
            battleModeBtn.classList.remove('active');
            aiSnakeInfo.style.display = 'none';
            battleInstruction.style.display = 'none';
        } else {
            singlePlayerBtn.classList.remove('active');
            battleModeBtn.classList.add('active');
            aiSnakeInfo.style.display = 'block';
            battleInstruction.style.display = 'block';
        }
        
        // 如果游戏正在运行，重新初始化
        if (isGameRunning) {
            startGame();
        } else if (isGameOver) {
            // 如果游戏结束，重新初始化
            initGame();
        }
    }

    // 更新速度显示文本
    function updateSpeedDisplay(speed) {
        let speedText = '中等';
        if (speed >= speedLevels.slow) {
            speedText = '慢速';
        } else if (speed >= speedLevels.mediumSlow) {
            speedText = '偏慢';
        } else if (speed >= speedLevels.medium) {
            speedText = '中等';
        } else if (speed >= speedLevels.mediumFast) {
            speedText = '偏快';
        } else if (speed >= speedLevels.fast) {
            speedText = '快速';
        } else {
            speedText = '极速';
        }
        speedValue.textContent = speedText;
    }

    // 更新游戏速度
    function updateGameSpeed(newSpeed) {
        gameSpeed = newSpeed;
        baseGameSpeed = newSpeed;
        updateSpeedDisplay(newSpeed);
        
        // 如果游戏正在运行，更新游戏间隔
        if (isGameRunning) {
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }
    
    // 更新蛇的颜色
    function updateSnakeColor(newColor) {
        // 设置蛇身体颜色
        snakeColor = newColor;
        
        // 生成对应的深色调作为头部颜色（降低亮度约20%）
        // 简单实现：将十六进制颜色转换为RGB，降低亮度
        const hex = newColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        
        // 降低亮度约20%
        const darkR = Math.floor(r * 0.8);
        const darkG = Math.floor(g * 0.8);
        const darkB = Math.floor(b * 0.8);
        
        // 转换回十六进制
        headColor = `#${darkR.toString(16).padStart(2, '0')}${darkG.toString(16).padStart(2, '0')}${darkB.toString(16).padStart(2, '0')}`;
        
        // 更新自定义颜色选择器的值
        customColorPicker.value = newColor;
        
        // 更新颜色按钮的选中状态
        colorBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.color === newColor) {
                btn.classList.add('active');
            }
        });
        
        // 如果游戏正在运行或已暂停，重新绘制以更新颜色
        if (isGameRunning || !isGameOver) {
            draw();
        }
    }

    // 开始游戏
    function startGame() {
        if (!isGameRunning) {
            if (isGameOver) {
                initGame();
            }
            
            isGameRunning = true;
            startBtn.disabled = true;
            pauseBtn.disabled = false;
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }

    // 暂停游戏
    function pauseGame() {
        if (isGameRunning) {
            clearInterval(gameInterval);
            isGameRunning = false;
            pauseBtn.textContent = '继续';
            startBtn.disabled = false;
        } else {
            isGameRunning = true;
            pauseBtn.textContent = '暂停';
            startBtn.disabled = true;
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }

    // 键盘控制
    function handleKeyDown(e) {
        // 防止页面滚动
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
        }
        
        // 游戏控制
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (isGameOver) {
                startGame();
            } else {
                pauseGame();
            }
            return;
        }
        
        // 方向控制，防止180度转向
        if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && direction !== 'down') {
            nextDirection = 'up';
        } else if ((e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') && direction !== 'up') {
            nextDirection = 'down';
        } else if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && direction !== 'right') {
            nextDirection = 'left';
        } else if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && direction !== 'left') {
            nextDirection = 'right';
        }
    }

    // 触摸屏控制
    function handleTouch(e) {
        e.preventDefault();
        const touchX = e.touches[0].clientX;
        const touchY = e.touches[0].clientY;
        const canvasRect = canvas.getBoundingClientRect();
        const centerX = canvasRect.left + canvasRect.width / 2;
        const centerY = canvasRect.top + canvasRect.height / 2;
        
        const deltaX = touchX - centerX;
        const deltaY = touchY - centerY;
        
        // 判断滑动方向
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            // 水平滑动
            if (deltaX > 0 && direction !== 'left') {
                nextDirection = 'right';
            } else if (deltaX < 0 && direction !== 'right') {
                nextDirection = 'left';
            }
        } else {
            // 垂直滑动
            if (deltaY > 0 && direction !== 'up') {
                nextDirection = 'down';
            } else if (deltaY < 0 && direction !== 'down') {
                nextDirection = 'up';
            }
        }
    }

    // 触摸按钮控制
    function setupButtonControls() {
        upBtn.addEventListener('click', () => {
            if (direction !== 'down') {
                nextDirection = 'up';
            }
        });
        
        leftBtn.addEventListener('click', () => {
            if (direction !== 'right') {
                nextDirection = 'left';
            }
        });
        
        downBtn.addEventListener('click', () => {
            if (direction !== 'up') {
                nextDirection = 'down';
            }
        });
        
        rightBtn.addEventListener('click', () => {
            if (direction !== 'left') {
                nextDirection = 'right';
            }
        });
        
        // 速度滑块控制
        speedSlider.addEventListener('input', (e) => {
            const newSpeed = parseInt(e.target.value);
            updateGameSpeed(newSpeed);
        });
        
        // 颜色按钮控制
        colorBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const color = btn.dataset.color;
                updateSnakeColor(color);
            });
        });
        
        // 自定义颜色选择器控制
        customColorPicker.addEventListener('input', (e) => {
            const color = e.target.value;
            updateSnakeColor(color);
        });
    }

    // 事件监听器
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    document.addEventListener('keydown', handleKeyDown);
    canvas.addEventListener('touchstart', handleTouch, { passive: false });
    canvas.addEventListener('touchmove', handleTouch, { passive: false });
    
    // 游戏模式切换
    singlePlayerBtn.addEventListener('click', () => switchGameMode('single'));
    battleModeBtn.addEventListener('click', () => switchGameMode('battle'));
    
    // 设置按钮控制
    setupButtonControls();
    
    // 初始化速度显示
    updateSpeedDisplay(gameSpeed);
    speedSlider.value = gameSpeed;
    
    // 初始化颜色选择器
    colorBtns[0].classList.add('active'); // 默认选中第一个颜色
    
    // 初始化游戏
    initGame();
    
    // 初始化游戏模式显示
    switchGameMode('single');
});