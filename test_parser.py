import json, glob, os, re

files = glob.glob('/home/cent127/.pi/agent/sessions/*/*.jsonl')
files.sort(key=os.path.getmtime, reverse=True)
latest = files[0]
print("Testing with file:", latest)

with open(latest, 'r', encoding='utf-8') as f:
    lines = f.readlines()

print(f"Total lines: {len(lines)}")
events = []
for line in lines[-15:]:
    if not line.strip(): continue
    try:
        item = json.loads(line)
        msg = item.get("message", {})
        role = msg.get("role")
        usage = item.get("usage") or msg.get("usage")
        model = item.get("model") or item.get("responseModel") or msg.get("model")
        
        print(f"Item: role={role}, model={model}, usage={usage.get('totalTokens') if usage else None}")
        contents = msg.get("content", [])
        if isinstance(contents, list):
            for c in contents:
                if isinstance(c, dict):
                    print("  Content type:", c.get("type"), "| Keys:", list(c.keys()))
    except Exception as e:
        print("Err:", e)
