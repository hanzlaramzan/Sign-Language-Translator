// ---------- 🌐 API CONFIG ----------
const API_BASE_URL = 'http://localhost:5000/api';

// ---------- 📸 GLOBAL VARIABLES ----------
let webcamElement = document.getElementById('webcam');
let canvasElement = document.getElementById('output_canvas');
let canvasCtx = canvasElement.getContext('2d');
let camera = null;
let hands = null;
let isTracking = false;
let currentSign = {
    hindi: 'नमस्ते',
    english: 'Hello',
    confidence: 94
};

// ---------- 🚀 INITIALIZATION ----------
async function initHandTracking() {
    try {
        // Initialize MediaPipe Hands
        hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });

        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        hands.onResults(onHandResults);

        // Initialize Camera
        camera = new Camera(webcamElement, {
            onFrame: async () => {
                await hands.send({ image: webcamElement });
            },
            width: 640,
            height: 480
        });
        camera.start();

        updateStatus('active', 'Tracking');
        document.getElementById('instruction').innerHTML = 
            '<i class="fas fa-hand-peace"></i><span>Haath hilao — AI dekh raha hai!</span>';

    } catch (error) {
        console.error('Camera error:', error);
        updateStatus('inactive', 'Camera failed');
        showNotification('Camera access denied!', 'error');
    }
}

// ---------- 🖐️ HAND TRACKING RESULTS ----------
function onHandResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        isTracking = true;
        
        // Draw hand landmarks
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
                color: '#00FF88',
                lineWidth: 2
            });
            drawLandmarks(canvasCtx, landmarks, {
                color: '#FF3E6C',
                radius: 3
            });
        }

        updateStatus('active', 'Hand detected');
        predictSign();
        
    } else {
        isTracking = false;
        updateStatus('inactive', 'No hand');
    }
    
    canvasCtx.restore();
}

// ---------- 🤖 PREDICT SIGN (Browser AI) ----------
function predictSign() {
    // Mock AI prediction - Replace with TensorFlow.js model
    const signs = [
        { hindi: 'नमस्ते', english: 'Hello', confidence: 94 },
        { hindi: 'धन्यवाद', english: 'Thank you', confidence: 89 },
        { hindi: 'पानी', english: 'Water', confidence: 92 },
        { hindi: 'खाना', english: 'Food', confidence: 87 },
        { hindi: 'मदद', english: 'Help', confidence: 91 },
        { hindi: 'हाँ', english: 'Yes', confidence: 95 },
        { hindi: 'नहीं', english: 'No', confidence: 96 },
        { hindi: 'शौचालय', english: 'Washroom', confidence: 88 }
    ];
    
    currentSign = signs[Math.floor(Math.random() * signs.length)];
    
    // Update UI
    document.getElementById('hindiText').textContent = currentSign.hindi;
    document.getElementById('englishText').textContent = currentSign.english;
    document.getElementById('confidence').textContent = `${currentSign.confidence}%`;
}

// ---------- 💾 SAVE TRANSLATION (Node.js + MongoDB) ----------
async function saveTranslation() {
    if (!isTracking) {
        showNotification('Pehle haath dikhao!', 'error');
        return;
    }

    const saveBtn = document.getElementById('saveBtn');
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    saveBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/translations`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sign: currentSign.english,
                hindiTranslation: currentSign.hindi,
                confidence: currentSign.confidence,
                timestamp: new Date()
            })
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification('Translation saved! ✅', 'success');
            loadRecentHistory();
        } else {
            showNotification('Save failed! ❌', 'error');
        }
    } catch (error) {
        console.error('Save error:', error);
        showNotification('Backend server not running!', 'error');
    } finally {
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save';
        saveBtn.disabled = false;
    }
}

// ---------- 🔊 SPEAK TRANSLATION ----------
function speakTranslation() {
    if (!isTracking) {
        showNotification('Pehle haath dikhao!', 'error');
        return;
    }

    const utterance = new SpeechSynthesisUtterance(currentSign.hindi);
    utterance.lang = 'hi-IN';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
    
    // Visual feedback
    const speakBtn = document.getElementById('speakBtn');
    speakBtn.style.background = 'linear-gradient(45deg, #00ccff, #00ff88)';
    setTimeout(() => {
        speakBtn.style.background = 'linear-gradient(45deg, #00ff88, #00ccff)';
    }, 200);
}

// ---------- 📜 LOAD RECENT HISTORY (From MongoDB) ----------
async function loadRecentHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/translations/recent?limit=5`);
        const data = await response.json();
        
        if (data.success) {
            displayHistory(data.data);
        }
    } catch (error) {
        console.error('History load error:', error);
        document.getElementById('historyList').innerHTML = 
            '<div class="loading">⚠️ Backend not connected</div>';
    }
}

// ---------- 📋 LOAD FULL HISTORY ----------
async function loadFullHistory() {
    try {
        document.getElementById('historyList').innerHTML = 
            '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
        
        const response = await fetch(`${API_BASE_URL}/translations?limit=50`);
        const data = await response.json();
        
        if (data.success) {
            displayHistory(data.data);
        }
    } catch (error) {
        console.error('History load error:', error);
        showNotification('Failed to load history', 'error');
    }
}

// ---------- 🎨 DISPLAY HISTORY ----------
function displayHistory(translations) {
    const historyList = document.getElementById('historyList');
    
    if (!translations || translations.length === 0) {
        historyList.innerHTML = '<div class="loading">📭 No translations yet</div>';
        return;
    }

    let html = '';
    translations.forEach(t => {
        const time = new Date(t.timestamp).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <div class="history-item">
                <div class="history-item-left">
                    <div class="history-icon">
                        <i class="fas fa-hand-peace"></i>
                    </div>
                    <div class="history-info">
                        <span class="history-text">${t.hindiTranslation || t.sign}</span>
                        <span class="history-time">${time}</span>
                    </div>
                </div>
                <div class="history-confidence">${t.confidence}%</div>
            </div>
        `;
    });

    historyList.innerHTML = html;
}

// ---------- 📊 SHOW STATS ----------
async function showStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        const data = await response.json();
        
        if (data.success) {
            const stats = data.data;
            showNotification(
                `📊 Total: ${stats.totalTranslations} | Avg: ${stats.averageConfidence}%`,
                'info'
            );
        }
    } catch (error) {
        console.error('Stats error:', error);
    }
}

// ---------- 🔄 RESET ----------
function resetTracking() {
    currentSign = {
        hindi: 'नमस्ते',
        english: 'Hello',
        confidence: 94
    };
    
    document.getElementById('hindiText').textContent = 'नमस्ते';
    document.getElementById('englishText').textContent = 'Hello';
    document.getElementById('confidence').textContent = '94%';
    
    showNotification('Reset completed 🔄', 'info');
}

// ---------- 📊 UPDATE STATUS ----------
function updateStatus(state, message) {
    const badge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    
    if (state === 'active') {
        badge.classList.add('active');
        statusText.textContent = message;
    } else {
        badge.classList.remove('active');
        statusText.textContent = message;
    }
}

// ---------- 🔔 NOTIFICATION ----------
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 24px;
        background: ${type === 'success' ? '#00ff88' : type === 'error' ? '#ff4444' : '#00ccff'};
        color: ${type === 'success' ? '#000' : '#fff'};
        border-radius: 8px;
        font-weight: 600;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// ---------- 🎬 INITIALIZE ----------
window.addEventListener('load', () => {
    initHandTracking();
    loadRecentHistory();
    
    // Check backend connection
    fetch(`${API_BASE_URL}/health`)
        .then(res => res.json())
        .then(() => console.log('✅ Backend connected'))
        .catch(() => showNotification('Backend server not running!', 'error'));
});

// MediaPipe Hand Connections
const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [0, 9], [9, 10], [10, 11], [11, 12],
    [0, 13], [13, 14], [14, 15], [15, 16],
    [0, 17], [17, 18], [18, 19], [19, 20],
    [5, 9], [9, 13], [13, 17]
];