#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

def extract_docx_text(filepath):
    """Extract text from .docx by parsing the XML directly"""
    text_content = []
    tables = []

    try:
        with zipfile.ZipFile(filepath, 'r') as zip_ref:
            # Read document.xml
            xml_content = zip_ref.read('word/document.xml')
            tree = ET.fromstring(xml_content)

            # Define namespaces
            namespaces = {
                'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
            }

            # Extract paragraphs
            for para in tree.findall('.//w:p', namespaces):
                texts = []
                for txt in para.findall('.//w:t', namespaces):
                    if txt.text:
                        texts.append(txt.text)
                para_text = ''.join(texts).strip()
                if para_text:
                    text_content.append(para_text)

            # Extract tables
            for table_idx, table in enumerate(tree.findall('.//w:tbl', namespaces)):
                table_data = []
                for row in table.findall('.//w:tr', namespaces):
                    row_data = []
                    for cell in row.findall('.//w:tc', namespaces):
                        cell_texts = []
                        for txt in cell.findall('.//w:t', namespaces):
                            if txt.text:
                                cell_texts.append(txt.text)
                        cell_text = ''.join(cell_texts).strip()
                        cell_text = ' '.join(cell_text.split())  # Normalize whitespace
                        row_data.append(cell_text)
                    table_data.append(row_data)
                tables.append(table_data)

        return {
            'paragraphs': text_content,
            'tables': tables
        }
    except Exception as e:
        print(f"Error extracting from docx: {e}")
        return None

def main():
    base_path = Path(r"E:\测试\TEXT")

    files = [
        "【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx",
        "广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx"
    ]

    for filename in files:
        filepath = base_path / filename

        if not filepath.exists():
            print(f"File not found: {filepath}")
            continue

        print(f"\nProcessing: {filename}")
        print("=" * 80)

        result = extract_docx_text(filepath)

        if result:
            output_file = filepath.with_suffix('.docx.txt')

            with open(output_file, 'w', encoding='utf-8') as f:
                f.write(f"FILENAME: {filename}\n")
                f.write("=" * 80 + "\n\n")

                f.write("=== PARAGRAPHS ===\n")
                for para in result['paragraphs']:
                    f.write(para + "\n")

                f.write("\n=== TABLES ===\n")
                for i, table in enumerate(result['tables'], 1):
                    f.write(f"\n--- Table {i} ---\n")
                    for row in table:
                        f.write(" | ".join(row) + "\n")

            print(f"Saved to: {output_file}")
            print(f"Paragraphs: {len(result['paragraphs'])}")
            print(f"Tables: {len(result['tables'])}")
        else:
            print("Failed to extract")

if __name__ == "__main__":
    main()
