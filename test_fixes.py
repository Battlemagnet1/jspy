# 测试修复效果的Python代码

# 测试1: 变量输出（之前没有输出）
x = 10
y = "Hello World"
name = "张三"
age = 25

# 测试2: 中文输出（之前会乱码）
print("中文测试：你好，世界！")
print(f"姓名：{name}，年龄：{age}")

# 测试3: 列表和字典
numbers = [1, 2, 3, 4, 5]
person = {"name": "李四", "age": 30, "city": "北京"}

print(f"数字列表：{numbers}")
print(f"个人信息：{person}")

# 测试4: 计算
result = x + age
print(f"计算结果：{x} + {age} = {result}")
