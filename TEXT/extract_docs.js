const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const baseDir = 'E:\\测试\\TEXT';
const files = [
    '（乐游）【戏雪喀伊】双飞8天（0105更新）.doc',
    '11月起【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx',
    '广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx'
];

// Try to install mammoth for docx reading
try {
    console.log('Installing mammoth package...');
    execSync('npm install mammoth --no-save', { cwd: baseDir, stdio: 'inherit' });
} catch (e) {
    console.log('npm install failed, will try alternative methods');
}

const mammoth = require('mammoth');

async function extractDocx(filepath) {
    try {
        const buffer = fs.readFileSync(filepath);
        const result = await mammoth.extractRawText({ buffer: buffer });
        return result.value;
    } catch (e) {
        console.error(`Error extracting ${filepath}:`, e.message);
        return null;
    }
}

function parseContent(text, filename) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);

    const info = {
        filename: filename,
        product_name: '',
        duration: '',
        adult_price: '',
        child_price: '',
        single_supplement: '',
        daily_itinerary: [],
        main_attractions: [],
        departure_dates: [],
        cost_includes: '',
        cost_excludes: ''
    };

    // Extract product name
    for (let i = 0; i < Math.min(20, lines.length); i++) {
        if (lines[i].includes('【') && lines[i].includes('】')) {
            info.product_name = lines[i];
            break;
        }
    }

    // Extract duration
    for (let i = 0; i < Math.min(30, lines.length); i++) {
        if (lines[i].includes('双飞') || lines[i].includes('天')) {
            if (/\d+[天]/.test(lines[i])) {
                info.duration = lines[i];
                break;
            }
        }
    }

    // Extract prices
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('成人') || lines[i].includes('市场价') || lines[i].includes('价格')) {
            for (let j = Math.max(0, i - 1); j < Math.min(lines.length, i + 3); j++) {
                if (lines[j].includes('¥') || lines[j].includes('元') || /\d{3,5}/.test(lines[j])) {
                    info.adult_price = lines[j];
                    break;
                }
            }
        }
        if (lines[i].includes('儿童')) {
            for (let j = Math.max(0, i - 1); j < Math.min(lines.length, i + 3); j++) {
                if (lines[j].includes('¥') || lines[j].includes('元')) {
                    info.child_price = lines[j];
                    break;
                }
            }
        }
        if (lines[i].includes('单房差')) {
            info.single_supplement = lines[i];
        }
    }

    // Extract daily itinerary
    let currentDay = null;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^D\d+|^Day\s*\d+|第.*天/.test(line)) {
            currentDay = line;
        } else if (currentDay && (line.includes('住宿') || line.includes('用餐') || line.includes('行程') || line.includes('游览'))) {
            info.daily_itinerary.push({ day: currentDay, detail: line });
            currentDay = null;
        }
    }

    // Extract main attractions
    const attractions = ['天池', '喀纳斯', '伊犁', '禾木', '魔鬼城', '赛里木', '那拉提', '独山子', '可可托海', '五彩滩', '巴扎'];
    for (const line of lines) {
        for (const attr of attractions) {
            if (line.includes(attr) && !info.main_attractions.includes(line)) {
                info.main_attractions.push(line);
                break;
            }
        }
    }

    // Extract departure dates
    for (const line of lines) {
        if ((line.includes('出发') || line.includes('班期') || /\d+月/.test(line)) && /\d+日?/.test(line)) {
            info.departure_dates.push(line);
        }
    }

    // Extract cost includes/excludes
    let inInclude = false;
    let inExclude = false;
    for (const line of lines) {
        if (line.includes('费用包含') || line.includes('接待标准')) {
            inInclude = true;
            inExclude = false;
        } else if (line.includes('费用不含') || line.includes('不含')) {
            inExclude = true;
            inInclude = false;
        } else if (inInclude && line) {
            info.cost_includes += line + ' | ';
        } else if (inExclude && line) {
            info.cost_excludes += line + ' | ';
        }
    }

    return info;
}

async function main() {
    const results = [];

    for (const file of files) {
        const filepath = path.join(baseDir, file);
        console.log(`\n${'='.repeat(70)}`);
        console.log(`Processing: ${file}`);
        console.log(`${'='.repeat(70)}`);

        if (file.endsWith('.docx')) {
            const text = await extractDocx(filepath);
            if (text) {
                const info = parseContent(text, file);
                results.push(info);

                console.log(`\n产品名称: ${info.product_name.substring(0, 80)}`);
                console.log(`行程天数: ${info.duration.substring(0, 60)}`);
                console.log(`成人价格: ${info.adult_price.substring(0, 60)}`);
                console.log(`儿童价格: ${info.child_price.substring(0, 60)}`);
                console.log(`单房差: ${info.single_supplement.substring(0, 60)}`);
                console.log(`主要景点数: ${info.main_attractions.length}`);
                console.log(`出发日期数: ${info.departure_dates.length}`);
                console.log(`行程条目数: ${info.daily_itinerary.length}`);
            }
        } else if (file.endsWith('.doc')) {
            console.log('\n.doc file - will try alternative method');
        }
    }

    // Save results
    const outputFile = path.join(baseDir, 'comparison_results.json');
    fs.writeFileSync(outputFile, JSON.stringify(results, null, 2), 'utf-8');
    console.log(`\n${'='.repeat(70)}`);
    console.log(`Results saved to: ${outputFile}`);
    console.log(`${'='.repeat(70)}`);
}

main().catch(console.error);
