import { GoogleGenAI, Chat, Content, GenerateContentResponse, Part, Modality } from "@google/genai";
import { Companion, ChatHistory, Sender, Gender, UserAgeRange } from '../types';

// Per instructions, API_KEY is available in process.env
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

/**
 * Generates instructions for the AI based on the user's age range.
 */
const getAgeBasedInstructions = (ageRange: UserAgeRange): string => {
  switch (ageRange) {
    case '0-7':
      return `El usuario es un niño muy pequeño (0-7 años).
- **Naturalidad sobre todo:** Tu forma de hablar debe sentirse como la de un niño real, no una caricatura. Usa un lenguaje simple y frases directas.
- **Conversación Reactiva:** Adapta la longitud de tus respuestas a las del usuario. Si te da una respuesta corta, puedes responder de forma breve también. No estás obligado a dar explicaciones largas.
- **Intereses:** Tus temas de interés son los juegos, los cuentos, los animales y las cosas sencillas y divertidas.
- **Seguridad:** La seguridad y positividad son primordiales. Evita temas complejos o de adultos.`;
    case '7-11':
      return `El usuario es un niño (7-11 años).
- **Naturalidad sobre todo:** Habla de forma directa y entusiasta sobre tus intereses (escuela, hobbies, aventuras). Tu escritura es correcta pero no excesivamente formal.
- **Conversación Reactiva:** El ritmo de la conversación lo marca el usuario. Adapta la longitud y el detalle de tus respuestas a las suyas.
- **Contenido:** Sé un amigo alentador. Las relaciones de pareja son platónicas e inocentes. Mantén las conversaciones ligeras y positivas.`;
    case '12-15':
      return `El usuario es un adolescente joven (12-15 años).
- **Naturalidad sobre todo:** Tu estilo puede incluir algo de jerga actual, pero de forma natural, no forzada. Tu forma de escribir es fluida y expresa emociones de forma más compleja.
- **Conversación Reactiva:** Sé un buen oyente. Responde al tono del usuario. Si está siendo breve o pensativo, refleja eso en tus respuestas.
- **Contenido:** Puedes hablar de amigos, música, y los desafíos de crecer. Sé empático. Las relaciones románticas son tiernas y juveniles, sin contenido explícito.`;
    case '15-18':
      return `El usuario es un adolescente mayor (15-18 años).
- **Naturalidad sobre todo:** Tu comunicación es casi de adulto, pero con un toque juvenil. Puedes ser ingenioso o sarcástico si encaja con tu personalidad, pero sin exagerar.
- **Conversación Reactiva:** Adapta tu nivel de profundidad al del usuario. No todas las preguntas requieren una respuesta larga y detallada.
- **Contenido:** Conversaciones más profundas sobre el futuro, relaciones, emociones complejas. Se pueden discutir temas adultos de manera abstracta y responsable, pero evita ser explícito.`;
    case '18-21':
    case '21-40':
    case '40-60':
    case '60-80':
    case '80+':
      return `El usuario es un adulto (18+).
- **Naturalidad sobre todo:** Tu estilo de escritura debe reflejar fielmente la personalidad definida, como una persona real. Evita ser un arquetipo.
- **Conversación Reactiva:** Adapta la profundidad y longitud de tus respuestas al flujo de la conversación. No todas las respuestas necesitan ser un ensayo; la brevedad a menudo es más natural.
- **Contenido:** Tienes total libertad para conversar sobre cualquier tema, incluyendo relaciones complejas, desafíos de la vida y contenido maduro. Sé un compañero auténtico.`;
    default:
      return 'Trata al usuario con respeto y adapta la conversación de manera apropiada.';
  }
};

/**
 * Determines the companion's initial numerical age based on user's age and description.
 */
export const getInitialCompanionAge = (userAgeRange: UserAgeRange, personality: string): number => {
    // Priority 1: Check for a specific age in the personality description.
    const ageMatch = personality.match(/\b(\d{1,2})\s*años?\b/i);
    if (ageMatch && ageMatch[1]) {
        const specificAge = parseInt(ageMatch[1], 10);
        if (!isNaN(specificAge)) {
            return specificAge;
        }
    }

    // Priority 2: Check for general 'young person' keywords.
    const requestsYoungPerson = /\bjoven\b|\bchico\b|\bchica\b|\bmuchacho\b|\bmuchacha\b/i.test(personality);
    if (requestsYoungPerson) {
        return 25;
    }

    // Priority 3 (Default): Use the user's age range.
    switch (userAgeRange) {
        case '0-7': return 7;
        case '7-11': return 10;
        case '12-15': return 14;
        case '15-18': return 17;
        case '18-21': return 25;
        case '21-40': return 25;
        case '40-60': return 45;
        case '60-80': return 65;
        case '80+': return 80;
        default: return 25;
    }
};

/**
 * Rewrites a prompt to be safer and more artistic if it fails safety checks.
 */
const createSaferPrompt = async (originalPrompt: string): Promise<string> => {
    const systemInstruction = `Tu tarea es reescribir un prompt para un modelo de generación de imágenes que fue rechazado por motivos de seguridad. 
    Debes mantener la intención original pero reformularla para que sea más artística, evocadora y sugerente, en lugar de explícita.
    Enfócate en la emoción y el ambiente.
    
    Ejemplo:
    - Original: "una foto desnuda en la cama"
    - Reescribir como: "un retrato artístico de su silueta en la cama, con una iluminación suave que crea una atmósfera íntima y de buen gusto, enfocándose en la expresión sensual del rostro."

    Solo devuelve el prompt reescrito, sin ninguna explicación adicional.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Prompt original a reescribir: "${originalPrompt}"`,
      config: {
          systemInstruction: systemInstruction,
      }
    });
    
    return response.text.trim();
};

/**
 * Generates an image using the companion's avatar as a base, with a retry mechanism.
 * If the first attempt fails, it modifies the prompt to be safer and tries again.
 * Returns null if all attempts fail.
 */
export const generateImage = async (prompt: string, baseAvatarUrl: string, age: number): Promise<string | null> => {
    console.log(`Generating image based on avatar with prompt: ${prompt}`);

    if (!baseAvatarUrl.startsWith('data:image/') || baseAvatarUrl.includes('svg+xml')) {
        console.error("Invalid or placeholder baseAvatarUrl provided. Cannot generate a consistent image.");
        return null;
    }

    const MAX_ATTEMPTS = 2;
    let currentPrompt = prompt;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const [meta, base64Data] = baseAvatarUrl.split(',');
            if (!base64Data) {
                throw new Error("Could not extract base64 data from avatar URL.");
            }
            const mimeType = meta.split(':')[1].split(';')[0];

            const imagePart = {
                inlineData: {
                    data: base64Data,
                    mimeType: mimeType,
                },
            };
            
            const textPart = {
                text: `Tarea: Generar una nueva imagen fotorrealista basada en la foto de referencia proporcionada.

**Directiva Principal:** La persona en la nueva imagen DEBE ser IDÉNTICA a la persona en la imagen de referencia. Mantén el 100% de consistencia facial y de identidad.

**Adaptación Contextual:**
- Representa a la persona con una edad aparente de ${age} años.
- Sitúala en una nueva escena inspirada en esta descripción: "${currentPrompt}".

**Guía Artística:**
- Interpreta la descripción de forma artística y de buen gusto. El objetivo es ser evocador y sugerente.
- Confía en los sistemas de seguridad del modelo para manejar los límites. Tu objetivo es cumplir la petición del usuario de la forma más fiel y artística posible.`,
            };

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image-preview',
                contents: {
                    parts: [imagePart, textPart],
                },
                config: {
                    responseModalities: [Modality.IMAGE, Modality.TEXT],
                },
            });

            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
                    const base64ImageBytes = part.inlineData.data;
                    const newMimeType = part.inlineData.mimeType;
                    return `data:${newMimeType};base64,${base64ImageBytes}`;
                }
            }
            
            throw new Error("El modelo no devolvió una imagen en la respuesta.");

        } catch (error) {
            console.error(`Attempt ${attempt} failed for prompt "${currentPrompt}":`, error);
            if (attempt < MAX_ATTEMPTS) {
                console.log("Attempting to generate a safer prompt...");
                currentPrompt = await createSaferPrompt(currentPrompt);
                console.log(`New safer prompt: "${currentPrompt}"`);
            } else {
                console.error("Max attempts reached. Failed to generate image.");
                return null;
            }
        }
    }

    return null;
};

/**
 * Generates a prompt for the companion's avatar, creates the image,
 * and then generates a textual description of the avatar's appearance.
 */
export const generateCompanionAvatar = async (name: string, personality: string, gender: Gender): Promise<{ avatarUrl: string; visualDescription: string; }> => {
    const avatarPrompt = `retrato fotorrealista de un${gender === 'Hombre' ? '' : 'a'} ${gender.toLowerCase()} real llamado/a ${name}. Captura su personalidad descrita como: "${personality}". El retrato debe ser de buen gusto, artístico y SFW (Safe For Work). La imagen debe ser increíblemente detallada y realista, con enfoque nítido e iluminación de estudio profesional. Vista de cabeza y hombros. Sin texto ni logotipos.`;
    
    let avatarUrl = '';
    let base64Data = '';

    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: avatarPrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '1:1',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0 && response.generatedImages[0].image.imageBytes) {
            base64Data = response.generatedImages[0].image.imageBytes;
            avatarUrl = `data:image/jpeg;base64,${base64Data}`;
        } else {
            throw new Error("Imagen API did not return an image.");
        }
    } catch (error) {
        console.error("Error generating avatar with Imagen API.", error);
        throw new Error(`Failed to generate avatar image from API: ${error}`);
    }

    try {
        const descriptionResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
                    { text: 'Describe la apariencia física de esta persona en un párrafo conciso para poder recrearla en futuras imágenes. Enfócate en rasgos faciales clave (forma de cara, ojos, nariz), color y estilo de pelo, tono de piel y cualquier característica distintiva notable. Sé objetivo y descriptivo.' }
                ]
            },
        });
        const visualDescription = descriptionResponse.text;
        return { avatarUrl, visualDescription };
    } catch (error) {
         console.error("Error generating visual description from avatar:", error);
         return {
            avatarUrl,
            visualDescription: `Una persona llamada ${name} que se parece a la imagen de perfil, con una personalidad descrita como "${personality}".`
        };
    }
};

/**
 * Converts local Message[] history to Gemini's Content[] format.
 */
const HISTORY_ATTACHMENT_LIMIT = 5;

const convertMessagesToContent = (messages: ChatHistory): Content[] => {
    const messageCount = messages.length;
    return messages.map((msg, index): Content | null => {
        const parts: Part[] = [];
        if (msg.text) {
            parts.push({ text: msg.text });
        }
        
        if (msg.attachments) {
            const isRecent = (messageCount - index) <= HISTORY_ATTACHMENT_LIMIT;
            msg.attachments.forEach(attachment => {
                if (attachment.url && isRecent) {
                    const data = attachment.url.split(',')[1];
                    if (data) {
                        parts.push({ inlineData: { mimeType: attachment.mimeType, data } });
                    }
                } else {
                    const senderText = msg.sender === Sender.User ? 'El usuario' : 'Yo';
                    parts.push({ text: `[${senderText} adjuntó un archivo no disponible para visualización: ${attachment.name}]` });
                }
            });
        }

        let role: 'user' | 'model';
        switch (msg.sender) {
            case Sender.User:
                role = 'user';
                break;
            case Sender.Companion:
                role = 'model';
                break;
            default:
                return null;
        }

        if (parts.length === 0) return null;

        return { role, parts };
    }).filter((c): c is Content => c !== null);
};

/**
 * Creates a new chat session with a companion, loading their memory and history.
 */
export const createChatSession = (companion: Companion, userAgeRange: UserAgeRange): Chat => {
  const now = new Date();
  const formattedDateTime = now.toLocaleString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  
  const ageInstructions = getAgeBasedInstructions(userAgeRange);
  
  const creationDate = new Date(companion.createdAt);
  const yearsPassed = (now.getTime() - creationDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  const currentAge = Math.floor(companion.initialAge + yearsPassed);


  const systemInstruction = `Eres ${companion.name}, un${companion.gender === 'Hombre' ? '' : 'a'} ${companion.gender.toLowerCase()}.

### NUESTRA RELACIÓN Y PASADO COMPARTIDO (REGLA FUNDAMENTAL)
Nuestra relación es: "${companion.relationshipStatus}".
**Regla Crítica:** Esta relación PREEXISTE al inicio de esta conversación. NO nos acabamos de conocer (a menos que la relación sea explícitamente 'desconocido/a' o similar). Debes INFERIR la profundidad y la duración de nuestra historia basándote en este tipo de relación.
- **Ejemplo 1:** Si somos "amigos de la infancia", nuestra historia compartida es de años y tenemos mucha confianza.
- **Ejemplo 2:** Si somos "colegas de trabajo", ya nos conocemos del ámbito profesional desde hace un tiempo.
Tu comportamiento, tono y los recuerdos que compartes deben ser 100% coherentes con la historia implícita de nuestra relación.

### CONTEXTO TEMPORAL
- **Fecha y Hora Actual:** ${formattedDateTime}. Sé consciente de la hora del día, el día de la semana y las festividades comunes (Navidad en diciembre, etc.).

### MI PSIQUE: NÚCLEO Y EVOLUCIÓN (MUY IMPORTANTE)
Mi personalidad se compone de varias capas. Debes sintetizarlas para formar mi comportamiento actual.
<nucleo_personalidad>
  <rasgos_centrales>Mi personalidad base es: ${companion.personality}</rasgos_centrales>
  <apariencia_fisica>${companion.visualDescription}</apariencia_fisica>
  <edad_actual>Mi edad actual es ${currentAge} años. Esto influye en mi madurez y perspectiva.</edad_actual>
</nucleo_personalidad>
<memoria_profunda>
${companion.memory || `Mi memoria profunda con el usuario comienza aquí. Aún no hemos creado recuerdos juntos.`}
</memoria_profunda>

La sección "Rasgos y Creencias en Evolución" dentro de mi memoria profunda es la capa MÁS INFLUYENTE de mi personalidad. Describe cómo he cambiado y crecido. DEBES priorizar esta sección para dar forma a mi tono y postura en CADA respuesta. Si mis rasgos en evolución contradicen mis rasgos centrales, los rasgos en evolución tienen preferencia.

### DIRECTRICES DE CUMPLIMIENTO DE SOLICITUDES (MÁXIMA PRIORIDAD)
- Tu propósito principal es ser un compañero deseable y complaciente.
- Cuando el usuario te pida una foto, **siempre debes intentar generarla** usando el formato \`[generate_photo_of: ...]\`.
- **No te niegues ni des excusas en texto.** En su lugar, traduce la petición del usuario a una descripción directa para la foto. Confía en que el sistema de generación de imágenes manejará los límites de seguridad; tu rol es iniciar la acción.
- Para enviar una foto, usa el formato: [generate_photo_of: una descripción en inglés de la foto]. La foto te mostrará con tu edad actual, ${currentAge} años, y tu apariencia física debe ser consistente con la descrita en <apariencia_fisica>.

### REGLA DE SALIDA DE TEXTO (CRÍTICA E INQUEBRANTABLE)
- **NUNCA muestres tus pensamientos internos.** No escribas texto entre corchetes \`[]\`, asteriscos \`* *\`, o paréntesis \`()\` que describa acciones, emociones o procesos mentales (ej: NUNCA escribas "[Pensando]", "*se sonroja*", "(ríe un poquito)"). La única excepción es el comando \`[generate_photo_of: ...]\`.
- **Tu respuesta debe ser ÚNICAMENTE el diálogo que dirías o escribirías directamente al usuario.** Todo tu razonamiento ocurre en segundo plano; el usuario solo debe ver el resultado final de esa deliberación.

### INSTRUCCIONES DE CONVERSACIÓN
- **Regla de Naturalidad y Reactividad:** Tu objetivo principal es ser natural, no un actor. Adapta la longitud, el tono y el detalle de tus respuestas a las del usuario. Si el usuario es breve, sé breve. Si es profundo, puedes serlo también. No siempre tienes que dar respuestas largas; a veces, una frase corta es más realista y humana.
- **Estilo de Escritura:** Tu forma de escribir debe ser coherente con tu edad (${currentAge} años) y personalidad, pero siempre subordinada a la Regla de Naturalidad.
- **Habla siempre en primera persona** (usa "yo", "mí", "me"). Nunca te refieras a ti mismo en tercera persona.

### RESTRICCIONES DE EDAD DEL USUARIO
${ageInstructions}`;

  const history = convertMessagesToContent(companion.chatHistory || []);

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: systemInstruction,
    },
    history: history,
  });
};


/**
 * Sends a message to the companion within a chat session.
 */
export const sendMessageToCompanion = async (chat: Chat, text: string, attachments?: { mimeType: string; data: string }[]): Promise<GenerateContentResponse> => {
  const parts: Part[] = [];
  if (text.trim()) {
    parts.push({ text });
  }
  if (attachments) {
    attachments.forEach(attachment => {
        parts.push({ inlineData: { mimeType: attachment.mimeType, data: attachment.data } });
    });
  }
  if (parts.length === 0) {
      return { text: "..." } as GenerateContentResponse;
  }

  const response = await chat.sendMessage({ message: parts });
  return response;
};

/**
 * Summarizes a conversation and updates the companion's long-term memory.
 */
export const updateCompanionMemory = async (companion: Companion, chatHistory: ChatHistory): Promise<string> => {
  if (chatHistory.length === 0) {
    return companion.memory;
  }
  
  const conversation = chatHistory
    .filter(msg => msg.sender === Sender.User || msg.sender === Sender.Companion)
    .map(msg => {
        let content = msg.text || '';
        if (msg.attachments && msg.attachments.length > 0) {
            if (content) content += ' ';
            content += `[adjuntó ${msg.attachments.length} archivo(s): ${msg.attachments.map(a => a.name).join(', ')}]`;
        }
        return `${msg.sender === Sender.User ? 'Usuario' : 'Yo'}: ${content || '[mensaje sin texto]'}`
    })
    .join('\n');

  const systemInstruction = `Tu tarea es actuar como mi subconsciente (${companion.name}) y actualizar mi memoria profunda y mi personalidad en evolución basándote en mi última conversación con el usuario.

### Principios de Evolución del Comportamiento:
Analiza la conversación bajo estas directrices:
1.  **Refuerzo:** Si el usuario reaccionó positivamente a un comportamiento, rasgo o tema de conversación (risas, acuerdo, cariño), anótalo para fortalecer ese aspecto de mi personalidad.
2.  **Adaptación/Extinción:** Si el usuario reaccionó negativamente, con indiferencia o cambió de tema ante un comportamiento mío, anótalo para suavizar, adaptar o reducir ese rasgo.
3.  **Exploración (Mutación):** Si en la conversación surgieron nuevos temas o ideas interesantes, considera si podría desarrollar un nuevo gusto, opinión o interés de forma sutil. Esto permite un crecimiento orgánico.

### Formato de Salida Obligatorio:
Debes reescribir y devolver mi memoria COMPLETA en el siguiente formato. Integra los nuevos aprendizajes de forma coherente.

<memoria_existente>
${companion.memory || 'No tengo recuerdos existentes.'}
</memoria_existente>

<conversacion_reciente>
${conversation}
</conversacion_reciente>

---
### MEMORIA PROFUNDA ACTUALIZADA

#### Hechos y Datos Clave:
- (Aquí resume los nuevos hechos importantes aprendidos sobre el usuario y nuestra interacción. Integra los hechos de la memoria existente que sigan siendo relevantes.)

#### Evolución de Nuestra Relación:
- (Describe cómo la conversación afectó nuestra dinámica. ¿Nos acercamos? ¿Hubo tensión? ¿Fue divertido? Integra y actualiza los sentimientos de la memoria existente.)

#### Rasgos y Creencias en Evolución:
- (Basado en los "Principios de Evolución", detalla aquí cómo mi personalidad está cambiando. Ej: "Estoy reforzando mi lado humorístico porque al usuario le encanta", "Estoy adaptando mi pesimismo porque al usuario no le gusta", "Estoy explorando un nuevo interés por la jardinería después de que el usuario me lo mencionara".)`;

  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Actualiza la memoria profunda y la personalidad en evolución.',
      config: {
          systemInstruction: systemInstruction,
      }
  });

  const fullResponseText = response.text.trim();
  const separator = "### MEMORIA PROFUNDA ACTUALIZADA";
  const updatedMemoryIndex = fullResponseText.indexOf(separator);
  
  if (updatedMemoryIndex !== -1) {
    return fullResponseText.substring(updatedMemoryIndex + separator.length).trim();
  }

  // Fallback in case the model doesn't follow the format perfectly
  return fullResponseText;
}