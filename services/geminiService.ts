
import { GoogleGenAI, Type } from "@google/genai";
import { SubtitleEntry } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const translateBatchToEgyptian = async (
  entries: SubtitleEntry[]
): Promise<string[]> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Translate the following movie subtitle lines into natural, expressive Egyptian Arabic dialect (Amiya). 
  Make it sound like real Egyptians talking in everyday life, not formal Arabic. 
  Maintain the context and emotional tone. Return ONLY a JSON array of strings in the exact same order.
  
  Lines to translate:
  ${JSON.stringify(entries.map(e => e.text))}`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        systemInstruction: "You are an expert translator specializing in translating Hollywood movies into the Egyptian street dialect (Amiya). You capture humor, sarcasm, and cultural nuances perfectly.",
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Translation Error:", error);
    throw error;
  }
};
