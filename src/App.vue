<template>
  <div id="app">
    <header class="header">
      <h1>番茄钟任务追踪器</h1>
    </header>
    
    <main class="main-container">
      <div class="timer-section">
        <TimerDisplay @pomodoro-complete="handlePomodoroComplete" />
      </div>
      
      <div class="tasks-section">
        <TaskManager ref="taskManagerRef" />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import TimerDisplay from './components/TimerDisplay.vue'
import TaskManager from './components/TaskManager.vue'

const taskManagerRef = ref<InstanceType<typeof TaskManager>>()

const handlePomodoroComplete = () => {
  taskManagerRef.value?.incrementTaskPomodoro()
}
</script>

<style scoped>
.header {
  text-align: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.header h1 {
  margin: 0;
  font-size: 2.5em;
  font-weight: 300;
}

.main-container {
  display: flex;
  min-height: calc(100vh - 100px);
}

.timer-section {
  flex: 1;
  padding: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
}

.tasks-section {
  flex: 1;
  padding: 40px;
  background: white;
  border-left: 1px solid #e9ecef;
}

@media (max-width: 768px) {
  .main-container {
    flex-direction: column;
  }
  
  .timer-section,
  .tasks-section {
    padding: 20px;
  }
}
</style>
