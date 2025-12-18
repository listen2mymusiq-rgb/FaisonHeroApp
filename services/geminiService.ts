
import { GoogleGenAI } from "@google/genai";

export async function transformToSuperhero(
  base64Image: string,
  mimeType: string,
  powerPrompt: string
): Promise<string | null> {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  // Use gemini-2.5-flash-image for image editing/generation
  const model = 'gemini-2.5-flash-image';
  
  const fullPrompt = `Transform this person into a superhero ${powerPrompt}. 
    Ensure you maintain the original facial features and identity of the person in the photo 
    so they are recognizable, but completely change their outfit and surroundings 
    to fit the superhero theme. High quality, cinematic movie poster style, 8k resolution.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1], // Remove prefix
              mimeType: mimeType,
            },
          },
          { text: fullPrompt },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    return null;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
