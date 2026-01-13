#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script to extract content from Word documents (.doc and .docx)
"""

import os
import sys
import subprocess
from pathlib import Path

# Install required packages
def install_package(package):
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        print(f"Successfully installed {package}")
    except subprocess.CalledProcessError:
        print(f"Failed to install {package}")
        return False
    return True

# Try to install required packages
print("Installing required packages...")
install_package("python-docx")

# For .doc files, we need additional libraries
install_package("pywin32")  # For Windows COM automation
install_package("docx2txt")  # Alternative for .doc files

import docx
from docx import Document

def extract_docx_content(filepath):
    """Extract content from .docx file using python-docx"""
    try:
        doc = Document(filepath)
        content = {
            'paragraphs': [],
            'tables': []
        }

        # Extract paragraphs
        for para in doc.paragraphs:
            if para.text.strip():
                content['paragraphs'].append(para.text.strip())

        # Extract tables
        for table in doc.tables:
            table_data = []
            for row in table.rows:
                row_data = []
                for cell in row.cells:
                    row_data.append(cell.text.strip())
                table_data.append(row_data)
            content['tables'].append(table_data)

        return content
    except Exception as e:
        print(f"Error reading {filepath}: {e}")
        return None

def extract_doc_content(filepath):
    """Extract content from .doc file - try multiple methods"""
    # Method 1: Try pywin32 (Windows only)
    try:
        import win32com.client

        word = win32com.client.Dispatch("Word.Application")
        word.Visible = False

        doc = word.Documents.Open(str(filepath))
        content = {
            'paragraphs': [],
            'tables': []
        }

        # Extract all text
        full_text = doc.Content.Text
        lines = full_text.split('\n')
        content['paragraphs'] = [line.strip() for line in lines if line.strip()]

        # Extract tables
        for table in doc.Tables:
            table_data = []
            for row in table.Rows:
                row_data = []
                for cell in row.Cells:
                    row_data.append(cell.Range.Text.strip())
                table_data.append(row_data)
            content['tables'].append(table_data)

        doc.Close(False)
        word.Quit()

        return content
    except ImportError:
        print("pywin32 not available, trying alternative methods...")
    except Exception as e:
        print(f"Error using pywin32: {e}")

    # Method 2: Try docx2txt
    try:
        import docx2txt
        text = docx2txt.process(filepath)
        lines = text.split('\n')
        return {
            'paragraphs': [line.strip() for line in lines if line.strip()],
            'tables': []
        }
    except ImportError:
        print("docx2txt not available")
    except Exception as e:
        print(f"Error using docx2txt: {e}")

    # Method 3: Try antiword (Linux)
    try:
        result = subprocess.run(['antiword', filepath], capture_output=True, text=True)
        if result.returncode == 0:
            lines = result.stdout.split('\n')
            return {
                'paragraphs': [line.strip() for line in lines if line.strip()],
                'tables': []
            }
    except FileNotFoundError:
        pass

    return None

def parse_itinerary(content, filename):
    """Parse itinerary information from document content"""
    result = {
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

    paragraphs = content.get('paragraphs', [])
    tables = content.get('tables', [])

    # Extract product name (usually in first few paragraphs)
    for i, para in enumerate(paragraphs[:10]):
        if any(keyword in para for keyword in ['【', '产品', '行程', '双飞']):
            if '【' in para and '】' in para:
                result['product_name'] = para
                break

    # Extract duration
    for para in paragraphs[:20]:
        if '天' in para and any(char.isdigit() for char in para):
            if '8天' in para or '7天' in para or '6天' in para:
                result['duration'] = para
                break

    # Extract prices
    for i, para in enumerate(paragraphs):
        if '成人' in para or '价格' in para:
            # Look for price in this and next few paragraphs
            for j in range(i, min(i+5, len(paragraphs))):
                if '¥' in paragraphs[j] or '元' in paragraphs[j]:
                    result['adult_price'] = paragraphs[j]
                    break
        if '儿童' in para:
            for j in range(i, min(i+5, len(paragraphs))):
                if '¥' in paragraphs[j] or '元' in paragraphs[j]:
                    result['child_price'] = paragraphs[j]
                    break
        if '单房差' in para:
            result['single_supplement'] = para

    # Extract daily itinerary from tables
    for table in tables:
        if len(table) > 1:  # Has at least header and one row
            # Check if this looks like an itinerary table
            first_row = table[0]
            if any(keyword in str(first_row) for keyword in ['日期', '行程', '天数', 'Day']):
                for row in table[1:]:
                    if len(row) > 0:
                        day_info = {
                            'day': row[0] if len(row) > 0 else '',
                            'route': row[1] if len(row) > 1 else '',
                            'attractions': row[2] if len(row) > 2 else '',
                            'accommodation': row[3] if len(row) > 3 else '',
                            'meals': row[4] if len(row) > 4 else ''
                        }
                        if any(day_info.values()):
                            result['daily_itinerary'].append(day_info)

    # Extract main attractions
    attraction_keywords = ['天池', '喀纳斯', '伊犁', '禾木', '魔鬼城', '赛里木', '那拉提', '独山子']
    for para in paragraphs:
        for keyword in attraction_keywords:
            if keyword in para and para not in result['main_attractions']:
                result['main_attractions'].append(para)
                break

    # Extract departure dates
    date_patterns = ['月', '日', '出发', '班期']
    for i, para in enumerate(paragraphs):
        if any(pattern in para for pattern in date_patterns):
            if any(char.isdigit() for char in para):
                result['departure_dates'].append(para)

    # Extract cost includes/excludes
    in_includes = False
    in_excludes = False
    for para in paragraphs:
        if '费用包含' in para or '包含' in para:
            in_includes = True
            in_excludes = False
        elif '费用不含' in para or '不含' in para:
            in_excludes = True
            in_includes = False
        elif in_includes and para.strip():
            result['cost_includes'] += para + '\n'
        elif in_excludes and para.strip():
            result['cost_excludes'] += para + '\n'

    return result

def main():
    base_path = Path(r"E:\测试\TEXT")

    files = [
        "（乐游）【戏雪喀伊】双飞8天（0105更新）.doc",
        "11月起【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx",
        "广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx"
    ]

    all_results = []

    for file in files:
        filepath = base_path / file
        print(f"\n{'='*60}")
        print(f"Processing: {file}")
        print(f"{'='*60}")

        if not filepath.exists():
            print(f"File not found: {filepath}")
            continue

        # Try to extract content based on file extension
        if file.endswith('.docx'):
            content = extract_docx_content(filepath)
        elif file.endswith('.doc'):
            content = extract_doc_content(filepath)
        else:
            print(f"Unsupported file format: {file}")
            continue

        if content:
            # Parse the content
            result = parse_itinerary(content, file)
            all_results.append(result)

            # Print summary
            print(f"\nProduct Name: {result['product_name']}")
            print(f"Duration: {result['duration']}")
            print(f"Adult Price: {result['adult_price']}")
            print(f"Child Price: {result['child_price']}")
            print(f"Single Supplement: {result['single_supplement']}")
            print(f"\nMain Attractions Found: {len(result['main_attractions'])}")
            print(f"Departure Dates Found: {len(result['departure_dates'])}")
            print(f"Daily Itinerary Entries: {len(result['daily_itinerary'])}")

    # Save to JSON for easier processing
    import json
    output_file = base_path / "extracted_results.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*60}")
    print(f"Results saved to: {output_file}")
    print(f"{'='*60}")

if __name__ == "__main__":
    main()
