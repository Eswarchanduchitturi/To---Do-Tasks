angular.module("todoApp", []).controller("todoController", function($scope, $http, $timeout, $window) {
  const API_URL = "/api/todos";
  const AI_API = "/api/ai"; 

  $scope.todos = [];
  $scope.newTodo = { priority: 'Medium', subtasks: [] };
  $scope.filter = 'All';
  $scope.darkMode = false;
  $scope.aiResult = "";

  let priorityChart, completionChart;

  /** ---------- INITIAL LOAD ---------- **/
  const saveLocal = () => $window.localStorage.setItem('todos', JSON.stringify($scope.todos));
  const loadLocal = () => {
    const stored = $window.localStorage.getItem('todos');
    if (stored) $scope.todos = JSON.parse(stored);
  };

  const loadTodos = () => {
    if ($window.navigator.onLine) {
      $http.get(API_URL).then(res => {
        $scope.todos = res.data;
        saveLocal();
        $timeout(updateCharts, 300);
      }).catch(loadLocal);
    } else loadLocal();
  };
  loadTodos();

  /** ---------- TASK CRUD ---------- **/
  $scope.addTodo = () => {
    if (!$scope.newTodo.title) return;
    const newTask = angular.copy($scope.newTodo);
    newTask._id = 'temp_' + Date.now().toString();
    newTask.completed = false;
    newTask.subtasks = [];
    $scope.todos.unshift(newTask);
    saveLocal();
    updateCharts();

    if ($window.navigator.onLine) {
      $http.post(API_URL, newTask).then(res => {
        const realTodo = $scope.todos.find(t => t._id === newTask._id);
        if(realTodo) {
          realTodo._id = res.data._id;
          saveLocal();
        }
      });
    }
    $scope.newTodo = { priority: 'Medium', subtasks: [] };
  };

  $scope.toggleTodo = todo => {
    todo.completed = !todo.completed;
    saveLocal();
    updateCharts();
    if ($window.navigator.onLine && !todo._id.startsWith('temp'))
      $http.put(`${API_URL}/${todo._id}`, todo).catch(() => saveLocal());
  };

  $scope.deleteTodo = todo => {
    $scope.todos = $scope.todos.filter(t => t._id !== todo._id);
    saveLocal();
    updateCharts();
    if ($window.navigator.onLine && !todo._id.startsWith('temp'))
      $http.delete(`${API_URL}/${todo._id}`).catch(() => saveLocal());
  };

  $scope.editTodo = todo => {
    const t = prompt("Edit Task", todo.title);
    if(t) todo.title = t;
    saveLocal();
  };

  /** ---------- SUBTASKS ---------- **/
  $scope.addSubtask = (todo) => {
    if(!todo.newSubtask || todo.newSubtask.trim() === '') return;
    todo.subtasks.push({
      _id: Date.now(),
      title: todo.newSubtask,
      completed: false,
      subtasks: [],
      newSubtask: ''
    });
    todo.newSubtask = '';
    saveLocal();
  };

  $scope.editSubtask = (todo, sub) => {
    const t = prompt("Edit Subtask", sub.title);
    if(t) sub.title = t;
    saveLocal();
  };

  $scope.deleteSubtask = (todo, sub) => {
    todo.subtasks = todo.subtasks.filter(s => s._id !== sub._id);
    saveLocal();
  };

  /** ---------- STREAK ---------- **/
  $scope.calculateStreak = () => {
    const completedDates = $scope.todos.filter(t => t.completed && t.dueDate)
      .map(t => new Date(t.dueDate).toDateString())
      .sort();
    let streak = 0, today = new Date().toDateString();
    for(let i=0;i<completedDates.length;i++){
      const day = new Date();
      day.setDate(day.getDate() - streak);
      if(completedDates[i] === today || completedDates[i] === day.toDateString()) streak++;
      else break;
    }
    return streak;
  };

  /** ---------- FILTER ---------- **/
  $scope.todoFilter = () => todo => $scope.filter==='All' || todo.category===$scope.filter;

  /** ---------- AI ---------- **/
  $scope.aiSuggest = () => {
    if ($scope.todos.length === 0) return $scope.aiResult = "No tasks to analyze.";
    $scope.aiResult = "Analyzing your tasks...";
    $http.post(AI_API, { mode: "prioritize", todos: $scope.todos })
      .then(res => { $scope.aiResult = res.data.result; })
      .catch(() => { $scope.aiResult = "AI service unavailable."; });
  };

  $scope.aiSummarize = () => {
    if ($scope.todos.length === 0) return $scope.aiResult = "No tasks to summarize.";
    $scope.aiResult = "Summarizing tasks...";
    $http.post(AI_API, { mode: "summary", todos: $scope.todos })
      .then(res => { $scope.aiResult = res.data.result; })
      .catch(() => { $scope.aiResult = "AI service unavailable."; });
  };

  /** ---------- CHARTS PLACEHOLDER ---------- **/
  function updateCharts(){ /* existing chart logic */ }

});
