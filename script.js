// 全局变量
let editor = null;
const API_BASE_URL = 'http://localhost:5000';

// 初始化函数
async function initialize() {
    try {
        // 初始化代码编辑器
        await initializeEditor();
        
        // 初始化文件拖拽功能
        initializeFileDrop();
        
        // 检查后端服务状态
        await checkBackendStatus();
        
        console.log('Python代码运行器初始化完成');
    } catch (error) {
        console.error('初始化失败:', error);
        showOutput('初始化失败: ' + error.message, 'error');
    }
}

// 初始化Monaco编辑器
async function initializeEditor() {
    return new Promise((resolve, reject) => {
        require.config({ paths: { 'vs': 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' }});
        
        require(['vs/editor/editor.main'], function() {
            try {
                editor = monaco.editor.create(document.getElementById('editor'), {
                    value: '# 欢迎使用Python代码运行器\n# 您可以在这里编写Python代码，或者拖拽.py文件到上方区域\n\nprint("Hello, World!")\n\n# 计算斐波那契数列示例\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)\n\nprint("斐波那契数列前10项:")\nfor i in range(10):\n    print(f"F({i}) = {fibonacci(i)}")',
                    language: 'python',
                    theme: 'vs-dark',
                    fontSize: 14,
                    lineNumbers: 'on',
                    roundedSelection: false,
                    scrollBeyondLastLine: false,
                    readOnly: false,
                    automaticLayout: true,
                    minimap: { enabled: true },
                    wordWrap: 'on'
                });
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    });
}

// 检查后端服务状态
async function checkBackendStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            const data = await response.json();
            showOutput(`后端服务状态: ${data.status} - ${data.message}`, 'success');
        } else {
            showOutput('后端服务连接失败，请确保Flask服务器正在运行', 'error');
            showOutput('请在命令行运行: python app.py', 'warning');
        }
    } catch (error) {
        showOutput('无法连接到后端服务', 'error');
        showOutput('请确保Flask服务器正在运行: python app.py', 'warning');
    }
}

// 初始化文件拖拽功能
function initializeFileDrop() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    
    // 拖拽事件处理
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });
    
    // 点击选择文件
    dropZone.addEventListener('click', () => {
        fileInput.click();
    });
    
    // 文件输入变化
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });
}

// 处理文件
function handleFile(file) {
    if (!file.name.endsWith('.py') && !file.name.endsWith('.txt')) {
        showOutput('错误：请选择Python文件(.py)或文本文件(.txt)', 'error');
        return;
    }
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const content = e.target.result;
        editor.setValue(content);
        showOutput(`成功加载文件: ${file.name}`, 'success');
    };
    
    reader.onerror = function() {
        showOutput('错误：读取文件失败', 'error');
    };
    
    reader.readAsText(file);
}

// 运行代码
async function runCode() {
    const code = editor.getValue();
    
    if (!code.trim()) {
        showOutput('错误：代码编辑器为空', 'error');
        return;
    }
    
    try {
        showOutput('正在运行代码...', 'warning');
        
        const response = await fetch(`${API_BASE_URL}/run`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code: code })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            if (result.output) {
                showOutput(result.output, 'success');
            }
            if (result.error) {
                showOutput(result.error, 'error');
            }
        } else {
            showOutput(`执行错误: ${result.error}`, 'error');
        }
        
    } catch (error) {
        console.error('代码执行错误:', error);
        showOutput('网络错误: ' + error.message, 'error');
        showOutput('请确保Flask服务器正在运行: python app.py', 'warning');
    }
}

// 清空代码
function clearCode() {
    if (confirm('确定要清空代码编辑器吗？')) {
        editor.setValue('');
        showOutput('代码编辑器已清空', 'warning');
    }
}

// 清空输出
function clearOutput() {
    const output = document.getElementById('output');
    output.innerHTML = '<div class="output-placeholder">运行结果将显示在这里...</div>';
}

// 显示输出
function showOutput(message, type = 'success') {
    const output = document.getElementById('output');
    const placeholder = output.querySelector('.output-placeholder');
    
    if (placeholder) {
        output.removeChild(placeholder);
    }
    
    const outputLine = document.createElement('div');
    outputLine.className = `output-${type}`;
    outputLine.textContent = message;
    
    output.appendChild(outputLine);
    output.scrollTop = output.scrollHeight;
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initialize);

// 添加键盘快捷键
document.addEventListener('keydown', (e) => {
    // Ctrl+Enter 或 Cmd+Enter 运行代码
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runCode();
    }
    
    // Ctrl+L 或 Cmd+L 清空输出
    if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
        e.preventDefault();
        clearOutput();
    }
});

// 错误处理
window.addEventListener('error', (e) => {
    console.error('全局错误:', e.error);
    showOutput('发生错误: ' + e.error.message, 'error');
});

// 添加一些有用的示例函数
function loadExample(exampleName) {
    const examples = {
        'hello': 'print("Hello, World!")\n\n# 简单的Python程序\nname = "Python用户"\nprint(f"您好, {name}!")',
        
        'math': '# 数学计算示例\nimport math\n\n# 计算圆的面积\nradius = 5\narea = math.pi * radius ** 2\nprint(f"半径为{radius}的圆面积: {area:.2f}")\n\n# 解二次方程\na, b, c = 1, -3, 2\ndiscriminant = b**2 - 4*a*c\nif discriminant >= 0:\n    x1 = (-b + math.sqrt(discriminant)) / (2*a)\n    x2 = (-b - math.sqrt(discriminant)) / (2*a)\n    print(f"方程 {a}x² + {b}x + {c} = 0 的解为: x1={x1:.2f}, x2={x2:.2f}")',
        
        'list': '# 列表操作示例\nnumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]\n\n# 过滤偶数\neven_numbers = [x for x in numbers if x % 2 == 0]\nprint(f"偶数: {even_numbers}")\n\n# 计算平方\nsquares = [x**2 for x in numbers]\nprint(f"平方: {squares}")\n\n# 列表排序和切片\nfruits = ["apple", "banana", "orange", "grape", "kiwi"]\nsorted_fruits = sorted(fruits)\nprint(f"排序后的水果: {sorted_fruits}")\nprint(f"前三个水果: {sorted_fruits[:3]}")',
        
        'file': '# 文件操作模拟\n# 注意：在浏览器环境中，文件操作受到限制\n\n# 模拟读取文件内容\nfile_content = """这是模拟的文件内容\n第一行\n第二行\n第三行\n包含一些Python代码:\n\nfor i in range(5):\n    print(f"Line {i}")\n"""\n\nprint("文件内容:")\nprint(file_content)\n\n# 统计行数和单词数\nlines = file_content.split("\\n")\nwords = file_content.split()\nprint(f"\\n统计信息:")\nprint(f"行数: {len(lines)}")\nprint(f"单词数: {len(words)}")'
    };
    
    if (examples[exampleName]) {
        editor.setValue(examples[exampleName]);
        showOutput(`已加载示例: ${exampleName}`, 'success');
    }
}
