// DOM elements
const scenarioSelect = document.getElementById('scenario');
const scenarioCustomInput = document.getElementById('scenarioCustom');
const titleInput = document.getElementById('title');
const previewBtn = document.getElementById('previewBtn');
const generateBtn = document.getElementById('generateBtn');

const previewSection = document.getElementById('previewSection');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const errorSection = document.getElementById('errorSection');

const vocabularyContent = document.getElementById('vocabularyContent');
const promptContent = document.getElementById('promptContent');
const resultImage = document.getElementById('resultImage');
const downloadBtn = document.getElementById('downloadBtn');

// Close buttons
document.getElementById('closePreview').addEventListener('click', () => {
    previewSection.classList.add('hidden');
});
document.getElementById('closeResult').addEventListener('click', () => {
    resultSection.classList.add('hidden');
});
document.getElementById('closeError').addEventListener('click', () => {
    errorSection.classList.add('hidden');
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', () => {
    resultSection.classList.add('hidden');
    titleInput.value = '';
});

// Toggle custom scenario input
scenarioSelect.addEventListener('change', () => {
    if (scenarioSelect.value === '') {
        scenarioCustomInput.classList.remove('hidden');
    } else {
        scenarioCustomInput.classList.add('hidden');
        scenarioCustomInput.value = '';
    }
});

// Get scenario value
function getScenario() {
    return scenarioSelect.value || scenarioCustomInput.value.trim();
}

// Validate inputs
function validateInputs() {
    const scenario = getScenario();
    const title = titleInput.value.trim();

    if (!scenario) {
        showError('请选择或输入主题/场景');
        return null;
    }

    if (!title) {
        showError('请输入标题');
        return null;
    }

    return { scenario, title };
}

// Show error
function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    errorSection.classList.remove('hidden');
}

// Show loading
function showLoading() {
    loadingSection.classList.remove('hidden');
    previewSection.classList.add('hidden');
    resultSection.classList.add('hidden');
    errorSection.classList.add('hidden');
}

// Hide loading
function hideLoading() {
    loadingSection.classList.add('hidden');
}

// Disable/enable buttons
function setButtonsDisabled(disabled) {
    previewBtn.disabled = disabled;
    generateBtn.disabled = disabled;
}

// Preview prompt
previewBtn.addEventListener('click', async () => {
    const inputs = validateInputs();
    if (!inputs) return;

    try {
        setButtonsDisabled(true);

        const response = await fetch('/api/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inputs),
        });

        const data = await response.json();

        if (data.success) {
            displayPreview(data);
        } else {
            showError(data.message || '预览失败');
        }
    } catch (error) {
        showError('网络错误：' + error.message);
    } finally {
        setButtonsDisabled(false);
    }
});

// Display preview
function displayPreview(data) {
    // Display vocabulary
    vocabularyContent.innerHTML = '';

    const categories = [
        { name: '角色', items: data.vocabulary.roles },
        { name: '物品', items: data.vocabulary.items },
        { name: '环境', items: data.vocabulary.environment },
    ];

    categories.forEach(category => {
        category.items.forEach(item => {
            const div = document.createElement('div');
            div.className = 'vocabulary-item';
            div.innerHTML = `
                <div class="vocabulary-pinyin">${item.pinyin}</div>
                <div class="vocabulary-chinese">${item.chinese}</div>
            `;
            vocabularyContent.appendChild(div);
        });
    });

    // Display prompt
    promptContent.textContent = data.prompt;

    previewSection.classList.remove('hidden');
}

// Generate poster
generateBtn.addEventListener('click', async () => {
    const inputs = validateInputs();
    if (!inputs) return;

    try {
        setButtonsDisabled(true);
        showLoading();

        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inputs),
        });

        const data = await response.json();

        hideLoading();

        if (data.success && data.imageUrl) {
            displayResult(data.imageUrl);
        } else {
            showError(data.message || '生成失败');
        }
    } catch (error) {
        hideLoading();
        showError('网络错误：' + error.message);
    } finally {
        setButtonsDisabled(false);
    }
});

// Display result
function displayResult(imageUrl) {
    resultImage.src = imageUrl;
    downloadBtn.href = imageUrl;

    resultSection.classList.remove('hidden');
}

// Load scenarios on page load
async function loadScenarios() {
    try {
        const response = await fetch('/api/scenarios');
        const data = await response.json();

        if (data.success && data.scenarios) {
            // Keep the default options, just verify the API works
            console.log('Available scenarios:', data.scenarios);
        }
    } catch (error) {
        console.error('Failed to load scenarios:', error);
    }
}

// Initialize
loadScenarios();
