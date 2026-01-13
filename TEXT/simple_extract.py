import sys
import subprocess

# First try to install docx library
try:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "python-docx", "-q"])
    print("Installed python-docx")
except:
    pass

try:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "docx2txt", "-q"])
    print("Installed docx2txt")
except:
    pass

import os
import json
from pathlib import Path

# Now try to read the files
def read_docx(filepath):
    """Read .docx file"""
    try:
        from docx import Document
        doc = Document(filepath)

        content = {
            'text': [],
            'tables': []
        }

        for para in doc.paragraphs:
            if para.text.strip():
                content['text'].append(para.text.strip())

        for table in doc.tables:
            table_data = []
            for row in table.rows:
                row_data = [cell.text.strip() for cell in row.cells]
                table_data.append(row_data)
            content['tables'].append(table_data)

        return content
    except Exception as e:
        print(f"Error reading docx: {e}")
        return None

def read_doc(filepath):
    """Read .doc file using docx2txt"""
    try:
        import docx2txt
        text = docx2txt.process(filepath)
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        return {'text': lines, 'tables': []}
    except Exception as e:
        print(f"Error reading doc: {e}")
        return None

def extract_info(content, filename):
    """Extract structured information"""
    info = {
        'filename': filename,
        'product_name': '',
        'duration': '',
        'adult_price': '',
        'child_price': '',
        'single_supplement': '',
        'daily_itinerary': [],
        'main_attractions': [],
        'departure_dates': [],
        'cost_includes': '',
        'cost_excludes': ''
    }

    text = content.get('text', [])
    tables = content.get('tables', [])

    # Product name - find first line with 【】 brackets
    for line in text[:20]:
        if '【' in line and '】' in line:
            info['product_name'] = line
            break

    # Duration
    for line in text[:30]:
        if '双飞' in line or '天' in line:
            if any(str(i) in line for i in range(6, 15)):
                info['duration'] = line
                break

    # Prices
    for i, line in enumerate(text):
        if '成人' in line or '市场价' in line:
            # Check surrounding lines for price
            for j in range(max(0, i-1), min(len(text), i+3)):
                if '¥' in text[j] or '元' in text[j] or any(str(d) in text[j] for d in range(1000, 10000)):
                    info['adult_price'] = text[j]
                    break
        if '儿童' in line:
            for j in range(max(0, i-1), min(len(text), i+3)):
                if '¥' in text[j] or '元' in text[j]:
                    info['child_price'] = text[j]
                    break
        if '单房差' in line:
            info['single_supplement'] = line

    # Daily itinerary from tables
    for table in tables:
        if len(table) > 1:
            for row in table[1:]:  # Skip header
                if len(row) >= 2:
                    info['daily_itinerary'].append(row)

    # Also extract from text for itinerary
    current_day = None
    for line in text:
        if line.startswith('D') or line.startswith('Day') or '第' in line:
            if '天' in line:
                current_day = line
        if current_day and any(kw in line for kw in ['住宿', '用餐', '游览', '景点']):
            info['daily_itinerary'].append([current_day, line])

    # Main attractions
    attractions = ['天池', '喀纳斯', '伊犁', '禾木', '魔鬼城', '赛里木', '那拉提', '独山子', '可可托海', '五彩滩']
    for line in text:
        for attr in attractions:
            if attr in line and line not in info['main_attractions']:
                info['main_attractions'].append(line)
                break

    # Departure dates
    for line in text:
        if any(kw in line for kw in ['出发', '班期', '月', '日']):
            if any(str(d) in line for d in range(1, 32)):
                info['departure_dates'].append(line)

    # Cost includes/excludes
    in_include = False
    in_exclude = False
    for line in text:
        if '费用包含' in line or '接待标准' in line:
            in_include = True
            in_exclude = False
            continue
        if '费用不含' in line or '不含' in line:
            in_exclude = True
            in_include = False
            continue
        if in_include:
            info['cost_includes'] += line + ' | '
        if in_exclude:
            info['cost_excludes'] += line + ' | '

    return info

# Main execution
base_path = Path(r"E:\测试\TEXT")
files = [
    "（乐游）【戏雪喀伊】双飞8天（0105更新）.doc",
    "11月起【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx",
    "广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx"
]

results = []

for file in files:
    filepath = base_path / file
    print(f"\n{'='*70}")
    print(f"Processing: {file}")
    print(f"{'='*70}")

    if file.endswith('.docx'):
        content = read_docx(filepath)
    elif file.endswith('.doc'):
        content = read_doc(filepath)

    if content:
        info = extract_info(content, file)
        results.append(info)

        # Print preview
        print(f"\n产品名称: {info['product_name'][:80]}")
        print(f"行程天数: {info['duration'][:60]}")
        print(f"成人价格: {info['adult_price'][:60]}")
        print(f"儿童价格: {info['child_price'][:60]}")
        print(f"单房差: {info['single_supplement'][:60]}")
        print(f"主要景点数: {len(info['main_attractions'])}")
        print(f"出发日期数: {len(info['departure_dates'])}")
        print(f"行程条目数: {len(info['daily_itinerary'])}")

# Save results
output = base_path / "comparison_data.json"
with open(output, 'w', encoding='utf-8') as f:
    json.dump(results, f, ensure_ascii=False, indent=2)

print(f"\n{'='*70}")
print(f"Results saved to: {output}")
print(f"{'='*70}")
