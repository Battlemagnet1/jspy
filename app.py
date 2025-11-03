from flask import Flask, request, jsonify, send_from_directory
import subprocess
import tempfile
import os
import uuid

app = Flask(__name__)

# 配置静态文件路径
app.static_folder = '.'
app.static_url_path = ''

@app.route('/')
def index():
    """提供根目录的index.html文件"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """提供其他静态文件"""
    return send_from_directory('.', filename)

@app.route('/run', methods=['POST'])
def run_python_code():
    try:
        data = request.get_json()
        code = data.get('code', '')
        
        if not code.strip():
            return jsonify({'success': False, 'output': '错误：代码不能为空'})
        
        # 检查代码中是否包含input()，如果包含则提供警告
        if 'input(' in code:
            return jsonify({
                'success': False,
                'output': '警告：检测到input()函数\n\n在网页环境中，input()函数无法正常工作，因为无法提供交互式输入。\n\n建议的替代方案：\n1. 使用硬编码值代替input()\n2. 在代码中预定义变量值\nn3. 对于需要用户输入的场景，请考虑使用其他方式实现\n\n示例：\n# 将 input("请输入姓名: ") 替换为\nname = "张三"  # 硬编码值\nprint(f"您好, {name}!")'
            })
        
        # 创建临时文件
        with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False, encoding='utf-8') as f:
            f.write(code)
            temp_file = f.name
        
        try:
            # 执行Python代码，确保正确处理中文编码
            result = subprocess.run(
                ['python', temp_file],
                capture_output=True,
                text=True,
                timeout=30,  # 30秒超时
                encoding='utf-8',
                errors='replace',  # 处理编码错误
                env={**os.environ, 'PYTHONIOENCODING': 'utf-8'}  # 强制Python使用UTF-8编码
            )
            
            # 处理输出，确保中文正确显示
            output = result.stdout
            if not output and result.stderr:
                output = result.stderr
            elif result.stderr:
                output += f"\n错误: {result.stderr}"
            
            # 如果输出为空，提供友好的提示
            if not output.strip():
                output = "代码执行成功，但没有输出内容"
            
            success = result.returncode == 0
            
            return jsonify({
                'success': success,
                'output': output,
                'returncode': result.returncode
            })
            
        except subprocess.TimeoutExpired:
            return jsonify({
                'success': False,
                'output': '错误：代码执行超时（超过30秒）'
            })
        except Exception as e:
            return jsonify({
                'success': False,
                'output': f'执行错误: {str(e)}'
            })
            
    except Exception as e:
        return jsonify({
            'success': False,
            'output': f'服务器错误: {str(e)}'
        })
    finally:
        # 清理临时文件
        try:
            if 'temp_file' in locals():
                os.unlink(temp_file)
        except:
            pass

@app.route('/health')
def health_check():
    return jsonify({'status': 'healthy', 'python_version': '3.x'})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
