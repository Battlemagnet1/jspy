# 测试带注释的变量赋值
x = 10  # 这是一个注释
y = "Hello"  # 另一个注释
name = "张三"  # 中文注释

# 测试input()检测
# user_input = input("请输入：")  # 这应该被检测到
user_input = "测试值"  # 硬编码替代

print(f"x = {x}")
print(f"y = {y}")
print(f"name = {name}")
print(f"user_input = {user_input}")
