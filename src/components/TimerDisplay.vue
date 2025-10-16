<template>
  <div class="timer-container">
    <div class="timer-circle">
      <div class="timer-display">
        <div class="time">{{ formattedTime }}</div>
        <div class="mode">{{ currentModeText }}</div>
      </div>
      <svg class="progress-ring" width="300" height="300">
        <circle
          class="progress-ring__circle"
          stroke="#667eea"
          stroke-width="8"
          fill="transparent"
          r="140"
          cx="150"
          cy="150"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="strokeDashoffset"
        />
      </svg>
    </div>
    
    <div class="controls">
      <button 
        class="btn btn-primary" 
        @click="toggleTimer"
        :disabled="isTransitioning"
      >
        {{ isRunning ? '暂停' : '开始' }}
      </button>
      <button 
        class="btn btn-secondary" 
        @click="resetTimer"
        :disabled="isTransitioning"
      >
        重置
      </button>
      <button 
        class="btn btn-tertiary" 
        @click="skipMode"
        :disabled="isTransitioning"
      >
        跳过
      </button>

    </div>
    
    <div class="mode-selector">
      <div class="mode-buttons">
        <button
          v-for="mode in modes"
          :key="mode.name"
          class="mode-btn"
          :class="{ active: currentMode === mode.name }"
          @click="setMode(mode.name)"
        >
          {{ mode.label }}
        </button>
      </div>
    </div>
    
    <div class="stats">
      <div class="stat-item">
        <span class="stat-label">今日番茄:</span>
        <span class="stat-value">{{ completedPomodoros }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">专注时长:</span>
        <span class="stat-value">{{ totalFocusTime }}分钟</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

// 添加emit定义
const emit = defineEmits<{
  pomodoroComplete: []
}>()

interface Mode {
  name: string
  label: string
  duration: number
  color: string
}

const modes: Mode[] = [
  { name: 'pomodoro', label: '番茄钟', duration: 25 * 60, color: '#667eea' },
  { name: 'shortBreak', label: '短休息', duration: 5 * 60, color: '#48bb78' },
  { name: 'longBreak', label: '长休息', duration: 15 * 60, color: '#ed8936' }
]

const currentMode = ref('pomodoro')
// 时间相关变量
const timeLeft = ref(modes[0].duration)
const isRunning = ref(false)
const isTransitioning = ref(false)
const completedPomodoros = ref(0)
const totalFocusTime = ref(0)

// 添加时间戳变量用于准确计时
let startTime: number | null = null
let pausedTime = 0
let interval: number | null = null

const currentModeConfig = computed(() => 
  modes.find(mode => mode.name === currentMode.value) || modes[0]
)

const currentModeText = computed(() => currentModeConfig.value.label)

const formattedTime = computed(() => {
  const minutes = Math.floor(timeLeft.value / 60)
  const seconds = timeLeft.value % 60
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
})

const circumference = 2 * Math.PI * 140
const strokeDashoffset = computed(() => {
  const progress = timeLeft.value / currentModeConfig.value.duration
  return circumference * (1 - progress)
})

const toggleTimer = () => {
  if (isRunning.value) {
    pauseTimer()
  } else {
    startTimer()
  }
}

const startTimer = () => {
  isRunning.value = true
  startTime = Date.now() - pausedTime
  
  interval = window.setInterval(() => {
    // 计算已经过去的时间
    const elapsed = Date.now() - (startTime || 0)
    const totalTime = currentModeConfig.value.duration * 1000 // 转换为毫秒
    
    // 计算剩余时间
    const remaining = Math.max(0, totalTime - elapsed)
    timeLeft.value = Math.ceil(remaining / 1000)
    
    // 检查是否完成
    if (remaining <= 0) {
      completeTimer()
    }
  }, 100) // 更频繁地更新，提高精度
}

const pauseTimer = () => {
  isRunning.value = false
  if (interval) {
    clearInterval(interval)
    interval = null
    
    // 保存已经过去的时间
    if (startTime) {
      pausedTime = Date.now() - startTime
    }
  }
}

const resetTimer = () => {
  pauseTimer()
  timeLeft.value = currentModeConfig.value.duration
  startTime = null
  pausedTime = 0
}

const setMode = (mode: string) => {
  if (currentMode.value === mode && !isRunning.value) return
  
  pauseTimer()
  currentMode.value = mode
  timeLeft.value = modes.find(m => m.name === mode)?.duration || modes[0].duration
  startTime = null
  pausedTime = 0
}

const skipMode = () => {
  const currentIndex = modes.findIndex(m => m.name === currentMode.value)
  const nextIndex = (currentIndex + 1) % modes.length
  setMode(modes[nextIndex].name)
}

const completeTimer = () => {
  pauseTimer()
  
  if (currentMode.value === 'pomodoro') {
    completedPomodoros.value++
    totalFocusTime.value += 25
    
    // 发射番茄钟完成事件
    emit('pomodoroComplete')
    
    // 播放完成音效
    playSound()
    
    // 决定下一个模式
    const nextMode = completedPomodoros.value % 4 === 0 ? 'longBreak' : 'shortBreak'
    setMode(nextMode)
  } else {
    // 休息完成后回到番茄钟
    setMode('pomodoro')
  }
  
  // 显示通知
  showNotification()
}

const playSound = () => {
  // 创建音频上下文并播放提示音
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()
  
  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)
  
  oscillator.frequency.value = 800
  oscillator.type = 'sine'
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1)
  
  oscillator.start(audioContext.currentTime)
  oscillator.stop(audioContext.currentTime + 1)
}

const showNotification = () => {
  if (Notification.permission === 'granted') {
    const message = currentMode.value === 'pomodoro' 
      ? '番茄钟完成！是时候休息一下了。' 
      : '休息结束！准备开始下一个番茄钟。'
    
    new Notification('番茄钟提醒', { body: message })
  }
}

// 处理窗口焦点变化
const handleVisibilityChange = () => {
  if (isRunning.value) {
    console.log('Visibility change detected, document.hidden:', document.hidden)
    // 如果窗口重新获得焦点，重新计算时间
    if (!document.hidden && startTime) {
      // 重新计算已经过去的时间
      const elapsed = Date.now() - startTime
      const totalTime = currentModeConfig.value.duration * 1000
      const remaining = Math.max(0, totalTime - elapsed)
      const oldTimeLeft = timeLeft.value
      timeLeft.value = Math.ceil(remaining / 1000)
      
      console.log(`Time recalculated: old=${oldTimeLeft}s, new=${timeLeft.value}s, elapsed=${Math.round(elapsed/1000)}s`)
      
      // 如果已经超时，立即完成
      if (remaining <= 0) {
        completeTimer()
      }
    }
  }
}

// 请求通知权限
onMounted(() => {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }
  
  // 添加页面可见性变化监听
  document.addEventListener('visibilitychange', handleVisibilityChange)
  
  // 如果在Electron环境中，添加窗口状态监听
  if (window.electronAPI) {
    // 监听窗口最小化事件
    window.electronAPI.onWindowMinimized(() => {
      console.log('Window minimized event received')
    })
    
    // 监听窗口恢复事件
    window.electronAPI.onWindowRestored(() => {
      console.log('Window restored event received')
      if (isRunning.value && startTime) {
        // 窗口恢复时重新校准时间
        const elapsed = Date.now() - startTime
        const totalTime = currentModeConfig.value.duration * 1000
        const remaining = Math.max(0, totalTime - elapsed)
        const oldTimeLeft = timeLeft.value
        timeLeft.value = Math.ceil(remaining / 1000)
        
        console.log(`Time recalculated on restore: old=${oldTimeLeft}s, new=${timeLeft.value}s, elapsed=${Math.round(elapsed/1000)}s`)
        
        // 如果已经超时，立即完成
        if (remaining <= 0) {
          completeTimer()
        }
      }
    })
    
    // 监听窗口焦点事件
    window.electronAPI.onWindowFocused(() => {
      console.log('Window focused event received')
      if (isRunning.value && startTime) {
        // 窗口获得焦点时重新校准时间
        const elapsed = Date.now() - startTime
        const totalTime = currentModeConfig.value.duration * 1000
        const remaining = Math.max(0, totalTime - elapsed)
        const oldTimeLeft = timeLeft.value
        timeLeft.value = Math.ceil(remaining / 1000)
        
        console.log(`Time recalculated on focus: old=${oldTimeLeft}s, new=${timeLeft.value}s, elapsed=${Math.round(elapsed/1000)}s`)
        
        // 如果已经超时，立即完成
        if (remaining <= 0) {
          completeTimer()
        }
      }
    })
  }
})

onUnmounted(() => {
  if (interval) {
    clearInterval(interval)
  }
  
  // 移除页面可见性变化监听
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped>
.timer-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
}

.timer-circle {
  position: relative;
  width: 300px;
  height: 300px;
}

.timer-display {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.time {
  font-size: 3em;
  font-weight: 300;
  color: #333;
  margin-bottom: 10px;
}

.mode {
  font-size: 1.2em;
  color: #666;
}

.progress-ring {
  transform: rotate(-90deg);
}

.progress-ring__circle {
  transition: stroke-dashoffset 0.5s ease-in-out;
}

.controls {
  display: flex;
  gap: 15px;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 25px;
  font-size: 1.1em;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 100px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f7fafc;
  color: #4a5568;
  border: 1px solid #e2e8f0;
}

.btn-secondary:hover:not(:disabled) {
  background: #edf2f7;
}

.btn-tertiary {
  background: #ed8936;
  color: white;
}

.btn-tertiary:hover:not(:disabled) {
  background: #dd6b20;
}

.mode-selector {
    margin-top: 20px;
}

.mode-buttons {
  display: flex;
  gap: 10px;
  background: #f7fafc;
  padding: 5px;
  border-radius: 25px;
}

.mode-btn {
  padding: 8px 16px;
  border: none;
  background: transparent;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.9em;
}

.mode-btn.active {
  background: white;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stats {
  display: flex;
  gap: 30px;
  margin-top: 20px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 0.9em;
  color: #666;
  margin-bottom: 5px;
}

.stat-value {
  display: block;
  font-size: 1.5em;
  font-weight: bold;
  color: #667eea;
}
</style>