#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Simple script to extract content from Word documents using available methods
"""

import os
import sys
import json
from pathlib import Path

# Try to import required libraries
try:
    from docx import Document
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False
    print("python-docx not available")

def extract_docx_content(filepath):
    """Extract content from .docx file"""
    if not HAS_DOCX:
        return None

    try:
        doc = Document(filepath)
        content = {
            'all_text': [],
            'tables': []
        }

        # Extract all paragraphs
        for para in doc.paragraphs:
            if para.text.strip():
                content['all_text'].append(para.text.strip())

        # Extract tables
        for table_idx, table in enumerate(doc.tables):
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

def parse_document(content, filename):
    """Parse and structure the document content"""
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
        'cost_excludes': '',
        'raw_text': content.get('all_text', [])[:100]  # First 100 paragraphs for reference
    }

    paragraphs = content.get('all_text', [])
    tables = content.get('tables', [])

    # Extract product name from filename or first paragraph
    if '【' in filename and '】' in filename:
        start = filename.find('【')
        end = filename.rfind('】')
        result['product_name'] = filename[start:end+1]
    elif paragraphs:
        for para in paragraphs[:5]:
            if '【' in para and '】' in para:
                result['product_name'] = para
                break

    # Extract duration
    for para in paragraphs[:30]:
        if '8天' in para or '7天' in para or '6天' in para or '9天' in para:
            result['duration'] = '8天' if '8天' in para else ('7天' if '7天' in para else ('6天' if '6天' in para else '9天'))
            break

    # Extract prices from tables or paragraphs
    price_keywords = {
        'adult': ['成人', '大人', '成人价格', '成人团费'],
        'child': ['儿童', '小孩', '儿童价格', '儿童团费', '不占床'],
        'single': ['单房差', '房差', '单房']
    }

    # Search in paragraphs
    for i, para in enumerate(paragraphs):
        # Adult price
        if not result['adult_price']:
            for keyword in price_keywords['adult']:
                if keyword in para:
                    # Look for price in current or next paragraph
                    for j in range(i, min(i+3, len(paragraphs))):
                        if '¥' in paragraphs[j] or '元' in paragraphs[j] or 'RMB' in paragraphs[j]:
                            result['adult_price'] = paragraphs[j].strip()
                            break
                    break

        # Child price
        if not result['child_price']:
            for keyword in price_keywords['child']:
                if keyword in para:
                    for j in range(i, min(i+3, len(paragraphs))):
                        if '¥' in paragraphs[j] or '元' in paragraphs[j] or 'RMB' in paragraphs[j]:
                            result['child_price'] = paragraphs[j].strip()
                            break
                    break

        # Single supplement
        if not result['single_supplement']:
            for keyword in price_keywords['single']:
                if keyword in para:
                    for j in range(i, min(i+3, len(paragraphs))):
                        if '¥' in paragraphs[j] or '元' in paragraphs[j] or 'RMB' in paragraphs[j]:
                            result['single_supplement'] = paragraphs[j].strip()
                            break
                    break

    # Check tables for itinerary
    for table in tables:
        if len(table) > 1:
            # Check if this is an itinerary table
            first_row_str = str(table[0])
            if any(keyword in first_row_str for keyword in ['日期', '行程', '天数', 'Day', 'D1', 'D2', '第']):

                for row in table[1:]:
                    if len(row) >= 2:
                        day_info = {
                            'day': row[0] if len(row) > 0 else '',
                            'date': '',
                            'route': row[1] if len(row) > 1 else '',
                            'attractions': row[2] if len(row) > 2 else '',
                            'accommodation': row[3] if len(row) > 3 else '',
                            'meals': row[4] if len(row) > 4 else ''
                        }

                        # Try to extract date from day column
                        if day_info['day']:
                            day_text = day_info['day']
                            # Look for date patterns
                            if '月' in day_text or '日' in day_text:
                                day_info['date'] = day_text

                        if any(day_info.values()):
                            result['daily_itinerary'].append(day_info)

    # Extract main attractions
    attraction_keywords = [
        '天池', '喀纳斯', '伊犁', '禾木', '魔鬼城', '赛里木',
        '那拉提', '独山子', '可可托海', '五彩滩', '世界魔鬼城',
        '冰雪', '滑雪', '温泉', '巴扎', '国际大巴扎'
    ]

    for para in paragraphs:
        for keyword in attraction_keywords:
            if keyword in para:
                # Extract the attraction name
                if para not in result['main_attractions'] and len(para) < 100:
                    result['main_attractions'].append(para)
                break

    # Extract departure dates
    for para in paragraphs:
        if any(pattern in para for pattern in ['班期', '出发', '出团', '发团']):
            if any(char.isdigit() for char in para):
                result['departure_dates'].append(para.strip())

    # Extract includes/excludes
    in_includes = False
    in_excludes = False

    for para in paragraphs:
        if '费用包含' in para or '接待标准' in para or '包含项目' in para:
            in_includes = True
            in_excludes = False
        elif '费用不含' in para or '不含项目' in para or '不含费用' in para:
            in_excludes = True
            in_includes = False
        elif in_includes and para.strip() and not para.startswith('费用'):
            result['cost_includes'] += para + '; '
        elif in_excludes and para.strip() and not para.startswith('费用'):
            result['cost_excludes'] += para + '; '

    return result

def main():
    base_path = Path(r"E:\测试\TEXT")

    files = [
        "（乐游）【戏雪喀伊】双飞8天（0105更新）.doc",
        "【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx",
        "广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx"
    ]

    all_results = []

    for file in files:
        filepath = base_path / file
        print(f"\n{'='*80}")
        print(f"Processing: {file}")
        print(f"{'='*80}")

        if not filepath.exists():
            print(f"File not found: {filepath}")
            continue

        # For .docx files
        if file.endswith('.docx'):
            content = extract_docx_content(filepath)
            if content:
                result = parse_document(content, file)
                all_results.append(result)

                # Print summary
                print(f"\nProduct Name: {result['product_name']}")
                print(f"Duration: {result['duration']}")
                print(f"Adult Price: {result['adult_price']}")
                print(f"Child Price: {result['child_price']}")
                print(f"Single Supplement: {result['single_supplement']}")
                print(f"\nMain Attractions: {len(result['main_attractions'])}")
                for attr in result['main_attractions'][:5]:
                    print(f"  - {attr}")
                print(f"\nDeparture Dates: {len(result['departure_dates'])}")
                for date in result['departure_dates'][:3]:
                    print(f"  - {date}")
                print(f"\nDaily Itinerary: {len(result['daily_itinerary'])} days")
                for day in result['daily_itinerary'][:3]:
                    print(f"  - Day {day.get('day', '')}: {day.get('route', '')}")
            else:
                print("Failed to extract content")

        # For .doc files - note: we can't process these without additional tools
        elif file.endswith('.doc'):
            print("Note: .doc file requires conversion or additional tools (antiword, LibreOffice)")
            print("Will extract basic info from filename")
            # Create basic result from filename
            result = {
                'filename': file,
                'product_name': file[:file.find('.doc')],
                'duration': '8天',
                'adult_price': 'See document',
                'child_price': 'See document',
                'single_supplement': 'See document',
                'note': 'Full extraction not available for .doc format without conversion tools'
            }
            all_results.append(result)

    # Save results
    output_file = base_path / "extraction_results.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*80}")
    print(f"Results saved to: {output_file}")
    print(f"{'='*80}")

    return all_results

if __name__ == "__main__":
    main()
