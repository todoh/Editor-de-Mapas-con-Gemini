// script.js - Lógica principal de la aplicación Creador de Mapas

const bgCanvas = document.getElementById('bg-canvas');
const bgCtx = bgCanvas.getContext('2d');
const poiCanvas = document.getElementById('poi-canvas');
const poiCtx = poiCanvas.getContext('2d');
const canvasWrapper = document.getElementById('canvas-wrapper');
const canvasContainer = document.getElementById('canvas-container');

// Controles UI
const bgUpload = document.getElementById('bg-upload');
const addPoiBtn = document.getElementById('add-poi');
const emojiInput = document.getElementById('emoji-input');
const textInput = document.getElementById('text-input');
const exportBtn = document.getElementById('export-html');
const exportPoisJsonBtn = document.getElementById('export-pois-json');
const exportImageBtn = document.getElementById('export-image');
const copyPoisJsonBtn = document.getElementById('copy-pois-json');

const emojiPicker = document.getElementById('emoji-picker');
const saveJsonBtn = document.getElementById('save-json');
const loadJsonInput = document.getElementById('load-json');
const resetBgBtn = document.getElementById('reset-bg');
const modeToggleBtn = document.getElementById('mode-toggle');
const drawColorInput = document.getElementById('draw-color');
const brushSizeInput = document.getElementById('brush-size');
const brushSizeLabel = document.getElementById('brush-size-label');

// Controles de tamaño
const canvasWidthInput = document.getElementById('canvas-width');
const canvasHeightInput = document.getElementById('canvas-height');
const applySizeBtn = document.getElementById('apply-size');
const presetSquareBtn = document.getElementById('preset-square');
const presetHorizontalBtn = document.getElementById('preset-horizontal');
const presetVerticalBtn = document.getElementById('preset-vertical');

// Modal elements
const editModal = document.getElementById('edit-modal');
const modalTextInput = document.getElementById('modal-text-input');
const modalSaveBtn = document.getElementById('modal-save');
const modalCancelBtn = document.getElementById('modal-cancel');
const geminiApiKeyInput = document.getElementById('gemini-api-key');
const geminiPromptInput = document.getElementById('gemini-prompt');
const generatePoisBtn = document.getElementById('generate-pois-btn');
// --- Estado de la Aplicación ---
let pois = [];
let backgroundImage = null;
let selectedPoi = null;
let dragging = false;
let dragOffsetX = 0, dragOffsetY = 0;
let editingPoiIndex = -1;

let currentMode = 'place'; // 'place' or 'draw'
let isDrawing = false;
let lastX = 0, lastY = 0;

let isPanning = false;
let panStartX = 0, panStartY = 0;
let scrollLeftStart = 0, scrollTopStart = 0;

// --- Funciones ---

function populateEmojiPicker() {
    fantasyEmojis.forEach(emoji => {
        const emojiBtn = document.createElement('button');
        emojiBtn.type = 'button';
        emojiBtn.textContent = emoji;
        emojiBtn.className = 'text-2xl p-1 rounded-md hover:bg-gray-700 transition-colors';
        emojiBtn.addEventListener('click', () => emojiInput.value = emoji);
        emojiPicker.appendChild(emojiBtn);
    });
}

function applyCanvasSize(width, height) {
    const tempBgCanvas = document.createElement('canvas');
    const tempBgCtx = tempBgCanvas.getContext('2d');
    tempBgCanvas.width = bgCanvas.width;
    tempBgCanvas.height = bgCanvas.height;
    if (bgCanvas.width > 0) {
         tempBgCtx.drawImage(bgCanvas, 0, 0);
    }
   
    canvasWrapper.style.width = `${width}px`;
    canvasWrapper.style.height = `${height}px`;

    bgCanvas.width = poiCanvas.width = width;
    bgCanvas.height = poiCanvas.height = height;

    if (tempBgCanvas.width > 0) {
        bgCtx.drawImage(tempBgCanvas, 0, 0, width, height);
    } else {
        drawBg();
    }

    drawPois();
}

function drawBg() {
    if (backgroundImage) {
        bgCtx.drawImage(backgroundImage, 0, 0, bgCanvas.width, bgCanvas.height);
    } else {
        bgCtx.fillStyle = '#4a5568';
        bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        bgCtx.fillStyle = 'white';
        bgCtx.textAlign = 'center';
        bgCtx.font = '20px Inter';
        bgCtx.fillText("Sube una imagen o empieza a dibujar", bgCanvas.width / 2, bgCanvas.height / 2);
    }
}

function drawPois() {
    poiCtx.clearRect(0, 0, poiCanvas.width, poiCanvas.height);
    pois.forEach((poi) => {
        poiCtx.textAlign = 'center';
        poiCtx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        poiCtx.shadowBlur = 10;
        poiCtx.font = '48px sans-serif';
        poiCtx.fillText(poi.emoji, poi.x, poi.y);
        poiCtx.font = 'bold 14px Inter';
        const textMetrics = poiCtx.measureText(poi.text);
        const textWidth = textMetrics.width;
        const textHeight = 18;
        const textY = poi.y + 28;
        poiCtx.shadowBlur = 0;
        poiCtx.globalAlpha = 0.7;
        poiCtx.fillStyle = 'black';
        poiCtx.fillRect(poi.x - textWidth / 2 - 5, textY - textHeight + 4, textWidth + 10, textHeight);
        poiCtx.globalAlpha = 1.0;
        poiCtx.fillStyle = 'white';
        poiCtx.fillText(poi.text, poi.x, textY);
        if (selectedPoi === poi) {
            poiCtx.strokeStyle = '#f59e0b';
            poiCtx.lineWidth = 2;
            poiCtx.strokeRect(poi.x - 30, poi.y - 45, 60, 85);
        }
    });
}

function getMousePos(e) {
    const rect = poiCanvas.getBoundingClientRect();
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }
    return { x: clientX - rect.left, y: clientY - rect.top };
}

function getPoiAtPos(x, y) {
    for (let i = pois.length - 1; i >= 0; i--) {
        const poi = pois[i];
        if (x >= poi.x - 30 && x <= poi.x + 30 && y >= poi.y - 45 && y <= poi.y + 40) return poi;
    }
    return null;
}

// --- Manejadores de Eventos del Canvas ---

function handleStart(e) {
    if (e.button === 2 || e.button === 1) { // Pan con click derecho o medio
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        scrollLeftStart = canvasContainer.scrollLeft;
        scrollTopStart = canvasContainer.scrollTop;
        poiCanvas.classList.add('panning');
        e.preventDefault();
        return;
    }

    if (e.button === 0) { // Click izquierdo
        e.preventDefault();
        const { x, y } = getMousePos(e);
        
        if (currentMode === 'draw') {
            isDrawing = true;
            [lastX, lastY] = [x, y];
        } else { // Modo 'place'
            const poi = getPoiAtPos(x, y);
            if (poi) {
                selectedPoi = poi;
                dragging = true;
                dragOffsetX = x - poi.x;
                dragOffsetY = y - poi.y;
                poiCanvas.classList.add('grabbing');
            } else {
                selectedPoi = null;
            }
            drawPois();
        }
    }
}

function handleMove(e) {
    e.preventDefault();
    if (isPanning) {
        const dx = e.clientX - panStartX;
        const dy = e.clientY - panStartY;
        canvasContainer.scrollLeft = scrollLeftStart - dx;
        canvasContainer.scrollTop = scrollTopStart - dy;
        return;
    }
    
    const { x, y } = getMousePos(e);
    if (currentMode === 'draw' && isDrawing) {
        bgCtx.beginPath();
        bgCtx.moveTo(lastX, lastY);
        bgCtx.lineTo(x, y);
        bgCtx.strokeStyle = drawColorInput.value;
        bgCtx.lineWidth = brushSizeInput.value;
        bgCtx.lineCap = 'round';
        bgCtx.lineJoin = 'round';
        bgCtx.stroke();
        [lastX, lastY] = [x, y];
    } else if (currentMode === 'place' && dragging && selectedPoi) {
        selectedPoi.x = x - dragOffsetX;
        selectedPoi.y = y - dragOffsetY;
        drawPois();
    }
}

function handleEnd(e) {
    e.preventDefault();
    if (isPanning) {
        isPanning = false;
        poiCanvas.classList.remove('panning');
        return;
    }
    if (currentMode === 'draw') {
        isDrawing = false;
    } else {
        dragging = false;
        poiCanvas.classList.remove('grabbing');
    }
}

// --- Listeners de Eventos ---

// UI Listeners
applySizeBtn.addEventListener('click', () => {
    const width = parseInt(canvasWidthInput.value, 10) || 800;
    const height = parseInt(canvasHeightInput.value, 10) || 600;
    applyCanvasSize(width, height);
});
presetSquareBtn.addEventListener('click', () => {
    canvasWidthInput.value = 1000;
    canvasHeightInput.value = 1000;
    applyCanvasSize(1000, 1000);
});
presetHorizontalBtn.addEventListener('click', () => {
    canvasWidthInput.value = 1200;
    canvasHeightInput.value = 800;
    applyCanvasSize(1200, 800);
});
presetVerticalBtn.addEventListener('click', () => {
    canvasWidthInput.value = 800;
    canvasHeightInput.value = 1200;
    applyCanvasSize(800, 1200);
});

bgUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        backgroundImage = new Image();
        backgroundImage.onload = () => {
            bgCtx.drawImage(backgroundImage, 0, 0, bgCanvas.width, bgCanvas.height);
        };
        backgroundImage.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

addPoiBtn.addEventListener('click', () => {
    const emoji = emojiInput.value || '📍';
    const text = textInput.value || 'Nuevo Lugar';
    pois.push({ emoji, text, x: poiCanvas.width / 2, y: poiCanvas.height / 2 });
    textInput.value = '';
    drawPois();
});

resetBgBtn.addEventListener('click', () => {
    backgroundImage = null;
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    drawBg();
});

brushSizeInput.addEventListener('input', (e) => {
    brushSizeLabel.textContent = e.target.value;
});

modeToggleBtn.addEventListener('click', () => {
    if (currentMode === 'place') {
        currentMode = 'draw';
        modeToggleBtn.textContent = 'Modo: Dibujar';
        modeToggleBtn.classList.replace('bg-purple-600', 'bg-cyan-600');
        modeToggleBtn.classList.replace('hover:bg-purple-500', 'hover:bg-cyan-500');
        poiCanvas.classList.remove('placing');
        poiCanvas.classList.add('drawing');
    } else {
        currentMode = 'place';
        modeToggleBtn.textContent = 'Modo: Colocar';
        modeToggleBtn.classList.replace('bg-cyan-600', 'bg-purple-600');
        modeToggleBtn.classList.replace('hover:bg-cyan-500', 'hover:bg-purple-500');
        poiCanvas.classList.remove('drawing');
        poiCanvas.classList.add('placing');
    }
});

// Canvas Listeners
poiCanvas.addEventListener('mousedown', handleStart);
poiCanvas.addEventListener('mousemove', handleMove);
poiCanvas.addEventListener('mouseup', handleEnd);
poiCanvas.addEventListener('mouseleave', handleEnd);
poiCanvas.addEventListener('touchstart', handleStart, { passive: false });
poiCanvas.addEventListener('touchmove', handleMove, { passive: false });
poiCanvas.addEventListener('touchend', handleEnd);
poiCanvas.addEventListener('contextmenu', e => e.preventDefault());

poiCanvas.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (currentMode !== 'place') return;
    const { x, y } = getMousePos(e);
    const poi = getPoiAtPos(x, y);
    if (poi) {
        editingPoiIndex = pois.indexOf(poi);
        modalTextInput.value = poi.text;
        editModal.style.display = 'flex';
        modalTextInput.focus();
    }
});

// Modal Listeners
modalSaveBtn.addEventListener('click', () => {
    if (editingPoiIndex > -1) {
        pois[editingPoiIndex].text = modalTextInput.value;
        editModal.style.display = 'none';
        editingPoiIndex = -1;
        drawPois();
    }
});
modalTextInput.addEventListener('keydown', (e) => e.key === 'Enter' && modalSaveBtn.click());
modalCancelBtn.addEventListener('click', () => {
    editModal.style.display = 'none';
    editingPoiIndex = -1;
});

// Window Listener (para borrar POIs)
window.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'INPUT') return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedPoi) {
        pois.splice(pois.indexOf(selectedPoi), 1);
        selectedPoi = null;
        drawPois();
    }
});

// --- Guardado, Carga y Exportación ---

saveJsonBtn.addEventListener('click', () => {
    const mapData = {
        width: bgCanvas.width,
        height: bgCanvas.height,
        pois: pois,
        background: backgroundImage ? bgCanvas.toDataURL() : null
    };
    const blob = new Blob([JSON.stringify(mapData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi_mapa.json';
    a.click();
    URL.revokeObjectURL(url);
});

loadJsonInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const mapData = JSON.parse(event.target.result);
            if (mapData.pois) {
                pois = mapData.pois;
                const mapWidth = mapData.width || 1200;
                const mapHeight = mapData.height || 800;
                
                canvasWidthInput.value = mapWidth;
                canvasHeightInput.value = mapHeight;
                applyCanvasSize(mapWidth, mapHeight);

                if (mapData.background) {
                    backgroundImage = new Image();
                    backgroundImage.onload = () => {
                        bgCtx.drawImage(backgroundImage, 0, 0, bgCanvas.width, bgCanvas.height);
                        drawPois();
                    };
                    backgroundImage.src = mapData.background;
                } else {
                    backgroundImage = null;
                    drawBg();
                    drawPois();
                }
            } else {
                console.error('El archivo JSON no contiene la propiedad "pois" requerida.');
            }
        } catch (err) {
            console.error("Error cargando JSON:", err);
        }
    };
    reader.readAsText(file);
});

exportBtn.addEventListener('click', () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = bgCanvas.width;
    exportCanvas.height = bgCanvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.drawImage(bgCanvas, 0, 0);
    exportCtx.drawImage(poiCanvas, 0, 0);
    
    const bgData = `'${exportCanvas.toDataURL()}'`;
    const htmlContent = `
<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Mapa Exportado</title><style>body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background-color: #2d3748; } img { display: block; width: 100%; height: 100%; object-fit: contain; }</style></head><body><img src=${bgData} alt="Mapa Exportado"></body></html>`;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi_mapa.html';
    a.click();
    URL.revokeObjectURL(url);
});

exportImageBtn.addEventListener('click', () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = bgCanvas.width;
    exportCanvas.height = bgCanvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.drawImage(bgCanvas, 0, 0);
    exportCtx.drawImage(poiCanvas, 0, 0);

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi_mapa.png';
    a.click();
});

exportPoisJsonBtn.addEventListener('click', () => {
    const poisData = { pois: pois };
    const blob = new Blob([JSON.stringify(poisData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'puntos_de_interes.json';
    a.click();
    URL.revokeObjectURL(url);
});

copyPoisJsonBtn.addEventListener('click', () => {
    if (pois.length === 0) {
        copyPoisJsonBtn.textContent = '¡Nada que copiar!';
        setTimeout(() => { copyPoisJsonBtn.textContent = 'Copiar POIs'; }, 2000);
        return;
    }

    const formattedPoisString = pois.map(poi => 
        `- ${poi.emoji} ${poi.text} (x: ${poi.x}, y: ${poi.y})`
    ).join('\n');

    navigator.clipboard.writeText(formattedPoisString).then(() => {
        const originalText = copyPoisJsonBtn.textContent;
        copyPoisJsonBtn.textContent = '¡Copiado!';
        setTimeout(() => { copyPoisJsonBtn.textContent = originalText; }, 2000);
    }).catch(err => {
        console.error('Error al copiar al portapapeles:', err);
        alert('No se pudo copiar. Revisa la consola para más detalles.');
    });
});
generatePoisBtn.addEventListener('click', async () => {
    const apiKey = geminiApiKeyInput.value.trim();
    const prompt = geminiPromptInput.value.trim();
    localStorage.setItem('gemini-api-key', apiKey);

    if (!apiKey) {
        alert("Por favor, introduce tu API Key de Gemini.");
        geminiApiKeyInput.focus();
        return;
    }

    if (!prompt) {
        alert("Por favor, escribe una instrucción para la IA.");
        geminiPromptInput.focus();
        return;
    }

    const originalBtnText = generatePoisBtn.textContent;
    generatePoisBtn.textContent = 'Generando... 🧠';
    generatePoisBtn.disabled = true;

    try {
        const poisActuales = JSON.parse(JSON.stringify(pois));
        const mapaAncho = bgCanvas.width;
        const mapaAlto = bgCanvas.height;

        // Llamamos a la función de gemini.js con la API Key
        const nuevosPois = await generarPuntosDeInteresConIA(prompt, poisActuales, mapaAncho, mapaAlto, apiKey);

        if (nuevosPois && nuevosPois.length > 0) {
            pois.push(...nuevosPois);
            drawPois(); // Asegúrate de que esta función esté definida
            console.log(`${nuevosPois.length} nuevos puntos de interés añadidos.`);
        } else {
            console.log("La IA no devolvió nuevos puntos o hubo un error.");
        }

    } catch (error) {
        console.error("Hubo un error en el proceso de generación:", error);
        alert("Ocurrió un error al generar los puntos. Revisa la consola.");
    } finally {
        generatePoisBtn.textContent = originalBtnText;
        generatePoisBtn.disabled = false;
    }
});

// --- Inicialización de la Aplicación ---
// --- Inicialización de la Aplicación ---
function init() {
    populateEmojiPicker();
    applyCanvasSize(parseInt(canvasWidthInput.value), parseInt(canvasHeightInput.value));
    poiCanvas.classList.add('placing');

    // --- LÍNEAS AÑADIDAS ---
    // Cargar la API key desde localStorage si existe
    const savedApiKey = localStorage.getItem('gemini-api-key');
    if (savedApiKey) {
        geminiApiKeyInput.value = savedApiKey;
        console.log("API Key cargada desde la caché.");
    }
    // --- FIN DE LÍNEAS AÑADIDAS ---
}

// Iniciar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', init);