const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');

const basePath = 'E:\\测试\\TEXT';

const files = [
    '（乐游）【戏雪喀伊】双飞8天（0105更新）.doc',
    '【北疆秘境+冰雪喀伊】双飞8天（乌鲁木齐往返）.docx',
    '广东自组散拼-【臻享新疆·亲子奇遇】双飞+8+天.docx'
];

function extractFromDocx(filepath) {
    return mammoth.extractRawText({ path: filepath })
        .then(result => {
            return {
                text: result.text,
                messages: result.messages
            };
        })
        .catch(err => {
            console.error('Error extracting from docx:', err);
            return null;
        });
}

function parseContent(text, filename) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);

    const result = {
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
        cost_excludes: '',
        raw_sample: lines.slice(0, 50)
    };

    // Extract product name
    if (filename.includes('【') && filename.includes('】')) {
        const start = filename.indexOf('【');
        const end = filename.lastIndexOf('】');
        result.product_name = filename.substring(start, end + 1);
    }

    // Look in content
    for (let i = 0; i < Math.min(20, lines.length); i++) {
        const line = lines[i];
        if (line.includes('【') && line.includes('】') && !result.product_name) {
            result.product_name = line;
        }
    }

    // Extract duration
    for (const line of lines) {
        if (line.includes('8天')) {
            result.duration = '8天';
            break;
        } else if (line.includes('7天')) {
            result.duration = '7天';
            break;
        } else if (line.includes('9天')) {
            result.duration = '9天';
            break;
        }
    }

    // Extract prices
    let inAdultPrice = false;
    let inChildPrice = false;
    let inSingleSupplement = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Adult price
        if (line.includes('成人') && (line.includes('价格') || line.includes('团费') || line.includes('¥') || line.includes('元'))) {
            result.adult_price = line;
        }

        // Child price
        if (line.includes('儿童') && (line.includes('价格') || line.includes('团费') || line.includes('¥') || line.includes('元'))) {
            result.child_price = line;
        }

        // Single supplement
        if (line.includes('单房差')) {
            result.single_supplement = line;
        }

        // Look for price in nearby lines
        if ((line.includes('¥') || line.includes('元')) && line.length < 100) {
            if (i > 0) {
                const prevLine = lines[i - 1];
                if (prevLine.includes('成人') && !result.adult_price) {
                    result.adult_price = prevLine + ' ' + line;
                }
                if (prevLine.includes('儿童') && !result.child_price) {
                    result.child_price = prevLine + ' ' + line;
                }
            }
        }
    }

    // Extract main attractions
    const attractionKeywords = ['天池', '喀纳斯', '伊犁', '禾木', '魔鬼城', '赛里木', '那拉提', '独山子', '可可托海', '冰雪', '滑雪', '温泉', '巴扎'];

    for (const line of lines) {
        for (const keyword of attractionKeywords) {
            if (line.includes(keyword) && line.length < 100 && line.length > 2) {
                if (!result.main_attractions.includes(line)) {
                    result.main_attractions.push(line);
                    break;
                }
            }
        }
    }

    // Extract departure dates
    for (const line of lines) {
        if ((line.includes('班期') || line.includes('出发') || line.includes('出团')) && line.length < 200) {
            result.departure_dates.push(line);
        }
    }

    // Extract includes/excludes
    let inIncludes = false;
    let inExcludes = false;

    for (const line of lines) {
        if (line.includes('费用包含') || line.includes('接待标准') || line.includes('包含项目')) {
            inIncludes = true;
            inExcludes = false;
            continue;
        }
        if (line.includes('费用不含') || line.includes('不含项目')) {
            inExcludes = true;
            inIncludes = false;
            continue;
        }

        if (inIncludes && line) {
            result.cost_includes += line + '; ';
        }
        if (inExcludes && line) {
            result.cost_excludes += line + '; ';
        }
    }

    // Try to extract daily itinerary
    const dayPattern = /^(第?\d+天|D\d+|Day\s*\d+)/i;
    for (const line of lines) {
        if (dayPattern.test(line) || line.includes('行程') || line.includes('住宿')) {
            result.daily_itinerary.push(line);
        }
    }

    return result;
}

async function main() {
    const results = [];

    for (const file of files) {
        const filepath = path.join(basePath, file);

        console.log('\n' + '='.repeat(80));
        console.log(`Processing: ${file}`);
        console.log('='.repeat(80));

        if (!fs.existsSync(filepath)) {
            console.log(`File not found: ${filepath}`);
            continue;
        }

        if (file.endsWith('.docx')) {
            try {
                const extracted = await extractFromDocx(filepath);
                if (extracted && extracted.text) {
                    const parsed = parseContent(extracted.text, file);
                    results.push(parsed);

                    console.log('\nProduct Name:', parsed.product_name);
                    console.log('Duration:', parsed.duration);
                    console.log('Adult Price:', parsed.adult_price);
                    console.log('Child Price:', parsed.child_price);
                    console.log('Single Supplement:', parsed.single_supplement);
                    console.log('\nMain Attractions:', parsed.main_attractions.length);
                    parsed.main_attractions.slice(0, 5).forEach(a => console.log('  -', a));
                    console.log('\nDeparture Dates:', parsed.departure_dates.length);
                    parsed.departure_dates.slice(0, 3).forEach(d => console.log('  -', d));
                    console.log('\nDaily Itinerary items:', parsed.daily_itinerary.length);
                }
            } catch (err) {
                console.error('Error:', err.message);
            }
        } else if (file.endsWith('.doc')) {
            console.log('Note: .doc file requires conversion. Using basic info from filename.');
            const basicResult = {
                filename: file,
                product_name: file.replace('.doc', ''),
                duration: '8天',
                adult_price: 'See document',
                child_price: 'See document',
                single_supplement: 'See document',
                note: '.doc file requires conversion to .docx for full extraction'
            };
            results.push(basicResult);
            console.log('Product Name:', basicResult.product_name);
            console.log('Duration:', basicResult.duration);
        }
    }

    // Save results
    const outputPath = path.join(basePath, 'extraction_results.json');
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf8');

    console.log('\n' + '='.repeat(80));
    console.log(`Results saved to: ${outputPath}`);
    console.log('='.repeat(80));

    return results;
}

main().catch(console.error);
