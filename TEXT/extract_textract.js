const fs = require('fs');
const path = require('path');
const textract = require('textract');

const basePath = 'E:\\测试\\TEXT';

const files = [
    '【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx',
    '广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx'
];

files.forEach(file => {
    const filepath = path.join(basePath, file);

    console.log(`\nProcessing: ${file}`);
    console.log('='.repeat(80));

    if (!fs.existsSync(filepath)) {
        console.log('File not found');
        return;
    }

    textract.fromFileWithPath(filepath, (error, text) => {
        if (error) {
            console.log('Error:', error.message);
            return;
        }

        const outputFile = filepath + '.txt';

        fs.writeFileSync(outputFile, text, 'utf8');

        console.log(`Saved to: ${outputFile}`);
        console.log(`Text length: ${text.length}`);
    });
});
