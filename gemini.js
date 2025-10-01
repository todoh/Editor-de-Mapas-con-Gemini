 
/**
 * Llama a una API de IA generativa para obtener nuevos puntos de interés.
 * @param {string} prompt - La instrucción del usuario.
 * @param {Array} poisExistentes - El array actual de puntos de interés.
 * @param {number} mapaAncho - El ancho del lienzo.
 * @param {number} mapaAlto - El alto del lienzo.
 * @param {string} apiKey - La clave de API del usuario para Gemini.
 * @returns {Promise<Array>} Una promesa que se resuelve con un array de nuevos POIs.
 */
async function generarPuntosDeInteresConIA(prompt, poisExistentes, mapaAncho, mapaAlto, apiKey) {
    console.log("Enviando a la IA:", { prompt, poisExistentes });

    // --- ¡ATENCIÓN! REEMPLAZA ESTA SIMULACIÓN CON TU LLAMADA REAL A LA API ---

    // La URL del endpoint para el modelo Gemini 1.5 Flash
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const systemPrompt = `Eres un asistente experto en la creación de mundos de fantasía. Tu tarea es generar nuevos Puntos de Interés (POIs) para un mapa. El usuario te dará una instrucción y el JSON con los POIs existentes. El mapa tiene un tamaño de ${mapaAncho}px de ancho y ${mapaAlto}px de alto. Responde únicamente con un array JSON de los NUEVOS POIs que debo añadir. Cada objeto en el array debe tener las siguientes claves: "emoji", "text", "x", "y". Las coordenadas 'x' e 'y' deben estar dentro de los límites del mapa. No incluyas los POIs existentes en tu respuesta.`;

    // Descomenta este bloque para usar la API real
    try {
        if (!apiKey) {
            throw new Error("La API Key de Gemini no ha sido proporcionada.");
        }

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: systemPrompt + "\n\nInstrucción del usuario: " + prompt + "\n\nPOIs existentes: " + JSON.stringify(poisExistentes) }]
                }]
            })
        });

        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(`Error de la API: ${errorBody.error.message}`);
        }

        const data = await response.json();
        // Extrae el texto que contiene el JSON de la respuesta de la API
        const jsonText = data.candidates[0].content.parts[0].text;
        // Limpia el texto por si la API lo devuelve dentro de un bloque de código markdown
        const cleanedJsonText = jsonText.replace(/```json\n|```/g, '').trim();
        const nuevosPois = JSON.parse(cleanedJsonText);
        return nuevosPois;

    } catch (error) {
        console.error("Error al llamar a la API de IA:", error);
        alert(`Error al contactar con la IA: ${error.message}`);
        return []; // Devuelve un array vacío en caso de error
    }
 

   
}