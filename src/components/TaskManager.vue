<template>
  <div class="task-manager">
    <div class="task-header">
      <h2>任务管理</h2>
      <button class="add-btn" @click="showAddTask = true">
        <span class="plus">+</span>
        添加任务
      </button>
    </div>
    
    <div class="task-filters">
      <button
        v-for="filter in filters"
        :key="filter.value"
        class="filter-btn"
        :class="{ active: currentFilter === filter.value }"
        @click="currentFilter = filter.value"
      >
        {{ filter.label }}
        <span class="count" v-if="getTaskCount(filter.value) > 0">
          {{ getTaskCount(filter.value) }}
        </span>
      </button>
    </div>
    
    <div class="task-list">
      <div
        v-for="task in filteredTasks"
        :key="task.id"
        class="task-item"
        :class="{ 
          completed: task.completed,
          active: task.id === activeTaskId 
        }"
      >
        <div class="task-content">
          <div class="task-checkbox">
            <input
              type="checkbox"
              :checked="task.completed"
              @change="toggleTask(task.id)"
            />
          </div>
          
          <div class="task-info">
            <h3 class="task-title">{{ task.title }}</h3>
            <p class="task-description" v-if="task.description">{{ task.description }}</p>
            <div class="task-meta">
              <span class="task-pomodoros">
                🍅 {{ task.completedPomodoros }}/{{ task.estimatedPomodoros }}
              </span>
              <span class="task-date">{{ formatDate(task.createdAt) }}</span>
            </div>
          </div>
          
          <div class="task-actions">
            <button
              class="action-btn start-btn"
              :class="{ active: task.id === activeTaskId }"
              @click="setActiveTask(task.id)"
              :disabled="task.completed"
            >
              {{ task.id === activeTaskId ? '进行中' : '开始' }}
            </button>
            <button
              class="action-btn edit-btn"
              @click="editTask(task)"
            >
              编辑
            </button>
            <button
              class="action-btn delete-btn"
              @click="deleteTask(task.id)"
            >
              删除
            </button>
          </div>
        </div>
        
        <div class="task-progress">
          <div class="progress-bar">
            <div 
              class="progress-fill"
              :style="{ width: getTaskProgress(task) + '%' }"
            ></div>
          </div>
        </div>
      </div>
      
      <div v-if="filteredTasks.length === 0" class="empty-state">
        <div class="empty-icon">📝</div>
        <p>{{ getEmptyMessage() }}</p>
      </div>
    </div>
    
    <!-- 添加/编辑任务模态框 -->
    <div v-if="showAddTask || editingTask" class="modal-overlay" @click="closeModal">
      <div class="modal" @click.stop>
        <h3>{{ editingTask ? '编辑任务' : '添加新任务' }}</h3>
        
        <form @submit.prevent="saveTask">
          <div class="form-group">
            <label>任务标题 *</label>
            <input
              v-model="taskForm.title"
              type="text"
              placeholder="输入任务标题"
              required
              maxlength="100"
            />
          </div>
          
          <div class="form-group">
            <label>任务描述</label>
            <textarea
              v-model="taskForm.description"
              placeholder="添加任务描述（可选）"
              rows="3"
              maxlength="500"
            ></textarea>
          </div>
          
          <div class="form-group">
            <label>预计番茄钟数量</label>
            <div class="pomodoro-selector">
              <button
                v-for="n in [1,2,3,4,5,6,7,8]"
                :key="n"
                type="button"
                class="pomodoro-btn"
                :class="{ active: taskForm.estimatedPomodoros === n }"
                @click="taskForm.estimatedPomodoros = n"
              >
                {{ n }}
              </button>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              {{ editingTask ? '更新' : '添加' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  estimatedPomodoros: number
  completedPomodoros: number
  createdAt: Date
  completedAt?: Date
}

const filters = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'completed', label: '已完成' }
]

const tasks = ref<Task[]>([])
const currentFilter = ref('all')
const activeTaskId = ref<string | null>(null)
const showAddTask = ref(false)
const editingTask = ref<Task | null>(null)

const taskForm = ref({
  title: '',
  description: '',
  estimatedPomodoros: 1
})

// 从localStorage加载任务
onMounted(() => {
  const savedTasks = localStorage.getItem('pomodoro-tasks')
  if (savedTasks) {
    tasks.value = JSON.parse(savedTasks).map((task: any) => ({
      ...task,
      createdAt: new Date(task.createdAt),
      completedAt: task.completedAt ? new Date(task.completedAt) : undefined
    }))
  }
})

// 保存任务到localStorage
const saveTasksToStorage = () => {
  localStorage.setItem('pomodoro-tasks', JSON.stringify(tasks.value))
}

const filteredTasks = computed(() => {
  switch (currentFilter.value) {
    case 'active':
      return tasks.value.filter(task => !task.completed)
    case 'completed':
      return tasks.value.filter(task => task.completed)
    default:
      return tasks.value
  }
})

const getTaskCount = (filter: string) => {
  switch (filter) {
    case 'active':
      return tasks.value.filter(task => !task.completed).length
    case 'completed':
      return tasks.value.filter(task => task.completed).length
    default:
      return tasks.value.length
  }
}

const getTaskProgress = (task: Task) => {
  return Math.min((task.completedPomodoros / task.estimatedPomodoros) * 100, 100)
}

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const getEmptyMessage = () => {
  switch (currentFilter.value) {
    case 'active':
      return '没有进行中的任务'
    case 'completed':
      return '没有已完成的任务'
    default:
      return '还没有添加任务'
  }
}

const addTask = () => {
  const newTask: Task = {
    id: Date.now().toString(),
    title: taskForm.value.title,
    description: taskForm.value.description,
    completed: false,
    estimatedPomodoros: taskForm.value.estimatedPomodoros,
    completedPomodoros: 0,
    createdAt: new Date()
  }
  
  tasks.value.unshift(newTask)
  saveTasksToStorage()
  closeModal()
}

const editTask = (task: Task) => {
  editingTask.value = task
  taskForm.value = {
    title: task.title,
    description: task.description,
    estimatedPomodoros: task.estimatedPomodoros
  }
}

const updateTask = () => {
  if (!editingTask.value) return
  
  const task = tasks.value.find(t => t.id === editingTask.value!.id)
  if (task) {
    task.title = taskForm.value.title
    task.description = taskForm.value.description
    task.estimatedPomodoros = taskForm.value.estimatedPomodoros
    saveTasksToStorage()
  }
  
  closeModal()
}

const deleteTask = (id: string) => {
  if (confirm('确定要删除这个任务吗？')) {
    tasks.value = tasks.value.filter(task => task.id !== id)
    if (activeTaskId.value === id) {
      activeTaskId.value = null
    }
    saveTasksToStorage()
  }
}

const toggleTask = (id: string) => {
  const task = tasks.value.find(t => t.id === id)
  if (task) {
    task.completed = !task.completed
    task.completedAt = task.completed ? new Date() : undefined
    
    if (task.completed && activeTaskId.value === id) {
      activeTaskId.value = null
    }
    
    saveTasksToStorage()
  }
}

const setActiveTask = (id: string) => {
  if (activeTaskId.value === id) {
    activeTaskId.value = null
  } else {
    activeTaskId.value = id
  }
}

const saveTask = () => {
  if (editingTask.value) {
    updateTask()
  } else {
    addTask()
  }
}

const closeModal = () => {
  showAddTask.value = false
  editingTask.value = null
  taskForm.value = {
    title: '',
    description: '',
    estimatedPomodoros: 1
  }
}

// 暴露给父组件的方法
const incrementTaskPomodoro = () => {
  if (activeTaskId.value) {
    const task = tasks.value.find(t => t.id === activeTaskId.value)
    if (task && !task.completed) {
      task.completedPomodoros++
      saveTasksToStorage()
    }
  }
}

// 让父组件可以调用这个方法
defineExpose({
  incrementTaskPomodoro
})
</script>

<style scoped>
.task-manager {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.task-header h2 {
  margin: 0;
  color: #2d3748;
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9em;
  transition: all 0.3s ease;
}

.add-btn:hover {
  background: #5a67d8;
  transform: translateY(-1px);
}

.plus {
  font-size: 1.2em;
  font-weight: bold;
}

.task-filters {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.filter-btn {
  padding: 8px 16px;
  border: 1px solid #e2e8f0;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9em;
  transition: all 0.3s ease;
  position: relative;
}

.filter-btn.active {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

.count {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #e53e3e;
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  font-size: 0.7em;
  display: flex;
  align-items: center;
  justify-content: center;
}

.task-list {
  flex: 1;
  overflow-y: auto;
}

.task-item {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  transition: all 0.3s ease;
}

.task-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.task-item.active {
  border-color: #667eea;
  background: #f7fafc;
}

.task-item.completed {
  opacity: 0.7;
}

.task-item.completed .task-title {
  text-decoration: line-through;
  color: #718096;
}

.task-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.task-checkbox input[type="checkbox"] {
  width: 20px;
  height: 20px;
  cursor: pointer;
}

.task-info {
  flex: 1;
}

.task-title {
  margin: 0 0 4px 0;
  font-size: 1.1em;
  color: #2d3748;
}

.task-description {
  margin: 0 0 8px 0;
  color: #718096;
  font-size: 0.9em;
}

.task-meta {
  display: flex;
  gap: 15px;
  font-size: 0.8em;
  color: #a0aec0;
}

.task-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border: 1px solid #e2e8f0;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8em;
  transition: all 0.3s ease;
}

.start-btn {
  color: #667eea;
  border-color: #667eea;
}

.start-btn.active {
  background: #667eea;
  color: white;
}

.start-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.edit-btn {
  color: #4299e1;
}

.delete-btn {
  color: #e53e3e;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.task-progress {
  margin-top: 12px;
}

.progress-bar {
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  transition: width 0.3s ease;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #a0aec0;
}

.empty-icon {
  font-size: 3em;
  margin-bottom: 10px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: white;
  border-radius: 12px;
  padding: 30px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.modal h3 {
  margin: 0 0 20px 0;
  color: #2d3748;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #4a5568;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 1em;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.pomodoro-selector {
  display: flex;
  gap: 8px;
}

.pomodoro-btn {
  width: 40px;
  height: 40px;
  border: 1px solid #e2e8f0;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pomodoro-btn.active {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 30px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1em;
  transition: all 0.3s ease;
}

.btn-primary {
  background: #667eea;
  color: white;
}

.btn-secondary {
  background: #f7fafc;
  color: #4a5568;
  border: 1px solid #e2e8f0;
}

.btn:hover {
  transform: translateY(-1px);
}
</style>