import { GoogleGenAI } from '@google/genai';

const getApiKey = () => {
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      // @ts-ignore
      return process.env.API_KEY;
    }
  } catch (e) {}
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env && process.env.GEMINI_API_KEY) {
      // @ts-ignore
      return process.env.GEMINI_API_KEY;
    }
  } catch (e) {}
  return '';
};

export const generateAdPrompt = async (description: string, url: string, hasImage: boolean = false) => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API key is missing");
  
  const ai = new GoogleGenAI({ apiKey });

  let prompt = `Create a highly detailed, professional prompt for an image generation model to create a banner ad background or main visual based on the following product.\n\nProduct Description: ${description}`;
  
  if (hasImage) {
    prompt += `\n\nThe user has provided a product image which will be used as a reference. The prompt should focus on the background, lighting, and environment that complements the product, rather than describing the product itself in detail.`;
  }

  const config: any = {
    systemInstruction: "You are an expert advertising art director. Your job is to write image generation prompts that result in eye-catching, high-quality, professional banner ad visuals. Do not include text in the image prompt, as text will be overlaid later. Focus on the product, lifestyle, environment, lighting, and mood. Keep the prompt under 500 characters.",
  };

  if (url) {
    prompt += `\n\nProduct URL: ${url}`;
    config.tools = [{ urlContext: {} }];
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config,
    });
    return response.text;
  } catch (e: any) {
    if (e.message?.includes("Requested entity was not found")) {
      window.dispatchEvent(new CustomEvent('require-api-key'));
    }
    throw e;
  }
};

export const generateImage = async (prompt: string, aspectRatio: string, imageSize: string, referenceImage?: string, model: string = 'gemini-3.1-flash-image-preview') => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API key is missing");
  
  const ai = new GoogleGenAI({ apiKey });

  try {
    const parts: any[] = [{ text: prompt }];
    
    // Only add reference image if the model supports it or if we want to try (Flash supports it best)
    if (referenceImage) {
      // Extract base64 data and mime type
      const match = referenceImage.match(/^data:(.+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2]
          }
        });
      }
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts
      },
      config: {
        // @ts-ignore
        imageConfig: {
          aspectRatio,
          imageSize
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (e: any) {
    if (e.message?.includes("Requested entity was not found")) {
      window.dispatchEvent(new CustomEvent('require-api-key'));
    }
    throw e;
  }
};
