let todos = [];

function saveTodos(){
    try{
        localStorage.setItem('todos', JSON.stringify(todos));
    }catch(e){
        console.warn('Could not save todos to localStorage', e);
    }
}

function loadTodos(){
    try{
        const raw = localStorage.getItem('todos');
        if(raw){
            todos = JSON.parse(raw);
        }
    }catch(e){
        console.warn('Could not load todos from localStorage', e);
        todos = [];
    }
}

function validateForm(){
    const todo = document.getElementById('todo-input').value;
    const date = document.getElementById('todo-date').value;

    if (todo.trim() === '' || date.trim() === ''){
        alert('Please fill in both the todo and date fields.');
        return;
    }

    addTodo(todo, date);

    document.getElementById('todo-input').value = '';
    document.getElementById('todo-date').value = '';
}

function addTodo(todo, date){
    const todoItem = {
        id: Date.now().toString() + Math.floor(Math.random()*1000),
        task: todo,
        duedate: date,
        completed: false
    };

    todos.push(todoItem);
    saveTodos();
    renderTodos();
}


function renderTodos(filter) {
    const todoList = document.getElementById('todo-list');
    if(!todoList) return;

    todoList.innerHTML = '';

    const items = (typeof filter === 'string' && filter.trim() !== '')
        ? todos.filter(t => t.task.toLowerCase().includes(filter.toLowerCase()))
        : todos;

    if(items.length === 0){
        todoList.innerHTML = '<li>No todo today</li>';
        return;
    }

    items.forEach((todo) => {
        const doneClass = todo.completed ? 'line-through text-gray-400' : '';
        todoList.innerHTML += `
         <li data-id="${todo.id}" class="py-2">         
         <div class=\"flex items-center justify-between\">         
          <div>
          <p class=\"text-2xl ${doneClass}\">${todo.task} <span class=\"text-sm text-gray-500\">(${todo.duedate})</span></p>         
          </div>  
          <div class=\"space-x-2\">            
           <button onclick=\"toggleComplete('${todo.id}')\" class=\"border rounded px-2 py-1 bg-blue-500 text-white\">${todo.completed ? 'Undo' : 'Done'}</button>\n              
           <button onclick=\"deleteTodo('${todo.id}')\" class=\"border rounded px-2 py-1 bg-red-600 text-white\">Delete</button>       
            </div>    
            </div>     
            <hr />   
            </li>`;
    });
}

function ClearTodos() {
    if(!confirm('Clear all todos?')) return;
    todos = [];
    saveTodos();
    renderTodos();
}

function deleteTodo(id){
    todos = todos.filter(t => t.id !== id);
    saveTodos();
    renderTodos();
}

function toggleComplete(id){
    const t = todos.find(x => x.id === id);
    if(!t) return;
    t.completed = !t.completed;
    saveTodos();
    renderTodos();
}

function filterTodos(){
    const q = prompt('Filter todos by text (leave empty to reset):');
    if(q === null) return;
    renderTodos(q);
}


loadTodos();
renderTodos();

window.addEventListener('message', (event) => handleMessage(event), false);
window.addEventListener('error', (event) => handleError(event), false);

document.addEventListener('DOMContentLoaded', function (e) {
	onLoad();
});

if (window.parent !== window) {
	console.error = createConsoleOverride('ERROR');

	console.log = createConsoleOverride('LOG');

	console.warn = createConsoleOverride('WARN');

	console.info = createConsoleOverride('INFO');

	console.clear = createConsoleOverride('CLEAR');
}



function onLoad() {
	const connection = new WebSocket('ws://127.0.0.1:3001/75f1dc550f53bede25c70ba5dbe70a1c88ff7a6a');
	connection.addEventListener('message', (e) => handleSocketMessage(e.data));

	let onlyCtrlDown = false;

	const commandPayload = {
		path: window.location,
		title: document.title,
	};

	
	postParentMessage({
		command: 'update-path',
		text: JSON.stringify(commandPayload),
	});

	handleLinkHoverEnd();

	const links = document.getElementsByTagName('a');
	for (const link of links) {
		link.addEventListener('click', (e) => handleLinkClick(e.target.href));
		link.addEventListener('mouseenter', (e) =>
			handleLinkHoverStart(e.target.href)
		);
		link.addEventListener('mouseleave', () => handleLinkHoverEnd());
	}

	document.addEventListener('keydown', (e) => {
		onlyCtrlDown = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
		if ((e.key == 'F' || e.key == 'f') && onlyCtrlDown) {
			postParentMessage({
				command: 'show-find',
			});
			return;
		}
		postParentMessage({
			command: 'did-keydown',
			key: {
				key: e.key,
				keyCode: e.keyCode,
				code: e.code,
				shiftKey: e.shiftKey,
				altKey: e.altKey,
				ctrlKey: e.ctrlKey,
				metaKey: e.metaKey,
				repeat: e.repeat,
			},
		});
	});

	document.addEventListener('keyup', (e) => {
		onlyCtrlDown = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
		postParentMessage({
			command: 'did-keyup',
			key: {
				key: e.key,
				keyCode: e.keyCode,
				code: e.code,
				shiftKey: e.shiftKey,
				altKey: e.altKey,
				ctrlKey: e.ctrlKey,
				metaKey: e.metaKey,
				repeat: e.repeat,
			},
		});
	});
}


function createConsoleOverride(type) {
	const consoleOverrides = {
		ERROR: console.error,
		LOG: console.log,
		WARN: console.warn,
		INFO: console.info,
		CLEAR: console.clear,
	};
	return function (msg) {
		let stringifiedMsg = 'undefined';

		try {
			stringifiedMsg = JSON.stringify(msg);
			if (!stringifiedMsg) throw new Error('message is not in JSON format');
		} catch (err) {
			try {
				stringifiedMsg = msg.toString();
			} catch (err) {
			
			}
		}

		const messagePayload = {
			type: type,
			data: stringifiedMsg,
		};
		postParentMessage({
			command: 'console',
			text: JSON.stringify(messagePayload),
		});
		consoleOverrides[type].apply(console, arguments);
	};
}


function handleSocketMessage(data) {
	const parsedMessage = JSON.parse(data);
	switch (parsedMessage.command) {
		case 'reload': {
			reloadPage();
		}
	}
}


function handleMessage(event) {
	const message = event.data;

	switch (message.command) {
		case 'refresh':
			reloadPage();
			break;
		case 'refresh-forced':
			window.location.reload();
			break;
		case 'setup-parent-listener': {
			const commandPayload = {
				path: window.location,
				title: document.title,
			};

			postParentMessage({
				command: 'update-path',
				text: JSON.stringify(commandPayload),
			});
			break;
		}
		case 'find-next': {
			let findResult = window.find(message.text);
			if (!findResult) {
				if (hasFindResults(message.text)) {
					findToBeginning(message.text);
					findResult = true;
				}
			}
			postParentMessage({
				command: 'show-find-icon',
				text: findResult,
			});
			break;
		}
		case 'find-prev': {
			let findResult = window.find(message.text, false, true);
			if (!findResult) {
				if (hasFindResults(message.text)) {
					findToEnd(message.text);
					findResult = true;
				}
			}
			postParentMessage({
				command: 'show-find-icon',
				text: findResult,
			});
			break;
		}
		default: {
			if (
				event.data.command != 'perform-url-check' &&
				event.data.command != 'update-path'
			) {
				postParentMessage(event.data);
			}
		}
	}
}

function handleError(event) {
	const stackMessage = event.error.stack;
	const errorType = stackMessage.split(':')[0];

	if (errorType === 'Error') {
		const messagePayload = {
			type: 'UNCAUGHT_ERROR',
			data: stackMessage,
		};
		postParentMessage({
			command: 'console',
			text: JSON.stringify(messagePayload),
		});
	}
}

function hasFindResults(searchString) {
	window.getSelection().removeAllRanges();
	const canGoForward = window.find(searchString);
	const canGoBack = window.find(searchString, false, true);
	return canGoForward || canGoBack;
}


function findToBeginning(searchString) {
	window.getSelection().removeAllRanges();
	window.find(searchString);
}


function findToEnd(searchString) {
	window.getSelection().removeAllRanges();
	window.find(searchString, false, true);
}


function postParentMessage(data) {
	if (window.parent !== window) {
		window.parent.postMessage(data, '*');
	}
}


function handleLinkClick(linkTarget) {
	const host = 'http://127.0.0.1:3000';
	if (linkTarget && linkTarget != '' && !linkTarget.startsWith('javascript:')) {
		if (!linkTarget.startsWith(host)) {
			postParentMessage({ command: 'open-external-link', text: linkTarget });
		} else {
			postParentMessage({ command: 'perform-url-check', text: linkTarget });
		}
	}
}


function handleLinkHoverStart(linkTarget) {
	postParentMessage({
		command: 'link-hover-start',
		text: linkTarget,
	});
}

function handleLinkHoverEnd() {
	postParentMessage({
		command: 'link-hover-end',
	});
}

function reloadPage() {
	const block = document.body
		? document.body.hasAttribute('data-server-no-reload')
		: false;
	if (block) return;
	window.location.reload();
}
